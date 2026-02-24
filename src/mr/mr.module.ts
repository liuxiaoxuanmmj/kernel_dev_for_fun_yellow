import { Module } from '@nestjs/common';
import { MRController } from './mr.controller.js';
import { MRService } from './mr.service.js';

@Module({
  controllers: [MRController],
  providers: [MRService],
  exports: [MRService],
})
export class MRModule {}
