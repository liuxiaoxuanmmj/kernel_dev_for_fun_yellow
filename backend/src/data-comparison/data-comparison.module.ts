import { Module } from '@nestjs/common'
import { DataComparisonController } from './data-comparison.controller.js'
import { DataComparisonService } from './data-comparison.service.js'
import { FilesComparisonController } from './files-comparison.controller.js'
import { FilesComparisonService } from './services/files-comparison.service.js'
import { ExcelExportService } from './services/excel-export.service.js'
import { PrismaModule } from '../prisma/prisma.module.js'

@Module({
  imports: [PrismaModule],
  controllers: [DataComparisonController, FilesComparisonController],
  providers: [DataComparisonService, FilesComparisonService, ExcelExportService],
  exports: [DataComparisonService, FilesComparisonService],
})
export class DataComparisonModule {}
