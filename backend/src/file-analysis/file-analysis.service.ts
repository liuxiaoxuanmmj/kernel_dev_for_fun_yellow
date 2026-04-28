import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { UploadService } from '../upload/upload.service.js'
import { QueryFileAnalysisDto } from './dto/query-file-analysis.dto.js'
import { TableStructure, ColumnInfo } from './interfaces/sqlite-analysis.interface.js'
import * as fs from 'fs'
import * as crypto from 'crypto'
import Database from 'better-sqlite3'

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
    const fileHash = this.calculateFileHash(file.buffer)
    const existingRecord = await this.prisma.fileAnalysis.findFirst({
      where: { fileHash },
    })

    if (existingRecord) {
      return {
        id: existingRecord.id,
        fileName: existingRecord.fileName,
        message: '该文件已存在分析记录',
      }
    }

    const savedFile = this.uploadService.saveFile(file)
    const filePath = this.uploadService.getFullPath(savedFile.url)

    try {
      const tableStructures = await this.analyzeSqliteFile(filePath)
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

      return {
        id: record.id,
        fileName: record.fileName,
        message: '文件分析完成',
      }
    } catch (error) {
      this.uploadService.deleteFile(savedFile.url)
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

  private calculateFileHash(buffer: Buffer): string {
    return crypto.createHash('md5').update(buffer).digest('hex')
  }

  private async analyzeSqliteFile(filePath: string): Promise<TableStructure[]> {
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
