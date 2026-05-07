import {
  Controller,
  Post,
  Body,
  UseGuards,
  StreamableFile,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js'
import { FilesComparisonService } from './services/files-comparison.service.js'
import { ExcelExportService } from './services/excel-export.service.js'
import { FilesComparisonConfigDto } from './dto/files-comparison.dto.js'
import type { FilesComparisonResult } from './interfaces/files-comparison.interface.js'

@ApiTags('files表对比')
@ApiBearerAuth()
@Controller('files-comparison')
@UseGuards(JwtAuthGuard)
export class FilesComparisonController {
  constructor(
    private readonly filesComparisonService: FilesComparisonService,
    private readonly excelExportService: ExcelExportService,
  ) {}

  @Post('compare')
  @ApiOperation({ summary: '执行files表对比分析' })
  async compare(@Body() config: FilesComparisonConfigDto): Promise<FilesComparisonResult> {
    return this.filesComparisonService.compare(config)
  }

  @Post('export')
  @ApiOperation({ summary: '导出对比结果为xlsx' })
  async export(@Body() result: FilesComparisonResult): Promise<StreamableFile> {
    const buffer = this.excelExportService.exportToExcel(result)
    const filename = this.excelExportService.generateFilename()

    return new StreamableFile(new Uint8Array(buffer), {
      disposition: `attachment; filename="${filename}"`,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
  }
}
