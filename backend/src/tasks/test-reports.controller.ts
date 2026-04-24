import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { TestReportService } from './test-report.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('test-reports')
@UseGuards(JwtAuthGuard)
export class TestReportsController {
  constructor(private readonly testReportService: TestReportService) {}

  @Get(':taskId')
  async getReport(@Param('taskId') taskId: string) {
    const report = await this.testReportService.getReport(taskId);
    if (!report) {
      return { error: 'Task not found', message: '任务不存在', statusCode: 404 };
    }
    return report;
  }

  @Get('test-types/formats')
  async getTestTypeFormats() {
    return this.testReportService.getTestTypes();
  }

  @Get('history/:testcase')
  async getTestCaseHistory(
    @Param('testcase') testcase: string,
  ) {
    return this.testReportService.getTestCaseHistory(decodeURIComponent(testcase));
  }
}
