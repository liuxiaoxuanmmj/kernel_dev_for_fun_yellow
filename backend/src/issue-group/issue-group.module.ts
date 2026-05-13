import { Module } from '@nestjs/common';
import { IssueGroupController } from './issue-group.controller.js';
import { IssueGroupService } from './issue-group.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [IssueGroupController],
  providers: [IssueGroupService],
  exports: [IssueGroupService],
})
export class IssueGroupModule {}
