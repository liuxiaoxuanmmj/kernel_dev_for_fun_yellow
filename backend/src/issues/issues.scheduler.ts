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
            try {
              const success = await this.upsertIssue(issueData, project.name);
              if (success) {
                totalSynced++;
              } else {
                totalFiltered++;
              }
            } catch (error) {
              this.logger.error(`Failed to upsert issue: ${error.message}`, error.stack);
              errors.push(`Issue upsert failed: ${error.message}`);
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
   * @returns true表示成功插入，false表示跳过
   */
  private async upsertIssue(issueData: any, projectName: string): Promise<boolean> {
    // 验证必要字段
    if (!issueData.issueNumber) {
      this.logger.warn(`[SKIP] Missing required field: issueNumber`);
      return false;
    }

    // 提取用户ID（从flowLog匹配得到的ID）
    const assigneeId = issueData.matchedUserId || null;

    // 验证用户并获取PL/XM
    const userValidation = await this.validateUsers(assigneeId);
    
    if (!userValidation.isValid) {
      this.logger.warn(`[SKIP] Issue ${issueData.issueNumber}: ${userValidation.reason}`);
      return false;
    }

    // 构建Issue数据
    const issue = {
      issueNumber: issueData.issueNumber,
      description: issueData.description || '',
      domain: this.mapDomain(issueData.domain || projectName),
      severity: this.mapSeverity(issueData.severity),
      tags: issueData.tags || [],
      status: issueData.status || '待处理',
      rVersion: issueData.rVersion,
      bVersion: issueData.bVersion,
      assigneeId: userValidation.assigneeId!,
      plId: userValidation.plId!,
      xmId: userValidation.xmId!,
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

    return true;
  }

  /**
   * 验证用户并获取用户email
   * @param assigneeId 责任人ID（User表的id字段）
   * @returns 验证结果，包含assigneeId、plId、xmId（都是email）
   */
  private async validateUsers(
    assigneeId: string | null
  ): Promise<{
    isValid: boolean;
    assigneeId?: string;
    plId?: string;
    xmId?: string;
    reason?: string;
  }> {
    // 检查assigneeId
    if (!assigneeId) {
      return { isValid: false, reason: 'Missing assignee ID' };
    }
    
    // 查询assignee的email
    const assigneeUser = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { email: true }
    });
    
    if (!assigneeUser) {
      return { isValid: false, reason: `Assignee not found in User table: ${assigneeId}` };
    }

    // 获取PL和XM（通过assignee的组关系）
    let plId = '';
    let xmId = '';

    // 如果责任人是某个组的成员，取该组的PL和XM
    const assigneeWithGroups = await this.prisma.user.findUnique({
      where: { email: assigneeUser.email },
      include: {
        groupsAsMember: {
          include: {
            xmteam: true,
          },
        },
      },
    });

    if (assigneeWithGroups && assigneeWithGroups.groupsAsMember && assigneeWithGroups.groupsAsMember.length > 0) {
      const group = assigneeWithGroups.groupsAsMember[0];
      if (group.plId) plId = group.plId;
      if (group.xmteam && group.xmteam.xmId) {
        xmId = group.xmteam.xmId;
      }
    }

    return {
      isValid: true,
      assigneeId: assigneeUser.email,
      plId,
      xmId
    };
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
   * 去重问题单数据
   * @param issues 问题单数组
   * @returns 去重后的问题单数组
   */
  private deduplicateIssues(issues: any[]): any[] {
    const seen = new Set<string>();
    return issues.filter(issue => {
      // 检查 issue 是否有效
      if (!issue || !issue.issueNumber) {
        try {
          const issueStr = issue ? JSON.stringify(issue).substring(0, 100) : 'null/undefined';
          this.logger.warn(`[DEDUP] Invalid issue found: ${issueStr}`);
        } catch (e) {
          this.logger.warn(`[DEDUP] Invalid issue found (cannot stringify)`);
        }
        return false;
      }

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
