import { Module } from '@nestjs/common';
import { MRController } from './mr.controller';
import { MRService } from './mr.service';

@Module({
  controllers: [MRController],
  providers: [MRService],
  exports: [MRService],
})
export class MRModule {}
