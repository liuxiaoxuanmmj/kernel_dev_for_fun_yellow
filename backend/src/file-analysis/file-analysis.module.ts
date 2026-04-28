import { Module } from '@nestjs/common'
import { FileAnalysisController } from './file-analysis.controller.js'
import { FileAnalysisService } from './file-analysis.service.js'
import { PrismaModule } from '../prisma/prisma.module.js'
import { UploadModule } from '../upload/upload.module.js'

@Module({
  imports: [PrismaModule, UploadModule],
  controllers: [FileAnalysisController],
  providers: [FileAnalysisService],
  exports: [FileAnalysisService],
})
export class FileAnalysisModule {}
