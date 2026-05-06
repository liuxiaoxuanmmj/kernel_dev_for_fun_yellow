import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { TestReportService } from './test-report.service';
import { StatisticsService } from '../dispatcher/statistics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('test-reports')
@UseGuards(JwtAuthGuard)
export class TestReportsController {
  constructor(
    private readonly testReportService: TestReportService,
    private readonly statisticsService: StatisticsService,
  ) {}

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

  @Get(':taskId/statistics')
  async getStabilityStatistics(@Param('taskId') taskId: string) {
    const statistics = await this.statisticsService.getConsistStatisticsByTaskId(taskId);
    if (!statistics) {
      return {
        success: false,
        message: '无法获取统计信息，请检查任务是否存在或是否为稳定性测试类型',
      };
    }
    return {
      success: true,
      data: statistics,
    };
  }

  @Get(':taskId')
  async getReport(@Param('taskId') taskId: string) {
    const report = await this.testReportService.getReport(taskId);
    if (!report) {
      return { error: 'Task not found', message: '任务不存在', statusCode: 404 };
    }
    return report;
  }
}
