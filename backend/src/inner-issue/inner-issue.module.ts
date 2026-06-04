import { Module } from '@nestjs/common';
import { InnerIssueController } from './inner-issue.controller';
import { InnerIssueService } from './inner-issue.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [InnerIssueController],
  providers: [InnerIssueService],
  exports: [InnerIssueService],
})
export class InnerIssueModule {}