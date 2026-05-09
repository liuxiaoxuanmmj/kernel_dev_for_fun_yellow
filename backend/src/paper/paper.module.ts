import { Module } from '@nestjs/common'
import { PaperController } from './paper.controller.js'
import { PaperService } from './paper.service.js'
import { PrismaModule } from '../prisma/prisma.module.js'
import { UploadModule } from '../upload/upload.module.js'

@Module({
  imports: [PrismaModule, UploadModule],
  controllers: [PaperController],
  providers: [PaperService],
  exports: [PaperService],
})
export class PaperModule {}