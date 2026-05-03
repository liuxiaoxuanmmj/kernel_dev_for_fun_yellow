import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js'
import { DataComparisonService } from './data-comparison.service.js'
import { CreateComparisonDto } from './dto/create-comparison.dto.js'
import type { ComparisonResult } from './interfaces/comparison.interface.js'

@ApiTags('数据对比')
@ApiBearerAuth()
@Controller('data-comparison')
@UseGuards(JwtAuthGuard)
export class DataComparisonController {
  constructor(private readonly comparisonService: DataComparisonService) {}

  @Post('compare')
  async compare(
    @Body() createComparisonDto: CreateComparisonDto,
    @Req() req: any,
  ): Promise<ComparisonResult> {
    const userEmail = req.user?.email || 'anonymous'
    return this.comparisonService.compare(createComparisonDto, userEmail)
  }

  @Get('history')
  async getHistory(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
  ) {
    return this.comparisonService.getHistory({
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
      status,
    })
  }

  @Get(':id')
  async getComparison(@Param('id') id: string): Promise<ComparisonResult> {
    return this.comparisonService.getComparison(id)
  }

  @Get('progress/:taskId')
  async getProgress(@Param('taskId') taskId: string) {
    return this.comparisonService.getProgress(taskId)
  }

  @Post(':id/export')
  async exportResult(
    @Param('id') id: string,
    @Body() exportConfig: { format: 'pdf' | 'excel' | 'json'; dimensions?: string[] },
  ) {
    return this.comparisonService.exportResult(id, exportConfig.format, exportConfig.dimensions)
  }
}
