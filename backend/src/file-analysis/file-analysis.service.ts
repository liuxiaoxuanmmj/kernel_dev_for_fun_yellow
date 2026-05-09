import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { UploadService } from '../upload/upload.service.js'
import { QueryFileAnalysisDto } from './dto/query-file-analysis.dto.js'
import { TableStructure, ColumnInfo } from './interfaces/sqlite-analysis.interface.js'
import { AnalysisResultDto } from './dto/analysis-result.dto.js'
import { AnalysisTaskService } from './analysis-task.service.js'
import * as fs from 'fs'
import * as crypto from 'crypto'
import ExcelJS from 'exceljs'
import type { Response } from 'express'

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
    private readonly taskService: AnalysisTaskService,
  ) {}

  async uploadAndAnalyze(
    file: Express.Multer.File,
    userEmail: string,
    description?: string,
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
          description: description || null,
          tables: tableStructures as any,
          tableCount: tableStructures.length,
          recordCount: BigInt(totalRecords),
          uploader: {
            connectOrCreate: {
              where: { email: userEmail },
              create: {
                email: userEmail,
                id: userEmail.split('@')[0] || userEmail,
                username: userEmail.split('@')[0] || userEmail,
              },
            },
          },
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

  async exportTableToExcel(id: bigint, tableName: string, res: Response) {
    console.log(`[FileAnalysis] 开始导出表数据: ID=${id}, 表名=${tableName}`)
    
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

    let db: any
    try {
      db = new Database(filePath, { readonly: true })
      
      const countRow = db.prepare(`SELECT COUNT(*) as count FROM "${tableName}"`).get() as { count: number }
      const total = countRow?.count || 0
      
      console.log(`[FileAnalysis] 表 ${tableName} 共有 ${total} 条记录`)
      
      const fileName = `${record.fileName}_${tableName}_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.xlsx`
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`)
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition')
      
      const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res })
      const worksheet = workbook.addWorksheet(tableName.slice(0, 31))
      
      const columns = db.prepare(`PRAGMA table_info("${tableName}")`).all() as any[]
      worksheet.columns = columns.map(col => ({ header: col.name, key: col.name, width: 20 }))
      
      const stmt = db.prepare(`SELECT * FROM "${tableName}"`)
      let rowCount = 0
      
      for (const row of stmt.iterate() as Iterable<Record<string, unknown>>) {
        const rowData: Record<string, unknown> = {}
        columns.forEach(col => {
          const value = row[col.name]
          if (value === null) {
            rowData[col.name] = 'NULL'
          } else if (value === undefined) {
            rowData[col.name] = '-'
          } else if (typeof value === 'object') {
            rowData[col.name] = JSON.stringify(value)
          } else {
            rowData[col.name] = value
          }
        })
        worksheet.addRow(rowData).commit()
        rowCount++
        
        if (rowCount % 10000 === 0) {
          console.log(`[FileAnalysis] 已处理 ${rowCount}/${total} 行`)
        }
      }
      
      await workbook.commit()
      db.close()
      
      console.log(`[FileAnalysis] 导出完成: 共 ${rowCount} 行`)
    } catch (error) {
      console.error(`[FileAnalysis] 导出失败:`, error)
      if (db) {
        try {
          db.close()
        } catch (e) {
          console.error('[FileAnalysis] 关闭数据库失败:', e)
        }
      }
      throw new BadRequestException(`导出失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async analyzeDatabase(id: bigint, onProgress?: (progress: number) => void): Promise<AnalysisResultDto> {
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

      onProgress?.(10)
      const overview = this.getOverview(db)
      
      onProgress?.(18)
      const fileTypeDistribution = this.getFileTypeDistribution(db)
      
      onProgress?.(26)
      const extensionDistribution = this.getExtensionDistribution(db)
      
      onProgress?.(34)
      const categoryDistribution = this.getCategoryDistribution(db)
      
      onProgress?.(42)
      const sizeDistribution = this.getSizeDistribution(db)
      
      onProgress?.(50)
      const depthDistribution = this.getDepthDistribution(db)
      
      onProgress?.(58)
      const diskAnalysis = this.getDiskAnalysis(db)
      
      onProgress?.(66)
      const largeFiles = this.getLargeFiles(db)
      
      onProgress?.(74)
      const fragmentationDistribution = this.getFragmentationDistribution(db)
      
      onProgress?.(82)
      const quantityDimension = this.getQuantityDimensionAnalysis(db)
      
      onProgress?.(90)
      const spaceDimension = this.getSpaceDimensionAnalysis(db)
      
      onProgress?.(95)
      const fragmentationDimension = this.getFragmentationDimensionAnalysis(db)

      const result: AnalysisResultDto = {
        overview,
        fileTypeDistribution,
        extensionDistribution,
        categoryDistribution,
        sizeDistribution,
        depthDistribution,
        diskAnalysis,
        largeFiles,
        fragmentationDistribution,
        quantityDimension,
        spaceDimension,
        fragmentationDimension,
      }

      db.close()
      onProgress?.(100)
      return result
    } catch (error) {
      throw new BadRequestException(`数据库分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  startAnalyzeDatabase(id: bigint): string {
    const taskId = this.taskService.createTask('database')
    
    setImmediate(async () => {
      try {
        this.taskService.updateTask(taskId, { status: 'processing', progress: 5 })
        const result = await this.analyzeDatabase(id, (progress: number) => {
          this.taskService.updateTask(taskId, { progress })
        })
        this.taskService.updateTask(taskId, { 
          status: 'completed', 
          progress: 100, 
          result 
        })
      } catch (error) {
        this.taskService.updateTask(taskId, { 
          status: 'failed', 
          error: error instanceof Error ? error.message : '未知错误' 
        })
      }
    })

    return taskId
  }

  startAnalyzeFileContent(id: bigint): string {
    const taskId = this.taskService.createTask('file-content')
    
    setImmediate(async () => {
      try {
        this.taskService.updateTask(taskId, { status: 'processing', progress: 5 })
        const result = await this.analyzeFileContent(id, (progress: number) => {
          this.taskService.updateTask(taskId, { progress })
        })
        this.taskService.updateTask(taskId, { 
          status: 'completed', 
          progress: 100, 
          result 
        })
      } catch (error) {
        this.taskService.updateTask(taskId, { 
          status: 'failed', 
          error: error instanceof Error ? error.message : '未知错误' 
        })
      }
    })

    return taskId
  }

  startAnalyzeByKeywords(id: bigint, keywords: string[], searchField?: string): string {
    const taskId = this.taskService.createTask('keywords')
    
    setImmediate(async () => {
      try {
        this.taskService.updateTask(taskId, { status: 'processing', progress: 10 })
        const result = await this.analyzeByKeywords(id, keywords, searchField)
        this.taskService.updateTask(taskId, { 
          status: 'completed', 
          progress: 100, 
          result 
        })
      } catch (error) {
        this.taskService.updateTask(taskId, { 
          status: 'failed', 
          error: error instanceof Error ? error.message : '未知错误' 
        })
      }
    })

    return taskId
  }

  getTaskStatus(taskId: string) {
    return this.taskService.getTask(taskId)
  }

  async analyzeByOwner(id: bigint) {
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

      const columns = db.prepare(`PRAGMA table_info(files)`).all() as any[]
      const hasOwnerColumn = columns.some(col => col.name === 'owner')

      if (!hasOwnerColumn) {
        db.close()
        return {
          totalOwners: 0,
          totalFiles: 0,
          totalDiskUsage: 0,
          ownerCountDistribution: [],
          ownerCapacityDistribution: [],
        }
      }

      const totalCountRow = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(disk_usage), 0) as totalDiskUsage
        FROM files
        WHERE owner IS NOT NULL AND owner != ''
      `).get() as any

      const totalCount = totalCountRow.count || 0
      const totalDiskUsage = Number(totalCountRow.totalDiskUsage) || 0

      const ownerCountRows = db.prepare(`
        SELECT owner, COUNT(*) as count, COALESCE(SUM(disk_usage), 0) as diskUsage
        FROM files
        WHERE owner IS NOT NULL AND owner != ''
        GROUP BY owner
        ORDER BY count DESC
      `).all() as any[]

      const ownerCountDistribution = ownerCountRows.map(r => ({
        owner: r.owner,
        count: r.count,
        diskUsage: Number(r.diskUsage),
        percentage: totalCount > 0 ? Math.round((r.count / totalCount) * 100 * 100) / 100 : 0,
      }))

      const ownerCapacityRows = db.prepare(`
        SELECT owner, COUNT(*) as count, COALESCE(SUM(disk_usage), 0) as diskUsage
        FROM files
        WHERE owner IS NOT NULL AND owner != ''
        GROUP BY owner
        ORDER BY diskUsage DESC
      `).all() as any[]

      const ownerCapacityDistribution = ownerCapacityRows.map(r => ({
        owner: r.owner,
        count: r.count,
        diskUsage: Number(r.diskUsage),
        percentage: totalDiskUsage > 0 ? Math.round((Number(r.diskUsage) / totalDiskUsage) * 100 * 100) / 100 : 0,
      }))

      db.close()

      return {
        totalOwners: ownerCountRows.length,
        totalFiles: totalCount,
        totalDiskUsage,
        ownerCountDistribution,
        ownerCapacityDistribution,
      }
    } catch (error) {
      throw new BadRequestException(`Owner分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async getOwnerFiles(id: bigint, owner: string, page: number = 1, pageSize: number = 20) {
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

      const countRow = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(disk_usage), 0) as totalDiskUsage
        FROM files
        WHERE owner = ?
      `).get(owner) as { count: number; totalDiskUsage: number }

      const total = countRow?.count || 0
      const totalDiskUsage = Number(countRow?.totalDiskUsage) || 0

      const offset = (page - 1) * pageSize
      const rows = db.prepare(`
        SELECT 
          filename,
          file_path as filePath,
          file_size as fileSize,
          disk_usage as diskUsage,
          file_type as fileType,
          owner,
          file_category_enum as fileCategoryEnum,
          uid,
          gid,
          mode,
          atime,
          mtime
        FROM files
        WHERE owner = ?
        ORDER BY disk_usage DESC
        LIMIT ? OFFSET ?
      `).all(owner, pageSize, offset) as any[]

      db.close()

      return {
        owner,
        total,
        totalDiskUsage,
        page,
        pageSize,
        files: rows.map(r => ({
          filename: r.filename,
          filePath: r.filePath,
          fileSize: Number(r.fileSize),
          diskUsage: Number(r.diskUsage),
          fileType: r.fileType,
          owner: r.owner,
          fileCategoryEnum: r.fileCategoryEnum,
          uid: r.uid,
          gid: r.gid,
          mode: r.mode,
          atime: r.atime,
          mtime: r.mtime,
        })),
      }
    } catch (error) {
      throw new BadRequestException(`获取Owner文件列表失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async analyzeByKeywords(id: bigint, keywords: string[], searchField: string = 'file_path') {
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

    if (!keywords || keywords.length === 0) {
      throw new BadRequestException('请提供至少一个关键词')
    }

    const validFields = ['filename', 'file_path', 'file_type', 'file_extension', 'owner', 'vendor', 'uid']
    const field = validFields.includes(searchField) ? searchField : 'file_path'

    try {
      const db = new Database(filePath, { readonly: true })

      let whereClause: string
      let queryParams: any[]
      
      if (field === 'uid') {
        whereClause = keywords.map(() => 'uid = ?').join(' OR ')
        queryParams = keywords.map(k => parseInt(k, 10)).filter(k => !isNaN(k))
        if (queryParams.length === 0) {
          throw new BadRequestException('UID字段需要输入数字')
        }
      } else {
        whereClause = keywords.map(() => `${field} LIKE ?`).join(' OR ')
        queryParams = keywords.map(k => `%${k}%`)
      }

      const matchedFilesRow = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE ${whereClause}
      `).get(...queryParams) as any

      const uidCountRows = db.prepare(`
        SELECT uid, COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE ${whereClause} AND uid IS NOT NULL
        GROUP BY uid
        ORDER BY count DESC
        LIMIT 20
      `).all(...queryParams) as any[]

      const totalCount = matchedFilesRow.count || 0
      const totalSize = Number(matchedFilesRow.size) || 0

      const uidCountDistribution = uidCountRows.map(r => ({
        uid: Number(r.uid),
        count: r.count,
        size: Number(r.size),
        percentage: totalCount > 0 ? Math.round((r.count / totalCount) * 100 * 100) / 100 : 0,
      }))

      const uidCapacityRows = db.prepare(`
        SELECT uid, COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE ${whereClause} AND uid IS NOT NULL
        GROUP BY uid
        ORDER BY size DESC
        LIMIT 20
      `).all(...queryParams) as any[]

      const uidCapacityDistribution = uidCapacityRows.map(r => ({
        uid: Number(r.uid),
        count: r.count,
        size: Number(r.size),
        percentage: totalSize > 0 ? Math.round((Number(r.size) / totalSize) * 100 * 100) / 100 : 0,
      }))

      const gidCountRows = db.prepare(`
        SELECT gid, COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE ${whereClause} AND gid IS NOT NULL
        GROUP BY gid
        ORDER BY count DESC
        LIMIT 20
      `).all(...queryParams) as any[]

      const gidCountDistribution = gidCountRows.map(r => ({
        gid: Number(r.gid),
        count: r.count,
        size: Number(r.size),
        percentage: totalCount > 0 ? Math.round((r.count / totalCount) * 100 * 100) / 100 : 0,
      }))

      const gidCapacityRows = db.prepare(`
        SELECT gid, COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE ${whereClause} AND gid IS NOT NULL
        GROUP BY gid
        ORDER BY size DESC
        LIMIT 20
      `).all(...queryParams) as any[]

      const gidCapacityDistribution = gidCapacityRows.map(r => ({
        gid: Number(r.gid),
        count: r.count,
        size: Number(r.size),
        percentage: totalSize > 0 ? Math.round((Number(r.size) / totalSize) * 100 * 100) / 100 : 0,
      }))

      const matchedFilesList = db.prepare(`
        SELECT 
          filename,
          file_path as filePath,
          file_size as fileSize,
          disk_usage as diskUsage,
          uid,
          gid,
          file_type,
          file_extension
        FROM files
        WHERE ${whereClause}
        ORDER BY disk_usage DESC
      `).all(...queryParams) as any[]

      db.close()

      return {
        matchedFiles: totalCount,
        matchedSize: totalSize,
        uidCountDistribution,
        uidCapacityDistribution,
        gidCountDistribution,
        gidCapacityDistribution,
        matchedFilesList: matchedFilesList.map(f => ({
          filename: f.filename,
          filePath: f.filePath,
          fileSize: Number(f.fileSize) || 0,
          diskUsage: Number(f.diskUsage) || 0,
          uid: f.uid ? Number(f.uid) : undefined,
          gid: f.gid ? Number(f.gid) : undefined,
          file_type: f.file_type || '',
          file_extension: f.file_extension || '',
        })),
      }
    } catch (error) {
      throw new BadRequestException(`关键词分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async analyzeFileContent(id: bigint, onProgress?: (progress: number) => void) {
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

      const columns = db.prepare(`PRAGMA table_info(files)`).all() as any[]
      const hasOwnerColumn = columns.some(col => col.name === 'owner')
      const hasVendorColumn = columns.some(col => col.name === 'vendor')

      const TWO_MB = 2 * 1024 * 1024

      onProgress?.(10)

      const hashGroupsRaw = db.prepare(`
        SELECT 
          file_hash,
          COUNT(*) as count,
          file_size,
          SUM(disk_usage) as total_disk_usage
        FROM files
        WHERE file_hash IS NOT NULL AND file_hash != '' AND file_type = 'regular'
        GROUP BY file_hash
        HAVING COUNT(*) > 10 OR (COUNT(*) > 2 AND file_size > ?)
        ORDER BY COUNT(*) DESC
      `).all(TWO_MB) as any[]

      onProgress?.(20)

      if (hashGroupsRaw.length === 0) {
        db.close()
        return {
          totalGroups: 0,
          totalDuplicateFiles: 0,
          wastedSpace: 0,
          hashGroups: [],
        }
      }

      const targetHashes = hashGroupsRaw.map(g => g.file_hash)
      const placeholders = targetHashes.map(() => '?').join(',')
      
      let selectColumns = `
        file_hash,
        filename,
        file_path as filePath,
        file_size as fileSize,
        disk_usage as diskUsage,
        uid,
        gid,
        file_type,
        file_extension
      `
      if (hasOwnerColumn) {
        selectColumns += ',\n          owner'
      }
      if (hasVendorColumn) {
        selectColumns += ',\n          vendor'
      }

      const allFiles = db.prepare(`
        SELECT 
          ${selectColumns}
        FROM files
        WHERE file_hash IN (${placeholders}) AND file_type = 'regular'
        ORDER BY file_hash, file_path
      `).all(...targetHashes) as any[]

      onProgress?.(60)

      const filesByHash: Record<string, any[]> = {}
      for (const file of allFiles) {
        if (!filesByHash[file.file_hash]) {
          filesByHash[file.file_hash] = []
        }
        filesByHash[file.file_hash].push({
          filename: file.filename,
          filePath: file.filePath,
          fileSize: Number(file.fileSize) || 0,
          diskUsage: Number(file.diskUsage) || 0,
          uid: file.uid ? Number(file.uid) : undefined,
          gid: file.gid ? Number(file.gid) : undefined,
          file_type: file.file_type || '',
          file_extension: file.file_extension || '',
          owner: hasOwnerColumn ? (file.owner || undefined) : undefined,
          vendor: hasVendorColumn ? (file.vendor || undefined) : undefined,
        })
      }

      onProgress?.(80)

      const hashGroups: any[] = []
      let totalDuplicateFiles = 0
      let wastedSpace = 0

      for (const group of hashGroupsRaw) {
        const mappedFiles = filesByHash[group.file_hash] || []
        
        if (mappedFiles.length === 0) continue

        const meetsCondition1 = group.count > 10
        const meetsCondition2 = group.count > 2 && group.file_size > TWO_MB

        hashGroups.push({
          fileHash: group.file_hash,
          count: group.count,
          fileSize: Number(group.file_size) || 0,
          diskUsage: Number(group.total_disk_usage) || 0,
          meetsCondition1,
          meetsCondition2,
          representativeFile: mappedFiles[0],
          files: mappedFiles,
        })

        totalDuplicateFiles += group.count
        const totalDiskUsage = Number(group.total_disk_usage) || 0
        const singleFileDiskUsage = Number(mappedFiles[0].diskUsage) || 0
        wastedSpace += totalDiskUsage - singleFileDiskUsage
      }

      db.close()

      onProgress?.(100)

      return {
        totalGroups: hashGroups.length,
        totalDuplicateFiles,
        wastedSpace,
        hashGroups,
      }
    } catch (error) {
      throw new BadRequestException(`文件内容分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  async exportFileContentAnalysis(id: bigint, res: Response) {
    const analysisResult = await this.analyzeFileContent(id)

    const record = await this.prisma.fileAnalysis.findUnique({
      where: { id },
    })

    if (!record) {
      throw new NotFoundException('文件分析记录不存在')
    }

    const fileName = `${record.fileName}_文件内容分析_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.xlsx`

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`)
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition')

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res })
    const worksheet = workbook.addWorksheet('文件内容分析')

    worksheet.columns = [
      { header: '文件哈希', key: 'fileHash', width: 40 },
      { header: '重复次数', key: 'count', width: 12 },
      { header: '文件大小', key: 'fileSize', width: 15 },
      { header: '磁盘占用', key: 'diskUsage', width: 15 },
      { header: '满足条件1', key: 'meetsCondition1', width: 12 },
      { header: '满足条件2', key: 'meetsCondition2', width: 12 },
      { header: '文件名', key: 'filename', width: 30 },
      { header: '文件路径', key: 'filePath', width: 60 },
      { header: 'UID', key: 'uid', width: 10 },
      { header: 'GID', key: 'gid', width: 10 },
      { header: 'Owner', key: 'owner', width: 15 },
      { header: 'Vendor', key: 'vendor', width: 15 },
      { header: '文件类型', key: 'file_type', width: 12 },
      { header: '扩展名', key: 'file_extension', width: 12 },
    ]

    const formatSize = (bytes: number) => {
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
      if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
    }

    for (const group of analysisResult.hashGroups) {
      for (const file of group.files) {
        worksheet.addRow({
          fileHash: group.fileHash,
          count: group.count,
          fileSize: formatSize(group.fileSize),
          diskUsage: formatSize(file.diskUsage),
          meetsCondition1: group.meetsCondition1 ? '是' : '否',
          meetsCondition2: group.meetsCondition2 ? '是' : '否',
          filename: file.filename,
          filePath: file.filePath,
          uid: file.uid || '-',
          gid: file.gid || '-',
          owner: file.owner || '-',
          vendor: file.vendor || '-',
          file_type: file.file_type,
          file_extension: file.file_extension,
        }).commit()
      }
    }

    await workbook.commit()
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
    return crypto.createHash('md5').update(new Uint8Array(buffer)).digest('hex')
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

  private getQuantityDimensionAnalysis(db: any) {
    return {
      fileTypeCount: this.getFileTypeCountDistribution(db),
      extensionCount: this.getExtensionCountDistribution(db),
      categoryCount: this.getCategoryCountDistribution(db),
      depthCount: this.getDepthCountDistribution(db),
      sizeCount: this.getSizeCountDistribution(db),
    }
  }

  private getFileTypeCountDistribution(db: any) {
    const rows = db.prepare(`
      SELECT file_type as name, COUNT(*) as count 
      FROM files 
      GROUP BY file_type 
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({ name: r.name || 'unknown', count: r.count }))
  }

  private getExtensionCountDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CASE WHEN file_extension = '' OR file_extension IS NULL THEN '(无扩展名)' ELSE file_extension END as name, 
        COUNT(*) as count,
        COALESCE(SUM(disk_usage), 0) as size
      FROM files 
      GROUP BY file_extension
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({
      name: r.name,
      count: r.count || 0,
      size: Number(r.size) || 0,
    }))
  }

  private getCategoryCountDistribution(db: any) {
    const rows = db.prepare(`
      SELECT file_category as name, COUNT(*) as count 
      FROM files 
      GROUP BY file_category 
      ORDER BY count DESC
    `).all() as any[]
    return rows.map(r => ({ name: r.name || 'unknown', count: r.count }))
  }

  private getDepthCountDistribution(db: any) {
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

  private getSizeCountDistribution(db: any) {
    const sizeRanges = [
      { name: '空文件', min: 0, max: 1 },
      { name: '< 1KB', min: 1, max: 1024 },
      { name: '1KB-10KB', min: 1024, max: 10240 },
      { name: '10KB-100KB', min: 10240, max: 102400 },
      { name: '100KB-1MB', min: 102400, max: 1048576 },
      { name: '1MB-10MB', min: 1048576, max: 10485760 },
      { name: '10MB-100MB', min: 10485760, max: 104857600 },
      { name: '100MB-1GB', min: 104857600, max: 1073741824 },
      { name: '> 1GB', min: 1073741824, max: Number.MAX_SAFE_INTEGER },
    ]

    const results = sizeRanges.map(range => {
      const row = db.prepare(`
        SELECT COUNT(*) as count
        FROM files
        WHERE file_size >= ? AND file_size < ?
      `).get(range.min, range.max) as any
      
      return {
        name: range.name,
        count: row.count || 0,
      }
    })

    return results.filter(r => r.count > 0)
  }

  private getSpaceDimensionAnalysis(db: any) {
    return {
      sizeRangeCount: this.getSizeRangeCountDistribution(db),
      sizeRangeCapacity: this.getSizeRangeCapacityDistribution(db),
      categoryCapacity: this.getCategoryCapacityDistribution(db),
      extensionCapacity: this.getExtensionCapacityDistribution(db),
      largeFilesTop20: this.getLargeFilesTop20(db),
    }
  }

  private getSizeRangeCountDistribution(db: any) {
    const sizeRanges = [
      { name: '1K', min: 0, max: 1024 },
      { name: '2K', min: 1024, max: 2048 },
      { name: '3K', min: 2048, max: 3072 },
      { name: '4K', min: 3072, max: 4096 },
      { name: '8K', min: 4096, max: 8192 },
      { name: '16K', min: 8192, max: 16384 },
      { name: '32K', min: 16384, max: 32768 },
      { name: '64K', min: 32768, max: 65536 },
      { name: '128K', min: 65536, max: 131072 },
      { name: '256K', min: 131072, max: 262144 },
      { name: '512K', min: 262144, max: 524288 },
      { name: '1M', min: 524288, max: 1048576 },
      { name: '2M', min: 1048576, max: 2097152 },
      { name: '4M', min: 2097152, max: 4194304 },
      { name: '8M', min: 4194304, max: 8388608 },
      { name: '11M', min: 8388608, max: 11534336 },
      { name: '128M', min: 11534336, max: 134217728 },
      { name: '256M', min: 134217728, max: 268435456 },
      { name: '512M', min: 268435456, max: 536870912 },
      { name: '1G', min: 536870912, max: 1073741824 },
      { name: '8G', min: 1073741824, max: 8589934592 },
      { name: '8G+', min: 8589934592, max: Number.MAX_SAFE_INTEGER },
    ]

    const results = sizeRanges.map(range => {
      const row = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(disk_usage), 0) as size
        FROM files
        WHERE file_size >= ? AND file_size < ?
      `).get(range.min, range.max) as any
      
      return {
        name: range.name,
        count: row.count || 0,
        size: Number(row.size) || 0,
      }
    })

    return results.filter(r => r.count > 0)
  }

  private getSizeRangeCapacityDistribution(db: any) {
    const sizeRanges = [
      { name: '1K', min: 0, max: 1024 },
      { name: '2K', min: 1024, max: 2048 },
      { name: '3K', min: 2048, max: 3072 },
      { name: '4K', min: 3072, max: 4096 },
      { name: '8K', min: 4096, max: 8192 },
      { name: '16K', min: 8192, max: 16384 },
      { name: '32K', min: 16384, max: 32768 },
      { name: '64K', min: 32768, max: 65536 },
      { name: '128K', min: 65536, max: 131072 },
      { name: '256K', min: 131072, max: 262144 },
      { name: '512K', min: 262144, max: 524288 },
      { name: '1M', min: 524288, max: 1048576 },
      { name: '2M', min: 1048576, max: 2097152 },
      { name: '4M', min: 2097152, max: 4194304 },
      { name: '8M', min: 4194304, max: 8388608 },
      { name: '11M', min: 8388608, max: 11534336 },
      { name: '128M', min: 11534336, max: 134217728 },
      { name: '256M', min: 134217728, max: 268435456 },
      { name: '512M', min: 268435456, max: 536870912 },
      { name: '1G', min: 536870912, max: 1073741824 },
      { name: '8G', min: 1073741824, max: 8589934592 },
      { name: '8G+', min: 8589934592, max: Number.MAX_SAFE_INTEGER },
    ]

    const results = sizeRanges.map(range => {
      const row = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(file_size), 0) as size
        FROM files
        WHERE file_size >= ? AND file_size < ?
      `).get(range.min, range.max) as any
      
      return {
        name: range.name,
        count: row.count || 0,
        size: Number(row.size) || 0,
      }
    })

    return results.filter(r => r.size > 0)
  }

  private getLargeFilesTop20(db: any) {
    const rows = db.prepare(`
      SELECT 
        filename, 
        file_size as fileSize, 
        file_path as filePath,
        uid,
        gid
      FROM files
      ORDER BY file_size DESC
      LIMIT 20
    `).all() as any[]
    return rows.map(r => ({
      filename: r.filename,
      fileSize: Number(r.fileSize) || 0,
      filePath: r.filePath,
      uid: r.uid ? Number(r.uid) : undefined,
      gid: r.gid ? Number(r.gid) : undefined,
    }))
  }

  private getCategoryCapacityDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        COALESCE(file_category_enum, 'unknown') as name, 
        COUNT(*) as count,
        COALESCE(SUM(disk_usage), 0) as size
      FROM files 
      GROUP BY file_category_enum
      ORDER BY size DESC
    `).all() as any[]
    return rows.map(r => ({
      name: r.name || 'unknown',
      count: r.count || 0,
      size: Number(r.size) || 0,
    }))
  }

  private getExtensionCapacityDistribution(db: any) {
    const rows = db.prepare(`
      SELECT 
        CASE WHEN file_extension = '' OR file_extension IS NULL THEN '(无扩展名)' ELSE file_extension END as name, 
        COUNT(*) as count,
        COALESCE(SUM(disk_usage), 0) as size
      FROM files 
      GROUP BY file_extension
      ORDER BY size DESC
    `).all() as any[]
    return rows.map(r => ({
      name: r.name,
      count: r.count || 0,
      size: Number(r.size) || 0,
    }))
  }

  private getFragmentationDimensionAnalysis(db: any) {
    return {
      extentsCountDistribution: this.getExtentsCountDistribution(db),
    }
  }

  private getExtentsCountDistribution(db: any) {
    try {
      const rows = db.prepare(`
        SELECT 
          CASE 
            WHEN extent_count = 1 THEN '1个extent'
            WHEN extent_count BETWEEN 2 AND 5 THEN '2-5个extents'
            WHEN extent_count BETWEEN 6 AND 10 THEN '6-10个extents'
            WHEN extent_count BETWEEN 11 AND 20 THEN '11-20个extents'
            WHEN extent_count > 20 THEN '>20个extents'
            ELSE '未知'
          END as name,
          COUNT(*) as count
        FROM files
        WHERE extent_count IS NOT NULL
        GROUP BY name
        ORDER BY 
          CASE name
            WHEN '1个extent' THEN 1
            WHEN '2-5个extents' THEN 2
            WHEN '6-10个extents' THEN 3
            WHEN '11-20个extents' THEN 4
            WHEN '>20个extents' THEN 5
            ELSE 6
          END
      `).all() as any[]
      return rows.map(r => ({ name: r.name, count: r.count }))
    } catch (error) {
      console.warn('[FileAnalysis] extent_count字段不存在，返回空数据')
      return []
    }
  }
}
