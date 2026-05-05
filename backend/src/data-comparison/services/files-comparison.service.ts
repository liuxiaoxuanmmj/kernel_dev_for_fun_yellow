import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service.js'
import { UploadService } from '../../upload/upload.service.js'
import type {
  FilesComparisonConfig,
  FilesComparisonResult,
  DatabaseInfo,
} from '../interfaces/files-comparison.interface.js'
import { GlobalDimensionAnalyzer } from '../analyzers/global-dimension.analyzer.js'
import { FileDistributionAnalyzer } from '../analyzers/file-distribution.analyzer.js'
import { ApplicationDimensionAnalyzer } from '../analyzers/application-dimension.analyzer.js'
import { randomUUID } from 'crypto'

let Database: any
try {
  Database = require('better-sqlite3')
} catch (e) {
  console.error('[FilesComparison] better-sqlite3 模块加载失败:', e)
  Database = null
}

@Injectable()
export class FilesComparisonService {
  private readonly globalDimensionAnalyzer = new GlobalDimensionAnalyzer()
  private readonly fileDistributionAnalyzer = new FileDistributionAnalyzer()
  private readonly applicationDimensionAnalyzer = new ApplicationDimensionAnalyzer()

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async compare(config: FilesComparisonConfig): Promise<FilesComparisonResult> {
    const { baselineDbId, targetDbIds } = config

    if (!baselineDbId) {
      throw new BadRequestException('请选择基准数据库')
    }

    if (!targetDbIds || targetDbIds.length < 1 || targetDbIds.length > 2) {
      throw new BadRequestException('目标数据库数量必须为1-2个')
    }

    const baselineDb = await this.getDatabaseInfo(baselineDbId, '基准数据库')
    const targetDbs: DatabaseInfo[] = []
    for (let i = 0; i < targetDbIds.length; i++) {
      const label = targetDbIds.length === 1 ? '目标数据库' : `目标数据库${i + 1}`
      targetDbs.push(await this.getDatabaseInfo(targetDbIds[i], label))
    }

    const baselinePath = this.getFullPath(baselineDb.filePath)
    const baselineConn = new Database(baselinePath, { readonly: true, fileMustExist: true })

    const targetConns: any[] = []
    try {
      for (const targetDb of targetDbs) {
        const targetPath = this.getFullPath(targetDb.filePath)
        targetConns.push(new Database(targetPath, { readonly: true, fileMustExist: true }))
      }

      this.validateFilesTable(baselineConn, baselineDb.fileName)
      for (let i = 0; i < targetConns.length; i++) {
        this.validateFilesTable(targetConns[i], targetDbs[i].fileName)
      }

      const baselineLabel = baselineDb.displayName!
      const targetLabels = targetDbs.map(t => t.displayName!)

      const globalDimension = this.globalDimensionAnalyzer.compare(
        baselineConn,
        targetConns,
        baselineLabel,
        targetLabels
      )
      const fileDistribution = this.fileDistributionAnalyzer.compare(baselineConn, targetConns)
      const applicationDimension = this.applicationDimensionAnalyzer.compare(baselineConn, targetConns)

      const summary = this.calculateSummary(globalDimension, fileDistribution, applicationDimension)

      return {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        baselineDb,
        targetDbs,
        globalDimension,
        fileDistribution,
        applicationDimension,
        summary,
      }
    } finally {
      baselineConn.close()
      targetConns.forEach(conn => conn.close())
    }
  }

  private async getDatabaseInfo(id: string, label: string): Promise<DatabaseInfo> {
    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id: BigInt(id) },
      include: {
        uploader: {
          select: { email: true, username: true, displayName: true },
        },
      },
    })

    if (!record) {
      throw new NotFoundException(`数据库 ${id} 不存在`)
    }

    return {
      id: record.id.toString(),
      fileName: record.fileName,
      filePath: record.filePath,
      fileSize: record.fileSize.toString(),
      recordCount: record.recordCount.toString(),
      displayName: `${label}(${record.fileName})`,
      label,
    }
  }

  private validateFilesTable(db: any, dbName: string): void {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='files'").all()
    if (tables.length === 0) {
      throw new BadRequestException(`数据库 ${dbName} 不包含files表`)
    }
  }

  private getFullPath(relativePath: string): string {
    return this.uploadService.getFullPath(relativePath)
  }

  private calculateSummary(
    globalDimension: any,
    fileDistribution: any,
    applicationDimension: any
  ): { totalDiffs: number; highSeverityCount: number } {
    const metrics = [
      globalDimension.totalFiles,
      globalDimension.totalSpace,
      globalDimension.uidCount,
      globalDimension.gidCount,
      globalDimension.avgFileSize,
    ]

    let globalDiffs = 0
    for (const m of metrics) {
      if (m.diffValues && m.diffValues.some((d: number) => d !== 0)) {
        globalDiffs++
      } else if (m.diffValue !== 0) {
        globalDiffs++
      }
    }

    let distributionDiffs = 0
    for (const s of fileDistribution.sizeDistribution) {
      if (s.diffCounts && s.diffCounts.some((d: number) => d !== 0)) {
        distributionDiffs++
      } else if (s.diffCount !== 0) {
        distributionDiffs++
      }
    }

    let ownerDiffs = 0
    for (const o of applicationDimension.ownerSpaceComparison) {
      if (o.diffValues && o.diffValues.some((d: number) => d !== 0)) {
        ownerDiffs++
      } else if (o.diffValue !== 0) {
        ownerDiffs++
      }
    }

    const highSeverityCount = metrics.filter((m: any) => {
      if (m.severities) return m.severities.some((s: string) => s === 'high')
      return m.severity === 'high'
    }).length

    return {
      totalDiffs: globalDiffs + distributionDiffs + ownerDiffs,
      highSeverityCount,
    }
  }
}
