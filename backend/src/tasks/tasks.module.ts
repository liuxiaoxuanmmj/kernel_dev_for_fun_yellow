import { Module } from '@nestjs/common';
import { PersonalTaskModule } from './personal-task.module';
import { VersionTaskModule } from './version-task.module';
import { TestTypeModule } from './test-type.module';
import { TestReportController } from './test-report.controller';
import { TestReportsController } from './test-reports.controller';
import { TestReportService } from './test-report.service';
import { PrismaModule } from '../prisma/prisma.module';
import { DispatcherModule } from '../dispatcher/dispatcher.module';

@Module({
  imports: [PersonalTaskModule, VersionTaskModule, TestTypeModule, PrismaModule, DispatcherModule],
  controllers: [TestReportController, TestReportsController],
  providers: [TestReportService],
  exports: [PersonalTaskModule, VersionTaskModule, TestTypeModule, TestReportService],
})
export class TasksModule {}
