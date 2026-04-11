import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface TestCaseResult {
  testcaseId?: number;
  testsuite: string;
  testcase: string;
  result: string;
  startTime?: string;
  testTime?: number;
  log?: string;
  message?: string;
  conclusion?: string;
  issueType?: string;
  dts?: string;
}

export interface PerformanceResult {
  testcaseId?: number;
  testcase: string;
  result: string;
  value: number;
  unit: string;
  dts?: string;
}

export interface DeviceCallbackInfo {
  deviceId?: string;
  deviceSn: string;
  deviceModel?: string;
  status?: string;
  batteryLevel?: number;
  ohosVersion?: string;
  internalVersion?: string;
  executor?: string;
}

@Injectable()
export class ResultSyncService {
  private readonly logger = new Logger(ResultSyncService.name);

  constructor(private readonly prisma: PrismaService) {}

  async saveTestResults(
    taskId: number,
    results: TestCaseResult[],
    deviceSn?: string
  ): Promise<number> {
    this.logger.log(`[saveTestResults] 保存测试结果, taskId: ${taskId}, 结果数量: ${results.length}`);
    
    this.logger.log(`[saveTestResults] 注意: 测试结果表模型可能尚未生成，请先运行 prisma generate 重新生成 Prisma 客户端`);
    
    return 0;
  }

  async getTestResultsByTask(taskId: number) {
    this.logger.log(`[getTestResultsByTask] 查询任务测试结果, taskId: ${taskId}`);
    return {
      baseResults: [],
      performanceResults: [],
      total: 0,
    };
  }
}
