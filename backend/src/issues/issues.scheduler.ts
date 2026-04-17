import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { DTSService } from '../dts/dts.service.js';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { IssueSeverityType, IssueCriticalType, IssueDomainType } from '../../generated/prisma';

/**
 * 时间范围接口
 */
interface TimeRange {
  startTime: number;  // 开始时间戳(毫秒)
  endTime: number;    // 结束时间戳(毫秒)
}

@Injectable()
export class IssuesScheduler {
  private readonly logger = new Logger(IssuesScheduler.name);
  private readonly isSchedulerEnabled: boolean;
  private readonly syncIntervalDays: number;

  constructor(
    private prisma: PrismaService,
    private dtsService: DTSService,
    private configService: ConfigService,
  ) {
    // 从环境变量读取是否启用定时任务,默认启用
    this.isSchedulerEnabled = this.configService.get<string>('ENABLE_ISSUE_SYNC') !== 'false';
    // 从环境变量读取时间分片大小,默认3天
    this.syncIntervalDays = parseInt(this.configService.get<string>('SYNC_INTERVAL_DAYS') || '3');
    this.logger.log(`Issue sync scheduler enabled: ${this.isSchedulerEnabled}`);
    this.logger.log(`Sync interval days: ${this.syncIntervalDays}`);
  }

  /**
   * 每2小时执行一次DTS数据同步
   * Cron表达式: 0 *\/2 * * * 表示每2小时的第0分钟执行
   */
  @Cron('0 */2 * * *', {
    name: 'syncIssuesFromDTS',
  })
  async handleSync() {
    if (!this.isSchedulerEnabled) {
      this.logger.debug('Issue sync scheduler is disabled, skipping...');
      return;
    }

    this.logger.log('Starting issue sync from DTS...');
    const startTime = Date.now();

    try {
      // 计算时间范围: 当前时间 - 6个月
      const now = dayjs();
      const sixMonthsAgo = now.subtract(6, 'month');
      const startTimestamp = sixMonthsAgo.valueOf();
      const endTimestamp = now.valueOf();

      this.logger.log(`Syncing issues from ${sixMonthsAgo.format('YYYY-MM-DD')} to ${now.format('YYYY-MM-DD')}`);

      // 获取所有项目
      const projects = this.dtsService.getAllProjects();
      
      if (projects.length === 0) {
        this.logger.warn('No projects configured for sync');
        await this.recordSyncLog(0, 'FAILED', 'No projects configured for sync');
        return;
      }

      // 获取已存在的用户ID集合
      const existingUserIds = await this.getExistingUserIds();
      this.logger.log(`Loaded ${existingUserIds.size} existing user IDs`);

      let totalQueried = 0;
      let totalFiltered = 0;
      let totalSynced = 0;
      const errors: string[] = [];

      // 遍历所有项目进行同步
      for (const project of projects) {
        try {
          this.logger.log(`Syncing project: ${project.name} (ID: ${project.id})`);
          
          // 将时间范围分割为多个3天片段
          const timeIntervals = this.splitTimeRange(
            { startTime: startTimestamp, endTime: endTimestamp },
            this.syncIntervalDays
          );
          
          this.logger.log(`Split into ${timeIntervals.length} time intervals for project ${project.name}`);
          
          // 收集所有时间片段的数据
          const allIssues: any[] = [];
          for (const interval of timeIntervals) {
            try {
              const { data } = await this.dtsService.queryIssues(
                project.id,
                interval.startTime,
                interval.endTime,
              );
              allIssues.push(...data);
              this.logger.debug(`Fetched ${data.length} issues from interval ${dayjs(interval.startTime).format('YYYY-MM-DD')} to ${dayjs(interval.endTime).format('YYYY-MM-DD')}`);
            } catch (error) {
              this.logger.error(`Failed to query interval: ${error.message}`);
              errors.push(`Interval query failed: ${error.message}`);
            }
          }
          
          totalQueried += allIssues.length;
          this.logger.log(`Total fetched ${allIssues.length} issues from project ${project.name}`);
          
          // 去重数据
          const uniqueIssues = this.deduplicateIssues(allIssues);
          this.logger.log(`After deduplication: ${uniqueIssues.length} unique issues`);
          
          // 筛选并插入数据
          for (const issueData of uniqueIssues) {
            const filterResult = this.filterIssueData(issueData, existingUserIds);
            
            if (filterResult.isValid) {
              try {
                await this.upsertIssue(issueData, project.name);
                totalSynced++;
              } catch (error) {
                this.logger.error(`Failed to upsert issue: ${error.message}`, error.stack);
                errors.push(`Issue upsert failed: ${error.message}`);
              }
            } else {
              totalFiltered++;
            }
          }
        } catch (error) {
          this.logger.error(`Failed to sync project ${project.name}: ${error.message}`, error.stack);
          errors.push(`Project ${project.name} sync failed: ${error.message}`);
        }
      }

      const duration = Date.now() - startTime;
      this.logger.log(`Issue sync completed. Queried: ${totalQueried}, Filtered: ${totalFiltered}, Synced: ${totalSynced}, Duration: ${duration}ms`);

      // 记录同步日志
      if (errors.length > 0) {
        await this.recordSyncLog(totalSynced, 'FAILED', errors.join('\n'));
      } else {
        await this.recordSyncLog(totalSynced, 'SUCCESS');
      }
    } catch (error) {
      this.logger.error(`Issue sync failed: ${error.message}`, error.stack);
      await this.recordSyncLog(0, 'FAILED', error.message);
    }
  }

  /**
   * 更新或插入问题单数据
   */
  private async upsertIssue(issueData: any, projectName: string) {
    // 验证必要字段
    if (!issueData.issueNumber) {
      throw new Error('Missing required field: issueNumber');
    }

    // 构建Issue数据
    const issue = {
      issueNumber: issueData.issueNumber,
      description: issueData.description || '',
      domain: this.mapDomain(issueData.domain || projectName),
      severity: this.mapSeverity(issueData.severity),
      tags: issueData.tags || [],
      status: issueData.status || '待处理',
      rVersion: issueData.rVersion || issueData.version || '',
      bVersion: issueData.bVersion || '',
      assigneeId: issueData.assigneeId || issueData.assignee || 'unknown',
      plId: issueData.plId || issueData.pl || issueData.assigneeId || issueData.assignee || 'unknown',
      xmId: issueData.xmId || issueData.xm || issueData.plId || issueData.pl || issueData.assigneeId || issueData.assignee || 'unknown',
      plannedResolutionTime: issueData.plannedResolutionTime 
        ? new Date(issueData.plannedResolutionTime) 
        : new Date(),
      criticalType: this.mapCriticalType(issueData.criticalType),
      impactScope: issueData.impactScope || '',
      rootCause: issueData.rootCause || '',
      progress: issueData.progress || '',
      parentNo: issueData.parentNo || '',
    };

    // 使用upsert更新或插入
    await this.prisma.issue.upsert({
      where: { issueNumber: issue.issueNumber },
      update: issue,
      create: issue,
    });
  }

  /**
   * 映射严重程度
   */
  private mapSeverity(severity: string): IssueSeverityType {
    const severityMap: Record<string, IssueSeverityType> = {
      '致命': IssueSeverityType.FATAL,
      '严重': IssueSeverityType.SEVERE,
      '一般': IssueSeverityType.GENERAL,
      '提示': IssueSeverityType.HINT,
      'CRITICAL': IssueSeverityType.FATAL,
      'FATAL': IssueSeverityType.FATAL,
      'MAJOR': IssueSeverityType.SEVERE,
      'GENERAL': IssueSeverityType.GENERAL,
      'MINOR': IssueSeverityType.HINT,
      'HINT': IssueSeverityType.HINT,
    };
    return severityMap[severity] || IssueSeverityType.GENERAL;
  }

  /**
   * 映射关键问题类型
   */
  private mapCriticalType(criticalType: string): IssueCriticalType | null {
    if (!criticalType) return null;
    const typeMap: Record<string, IssueCriticalType> = {
      '性能功耗专项': IssueCriticalType.PERFORMANCE_POWER,
      '2D专项': IssueCriticalType.TWO_D,
      '稳定性专项': IssueCriticalType.STABILITY,
      'PERFORMANCE_POWER': IssueCriticalType.PERFORMANCE_POWER,
      'TWO_D': IssueCriticalType.TWO_D,
      'STABILITY': IssueCriticalType.STABILITY,
    };
    return typeMap[criticalType] || null;
  }

  /**
   * 记录同步日志
   */
  private async recordSyncLog(totalCount: number, status: string, errorMsg?: string) {
    try {
      await this.prisma.issueSyncLog.create({
        data: {
          syncTime: new Date(),
          totalCount,
          status,
          errorMsg: errorMsg || null,
        },
      });
      this.logger.log(`Sync log recorded: ${status}, count: ${totalCount}`);
    } catch (error) {
      this.logger.error(`Failed to record sync log: ${error.message}`, error.stack);
    }
  }

  /**
   * 将时间范围分割为多个时间片段
   * @param totalRange 总时间范围
   * @param intervalDays 每个片段的天数，默认3天
   * @returns 时间片段数组
   */
  private splitTimeRange(totalRange: TimeRange, intervalDays: number = 3): TimeRange[] {
    const intervals: TimeRange[] = [];
    const intervalMs = intervalDays * 24 * 60 * 60 * 1000; // 转换为毫秒
    
    let currentStart = totalRange.startTime;
    
    // 处理边界情况：空范围或负范围
    if (totalRange.endTime <= totalRange.startTime) {
      this.logger.warn('Invalid time range: endTime must be greater than startTime');
      return [];
    }
    
    while (currentStart < totalRange.endTime) {
      let currentEnd = currentStart + intervalMs;
      
      // 确保最后一个片段不超过结束时间
      if (currentEnd > totalRange.endTime) {
        currentEnd = totalRange.endTime;
      }
      
      intervals.push({
        startTime: currentStart,
        endTime: currentEnd,
      });
      
      currentStart = currentEnd;
    }
    
    this.logger.debug(`Split time range into ${intervals.length} intervals of ${intervalDays} days`);
    return intervals;
  }

  /**
   * 将领域字符串映射为枚举值
   * @param domain 领域字符串
   * @returns 领域枚举值
   */
  private mapDomain(domain: string): IssueDomainType {
    const domainMap: Record<string, IssueDomainType> = {
      '存储': IssueDomainType.STORAGE,
      '性能': IssueDomainType.PERFORMANCE,
      '稳定性': IssueDomainType.STABILITY,
      '功能': IssueDomainType.FUNCTION,
      '兼容性': IssueDomainType.COMPATIBILITY,
      '可靠性': IssueDomainType.RELIABILITY,
      '安全': IssueDomainType.SECURITY,
      '其他': IssueDomainType.OTHER,
      'STORAGE': IssueDomainType.STORAGE,
      'PERFORMANCE': IssueDomainType.PERFORMANCE,
      'STABILITY': IssueDomainType.STABILITY,
      'FUNCTION': IssueDomainType.FUNCTION,
      'COMPATIBILITY': IssueDomainType.COMPATIBILITY,
      'RELIABILITY': IssueDomainType.RELIABILITY,
      'SECURITY': IssueDomainType.SECURITY,
      'OTHER': IssueDomainType.OTHER,
    };
    return domainMap[domain] || IssueDomainType.OTHER;
  }

  /**
   * 从taskLog中提取匹配ID
   * @param taskLog 任务日志内容
   * @returns 匹配ID或null
   */
  private extractMatchId(taskLog: string): string | null {
    // 正则匹配: "MO人员实施修改,处理人:XXX YYY,"
    // 提取YYY部分作为匹配ID
    const pattern = /MO人员实施修改,处理人:[^,]+\s([^,]+),/;
    const match = taskLog.match(pattern);
    return match ? match[1].trim() : null;
  }

  /**
   * 获取User表中所有已存在的用户ID
   * @returns 用户ID集合
   */
  private async getExistingUserIds(): Promise<Set<string>> {
    const users = await this.prisma.user.findMany({
      select: { id: true }
    });
    return new Set(users.map(u => u.id));
  }

  /**
   * 筛选问题单数据
   * @param issueData 问题单数据
   * @param existingUserIds 已存在的用户ID集合
   * @returns 筛选结果
   */
  private filterIssueData(
    issueData: any,
    existingUserIds: Set<string>
  ): { isValid: boolean; matchedUserId?: string; reason?: string } {
    // 1. 检查flowLog字段是否存在
    if (!issueData.flowLog || !Array.isArray(issueData.flowLog)) {
      return { isValid: false, reason: 'Missing flowLog field' };
    }
    
    // 2. 遍历flowLog查找匹配
    for (const flowItem of issueData.flowLog) {
      const taskLog = flowItem.taskLog;
      if (!taskLog) continue;
      
      // 3. 匹配并提取ID
      const matchId = this.extractMatchId(taskLog);
      if (matchId) {
        // 4. 验证用户ID是否存在
        if (existingUserIds.has(matchId)) {
          this.logger.debug(`Issue ${issueData.issueNumber} matched user: ${matchId}`);
          return { isValid: true, matchedUserId: matchId };
        }
      }
    }
    
    const reason = 'No valid MO modification record found';
    this.logger.debug(`Issue ${issueData.issueNumber} filtered: ${reason}`);
    return { isValid: false, reason };
  }

  /**
   * 去重问题单数据
   * @param issues 问题单数组
   * @returns 去重后的问题单数组
   */
  private deduplicateIssues(issues: any[]): any[] {
    const seen = new Set<string>();
    return issues.filter(issue => {
      const key = issue.issueNumber as string;
      if (seen.has(key)) {
        this.logger.debug(`Duplicate issue found: ${key}`);
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}
