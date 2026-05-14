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
    this.logger.log(`[getConsistStatistics] 开始获取统计信息, taskId: ${taskId}`);

    const cacheKey = `${this.CACHE_PREFIX}${taskId}`;
    try {
      const cachedData = await this.redisService.getClient().get(cacheKey);
      if (cachedData) {
        this.logger.log(`[getConsistStatistics] 缓存命中，直接返回缓存数据, taskId: ${taskId}`);
        return JSON.parse(cachedData);
      }
      this.logger.log(`[getConsistStatistics] 缓存未命中，继续获取新数据, taskId: ${taskId}`);
    } catch (error) {
      this.logger.warn(`[getConsistStatistics] 获取缓存失败: ${error.message}, taskId: ${taskId}`);
    }

    this.logger.log(`[getConsistStatistics] 从数据库获取任务信息, taskId: ${taskId}`);
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      this.logger.warn(`[getConsistStatistics] 任务不存在, taskId: ${taskId}`);
      return null;
    }
    this.logger.log(`[getConsistStatistics] 任务信息获取成功, taskId: ${taskId}, test_type: ${task.test_type}`);

    const statistics = await this.getStatisticsFromTask(task);
    if (statistics) {
      this.logger.log(`[getConsistStatistics] 统计信息获取成功，开始缓存, taskId: ${taskId}, panicCount: ${statistics.panicCount}`);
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
    this.logger.log(`[getStatisticsFromTask] 开始处理任务统计, task.id: ${task.id}, task.task_id: ${task.task_id}, test_type: ${task.test_type}, deviceSn: ${task.deviceSn}`);
    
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
      this.logger.warn(`[getStatisticsFromTask] Task is not a stability test, test_type: ${task.test_type}`);
      return null;
    }

    if (!task.deviceSn) {
      this.logger.warn(`[getStatisticsFromTask] Task missing device_sn`);
      return null;
    }

    this.logger.log(`[getStatisticsFromTask] 开始解析统计日志`);
    const statistics = await this.parseStatisticsLog(task);
    
    if (statistics) {
      this.logger.log(`[getStatisticsFromTask] 统计数据解析成功, panicCount: ${statistics.panicCount}, fsckCount: ${statistics.fsckCount}`);
      await this.writeIssuesToDatabase(task, statistics);
    } else {
      this.logger.warn(`[getStatisticsFromTask] 统计数据解析失败或为空`);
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

    const deviceType = await this.getDeviceTypeFromDevice(task.deviceSn);
    const testcaseInfo = await this.getTestCaseInfoForStabilityTask(task);
    const panicLogLink = await this.findLatestPanicLog(task);
    
    let nextId = await this.getNextBaseTestResultId();

    for (const issue of issues) {
      if (await this.hasDuplicateIssue(task.id, issue.type, issue.count)) {
        this.logger.log(`Duplicate issue detected for task ${task.id}, issue type ${issue.type}, count ${issue.count}. Skipping...`);
        continue;
      }

      try {
        const resultType = this.mapIssueTypeToResultType(issue.type);
        
        const createdRecord = await this.prisma.baseTestResult.create({
          data: {
            id: nextId,
            task: BigInt(task.id),
            version: task.flashVersion || task.flash_version || task.ohosVersion || task.ohos_version || 'Unknown',
            deviceType: deviceType,
            sn: task.deviceSn,
            testcaseId: BigInt(testcaseInfo.id),
            testsuite: testcaseInfo.suiteName || task.test_type || 'STABILITY',
            testcase: testcaseInfo.name || task.test_type || 'Stability Test',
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

        this.logger.log(`Successfully wrote issue ${issue.type} to BaseTestResult for task ${task.id} with id ${createdRecord.id}`);
        nextId = nextId + BigInt(1);
      } catch (error) {
        this.logger.error(`Failed to write issue ${issue.type} to database: ${error.message}`);
      }
    }

    try {
      await this.redisService.getClient().set(cacheKey, JSON.stringify(currentCounts), 'EX', this.CACHE_TTL);
    } catch (error) {
      this.logger.warn(`Failed to cache last counts for task ${task.id}: ${error.message}`);
    }
  }

  private async getNextBaseTestResultId(): Promise<bigint> {
    try {
      const maxIdRecord = await this.prisma.baseTestResult.aggregate({
        _max: {
          id: true,
        },
      });

      const maxId = maxIdRecord._max.id;
      if (maxId !== null) {
        return maxId + BigInt(1);
      }
    } catch (error) {
      this.logger.warn(`[getNextBaseTestResultId] Failed to get max id: ${error.message}`);
    }

    return BigInt(1);
  }

  private async getDeviceTypeFromDevice(deviceSn: string): Promise<string> {
    if (!deviceSn) {
      return 'Unknown';
    }

    try {
      const device = await this.prisma.device.findUnique({
        where: { sn: deviceSn },
        select: { deviceModel: true },
      });

      if (device && device.deviceModel) {
        this.logger.log(`[getDeviceTypeFromDevice] Found device model ${device.deviceModel} for sn ${deviceSn}`);
        return device.deviceModel;
      }
    } catch (error) {
      this.logger.warn(`[getDeviceTypeFromDevice] Failed to find device for sn ${deviceSn}: ${error.message}`);
    }

    return 'Unknown';
  }

  private async getTestCaseInfoForStabilityTask(task: any): Promise<{ id: number; name: string; suiteName: string }> {
    const testType = task.test_type || task.testType;
    
    try {
      const testcase = await this.prisma.testCase.findFirst({
        where: {
          testType: testType as any,
        },
        select: {
          id: true,
          name: true,
          suiteName: true,
        },
      });

      if (testcase) {
        this.logger.log(`[getTestCaseInfoForStabilityTask] Found testcase ${testcase.id} (${testcase.name}) for test type ${testType}`);
        return {
          id: Number(testcase.id),
          name: testcase.name,
          suiteName: testcase.suiteName,
        };
      }
    } catch (error) {
      this.logger.warn(`[getTestCaseInfoForStabilityTask] Failed to find testcase for test type ${testType}: ${error.message}`);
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
        name: true,
        suiteName: true,
      },
    });

    if (fallbackTestCase) {
      this.logger.log(`[getTestCaseInfoForStabilityTask] Using fallback testcase ${fallbackTestCase.id} (${fallbackTestCase.name}) for stability task`);
      return {
        id: Number(fallbackTestCase.id),
        name: fallbackTestCase.name,
        suiteName: fallbackTestCase.suiteName,
      };
    }

    return {
      id: 1,
      name: 'Stability Test',
      suiteName: 'STABILITY',
    };
  }

  private async hasDuplicateIssue(taskId: number, issueType: IssueType, count: number): Promise<boolean> {
    try {
      const existingCount = await this.prisma.baseTestResult.count({
        where: {
          task: BigInt(taskId),
          issueType: issueType,
        },
      });

      if (existingCount >= count) {
        return true;
      }
    } catch (error) {
      this.logger.warn(`[hasDuplicateIssue] Failed to check for duplicates: ${error.message}`);
    }

    return false;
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
    
    this.logger.log(`[parseStatisticsLog] 开始解析统计日志, deviceSn: ${deviceSn}, createdAt: ${createdAt}`);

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
      this.logger.log(`[parseStatisticsLog] 未找到日志链接，使用默认路径`);
      const pullTime = this.formatPullTime(createdAt);
      logPath = `/shared2/device_test_log/log/${deviceSn}/${pullTime}/monitor/statistics.log`;
    }

    this.logger.log(`[parseStatisticsLog] 统计日志路径: ${logPath}`);

    try {
      this.logger.log(`[parseStatisticsLog] 开始读取日志文件`);
      const readResult = await this.readLogFileWithRetry(logPath);
      
      if (!readResult.success) {
        this.logger.warn(`[parseStatisticsLog] 统计日志文件读取失败: ${readResult.error}`);
        return this.getDefaultStatistics(createdAt);
      }

      const logContent = readResult.content || '';
      this.logger.log(`[parseStatisticsLog] 日志文件读取成功, 内容长度: ${logContent.length}`);
      
      if (logContent.length === 0) {
        this.logger.warn(`[parseStatisticsLog] 日志文件内容为空`);
      }

      const statistics = this.parseLogContent(logContent, createdAt);

      this.logger.log(`[parseStatisticsLog] 日志解析完成, panicCount: ${statistics.panicCount}, fsckCount: ${statistics.fsckCount}`);
      return statistics;
    } catch (error) {
      this.logger.error(`[parseStatisticsLog] 解析统计日志失败: ${error.message}`);
      return this.getDefaultStatistics(createdAt);
    }
  }

  private async readLogFileWithRetry(logPath: string, maxRetries: number = 0, delayMs: number = 3000): Promise<{
    success: boolean;
    content?: string;
    error?: string;
  }> {
    let readResult = await this.logReaderService.readLogFile(logPath);
    
    if (readResult.success) {
      return readResult;
    }

    if (maxRetries <= 0) {
      return readResult;
    }

    for (let i = 1; i <= maxRetries; i++) {
      this.logger.log(`[readLogFileWithRetry] 日志文件读取失败，第 ${i} 次重试, 等待 ${delayMs}ms`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
      readResult = await this.logReaderService.readLogFile(logPath);
      
      if (readResult.success) {
        this.logger.log(`[readLogFileWithRetry] 第 ${i} 次重试成功`);
        return readResult;
      }
    }

    return readResult;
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
    const statisticsCacheKey = `${this.CACHE_PREFIX}${taskId}`;
    const lastCountsCacheKey = `${this.CACHE_PREFIX}lastCounts:${taskId}`;
    this.logger.log(`[clearStatisticsCache] 开始清除缓存, taskId: ${taskId}, statisticsCacheKey: ${statisticsCacheKey}, lastCountsCacheKey: ${lastCountsCacheKey}`);
    try {
      await this.redisService.getClient().del(statisticsCacheKey);
      await this.redisService.getClient().del(lastCountsCacheKey);
      this.logger.log(`[clearStatisticsCache] 缓存清除成功, taskId: ${taskId}`);
    } catch (error) {
      this.logger.warn(`[clearStatisticsCache] 缓存清除失败: ${error.message}, taskId: ${taskId}`);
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
