import { Module } from '@nestjs/common';
import { IssueTrackingController } from './issue-tracking.controller';
import { IssueTrackingService } from './issue-tracking.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [IssueTrackingController],
  providers: [IssueTrackingService],
  exports: [IssueTrackingService],
})
export class IssueTrackingModule {}