import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { DTSService } from '../dts/dts.service.js';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { IssueSeverityType, IssueCriticalType, IssueDomainType } from '../../generated/prisma';
import { getStartTimeFromEnv } from '../utils/date-range.util.js';

/**
 * 时间范围接口
 */
interface TimeRange {
  startTime: number;  // 开始时间戳(毫秒)
  endTime: number;    // 结束时间戳(毫秒)
}

@Injectable()
export class IssuesScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IssuesScheduler.name);
  private readonly isSchedulerEnabled: boolean;
  private readonly syncIntervalDays: number;
  private readonly syncIntervalSeconds: number;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(
    private prisma: PrismaService,
    private dtsService: DTSService,
    private configService: ConfigService,
  ) {
    // 从环境变量读取是否启用定时任务,默认启用
    this.isSchedulerEnabled = this.configService.get<string>('ENABLE_ISSUE_SYNC') !== 'false';
    // 从环境变量读取时间分片大小,默认3天
    this.syncIntervalDays = parseInt(this.configService.get<string>('SYNC_INTERVAL_DAYS') || '3');
    // 从环境变量读取同步周期(秒),默认86400秒(24小时)
    this.syncIntervalSeconds = parseInt(this.configService.get<string>('DTS_SYNC_INTERVAL') || '86400');
    this.logger.log(`[DTS_DATA_UPDATE] Issue sync scheduler enabled: ${this.isSchedulerEnabled}`);
    this.logger.log(`[DTS_DATA_UPDATE] Sync interval days: ${this.syncIntervalDays}`);
    this.logger.log(`[DTS_DATA_UPDATE] Sync interval seconds: ${this.syncIntervalSeconds}`);
    
    // 读取并验证数据更新范围配置
    const dataRange = this.configService.get<string>('DTS_DATA_RANGE') || '6month';
    this.logger.log(`[DTS_DATA_UPDATE] DTS data range: ${dataRange}`);
  }

  /**
   * 模块初始化时启动间隔任务
   */
  onModuleInit() {
    if (!this.isSchedulerEnabled) {
      this.logger.log('[DTS_DATA_UPDATE] Scheduler is disabled, skipping interval task registration');
      return;
    }

    // 启动间隔任务
    const intervalMs = this.syncIntervalSeconds * 1000;
    this.intervalId = setInterval(() => {
      this.handleSync();
    }, intervalMs);
    
    this.logger.log(`[DTS_DATA_UPDATE] Interval task started with interval ${this.syncIntervalSeconds} seconds (${intervalMs}ms)`);
    
    // 立即执行一次同步
    this.logger.log('[DTS_DATA_UPDATE] Starting initial sync on startup...');
    this.handleSync();
  }

  /**
   * 模块销毁时清理间隔任务
   */
  onModuleDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.logger.log('[DTS_DATA_UPDATE] Interval task stopped');
    }
  }

  /**
   * 执行DTS数据同步
   * 由间隔任务调用
   */
  async handleSync() {
    if (!this.isSchedulerEnabled) {
      this.logger.debug('[DTS_DATA_UPDATE] Issue sync scheduler is disabled, skipping...');
      return;
    }

    this.logger.log('[DTS_DATA_UPDATE] Starting issue sync from DTS...');
    const syncStartTime = Date.now();

    try {
      // 计算时间范围: 从环境变量读取数据范围
      const now = dayjs();
      const dataStartTime = getStartTimeFromEnv(this.configService.get<string>('DTS_DATA_RANGE'), '6month');
      const startTimestamp = dataStartTime.valueOf();
      const endTimestamp = now.valueOf();

      this.logger.log(`[DTS_DATA_UPDATE] Syncing issues from ${dayjs(dataStartTime).format('YYYY-MM-DD')} to ${now.format('YYYY-MM-DD')}`);

      // 获取所有项目
      const projects = await this.dtsService.getAllProjects();
      
      if (projects.length === 0) {
        this.logger.warn('[DTS_DATA_UPDATE] No projects configured for sync');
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
          this.logger.log(`[DTS_DATA_UPDATE] Syncing project: ${project.name} (ID: ${project.id})`);
          
          // 将时间范围分割为多个3天片段
          const timeIntervals = this.splitTimeRange(
            { startTime: startTimestamp, endTime: endTimestamp },
            this.syncIntervalDays
          );
          
          this.logger.log(`[DTS_DATA_UPDATE] Split into ${timeIntervals.length} time intervals for project ${project.name}`);
          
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
              this.logger.debug(`[DTS_DATA_UPDATE] Fetched ${data.length} issues from interval ${dayjs(interval.startTime).format('YYYY-MM-DD')} to ${dayjs(interval.endTime).format('YYYY-MM-DD')}`);
            } catch (error) {
              this.logger.error(`[DTS_DATA_UPDATE] Failed to query interval: ${error.message}`);
              errors.push(`Interval query failed: ${error.message}`);
            }
          }
          
          totalQueried += allIssues.length;
          this.logger.log(`[DTS_DATA_UPDATE] Total fetched ${allIssues.length} issues from project ${project.name}`);
          
          // 去重数据
          const uniqueIssues = this.deduplicateIssues(allIssues);
          this.logger.log(`[DTS_DATA_UPDATE] After deduplication: ${uniqueIssues.length} unique issues`);
          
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
              this.logger.error(`[DTS_DATA_UPDATE] Failed to upsert issue: ${error.message}`, error.stack);
              errors.push(`Issue upsert failed: ${error.message}`);
            }
          }
        } catch (error) {
          this.logger.error(`[DTS_DATA_UPDATE] Failed to sync project ${project.name}: ${error.message}`, error.stack);
          errors.push(`Project ${project.name} sync failed: ${error.message}`);
        }
      }

      const duration = Date.now() - syncStartTime;
      this.logger.log(`[DTS_DATA_UPDATE] Issue sync completed. Queried: ${totalQueried}, Filtered: ${totalFiltered}, Synced: ${totalSynced}, Duration: ${duration}ms`);

      // 记录同步日志
      if (errors.length > 0) {
        await this.recordSyncLog(totalSynced, 'FAILED', errors.join('\n'));
      } else {
        await this.recordSyncLog(totalSynced, 'SUCCESS');
      }
    } catch (error) {
      this.logger.error(`[DTS_DATA_UPDATE] Issue sync failed: ${error.message}`, error.stack);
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
      this.logger.warn(`[DTS_DATA_UPDATE] [SKIP] Missing required field: issueNumber`);
      return false;
    }

    // 检查issueNumber是否已存在
    const existingIssue = await this.prisma.issue.findUnique({
      where: { issueNumber: issueData.issueNumber },
      select: { issueNumber: true }
    });

    // 提取用户ID
    const assigneeId = issueData.assigneeId || null;
    const rVersion = issueData.rVersion || '';

    // 验证用户并获取PL/XM
    const userValidation = await this.validateUsers(assigneeId, rVersion);
    
    if (!userValidation.isValid) {
      this.logger.warn(`[DTS_DATA_UPDATE] [SKIP] Issue ${issueData.issueNumber}: ${userValidation.reason}`);
      return false;
    }

    // 构建Issue数据
    const issue = {
      issueNumber: issueData.issueNumber,
      description: issueData.description || '',
      domain: this.mapDomain(issueData.domain || projectName),
      severity: this.mapSeverity(issueData.severity),
      tags: issueData.tags || [],
      status: issueData.status,
      rVersion: issueData.rVersion,
      bVersion: issueData.bVersion,
      assigneeId: userValidation.assigneeId,
      assigneeName: userValidation.assigneeName,
      plId: userValidation.plId,
      xmId: userValidation.xmId,
      plannedResolutionTime: null,
      criticalType: this.mapCriticalType(issueData.criticalType),
      impactScope: issueData.impactScope || '',
      rootCause: issueData.rootCause || '',
      progress: issueData.progress || '',
      parentNo: issueData.parentNo || '',
    };

    try {
      if (existingIssue) {
        // issueNumber已存在，根据DTS_COLUMN_MAP动态更新字段
        this.logger.debug(`[DTS_DATA_UPDATE] Updating existing issue: ${issue.issueNumber}`);
        this.logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

        // 解析DTS_COLUMN_MAP，根据keys动态构建更新数据
        const columnMapStr = this.configService.get<string>('DTS_COLUMN_MAP') || '{}';
        const columnMap = JSON.parse(columnMapStr);
        const dbFieldMap: Record<string, string> = { version: 'rVersion' };
        
        const updateData: any = {};
        for (const key of Object.keys(columnMap)) {
          if (key === 'issueNumber') continue;
          const dbField = dbFieldMap[key] || key;
          if (issue[dbField as keyof typeof issue] !== undefined) {
            updateData[dbField] = issue[dbField as keyof typeof issue];
          }
        }

        await this.prisma.issue.update({
          where: { issueNumber: issue.issueNumber },
          data: updateData,
        });

        this.logger.debug(`[DTS_DATA_UPDATE] Successfully updated issue: ${issue.issueNumber}`);
        this.logger.debug(`  Updated fields: ${Object.keys(updateData).join(', ')}`);
        return true;
      }

      // issueNumber不存在，插入新记录
      this.logger.debug(`[DTS_DATA_UPDATE] Inserting issue: ${issue.issueNumber}`);
      this.logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

      await this.prisma.issue.create({
        data: issue,
      });

      this.logger.debug(`[DTS_DATA_UPDATE] Successfully inserted issue: ${issue.issueNumber}`);
      return true;
    } catch (error: any) {
      this.logger.error(`[DTS_DATA_UPDATE] [INSERT FAILED] Issue ${issueData.issueNumber}: ${error.message}`);
      this.logger.error(`[DTS_DATA_UPDATE] [INSERT FAILED] Data: ${JSON.stringify(issue, null, 2)}`);
      this.logger.error(`[DTS_DATA_UPDATE] [INSERT FAILED] Original data: ${JSON.stringify(issueData, null, 2)}`);
      throw error;
    }
  }

  /**
   * 验证用户并获取用户email
   * @param assigneeId 责任人ID（User表的id字段）
   * @param rVersion R版本
   * @returns 验证结果，包含assigneeId、plId、xmId（都是email）或assigneeName
   */
  private async validateUsers(
    assigneeId: string | null,
    rVersion: string
  ): Promise<{
    isValid: boolean;
    assigneeId?: string | null;
    assigneeName?: string | null;
    plId?: string | null;
    xmId?: string | null;
    reason?: string;
  }> {
    // 查询Version记录获取覆盖范围
    const version = await this.prisma.version.findFirst({
      where: { rVersion },
      select: { coverageScope: true }
    });

    const isFullScope = version?.coverageScope === 'FULL_SCOPE';

    // 检查assigneeId
    if (!assigneeId) {
      if (isFullScope) {
        // 全域模式：允许没有assigneeId
        return {
          isValid: true,
          assigneeId: null,
          assigneeName: null,
          plId: null,
          xmId: null
        };
      }
      return { isValid: false, reason: 'Missing assignee ID' };
    }
    
    // 查询assignee的email
    const assigneeUser = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { email: true }
    });
    
    // 如果在User表中找不到用户
    if (!assigneeUser) {
      if (isFullScope) {
        // 全域模式：允许用户不存在，将assigneeId保存到assigneeName，置空assigneeId/plId/xmId
        this.logger.debug(`[DTS_DATA_UPDATE] Assignee not found in User table (FULL_SCOPE): ${assigneeId}, saving to assigneeName`);
        return {
          isValid: true,
          assigneeId: null,
          assigneeName: assigneeId, // 将原始的assigneeId保存到assigneeName
          plId: null,
          xmId: null
        };
      }
      return { isValid: false, reason: `Assignee not found in User table: ${assigneeId}` };
    }

    // 获取PL和XM（通过assignee的组关系）
    let plId: string | null = null;
    let xmId: string | null = null;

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
      assigneeName: null,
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
      this.logger.log(`[DTS_DATA_UPDATE] Sync log recorded: ${status}, count: ${totalCount}`);
    } catch (error) {
      this.logger.error(`[DTS_DATA_UPDATE] Failed to record sync log: ${error.message}`, error.stack);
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
