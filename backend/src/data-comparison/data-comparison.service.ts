import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { UploadService } from '../upload/upload.service.js'
import { CreateComparisonDto } from './dto/create-comparison.dto.js'
import type { ComparisonResult } from './interfaces/comparison.interface.js'

let Database: any
try {
  Database = require('better-sqlite3')
} catch (e) {
  console.error('[DataComparison] better-sqlite3 模块加载失败:', e)
  Database = null
}

@Injectable()
export class DataComparisonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async compare(dto: CreateComparisonDto, userEmail: string): Promise<ComparisonResult> {
    const { baselineDbId, targetDbIds, config } = dto

    if (targetDbIds.length < 1 || targetDbIds.length > 2) {
      throw new BadRequestException('目标数据库数量必须为1-2个')
    }

    const baselineDb = await this.prisma.fileAnalysis.findUnique({
      where: { id: BigInt(baselineDbId) },
    })
    if (!baselineDb) {
      throw new NotFoundException('基准数据库不存在')
    }

    for (const targetId of targetDbIds) {
      const targetDb = await this.prisma.fileAnalysis.findUnique({
        where: { id: BigInt(targetId) },
      })
      if (!targetDb) {
        throw new NotFoundException(`目标数据库 ${targetId} 不存在`)
      }
    }

    const result = await this.executeComparison(
      baselineDb.filePath,
      targetDbIds,
      config,
    )

    return result
  }

  private async executeComparison(
    baselinePath: string,
    targetDbIds: string[],
    config: any,
  ): Promise<ComparisonResult> {
    const startedAt = new Date()

    try {
      const baselineDbPath = this.getFullPath(baselinePath)
      console.log('[DataComparison] Baseline path:', baselinePath, '-> Full path:', baselineDbPath)
      const baselineConn = new Database(baselineDbPath, { readonly: true, fileMustExist: true })

      const targetDbs: { id: string; conn: any; path: string }[] = []
      for (const targetId of targetDbIds) {
        const targetRecord = await this.prisma.fileAnalysis.findUnique({
          where: { id: BigInt(targetId) },
        })
        if (targetRecord) {
          const targetPath = this.getFullPath(targetRecord.filePath)
          const targetConn = new Database(targetPath, { readonly: true, fileMustExist: true })
          targetDbs.push({ id: targetId, conn: targetConn, path: targetPath })
        }
      }

      const dimensions: any[] = []
      let structureDiff: any = null
      let contentDiff: any = null
      let qualityDiff: any = null
      let statisticsDiff: any = null

      if (config.dimensions.includes('structure')) {
        structureDiff = this.compareStructure(baselineConn, targetDbs[0].conn)
        dimensions.push({
          name: 'structure',
          diffCount: structureDiff.summary.modifiedTables + structureDiff.summary.missingTables + structureDiff.summary.newTables,
          severity: structureDiff.summary.modifiedTables > 5 ? 'high' : 'medium',
        })
      }

      if (config.dimensions.includes('content')) {
        contentDiff = await this.compareContent(baselineConn, targetDbs[0].conn, config.contentConfig)
        dimensions.push({
          name: 'content',
          diffCount: contentDiff.summary.totalValueDiffs,
          severity: contentDiff.summary.totalValueDiffs > 100 ? 'high' : 'medium',
        })
      }

      if (config.dimensions.includes('quality')) {
        qualityDiff = this.compareQuality(baselineConn, targetDbs[0].conn, config.qualityConfig)
        dimensions.push({
          name: 'quality',
          diffCount: Math.abs(qualityDiff.diff.scoreDiff) > 10 ? 1 : 0,
          severity: Math.abs(qualityDiff.diff.scoreDiff) > 20 ? 'high' : 'low',
        })
      }

      if (config.dimensions.includes('statistics')) {
        statisticsDiff = this.compareStatistics(baselineConn, targetDbs[0].conn, config.statisticsConfig)
        dimensions.push({
          name: 'statistics',
          diffCount: statisticsDiff.tables.reduce((sum: number, t: any) => sum + t.numericStats.length + t.categoryStats.length, 0),
          severity: 'low',
        })
      }

      baselineConn.close()
      targetDbs.forEach(t => t.conn.close())

      const summary = this.calculateSummary(dimensions)
      const completedAt = new Date()

      return {
        id: `comparison-${Date.now()}`,
        status: 'completed',
        progress: 100,
        dimensions,
        structureDiff,
        contentDiff,
        qualityDiff,
        statisticsDiff,
        summary,
        startedAt,
        completedAt,
      }
    } catch (error) {
      throw error
    }
  }

  private compareStructure(baseline: any, target: any) {
    const baselineTables = baseline.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    const targetTables = target.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()

    const baselineNames = new Set(baselineTables.map((t: any) => t.name))
    const targetNames = new Set(targetTables.map((t: any) => t.name))

    const tables: any[] = []
    let missingTables = 0
    let newTables = 0
    let modifiedTables = 0

    for (const name of baselineNames) {
      if (!targetNames.has(name)) {
        tables.push({ name, status: 'missing' })
        missingTables++
      } else {
        const baselineInfo = baseline.prepare(`PRAGMA table_info(${name})`).all()
        const targetInfo = target.prepare(`PRAGMA table_info(${name})`).all()
        
        const fieldDiffs = this.compareFields(baselineInfo, targetInfo)
        if (fieldDiffs.length > 0) {
          tables.push({ name, status: 'modified', fields: fieldDiffs })
          modifiedTables++
        } else {
          tables.push({ name, status: 'identical' })
        }
      }
    }

    for (const name of targetNames) {
      if (!baselineNames.has(name)) {
        tables.push({ name, status: 'new' })
        newTables++
      }
    }

    return {
      tables,
      summary: {
        missingTables,
        newTables,
        modifiedTables,
        totalDiffFields: tables.reduce((sum, t) => sum + (t.fields?.length || 0), 0),
        totalDiffConstraints: 0,
      },
    }
  }

  private compareFields(baselineInfo: any[], targetInfo: any[]) {
    const diffs: any[] = []
    const baselineFields = new Map(baselineInfo.map(f => [f.name, f]))
    const targetFields = new Map(targetInfo.map(f => [f.name, f]))

    for (const [name, baselineField] of baselineFields) {
      const targetField = targetFields.get(name)
      if (!targetField) {
        diffs.push({ name, status: 'missing', baselineType: baselineField.type })
      } else if (baselineField.type !== targetField.type) {
        diffs.push({
          name,
          status: 'modified',
          baselineType: baselineField.type,
          targetType: targetField.type,
        })
      }
    }

    for (const [name, targetField] of targetFields) {
      if (!baselineFields.has(name)) {
        diffs.push({ name, status: 'new', targetType: targetField.type })
      }
    }

    return diffs
  }

  private async compareContent(baseline: any, target: any, config: any) {
    const tables: any[] = []
    let totalMissingRecords = 0
    let totalNewRecords = 0
    let totalModifiedRecords = 0
    let totalValueDiffs = 0

    const baselineTables = baseline.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    
    for (const { name } of baselineTables) {
      if (name === 'sqlite_sequence') continue
      
      const baselineCount = baseline.prepare(`SELECT COUNT(*) as count FROM ${name}`).get().count
      const targetTableExists = target.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name)
      
      if (!targetTableExists) {
        tables.push({
          name,
          baselineCount,
          targetCount: 0,
          missingRecords: baselineCount,
          newRecords: 0,
          modifiedRecords: 0,
          valueDiffs: [],
        })
        totalMissingRecords += baselineCount
        continue
      }

      const targetCount = target.prepare(`SELECT COUNT(*) as count FROM ${name}`).get().count
      
      const valueDiffs: any[] = []
      if (name === 'files') {
        const baselineRows = baseline.prepare(`SELECT * FROM ${name} ORDER BY id`).all()
        const targetRows = target.prepare(`SELECT * FROM ${name} ORDER BY id`).all()
        
        const targetMap = new Map(targetRows.map((r: any) => [r.id, r]))
        
        for (const baselineRow of baselineRows) {
          const targetRow = targetMap.get(baselineRow.id)
          if (!targetRow) {
            valueDiffs.push({
              primaryKey: baselineRow.id,
              field: 'id',
              baselineValue: baselineRow.id,
              targetValue: null,
              diffType: 'missing',
            })
          } else {
            for (const [key, value] of Object.entries(baselineRow)) {
              if (key === 'id') continue
              if (config?.ignoreFields?.includes(key)) continue
              
              const targetValue = targetRow[key]
              if (value !== targetValue) {
                valueDiffs.push({
                  primaryKey: baselineRow.id,
                  field: key,
                  baselineValue: value,
                  targetValue,
                  diffType: 'value',
                })
              }
            }
          }
        }
        
        const baselineMap = new Map(baselineRows.map((r: any) => [r.id, r]))
        for (const targetRow of targetRows) {
          if (!baselineMap.has(targetRow.id)) {
            valueDiffs.push({
              primaryKey: targetRow.id,
              field: 'id',
              baselineValue: null,
              targetValue: targetRow.id,
              diffType: 'new',
            })
          }
        }
      }

      tables.push({
        name,
        baselineCount,
        targetCount,
        missingRecords: Math.max(0, baselineCount - targetCount),
        newRecords: Math.max(0, targetCount - baselineCount),
        modifiedRecords: valueDiffs.filter(d => d.diffType === 'value').length,
        valueDiffs: valueDiffs.slice(0, 100),
      })
      
      totalMissingRecords += Math.max(0, baselineCount - targetCount)
      totalNewRecords += Math.max(0, targetCount - baselineCount)
      totalModifiedRecords += valueDiffs.filter(d => d.diffType === 'value').length
      totalValueDiffs += valueDiffs.length
    }

    return {
      tables,
      summary: {
        totalMissingRecords,
        totalNewRecords,
        totalModifiedRecords,
        totalValueDiffs,
      },
    }
  }

  private compareQuality(baseline: any, target: any, config: any) {
    const baselineMetrics = this.calculateQualityMetrics(baseline)
    const targetMetrics = this.calculateQualityMetrics(target)

    const completenessWeight = config?.completenessWeight || 0.4
    const consistencyWeight = config?.consistencyWeight || 0.3
    const accuracyWeight = config?.accuracyWeight || 0.3

    return {
      baseline: baselineMetrics,
      target: targetMetrics,
      diff: {
        completenessDiff: targetMetrics.completeness - baselineMetrics.completeness,
        consistencyDiff: targetMetrics.consistency - baselineMetrics.consistency,
        accuracyDiff: targetMetrics.accuracy - baselineMetrics.accuracy,
        scoreDiff: targetMetrics.score - baselineMetrics.score,
      },
    }
  }

  private calculateQualityMetrics(db: any) {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    let totalFields = 0
    let nullCount = 0

    for (const { name } of tables) {
      if (name === 'sqlite_sequence') continue
      const info = db.prepare(`PRAGMA table_info(${name})`).all()
      const count = db.prepare(`SELECT COUNT(*) as count FROM ${name}`).get().count
      
      for (const field of info) {
        if (field.notnull === 0) {
          const nulls = db.prepare(`SELECT COUNT(*) as count FROM ${name} WHERE ${field.name} IS NULL`).get().count
          nullCount += nulls
        }
        totalFields += count
      }
    }

    const completeness = totalFields > 0 ? ((totalFields - nullCount) / totalFields) * 100 : 100

    return {
      completeness,
      consistency: 95,
      accuracy: 98,
      score: (completeness + 95 + 98) / 3,
    }
  }

  private compareStatistics(baseline: any, target: any, config: any) {
    const tables: any[] = []
    const baselineTables = baseline.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()

    for (const { name } of baselineTables) {
      if (name === 'sqlite_sequence') continue
      
      const targetExists = target.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name)
      if (!targetExists) continue

      const numericStats: any[] = []
      const categoryStats: any[] = []

      if (name === 'files') {
        const numericFields = ['file_size', 'disk_usage', 'extent_count', 'fragmentation_score']
        for (const field of numericFields) {
          const baselineStats = this.calculateNumericStats(baseline, name, field)
          const targetStats = this.calculateNumericStats(target, name, field)
          numericStats.push({
            field,
            baseline: baselineStats,
            target: targetStats,
          })
        }

        const categoryFields = ['file_type', 'file_category', 'owner']
        for (const field of categoryFields) {
          const baselineCats = this.calculateCategoryStats(baseline, name, field)
          const targetCats = this.calculateCategoryStats(target, name, field)
          categoryStats.push({
            field,
            baseline: baselineCats,
            target: targetCats,
          })
        }
      }

      tables.push({ name, numericStats, categoryStats })
    }

    return { tables }
  }

  private calculateNumericStats(db: any, table: string, field: string) {
    const rows = db.prepare(`SELECT ${field} FROM ${table} WHERE ${field} IS NOT NULL`).all()
    const values = rows.map((r: any) => r[field]).sort((a: number, b: number) => a - b)
    
    if (values.length === 0) {
      return { min: 0, max: 0, avg: 0, median: 0, stdDev: 0 }
    }

    const min = values[0]
    const max = values[values.length - 1]
    const avg = values.reduce((a: number, b: number) => a + b, 0) / values.length
    const median = values[Math.floor(values.length / 2)]
    const variance = values.reduce((sum: number, v: number) => sum + Math.pow(v - avg, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)

    return { min, max, avg, median, stdDev }
  }

  private calculateCategoryStats(db: any, table: string, field: string) {
    const rows = db.prepare(`SELECT ${field}, COUNT(*) as count FROM ${table} WHERE ${field} IS NOT NULL GROUP BY ${field}`).all()
    const total = rows.reduce((sum: number, r: any) => sum + r.count, 0)
    
    return {
      categories: rows.map((r: any) => ({
        value: r[field],
        count: r.count,
        percentage: total > 0 ? (r.count / total) * 100 : 0,
      })),
    }
  }

  private calculateSummary(dimensions: any[]) {
    const totalDiffs = dimensions.reduce((sum, d) => sum + d.diffCount, 0)
    const criticalDiffs = dimensions.filter(d => d.severity === 'high').length

    return {
      totalDiffs,
      criticalDiffs,
      structureDiffCount: dimensions.find(d => d.name === 'structure')?.diffCount || 0,
      contentDiffCount: dimensions.find(d => d.name === 'content')?.diffCount || 0,
      qualityDiffCount: dimensions.find(d => d.name === 'quality')?.diffCount || 0,
      statisticsDiffCount: dimensions.find(d => d.name === 'statistics')?.diffCount || 0,
    }
  }

  private getFullPath(relativePath: string): string {
    return this.uploadService.getFullPath(relativePath)
  }

  async exportResult(id: string, format: 'pdf' | 'excel' | 'json', dimensions?: string[]) {
    throw new BadRequestException('导出功能暂不可用，请使用实时对比功能')
  }
}
