import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { RedisService } from '../redis/redis.service';
import { TaskStatusService } from './task-status.service';

export interface ConsistStatistics {
  panicCount: number;
  anomalyCount: number;
  fsckCount: number;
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

    if (task.test_type !== 'KERNEL_STABILITY') {
      this.logger.warn(`Task ${taskId} is not a CONSIST test, test_type: ${task.test_type}`);
      return null;
    }

    if (!task.device_sn || !task.device_ip) {
      this.logger.warn(`Task ${taskId} missing device_sn or device_ip`);
      return null;
    }

    const statistics = await this.parseStatisticsLog(
      task.device_sn,
      task.device_ip,
      task.created_at,
    );

    if (statistics) {
      try {
        await this.redisService.getClient().set(
          cacheKey,
          JSON.stringify(statistics),
          'EX',
          this.CACHE_TTL,
        );
        this.logger.log(`Cached statistics for task ${taskId}`);
      } catch (error) {
        this.logger.warn(`Failed to cache statistics for task ${taskId}: ${error.message}`);
      }
    }

    return statistics;
  }

  private async parseStatisticsLog(
    deviceSn: string,
    deviceIp: string,
    createdAt: string | Date,
  ): Promise<ConsistStatistics | null> {
    this.logger.log(`Parsing statistics log for device ${deviceSn}`);

    const pullTime = this.formatPullTime(createdAt);
    const logPath = `/shared2/device_test_log/log/${deviceSn}/${pullTime}/monitor/statistics.log`;

    this.logger.log(`Statistics log path: ${logPath}`);

    try {
      if (!fs.existsSync(logPath)) {
        this.logger.warn(`Statistics log file not found: ${logPath}`);
        return this.getDefaultStatistics(createdAt);
      }

      const logContent = fs.readFileSync(logPath, 'utf-8');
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
      const lines = logContent.split('\n');
      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        try {
          const jsonData: StatisticsLogData = JSON.parse(trimmedLine);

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
        } catch {
          this.logger.debug(`Skipping non-JSON line: ${trimmedLine.substring(0, 50)}...`);
        }
      }

      result.lastUpdated = new Date().toISOString();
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
}
