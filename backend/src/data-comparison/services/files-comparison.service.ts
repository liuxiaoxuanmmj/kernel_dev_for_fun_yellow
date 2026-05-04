import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service.js'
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

  constructor(private readonly prisma: PrismaService) {}

  async compare(config: FilesComparisonConfig): Promise<FilesComparisonResult> {
    const { baselineDbId, targetDbIds } = config

    if (!baselineDbId) {
      throw new BadRequestException('请选择基准数据库')
    }

    if (!targetDbIds || targetDbIds.length < 1 || targetDbIds.length > 2) {
      throw new BadRequestException('目标数据库数量必须为1-2个')
    }

    const baselineDb = await this.getDatabaseInfo(baselineDbId)
    const targetDbs: DatabaseInfo[] = []
    for (const targetId of targetDbIds) {
      targetDbs.push(await this.getDatabaseInfo(targetId))
    }

    const baselinePath = this.getFullPath(baselineDb.filePath)
    const baselineConn = new Database(baselinePath, { readonly: true, fileMustExist: true })

    const targetConn = new Database(
      this.getFullPath(targetDbs[0].filePath),
      { readonly: true, fileMustExist: true }
    )

    try {
      this.validateFilesTable(baselineConn, baselineDb.fileName)
      this.validateFilesTable(targetConn, targetDbs[0].fileName)

      const globalDimension = this.globalDimensionAnalyzer.compare(baselineConn, targetConn)
      const fileDistribution = this.fileDistributionAnalyzer.compare(baselineConn, targetConn)
      const applicationDimension = this.applicationDimensionAnalyzer.compare(baselineConn, targetConn)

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
      targetConn.close()
    }
  }

  private async getDatabaseInfo(id: string): Promise<DatabaseInfo> {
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
    }
  }

  private validateFilesTable(db: any, dbName: string): void {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='files'").all()
    if (tables.length === 0) {
      throw new BadRequestException(`数据库 ${dbName} 不包含files表`)
    }
  }

  private getFullPath(relativePath: string): string {
    const uploadDir = '/home/gxn/kernel_dev_for_fun/backend/uploads'
    return `${uploadDir}/${relativePath.replace('/uploads/', '')}`
  }

  private calculateSummary(
    globalDimension: any,
    fileDistribution: any,
    applicationDimension: any
  ): { totalDiffs: number; highSeverityCount: number } {
    const globalDiffs = [
      globalDimension.totalFiles,
      globalDimension.totalSpace,
      globalDimension.uidCount,
      globalDimension.gidCount,
      globalDimension.avgFileSize,
    ].filter((m: any) => m.diffValue !== 0).length

    const distributionDiffs = fileDistribution.sizeDistribution.filter(
      (s: any) => s.diffCount !== 0
    ).length

    const ownerDiffs = applicationDimension.ownerSpaceComparison.filter(
      (o: any) => o.diffValue !== 0
    ).length

    const highSeverityCount = [
      globalDimension.totalFiles,
      globalDimension.totalSpace,
      globalDimension.uidCount,
      globalDimension.gidCount,
      globalDimension.avgFileSize,
    ].filter((m: any) => m.severity === 'high').length

    return {
      totalDiffs: globalDiffs + distributionDiffs + ownerDiffs,
      highSeverityCount,
    }
  }
}
