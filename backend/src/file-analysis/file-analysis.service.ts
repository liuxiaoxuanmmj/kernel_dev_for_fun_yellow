import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { UploadService } from '../upload/upload.service.js'
import { QueryFileAnalysisDto } from './dto/query-file-analysis.dto.js'
import { TableStructure, ColumnInfo } from './interfaces/sqlite-analysis.interface.js'
import { AnalysisResultDto } from './dto/analysis-result.dto.js'
import * as fs from 'fs'
import * as crypto from 'crypto'

let Database: any
try {
  Database = require('better-sqlite3')
} catch (e) {
  console.error('[FileAnalysis] better-sqlite3 模块加载失败，请确保已正确安装:', e)
  Database = null
}

@Injectable()
export class FileAnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async uploadAndAnalyze(
    file: Express.Multer.File,
    userEmail: string,
  ): Promise<{ id: bigint; fileName: string; message: string }> {
    console.log(`[FileAnalysis] 开始处理上传文件: ${file.originalname}, 大小: ${file.size} bytes`)
    
    if (!file.buffer) {
      throw new BadRequestException('文件数据为空，请检查上传配置')
    }

    const fileHash = this.calculateFileHash(file.buffer)
    const existingRecord = await this.prisma.fileAnalysis.findFirst({
      where: { fileHash },
    })

    if (existingRecord) {
      console.log(`[FileAnalysis] 文件已存在: ${file.originalname}, 记录ID: ${existingRecord.id}`)
      return {
        id: existingRecord.id,
        fileName: existingRecord.fileName,
        message: '该文件已存在分析记录',
      }
    }

    let savedFile: any
    try {
      savedFile = this.uploadService.saveFile(file)
      console.log(`[FileAnalysis] 文件保存成功: ${savedFile.url}`)
    } catch (error) {
      console.error(`[FileAnalysis] 文件保存失败:`, error)
      throw new BadRequestException(`文件保存失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }

    const filePath = this.uploadService.getFullPath(savedFile.url)

    try {
      console.log(`[FileAnalysis] 开始分析SQLite文件: ${filePath}`)
      const tableStructures = await this.analyzeSqliteFile(filePath)
      console.log(`[FileAnalysis] 分析完成，共 ${tableStructures.length} 个表`)
      
      let totalRecords = 0
      for (const table of tableStructures) {
        totalRecords += table.rowCount
      }

      const record = await this.prisma.fileAnalysis.create({
        data: {
          fileName: savedFile.originalName,
          filePath: savedFile.url,
          fileSize: BigInt(savedFile.size),
          fileHash,
          tables: tableStructures as any,
          tableCount: tableStructures.length,
          recordCount: BigInt(totalRecords),
          uploadedBy: userEmail,
          analyzedAt: new Date(),
        },
      })

      console.log(`[FileAnalysis] 数据库记录创建成功，ID: ${record.id}`)
      return {
        id: record.id,
        fileName: record.fileName,
        message: '文件分析完成',
      }
    } catch (error) {
      console.error(`[FileAnalysis] 文件分析失败:`, error)
      if (savedFile) {
        this.uploadService.deleteFile(savedFile.url)
      }
      throw new BadRequestException(`文件分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async findAll(query: QueryFileAnalysisDto) {
    const { page = 1, pageSize = 10, fileName, uploadedBy, startDate, endDate } = query
    const skip = (page - 1) * pageSize

    const where: any = {}
    if (fileName) {
      where.fileName = { contains: fileName, mode: 'insensitive' }
    }
    if (uploadedBy) {
      where.uploadedBy = uploadedBy
    }
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) {
        where.createdAt.gte = new Date(startDate)
      }
      if (endDate) {
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)
        where.createdAt.lte = end
      }
    }

    const [total, records] = await Promise.all([
      this.prisma.fileAnalysis.count({ where }),
      this.prisma.fileAnalysis.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          uploader: {
            select: {
              email: true,
              username: true,
              displayName: true,
            },
          },
        },
      }),
    ])

    return {
      total,
      page,
      pageSize,
      records: records.map((r) => ({
        ...r,
        fileSize: r.fileSize.toString(),
        recordCount: r.recordCount.toString(),
      })),
    }
  }

  async findOne(id: bigint) {
    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id },
      include: {
        uploader: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    })

    if (!record) {
      throw new NotFoundException('文件分析记录不存在')
    }

    return {
      ...record,
      fileSize: record.fileSize.toString(),
      recordCount: record.recordCount.toString(),
    }
  }

  async getTableData(id: bigint, tableName: string, page: number = 1, pageSize: number = 50) {
    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id },
    })

    if (!record) {
      throw new NotFoundException('文件分析记录不存在')
    }

    const filePath = this.uploadService.getFullPath(record.filePath)
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('文件不存在')
    }

    try {
      const db = new Database(filePath, { readonly: true })
      
      const countRow = db.prepare(`SELECT COUNT(*) as count FROM "${tableName}"`).get() as { count: number }
      const total = countRow?.count || 0

      const offset = (page - 1) * pageSize
      const rows = db.prepare(`SELECT * FROM "${tableName}" LIMIT ? OFFSET ?`).all(pageSize, offset) as Record<string, unknown>[]

      const columns: string[] = []
      if (rows.length > 0) {
        columns.push(...Object.keys(rows[0]))
      }

      db.close()

      return {
        tableName,
        columns,
        rows,
        total,
        page,
        pageSize,
      }
    } catch (error) {
      throw new BadRequestException(`读取表数据失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async analyzeDatabase(id: bigint): Promise<AnalysisResultDto> {
    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id },
    })

    if (!record) {
      throw new NotFoundException('文件分析记录不存在')
    }

    const filePath = this.uploadService.getFullPath(record.filePath)
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('文件不存在')
    }

    try {
      const db = new Database(filePath, { readonly: true })

      const result: AnalysisResultDto = {
        overview: this.getOverview(db),
        fileTypeDistribution: this.getFileTypeDistribution(db),
        extensionDistribution: this.getExtensionDistribution(db),
        categoryDistribution: this.getCategoryDistribution(db),
        sizeDistribution: this.getSizeDistribution(db),
        depthDistribution: this.getDepthDistribution(db),
        diskAnalysis: this.getDiskAnalysis(db),
        largeFiles: this.getLargeFiles(db),
        fragmentationDistribution: this.getFragmentationDistribution(db),
      }

      db.close()
      return result
    } catch (error) {
      throw new BadRequestException(`数据库分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async remove(id: bigint) {
    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id },
    })

    if (!record) {
      throw new NotFoundException('文件分析记录不存在')
    }

    console.log(`[FileAnalysis] 删除文件分析记录: ID=${id}, 文件名=${record.fileName}`)

    try {
      this.uploadService.deleteFile(record.filePath)
      console.log(`[FileAnalysis] 源文件删除成功: ${record.filePath}`)
    } catch (error) {
      console.error(`[FileAnalysis] 源文件删除失败: ${record.filePath}`, error)
    }

    await this.prisma.fileAnalysis.delete({
      where: { id },
    })

    console.log(`[FileAnalysis] 数据库记录删除成功: ID=${id}`)
    return { message: '删除成功' }
  }

  private getOverview(db: any) {
    const row = db.prepare(`
      SELECT 
        COUNT(*) as totalFiles,
        COALESCE(SUM(file_size), 0) as totalSize,
        COALESCE(SUM(disk_usage), 0) as totalDiskUsage,
        COALESCE(AVG(file_size), 0) as avgFileSize,
        COALESCE(MAX(file_size), 0) as maxFileSize,
        COALESCE(MIN(file_size), 0) as minFileSize
      FROM files
    `).get() as any

    const fragmentationRate = row.totalSize > 0 
      ? ((row.totalDiskUsage - row.totalSize) / row.totalSize) * 100 
      : 0

    return {
      totalFiles: row.totalFiles || 0,
      totalSize: Number(row.totalSize) || 0,
      totalDiskUsage: Number(row.totalDiskUsage) || 0,
      avgFileSize: Number(row.avgFileSize) || 0,
      maxFileSize: Number(row.maxFileSize) || 0,
      minFileSize: Number(row.minFileSize) || 0,
      fragmentationRate: Math.round(fragmentationRate * 100) / 100,
    }
  }

  private getFileTypeDistribution(db: any) {
    const rows = db.prepare(`
      SELECT file_type as name, COUNT(*) as count 
      FROM files 
      GROUP BY file_type 
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({ name: r.name || 'unknown', count: r.count }))
  }

  private getExtensionDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CASE WHEN file_extension = '' OR file_extension IS NULL THEN '(无扩展名)' ELSE file_extension END as name, 
        COUNT(*) as count 
      FROM files 
      GROUP BY file_extension
      ORDER BY count DESC 
      LIMIT 15
    `).all() as any[]
    return rows.map(r => ({ name: r.name, count: r.count }))
  }

  private getCategoryDistribution(db: any) {
    const rows = db.prepare(`
      SELECT file_category as name, COUNT(*) as count 
      FROM files 
      GROUP BY file_category 
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({ name: r.name || 'unknown', count: r.count }))
  }

  private getSizeDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CASE 
          WHEN file_size = 0 THEN '空文件'
          WHEN file_size < 1024 THEN '< 1KB'
          WHEN file_size < 1024 * 1024 THEN '1KB - 1MB'
          WHEN file_size < 100 * 1024 * 1024 THEN '1MB - 100MB'
          WHEN file_size < 1024 * 1024 * 1024 THEN '100MB - 1GB'
          ELSE '> 1GB'
        END as name,
        COUNT(*) as count
      FROM files
      GROUP BY name
      ORDER BY 
        CASE name
          WHEN '空文件' THEN 1
          WHEN '< 1KB' THEN 2
          WHEN '1KB - 1MB' THEN 3
          WHEN '1MB - 100MB' THEN 4
          WHEN '100MB - 1GB' THEN 5
          ELSE 6
        END
    `).all() as any[]
    return rows.map(r => ({ name: r.name, count: r.count }))
  }

  private getDepthDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CAST(LENGTH(file_path) - LENGTH(REPLACE(file_path, '/', '')) AS TEXT) as name,
        COUNT(*) as count
      FROM files
      GROUP BY name
      ORDER BY CAST(name AS INTEGER)
      LIMIT 15
    `).all() as any[]
    return rows.map(r => ({ name: `深度 ${r.name}`, count: r.count }))
  }

  private getDiskAnalysis(db: any) {
    const row = db.prepare(`
      SELECT 
        COALESCE(SUM(file_size), 0) as actualSize,
        COALESCE(SUM(disk_usage), 0) as diskUsage
      FROM files
    `).get() as any

    return {
      actualSize: Number(row.actualSize) || 0,
      diskUsage: Number(row.diskUsage) || 0,
      wastedSpace: Number(row.diskUsage - row.actualSize) || 0,
    }
  }

  private getLargeFiles(db: any) {
    const rows = db.prepare(`
      SELECT filename, file_size as fileSize, file_path as filePath
      FROM files
      ORDER BY file_size DESC
      LIMIT 10
    `).all() as any[]
    return rows.map(r => ({
      filename: r.filename,
      fileSize: Number(r.fileSize) || 0,
      filePath: r.filePath,
    }))
  }

  private getFragmentationDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CASE 
          WHEN fragmentation_score = 0 THEN '无碎片'
          WHEN fragmentation_score < 0.3 THEN '低碎片'
          WHEN fragmentation_score < 0.6 THEN '中碎片'
          ELSE '高碎片'
        END as name,
        COUNT(*) as count
      FROM files
      GROUP BY name
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({ name: r.name, count: r.count }))
  }

  private calculateFileHash(buffer: Buffer): string {
    return crypto.createHash('md5').update(buffer).digest('hex')
  }

  private async analyzeSqliteFile(filePath: string): Promise<TableStructure[]> {
    if (!Database) {
      throw new Error('better-sqlite3 模块未安装，请运行: npm install better-sqlite3')
    }

    if (!fs.existsSync(filePath)) {
      throw new Error('文件不存在')
    }

    const db = new Database(filePath, { readonly: true })

    try {
      const tables = db.prepare("SELECT name, type, sql FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%'").all() as { name: string; type: string; sql?: string }[]

      const tableStructures: TableStructure[] = []

      for (const table of tables) {
        const columns = db.prepare(`PRAGMA table_info("${table.name}")`).all() as ColumnInfo[]

        let rowCount = 0
        try {
          const countResult = db.prepare(`SELECT COUNT(*) as count FROM "${table.name}"`).get() as { count: number }
          rowCount = countResult?.count || 0
        } catch {
          rowCount = 0
        }

        tableStructures.push({
          name: table.name,
          type: table.type,
          columns,
          rowCount,
          sql: table.sql,
        })
      }

      return tableStructures
    } finally {
      db.close()
    }
  }
}
