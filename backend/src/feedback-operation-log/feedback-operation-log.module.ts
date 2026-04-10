import { Module } from '@nestjs/common';
import { FeedbackOperationLogService } from './feedback-operation-log.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [FeedbackOperationLogService],
  exports: [FeedbackOperationLogService],
})
export class FeedbackOperationLogModule {}
