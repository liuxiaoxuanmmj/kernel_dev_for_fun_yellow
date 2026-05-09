import {
  Controller,
  Post,
  Get,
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
  ForbiddenException,
  Res,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger'
import type { Response } from 'express'
import { FileAnalysisService } from './file-analysis.service.js'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js'
import { QueryFileAnalysisDto } from './dto/query-file-analysis.dto.js'
import { AnalyzeByKeywordsRequestDto } from './dto/application-analysis.dto.js'

@ApiTags('文件分析')
@ApiBearerAuth()
@Controller('file-analysis')
@UseGuards(JwtAuthGuard)
export class FileAnalysisController {
  constructor(private readonly fileAnalysisService: FileAnalysisService) {}

  @Post('upload')
  @ApiOperation({ summary: '上传并分析SQLite数据库文件' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 1024 * 1024 * 1024,
      },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { description?: string },
    @Req() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件')
    }

    const allowedExtensions = ['.db', '.sqlite', '.sqlite3', '.db3']
    const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'))
    if (!allowedExtensions.includes(ext)) {
      throw new BadRequestException('只支持 SQLite 数据库文件（.db, .sqlite, .sqlite3, .db3）')
    }

    const userEmail = req.user?.email
    if (!userEmail) {
      throw new BadRequestException('无法获取用户信息')
    }

    return this.fileAnalysisService.uploadAndAnalyze(file, userEmail, body.description)
  }

  @Get()
  @ApiOperation({ summary: '获取文件分析记录列表' })
  async findAll(@Query() query: QueryFileAnalysisDto) {
    return this.fileAnalysisService.findAll(query)
  }

  @Get(':id')
  @ApiOperation({ summary: '获取单个文件分析详情' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.fileAnalysisService.findOne(BigInt(id))
  }

  @Get(':id/table/:tableName')
  @ApiOperation({ summary: '获取指定表数据' })
  @ApiParam({ name: 'id', description: '记录ID' })
  @ApiParam({ name: 'tableName', description: '表名' })
  @ApiQuery({ name: 'page', required: false, description: '页码', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '每页数量', example: 50 })
  async getTableData(
    @Param('id', ParseIntPipe) id: number,
    @Param('tableName') tableName: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const pageNum = parseInt(page || '1', 10) || 1
    const pageSizeNum = parseInt(pageSize || '50', 10) || 50
    return this.fileAnalysisService.getTableData(BigInt(id), tableName, pageNum, pageSizeNum)
  }

  @Get(':id/export/:tableName')
  @ApiOperation({ summary: '导出表数据为Excel' })
  @ApiParam({ name: 'id', description: '记录ID' })
  @ApiParam({ name: 'tableName', description: '表名' })
  async exportTableToExcel(
    @Param('id', ParseIntPipe) id: number,
    @Param('tableName') tableName: string,
    @Res() res: Response,
  ) {
    return this.fileAnalysisService.exportTableToExcel(BigInt(id), tableName, res)
  }

  @Post(':id/analyze')
  @ApiOperation({ summary: '分析数据库生成报表（异步）' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async analyzeDatabase(@Param('id', ParseIntPipe) id: number) {
    const taskId = this.fileAnalysisService.startAnalyzeDatabase(BigInt(id))
    return { taskId, message: '分析任务已启动' }
  }

  @Get('task/:taskId')
  @ApiOperation({ summary: '查询分析任务状态' })
  @ApiParam({ name: 'taskId', description: '任务ID' })
  async getTaskStatus(@Param('taskId') taskId: string) {
    const task = this.fileAnalysisService.getTaskStatus(taskId)
    if (!task) {
      throw new BadRequestException('任务不存在')
    }
    return task
  }

  @Post(':id/analyze-by-owner')
  @ApiOperation({ summary: '应用维度分析' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async analyzeByOwner(@Param('id', ParseIntPipe) id: number) {
    return this.fileAnalysisService.analyzeByOwner(BigInt(id))
  }

  @Get(':id/owner-files/:owner')
  @ApiOperation({ summary: '获取指定应用的文件列表' })
  @ApiParam({ name: 'id', description: '记录ID' })
  @ApiParam({ name: 'owner', description: 'Owner名称' })
  @ApiQuery({ name: 'page', required: false, description: '页码', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '每页数量', example: 20 })
  async getOwnerFiles(
    @Param('id', ParseIntPipe) id: number,
    @Param('owner') owner: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const pageNum = parseInt(page || '1', 10) || 1
    const pageSizeNum = parseInt(pageSize || '20', 10) || 20
    return this.fileAnalysisService.getOwnerFiles(BigInt(id), owner, pageNum, pageSizeNum)
  }

  @Post(':id/analyze-by-keywords')
  @ApiOperation({ summary: '基于关键词的自定义维度分析（异步）' })
  @ApiParam({ name: 'id', description: '记录ID' })
  @ApiBody({ type: AnalyzeByKeywordsRequestDto })
  async analyzeByKeywords(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AnalyzeByKeywordsRequestDto,
  ) {
    const taskId = this.fileAnalysisService.startAnalyzeByKeywords(BigInt(id), body.keywords, body.searchField)
    return { taskId, message: '分析任务已启动' }
  }

  @Post(':id/analyze-file-content')
  @ApiOperation({ summary: '文件内容分析（异步，基于file_hash）' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async analyzeFileContent(@Param('id', ParseIntPipe) id: number) {
    const taskId = this.fileAnalysisService.startAnalyzeFileContent(BigInt(id))
    return { taskId, message: '分析任务已启动' }
  }

  @Get(':id/export-file-content')
  @ApiOperation({ summary: '导出文件内容分析结果为Excel' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async exportFileContentAnalysis(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    return this.fileAnalysisService.exportFileContentAnalysis(BigInt(id), res)
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除文件分析记录（仅管理员）' })
  @ApiParam({ name: 'id', description: '记录ID' })
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (req.user?.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以删除文件分析记录')
    }
    return this.fileAnalysisService.remove(BigInt(id))
  }
}
