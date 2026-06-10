import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CompatTestReportController, CompatTestController } from './controllers/compat-test-report.controller';
import { CompatTestReportService } from './services/compat-test-report.service';
import { SyscallDetailController } from './controllers/syscall-detail.controller';
import { SyscallDetailService } from './services/syscall-detail.service';
import { SyscallSupportService } from './services/syscall-support.service';
import { SyscallCustomFieldService } from './services/syscall-custom-field.service';
import { CompatTestResultController } from './controllers/compat-test-result.controller';
import { CompatTestResultService } from './services/compat-test-result.service';

@Module({
  imports: [PrismaModule],
  controllers: [CompatTestReportController, CompatTestController, SyscallDetailController, CompatTestResultController],
  providers: [CompatTestReportService, SyscallDetailService, SyscallSupportService, SyscallCustomFieldService, CompatTestResultService],
  exports: [CompatTestReportService, SyscallDetailService, SyscallSupportService, SyscallCustomFieldService, CompatTestResultService],
})
export class CompatTestModule {}