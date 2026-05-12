import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { IssuesController } from './issues.controller.js';
import { IssuesService } from './issues.service.js';
import { IssuesScheduler } from './issues.scheduler.js';
import { VersionMatchingService } from './version-matching.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { DTSModule } from '../dts/dts.module.js';

@Module({
  imports: [
    PrismaModule,
    DTSModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [IssuesController],
  providers: [IssuesService, IssuesScheduler, VersionMatchingService],
  exports: [IssuesService],
})
export class IssuesModule {}
