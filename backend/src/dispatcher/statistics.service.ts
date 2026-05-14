import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { TaskStatusService } from './task-status.service';
import { LogReaderService } from '../tasks/log-reader.service';
import { DataSyncService } from './data-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { IssueType, ModuleType, TestResultType } from '../../generated/prisma/index.js';

export interface ConsistStatistics {
  panicCount: number;
  anomalyCount: number;
  fsckCount: number;
  consistencyCount: number;
  powerOffCount: number;
  totalFailures: number;
  dataConsistencyStatus: string;
  fsckMaxTime: number;
  runningTime: number;
  lastUpdated: string;
}

export interface StatisticsLogData {
  异常统计?: {
    panic次数?: number;
    anomaly次数?: number;
    fsck次数?: number;
    数据一致性?: number;
    掉电次数?: number;
    内核压测状态?: string;
    fsck最长时间?: number;
  };
  运行时长?: number;
}

@Injectable()
export class StatisticsService {
  private readonly logger = new Logger(StatisticsService.name);
  private readonly CACHE_PREFIX = 'consist:statistics:';
  private readonly CACHE_TTL = 30;

  constructor(
    private readonly redisService: RedisService,
    private readonly taskStatusService: TaskStatusService,
    private readonly logReaderService: LogReaderService,
    private readonly dataSyncService: DataSyncService,
    private readonly prisma: PrismaService,
  ) {}

  async getConsistStatistics(taskId: number): Promise<ConsistStatistics | null> {
    this.logger.log(`Getting consist statistics for task: ${taskId}`);

    const cacheKey = `${this.CACHE_PREFIX}${taskId}`;
    try {
      const cachedData = await this.redisService.getClient().get(cacheKey);
      if (cachedData) {
        this.logger.log(`Cache hit for task ${taskId}`);
        return JSON.parse(cachedData);
      }
    } catch (error) {
      this.logger.warn(`Failed to get cache for task ${taskId}: ${error.message}`);
    }

    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      this.logger.warn(`Task ${taskId} not found`);
      return null;
    }

    const statistics = await this.getStatisticsFromTask(task);
    if (statistics) {
      await this.cacheStatistics(cacheKey, statistics);
    }

    return statistics;
  }

  async getConsistStatisticsByTaskId(taskId: string): Promise<ConsistStatistics | null> {
    this.logger.log(`Getting consist statistics by taskId string: ${taskId}`);

    const cacheKey = `${this.CACHE_PREFIX}str:${taskId}`;
    try {
      const cachedData = await this.redisService.getClient().get(cacheKey);
      if (cachedData) {
        this.logger.log(`Cache hit for task ${taskId}`);
        return JSON.parse(cachedData);
      }
    } catch (error) {
      this.logger.warn(`Failed to get cache for task ${taskId}: ${error.message}`);
    }

    const task = await this.taskStatusService.findByTaskId(taskId);
    if (!task) {
      this.logger.warn(`Task ${taskId} not found`);
      return null;
    }

    const statistics = await this.getStatisticsFromTask(task);
    if (statistics) {
      await this.cacheStatistics(cacheKey, statistics);
    }

    return statistics;
  }

  private async getStatisticsFromTask(task: any): Promise<ConsistStatistics | null> {
    const stabilityTestTypes = [
      'KERNEL_STABILITY',
      'KERNEL_STABILITY_STORAGE',
      'KERNEL_STABILITY_WHITEBOX',
      'KERNEL_STABILITY_MEMORY',
      'KERNEL_STABILITY_NETWORK',
      'KERNEL_STABILITY_DRIVER',
      'KERNEL_STABILITY_SCHEDULE',
      'KERNEL_STABILITY_FILESYSTEM',
      'SYSTEM_STABILITY',
      'SYSTEM_STABILITY_KINGKONG',
      'SYSTEM_STABILITY_MTBF',
      'SYSTEM_STABILITY_REBOOT',
      'SYSTEM_STABILITY_SLEEP_WAKE',
    ];

    if (!stabilityTestTypes.includes(task.test_type)) {
      this.logger.warn(`Task is not a stability test, test_type: ${task.test_type}`);
      return null;
    }

    if (!task.deviceSn) {
      this.logger.warn(`Task missing device_sn`);
      return null;
    }

    const statistics = await this.parseStatisticsLog(task);
    
    if (statistics) {
      await this.writeIssuesToDatabase(task, statistics);
    }

    return statistics;
  }

  private async writeIssuesToDatabase(task: any, statistics: ConsistStatistics): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}lastCounts:${task.id}`;
    
    let lastCounts: { panicCount: number; fsckCount: number; consistencyCount: number; anomalyCount: number } | null = null;
    
    try {
      const cachedData = await this.redisService.getClient().get(cacheKey);
      if (cachedData) {
        lastCounts = JSON.parse(cachedData);
      }
    } catch (error) {
      this.logger.warn(`Failed to get last counts cache for task ${task.id}: ${error.message}`);
    }

    const currentCounts = {
      panicCount: statistics.panicCount,
      fsckCount: statistics.fsckCount,
      consistencyCount: statistics.consistencyCount,
      anomalyCount: statistics.anomalyCount,
    };

    const issues: { type: IssueType; count: number; increment: number }[] = [];

    if (lastCounts) {
      if (statistics.panicCount > lastCounts.panicCount) {
        issues.push({ type: IssueType.PANIC, count: statistics.panicCount, increment: statistics.panicCount - lastCounts.panicCount });
      }
      if (statistics.fsckCount > lastCounts.fsckCount) {
        issues.push({ type: IssueType.FSCK, count: statistics.fsckCount, increment: statistics.fsckCount - lastCounts.fsckCount });
      }
      if (statistics.consistencyCount > lastCounts.consistencyCount) {
        issues.push({ type: IssueType.CONSISTENCY, count: statistics.consistencyCount, increment: statistics.consistencyCount - lastCounts.consistencyCount });
      }
      if (statistics.anomalyCount > lastCounts.anomalyCount) {
        issues.push({ type: IssueType.TESTCASE, count: statistics.anomalyCount, increment: statistics.anomalyCount - lastCounts.anomalyCount });
      }
    } else {
      if (statistics.panicCount > 0) {
        issues.push({ type: IssueType.PANIC, count: statistics.panicCount, increment: statistics.panicCount });
      }
      if (statistics.fsckCount > 0) {
        issues.push({ type: IssueType.FSCK, count: statistics.fsckCount, increment: statistics.fsckCount });
      }
      if (statistics.consistencyCount > 0) {
        issues.push({ type: IssueType.CONSISTENCY, count: statistics.consistencyCount, increment: statistics.consistencyCount });
      }
      if (statistics.anomalyCount > 0) {
        issues.push({ type: IssueType.TESTCASE, count: statistics.anomalyCount, increment: statistics.anomalyCount });
      }
    }

    if (issues.length === 0) {
      this.logger.log(`No new issues found in statistics for task ${task.id}`);
      return;
    }

    this.logger.log(`Found ${issues.length} types of new issues for task ${task.id}`);

    const testcaseId = await this.getTestcaseIdForStabilityTask(task);

    const panicLogLink = await this.findLatestPanicLog(task);

    for (const issue of issues) {
      for (let i = 0; i < issue.increment; i++) {
        try {
          const resultType = this.mapIssueTypeToResultType(issue.type);
          const recordId = BigInt(Date.now() * 1000 + Math.floor(Math.random() * 1000));
          
          await this.prisma.baseTestResult.create({
            data: {
              id: recordId,
              task: BigInt(task.id),
              version: task.flashVersion || task.flash_version || task.ohosVersion || task.ohos_version || 'Unknown',
              deviceType: task.deviceType || task.device_type || 'Unknown',
              sn: task.deviceSn,
              testcaseId: BigInt(testcaseId),
              testsuite: task.test_type || 'STABILITY',
              testcase: task.test_type || 'Stability Test',
              log: panicLogLink || task.logLink || task.log_link || null,
              startTime: task.created_at ? new Date(task.created_at) : new Date(),
              testTime: statistics.runningTime,
              poweroffTimes: statistics.powerOffCount,
              result: resultType,
              conclusion: this.generateConclusion(statistics, issue.type),
              issueType: issue.type,
              dts: null,
              module: ModuleType.LONGSTRESS,
            },
          });

          this.logger.log(`Successfully wrote issue ${issue.type} (increment ${i+1}/${issue.increment}) to BaseTestResult for task ${task.id} with id ${recordId}`);
        } catch (error) {
          this.logger.error(`Failed to write issue ${issue.type} to database: ${error.message}`);
        }
      }
    }

    try {
      await this.redisService.getClient().set(cacheKey, JSON.stringify(currentCounts), 'EX', this.CACHE_TTL);
    } catch (error) {
      this.logger.warn(`Failed to cache last counts for task ${task.id}: ${error.message}`);
    }
  }

  private async getTestcaseIdForStabilityTask(task: any): Promise<number> {
    const testType = task.test_type || task.testType;
    
    try {
      const testcase = await this.prisma.testCase.findFirst({
        where: {
          testType: testType as any,
        },
        select: {
          id: true,
        },
      });

      if (testcase) {
        this.logger.log(`Found testcase ${testcase.id} for test type ${testType}`);
        return Number(testcase.id);
      }
    } catch (error) {
      this.logger.warn(`Failed to find testcase for test type ${testType}: ${error.message}`);
    }

    const stabilityTestTypes = [
      'KERNEL_STABILITY',
      'KERNEL_STABILITY_STORAGE',
      'KERNEL_STABILITY_WHITEBOX',
      'KERNEL_STABILITY_MEMORY',
      'KERNEL_STABILITY_NETWORK',
      'KERNEL_STABILITY_DRIVER',
      'KERNEL_STABILITY_SCHEDULE',
      'KERNEL_STABILITY_FILESYSTEM',
      'SYSTEM_STABILITY',
      'SYSTEM_STABILITY_KINGKONG',
      'SYSTEM_STABILITY_MTBF',
      'SYSTEM_STABILITY_REBOOT',
      'SYSTEM_STABILITY_SLEEP_WAKE',
    ];
    
    const fallbackTestCase = await this.prisma.testCase.findFirst({
      where: {
        testType: {
          in: stabilityTestTypes as any,
        },
      },
      select: {
        id: true,
      },
    });

    if (fallbackTestCase) {
      this.logger.log(`Using fallback testcase ${fallbackTestCase.id} for stability task`);
      return Number(fallbackTestCase.id);
    }

    return 1;
  }

  private mapIssueTypeToResultType(issueType: IssueType): TestResultType {
    switch (issueType) {
      case IssueType.PANIC:
        return TestResultType.PANIC;
      case IssueType.FSCK:
        return TestResultType.FSCK;
      case IssueType.CONSISTENCY:
        return TestResultType.CONSISTENCY;
      default:
        return TestResultType.FAIL;
    }
  }

  private generateConclusion(statistics: ConsistStatistics, issueType: IssueType): string {
    const parts: string[] = [];
    
    if (statistics.panicCount > 0) {
      parts.push(`panic次数: ${statistics.panicCount}`);
    }
    if (statistics.anomalyCount > 0) {
      parts.push(`异常次数: ${statistics.anomalyCount}`);
    }
    if (statistics.fsckCount > 0) {
      parts.push(`fsck次数: ${statistics.fsckCount}`);
    }
    if (statistics.consistencyCount > 0) {
      parts.push(`数据一致性问题次数: ${statistics.consistencyCount}`);
    }
    if (statistics.powerOffCount > 0) {
      parts.push(`掉电次数: ${statistics.powerOffCount}`);
    }
    if (statistics.fsckMaxTime > 0) {
      parts.push(`fsck最长时间: ${statistics.fsckMaxTime}ms`);
    }

    return parts.join('; ') || '无详细信息';
  }

  private async cacheStatistics(cacheKey: string, statistics: ConsistStatistics): Promise<void> {
    try {
      await this.redisService.getClient().set(
        cacheKey,
        JSON.stringify(statistics),
        'EX',
        this.CACHE_TTL,
      );
      this.logger.log(`Cached statistics with key ${cacheKey}`);
    } catch (error) {
      this.logger.warn(`Failed to cache statistics: ${error.message}`);
    }
  }

  private async parseStatisticsLog(task: any): Promise<ConsistStatistics | null> {
    const { deviceSn, created_at: createdAt } = task;
    
    this.logger.log(`Parsing statistics log for device ${deviceSn}`);

    const formattedTask = await this.dataSyncService.formatTaskForResponse(task);
    const allLogLinks = formattedTask.log_links || formattedTask.logLinks || {};
    
    this.logger.log(`[parseStatisticsLog] 格式化后的日志链接: ${JSON.stringify(allLogLinks)}`);

    let logPath: string | null = null;
    
    for (const [key, value] of Object.entries(allLogLinks)) {
      const linkValue = String(value);
      if (key.includes('main') || linkValue.includes('file://')) {
        logPath = linkValue;
        break;
      }
    }

    if (logPath) {
      logPath = logPath.replace(/main\.log$/, 'monitor/statistics.log');
      if (logPath.startsWith('file://')) {
        logPath = logPath.replace(/file:\/\/(.*)main\.log$/, 'file://$1monitor/statistics.log');
      }
    }

    if (!logPath) {
      const pullTime = this.formatPullTime(createdAt);
      logPath = `/shared2/device_test_log/log/${deviceSn}/${pullTime}/monitor/statistics.log`;
    }

    this.logger.log(`Statistics log path: ${logPath}`);

    try {
      const readResult = await this.logReaderService.readLogFile(logPath);
      
      if (!readResult.success) {
        this.logger.warn(`Statistics log file not found or read failed: ${readResult.error}`);
        return this.getDefaultStatistics(createdAt);
      }

      const logContent = readResult.content || '';
      this.logger.log(`Read statistics log, length: ${logContent.length}`);

      const statistics = this.parseLogContent(logContent, createdAt);

      return statistics;
    } catch (error) {
      this.logger.error(`Failed to parse statistics log: ${error.message}`);
      return this.getDefaultStatistics(createdAt);
    }
  }

  private formatPullTime(createdAt: string | Date): string {
    let date: Date;
    if (typeof createdAt === 'string') {
      date = new Date(createdAt);
    } else {
      date = createdAt;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  private parseLogContent(logContent: string, createdAt: string | Date): ConsistStatistics {
    const result: ConsistStatistics = this.getDefaultStatistics(createdAt);

    try {
      this.logger.log(`[parseLogContent] 日志文件内容: ${logContent}`);
      
      const jsonData: StatisticsLogData = JSON.parse(logContent);

      if (jsonData.异常统计) {
        if (typeof jsonData.异常统计.panic次数 === 'number') {
          result.panicCount = jsonData.异常统计.panic次数;
        }
        if (typeof jsonData.异常统计.anomaly次数 === 'number') {
          result.anomalyCount = jsonData.异常统计.anomaly次数;
        }
        if (typeof jsonData.异常统计.fsck次数 === 'number') {
          result.fsckCount = jsonData.异常统计.fsck次数;
        }
        if (typeof jsonData.异常统计.数据一致性 === 'number') {
          result.consistencyCount = jsonData.异常统计.数据一致性;
        }
        if (typeof jsonData.异常统计.掉电次数 === 'number') {
          result.powerOffCount = jsonData.异常统计.掉电次数;
        }
        if (typeof jsonData.异常统计.内核压测状态 === 'string') {
          result.dataConsistencyStatus = jsonData.异常统计.内核压测状态;
        }
        if (typeof jsonData.异常统计.fsck最长时间 === 'number') {
          result.fsckMaxTime = jsonData.异常统计.fsck最长时间;
        }
      }

      if (typeof jsonData.运行时长 === 'number') {
        result.runningTime = jsonData.运行时长;
      }

      result.lastUpdated = new Date().toISOString();
      result.totalFailures = result.panicCount + result.fsckCount + result.consistencyCount;
    } catch (error) {
      this.logger.error(`Failed to parse log content: ${error.message}`);
    }

    return result;
  }

  private getDefaultStatistics(createdAt: string | Date): ConsistStatistics {
    let runningTime = 0;
    if (createdAt) {
      const startTime = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
      runningTime = Math.floor((Date.now() - startTime.getTime()) / 1000);
    }

    return {
      panicCount: 0,
      anomalyCount: 0,
      fsckCount: 0,
      consistencyCount: 0,
      powerOffCount: 0,
      totalFailures: 0,
      dataConsistencyStatus: '未知',
      fsckMaxTime: 0,
      runningTime: Math.max(0, runningTime),
      lastUpdated: new Date().toISOString(),
    };
  }

  async clearStatisticsCache(taskId: number): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}${taskId}`;
    try {
      await this.redisService.getClient().del(cacheKey);
      this.logger.log(`Cleared statistics cache for task ${taskId}`);
    } catch (error) {
      this.logger.warn(`Failed to clear cache for task ${taskId}: ${error.message}`);
    }
  }

  private getBaseLogPath(task: any): string | null {
    const logLink = task.logLink || task.log_link;
    if (!logLink) {
      return null;
    }

    if (logLink.startsWith('file://')) {
      return logLink.replace(/\/main\.log$/, '/');
    }
    
    if (logLink.includes('main.log')) {
      return logLink.replace(/main\.log$/, '');
    }

    return null;
  }

  private buildPanicLogLink(basePath: string | null, deviceSn: string, issueNumber: number): string | null {
    if (!basePath || !deviceSn) {
      return null;
    }

    const issueNumberStr = String(issueNumber).padStart(8, '0');
    const timestamp = new Date().toISOString().slice(0, 14).replace(/[-T]/g, '');
    
    const panicLogName = `${timestamp}-${issueNumberStr}_${deviceSn}_hisi_logs`;
    
    if (basePath.startsWith('file://')) {
      return `${basePath}${panicLogName}`;
    }
    
    return `${basePath}${panicLogName}`;
  }

  private async findLatestPanicLog(task: any): Promise<string | null> {
    const baseLogPath = this.getBaseLogPath(task);
    if (!baseLogPath) {
      this.logger.warn(`[findLatestPanicLog] 无法获取基础日志路径`);
      return null;
    }

    const listResult = await this.logReaderService.listFiles(baseLogPath, '_hisi_logs$');
    
    if (!listResult.success || !listResult.files || listResult.files.length === 0) {
      this.logger.warn(`[findLatestPanicLog] 未找到hisi_logs文件: ${listResult.error}`);
      return null;
    }

    const sortedFiles = listResult.files.sort((a, b) => {
      return b.localeCompare(a);
    });

    const latestFile = sortedFiles[0];
    const normalizedBasePath = baseLogPath.endsWith('/') ? baseLogPath : `${baseLogPath}/`;
    const fullPath = `${normalizedBasePath}${latestFile}`;

    this.logger.log(`[findLatestPanicLog] 找到最新的hisi_logs文件: ${fullPath}`);
    return fullPath;
  }
}
