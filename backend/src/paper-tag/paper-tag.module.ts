import { Module } from '@nestjs/common'
import { PaperTagController } from './paper-tag.controller.js'
import { PaperTagService } from './paper-tag.service.js'

@Module({
  controllers: [PaperTagController],
  providers: [PaperTagService],
  exports: [PaperTagService],
})
export class PaperTagModule {}