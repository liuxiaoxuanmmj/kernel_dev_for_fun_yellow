import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CompatTestReportController, CompatTestController } from './controllers/compat-test-report.controller';
import { CompatTestReportService } from './services/compat-test-report.service';

@Module({
  imports: [PrismaModule],
  controllers: [CompatTestReportController, CompatTestController],
  providers: [CompatTestReportService],
  exports: [CompatTestReportService],
})
export class CompatTestModule {}
