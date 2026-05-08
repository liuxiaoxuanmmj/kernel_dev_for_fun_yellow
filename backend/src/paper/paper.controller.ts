import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  ParseIntPipe,
  BadRequestException,
  Res,
} from '@nestjs/common'
import type { Response } from 'express'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam } from '@nestjs/swagger'
import { PaperService } from './paper.service.js'
import type { CreatePaperDto, UpdatePaperDto, QueryPaperDto } from './paper.service.js'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js'

@ApiTags('论文管理')
@ApiBearerAuth()
@Controller('papers')
// @UseGuards(JwtAuthGuard)
export class PaperController {
  constructor(private readonly paperService: PaperService) {}

  @Post()
  @ApiOperation({ summary: '创建论文记录' })
  async create(@Body() body: CreatePaperDto, @Req() req: any) {
    const userEmail = req.user?.email || 'test@example.com'
    return this.paperService.create(body, userEmail)
  }

  @Get()
  @ApiOperation({ summary: '获取论文列表' })
  async findAll(@Query() query: QueryPaperDto) {
    return this.paperService.findAll(query)
  }

  @Get('statistics')
  @ApiOperation({ summary: '获取论文统计信息' })
  async getStatistics() {
    return this.paperService.getStatistics()
  }

  @Get('export')
  @ApiOperation({ summary: '导出论文列表' })
  async exportPapers(@Query() query: QueryPaperDto, @Res() res: Response) {
    const buffer = await this.paperService.exportPapers(query)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename=papers.xlsx')
    res.send(buffer)
  }

  @Post('import')
  @ApiOperation({ summary: '导入论文列表' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async importPapers(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件')
    }
    return this.paperService.importPapers(file)
  }

  @Get(':id')
  @ApiOperation({ summary: '获取单个论文详情' })
  @ApiParam({ name: 'id', description: '论文ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.paperService.findOne(BigInt(id))
  }

  @Put(':id')
  @ApiOperation({ summary: '更新论文信息' })
  @ApiParam({ name: 'id', description: '论文ID' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdatePaperDto) {
    return this.paperService.update(BigInt(id), body)
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除论文记录' })
  @ApiParam({ name: 'id', description: '论文ID' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.paperService.remove(BigInt(id))
  }

  @Post(':id/attachments')
  @ApiOperation({ summary: '上传论文附件' })
  @ApiParam({ name: 'id', description: '论文ID' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadAttachment(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件')
    }

    const paper = await this.paperService.findOne(BigInt(id))
    if (!paper) {
      throw new BadRequestException('论文不存在')
    }

    return this.paperService.uploadAttachment(BigInt(id), file)
  }

  @Put(':id/tags')
  @ApiOperation({ summary: '设置论文标签' })
  @ApiParam({ name: 'id', description: '论文ID' })
  async setTags(@Param('id', ParseIntPipe) id: number, @Body() body: { tagIds: string[] }) {
    const paper = await this.paperService.findOne(BigInt(id))
    if (!paper) {
      throw new BadRequestException('论文不存在')
    }

    return this.paperService.setTags(BigInt(id), body.tagIds || [])
  }

  @Put(':id/analyst')
  @ApiOperation({ summary: '更新论文分析人' })
  @ApiParam({ name: 'id', description: '论文ID' })
  async updateAnalyst(@Param('id', ParseIntPipe) id: number, @Body() body: { analyst: string }) {
    const paper = await this.paperService.findOne(BigInt(id))
    if (!paper) {
      throw new BadRequestException('论文不存在')
    }

    return this.paperService.updateAnalyst(BigInt(id), body.analyst)
  }
}
