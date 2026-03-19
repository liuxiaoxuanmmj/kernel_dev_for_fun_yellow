import { Module } from '@nestjs/common';
import { ReviewScheduleService } from './review-schedule.service.js';
import { ReviewScheduleController } from './review-schedule.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ReviewScheduleController],
  providers: [ReviewScheduleService],
  exports: [ReviewScheduleService],
})
export class ReviewScheduleModule {}
