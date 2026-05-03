import { Module } from '@nestjs/common'
import { DataComparisonController } from './data-comparison.controller.js'
import { DataComparisonService } from './data-comparison.service.js'
import { PrismaModule } from '../prisma/prisma.module.js'

@Module({
  imports: [PrismaModule],
  controllers: [DataComparisonController],
  providers: [DataComparisonService],
  exports: [DataComparisonService],
})
export class DataComparisonModule {}
