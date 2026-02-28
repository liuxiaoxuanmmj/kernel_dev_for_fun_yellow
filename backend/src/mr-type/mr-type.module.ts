import { Module } from '@nestjs/common';
import { MRTypeController } from './mr-type.controller.js';
import { MRTypeService } from './mr-type.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [MRTypeController],
  providers: [MRTypeService],
  exports: [MRTypeService],
})
export class MRTypeModule {}
