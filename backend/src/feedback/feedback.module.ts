import { Module } from '@nestjs/common';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';
import { PrismaModule } from '../prisma/prisma.module';
import { FeedbackOperationLogModule } from '../feedback-operation-log/feedback-operation-log.module';
import { FeedbackModuleConfigModule } from '../feedback-module-config/feedback-module-config.module';

@Module({
  imports: [
    PrismaModule,
    FeedbackOperationLogModule,
    FeedbackModuleConfigModule,
  ],
  controllers: [FeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
