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

  @Post(':id/export')
  async exportResult(
    @Param('id') id: string,
    @Body() exportConfig: { format: 'pdf' | 'excel' | 'json'; dimensions?: string[] },
  ) {
    return this.comparisonService.exportResult(id, exportConfig.format, exportConfig.dimensions)
  }
}
