import { Module } from '@nestjs/common';
import { FeedbackModuleConfigController } from './feedback-module-config.controller';
import { FeedbackModuleConfigService } from './feedback-module-config.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [FeedbackModuleConfigController],
  providers: [FeedbackModuleConfigService],
  exports: [FeedbackModuleConfigService],
})
export class FeedbackModuleConfigModule {}
