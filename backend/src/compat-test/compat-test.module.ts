import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CompatTestReportController, CompatTestController } from './controllers/compat-test-report.controller';
import { CompatTestReportService } from './services/compat-test-report.service';
import { SyscallDetailController } from './controllers/syscall-detail.controller';
import { SyscallDetailService } from './services/syscall-detail.service';
import { SyscallSupportService } from './services/syscall-support.service';
import { SyscallCustomFieldService } from './services/syscall-custom-field.service';

@Module({
  imports: [PrismaModule],
  controllers: [CompatTestReportController, CompatTestController, SyscallDetailController],
  providers: [CompatTestReportService, SyscallDetailService, SyscallSupportService, SyscallCustomFieldService],
  exports: [CompatTestReportService, SyscallDetailService, SyscallSupportService, SyscallCustomFieldService],
})
export class CompatTestModule {}
