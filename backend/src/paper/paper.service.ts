import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { UploadService } from '../upload/upload.service.js'
import * as XLSX from 'xlsx'

export interface CreatePaperDto {
  paperName: string
  conference?: string
  year?: number
  paperUrl?: string
  analyst?: string
  remark?: string
  aiAnalysisUrl?: string
  abstract?: string
}

export interface UpdatePaperDto {
  paperName?: string
  conference?: string
  year?: number
  paperUrl?: string
  remark?: string
  analyst?: string
  aiAnalysisUrl?: string
  abstract?: string
}

export interface QueryPaperDto {
  page?: number
  pageSize?: number
  paperName?: string
  conference?: string
  year?: number
  startDate?: string
  endDate?: string
  tagId?: string
  analyst?: string
}

export interface PaperStatistics {
  totalPapers: number
  papersByConference: { conference: string; count: number }[]
  papersByYear: { year: number; count: number }[]
  papersByTag: { tagId: string; tagName: string; tagColor: string; count: number }[]
  papersByAnalyst: { analyst: string; count: number }[]
}

@Injectable()
export class PaperService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async create(dto: CreatePaperDto, userEmail: string) {
    const data: any = {
      paperName: dto.paperName,
      conference: dto.conference,
      year: dto.year,
      paperUrl: dto.paperUrl,
      analyst: dto.analyst,
      remark: dto.remark,
      aiAnalysisUrl: dto.aiAnalysisUrl,
      abstract: dto.abstract,
    }

    if (userEmail && userEmail !== 'test@example.com') {
      data.createdBy = userEmail
    }

    return this.prisma.paper.create({
      data,
      include: { attachments: true },
    })
  }

  async findAll(query: QueryPaperDto) {
    const page = Number(query.page) || 1
    const pageSize = Number(query.pageSize) || 10
    const skip = (page - 1) * pageSize

    const where: any = {}

    if (query.paperName) {
      where.paperName = { contains: query.paperName, mode: 'insensitive' }
    }

    if (query.conference) {
      where.conference = { contains: query.conference, mode: 'insensitive' }
    }

    if (query.year !== undefined && query.year !== null) {
      where.year = Number(query.year)
    }

    if (query.analyst) {
      where.analyst = { contains: query.analyst, mode: 'insensitive' }
    }

    if (query.tagId) {
      where.paperTags = {
        some: {
          tagId: query.tagId,
        },
      }
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate)
      }
      if (query.endDate) {
        const endDate = new Date(query.endDate)
        endDate.setDate(endDate.getDate() + 1)
        where.createdAt.lt = endDate
      }
    }

    const [total, papers] = await Promise.all([
      this.prisma.paper.count({ where }),
      this.prisma.paper.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { attachments: true, paperTags: { include: { tag: true } } },
      }),
    ])

    const transformedPapers = papers.map(paper => ({
      id: paper.id.toString(),
      paperName: paper.paperName,
      conference: paper.conference,
      year: paper.year,
      paperUrl: paper.paperUrl,
      remark: paper.remark,
      createdBy: paper.createdBy,
      createdAt: paper.createdAt.toISOString(),
      updatedAt: paper.updatedAt.toISOString(),
      analyst: paper.analyst,
      aiAnalysisUrl: paper.aiAnalysisUrl,
      abstract: paper.abstract,
      tags: paper.paperTags.map(pt => ({
        id: pt.tag.id,
        name: pt.tag.name,
        color: pt.tag.color,
      })),
      attachments: paper.attachments.map(att => ({
        path: att.attachmentPath,
        name: att.attachmentName,
      })),
    }))

    return {
      total,
      page,
      pageSize,
      papers: transformedPapers,
    }
  }

  async findOne(id: bigint) {
    const paper = await this.prisma.paper.findUnique({
      where: { id },
      include: { attachments: true },
    })

    if (!paper) return null

    return {
      ...paper,
      attachments: paper.attachments.map(att => ({
        path: att.attachmentPath,
        name: att.attachmentName,
      })),
    }
  }

  async update(id: bigint, dto: UpdatePaperDto) {
    const paper = await this.prisma.paper.update({
      where: { id },
      data: dto,
      include: { attachments: true },
    })

    return {
      ...paper,
      attachments: paper.attachments.map(att => ({
        path: att.attachmentPath,
        name: att.attachmentName,
      })),
    }
  }

  async remove(id: bigint) {
    const paper = await this.prisma.paper.findUnique({ where: { id }, include: { attachments: true } })

    if (paper?.attachments) {
      for (const attachment of paper.attachments) {
        this.uploadService.deleteFile(attachment.attachmentPath)
      }
    }

    return this.prisma.paper.delete({ where: { id } })
  }

  async uploadAttachment(paperId: bigint, file: Express.Multer.File) {
    const uploadResult = this.uploadService.saveFile(file)
    
    const existingAttachment = await this.prisma.paperToAttachment.findFirst({
      where: {
        paperId,
        attachmentName: uploadResult.originalName,
      },
    })

    if (existingAttachment) {
      await this.uploadService.deleteFile(existingAttachment.attachmentPath)
      return this.prisma.paperToAttachment.update({
        where: { id: existingAttachment.id },
        data: {
          attachmentPath: uploadResult.url,
        },
      })
    }

    return this.prisma.paperToAttachment.create({
      data: {
        paperId,
        attachmentPath: uploadResult.url,
        attachmentName: uploadResult.originalName,
      },
    })
  }

  async setTags(paperId: bigint, tagIds: string[]) {
    await this.prisma.paperToTag.deleteMany({
      where: { paperId },
    })

    if (tagIds.length > 0) {
      await this.prisma.paperToTag.createMany({
        data: tagIds.map(tagId => ({
          paperId,
          tagId,
        })),
      })
    }

    return this.prisma.paper.findUnique({
      where: { id: paperId },
      include: { attachments: true, paperTags: { include: { tag: true } } },
    })
  }

  async updateAnalyst(paperId: bigint, analyst: string) {
    return this.prisma.paper.update({
      where: { id: paperId },
      data: { analyst },
      include: { attachments: true },
    })
  }

  async getStatistics(): Promise<PaperStatistics> {
    const [totalPapers, allPapers, paperTags] = await Promise.all([
      this.prisma.paper.count(),
      this.prisma.paper.findMany({
        select: {
          conference: true,
          year: true,
          analyst: true,
        },
      }),
      this.prisma.paperToTag.findMany({
        include: { tag: true },
      }),
    ])

    const conferenceMap = new Map<string, number>()
    const yearMap = new Map<number, number>()
    const analystMap = new Map<string, number>()
    const tagMap = new Map<string, { tagId: string; tagName: string; tagColor: string; count: number }>()

    for (const paper of allPapers) {
      if (paper.conference) {
        conferenceMap.set(paper.conference, (conferenceMap.get(paper.conference) || 0) + 1)
      }
      if (paper.year) {
        yearMap.set(paper.year, (yearMap.get(paper.year) || 0) + 1)
      }
      if (paper.analyst) {
        analystMap.set(paper.analyst, (analystMap.get(paper.analyst) || 0) + 1)
      }
    }

    // 统计标签
    for (const pt of paperTags) {
      const existing = tagMap.get(pt.tagId)
      if (existing) {
        existing.count += 1
      } else {
        tagMap.set(pt.tagId, {
          tagId: pt.tagId,
          tagName: pt.tag.name,
          tagColor: pt.tag.color || '',
          count: 1,
        })
      }
    }

    const papersByConference = Array.from(conferenceMap.entries())
      .map(([conference, count]) => ({ conference, count }))
      .sort((a, b) => b.count - a.count)

    const papersByYear = Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year - b.year)

    const papersByTag = Array.from(tagMap.values())
      .sort((a, b) => b.count - a.count)

    const papersByAnalyst = Array.from(analystMap.entries())
      .map(([analyst, count]) => ({ analyst, count }))
      .sort((a, b) => b.count - a.count)

    return {
      totalPapers,
      papersByConference,
      papersByYear,
      papersByTag,
      papersByAnalyst,
    }
  }

  async exportPapers(query: QueryPaperDto) {
    const where: any = {}

    if (query.paperName) {
      where.paperName = { contains: query.paperName, mode: 'insensitive' }
    }

    if (query.conference) {
      where.conference = { contains: query.conference, mode: 'insensitive' }
    }

    if (query.year !== undefined && query.year !== null) {
      where.year = Number(query.year)
    }

    if (query.analyst) {
      where.analyst = { contains: query.analyst, mode: 'insensitive' }
    }

    if (query.tagId) {
      where.paperTags = {
        some: {
          tagId: query.tagId,
        },
      }
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate)
      }
      if (query.endDate) {
        const endDate = new Date(query.endDate)
        endDate.setDate(endDate.getDate() + 1)
        where.createdAt.lt = endDate
      }
    }

    const papers = await this.prisma.paper.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { attachments: true, paperTags: { include: { tag: true } } },
    })

    const exportData = papers.map(paper => ({
      论文名: paper.paperName,
      会议: paper.conference || '',
      年份: paper.year || '',
      论文链接: paper.paperUrl || '',
      AI分析链接: paper.aiAnalysisUrl || '',
      摘要: paper.abstract || '',
      责任人: paper.analyst || '',
      备注: paper.remark || '',
      标签: paper.paperTags.map(pt => pt.tag.name).join(', '),
      创建时间: paper.createdAt.toISOString(),
    }))

    const worksheet = XLSX.utils.json_to_sheet(exportData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, '论文列表')

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    return buffer
  }

  async importPapers(file: Express.Multer.File) {
    const workbook = XLSX.read(file.buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[]

    const results = {
      success: 0,
      failed: 0,
      skipped: 0,
      errors: [] as string[],
    }

    const existingPapers = await this.prisma.paper.findMany({
      select: { paperName: true },
    })
    const existingNames = new Set(existingPapers.map(p => p.paperName))

    for (let i = 0; i < jsonData.length; i++) {
      try {
        const row = jsonData[i]
        const paperName = row['论文名']

        if (!paperName) {
          results.failed++
          results.errors.push(`第${i + 2}行导入失败: 论文名为空`)
          continue
        }

        if (existingNames.has(paperName)) {
          results.skipped++
          continue
        }

        const paperData: any = {
          paperName,
        }

        if (row['会议']) paperData.conference = row['会议']
        if (row['年份']) paperData.year = Number(row['年份'])
        if (row['论文链接']) paperData.paperUrl = row['论文链接']
        if (row['AI分析链接']) paperData.aiAnalysisUrl = row['AI分析链接']
        if (row['摘要']) paperData.abstract = row['摘要']
        if (row['责任人']) paperData.analyst = row['责任人']
        if (row['备注']) paperData.remark = row['备注']

        await this.prisma.paper.create({
          data: paperData,
        })
        existingNames.add(paperName)
        results.success++
      } catch (error: any) {
        results.failed++
        results.errors.push(`第${i + 2}行导入失败: ${error.message}`)
      }
    }

    return results
  }
}
