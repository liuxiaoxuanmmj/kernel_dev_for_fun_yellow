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
    
    // 读取并验证数据更新范围配置
    const dataRange = this.configService.get<string>('DTS_DATA_RANGE') || '6month';
  }

  /**
   * 模块初始化时启动间隔任务
   */
  onModuleInit() {
    if (!this.isSchedulerEnabled) {
      return;
    }

    // 启动间隔任务
    const intervalMs = this.syncIntervalSeconds * 1000;
    this.intervalId = setInterval(() => {
      this.handleSync();
    }, intervalMs);
    
    
    // 立即执行一次同步
    this.handleSync();
  }

  /**
   * 模块销毁时清理间隔任务
   */
  onModuleDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * 执行DTS数据同步
   * 由间隔任务调用
   */
  async handleSync() {
    if (!this.isSchedulerEnabled) {
      return;
    }

    const syncStartTime = Date.now();

    try {
      // 计算时间范围: 从环境变量读取数据范围
      const now = dayjs();
      const dataStartTime = getStartTimeFromEnv(this.configService.get<string>('DTS_DATA_RANGE'), '6month');
      const startTimestamp = dataStartTime.valueOf();
      const endTimestamp = now.valueOf();


      // 获取所有项目
      const projects = await this.dtsService.getAllProjects();
      
      if (projects.length === 0) {
        await this.recordSyncLog(0, 'FAILED', 'No projects configured for sync');
        return;
      }

      let totalQueried = 0;
      let totalFiltered = 0;
      let totalSynced = 0;
      const errors: string[] = [];

      // 收集所有项目的issue数据
      const allProjectIssues: any[] = [];

      // 遍历所有项目进行同步
      for (const project of projects) {
        try {
          
          // 将时间范围分割为多个3天片段
          const timeIntervals = this.splitTimeRange(
            { startTime: startTimestamp, endTime: endTimestamp },
            this.syncIntervalDays
          );
          
          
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
            } catch (error) {
              this.logger.error(`[DTS_DATA_UPDATE] Failed to query interval: ${error.message}`);
              errors.push(`Interval query failed: ${error.message}`);
            }
          }
          
          totalQueried += allIssues.length;
          
          // 为每个issue添加projectName
          const issuesWithProject = allIssues.map(issue => ({
            ...issue,
            projectName: project.name
          }));
          allProjectIssues.push(...issuesWithProject);
          
        } catch (error) {
          this.logger.error(`[DTS_DATA_UPDATE] Failed to sync project ${project.name}: ${error.message}`, error.stack);
          errors.push(`Project ${project.name} sync failed: ${error.message}`);
        }
      }

      // 去重数据
      const uniqueIssues = this.deduplicateIssues(allProjectIssues);
      
      // 按createdAt从小到大排序
      const sortedIssues = uniqueIssues.sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aTime - bTime;
      });
      
      // 筛选并插入数据
      for (const issueData of sortedIssues) {
        try {
          const success = await this.upsertIssue(issueData, issueData.projectName);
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

      const duration = Date.now() - syncStartTime;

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
      return false;
    }

    // 检查issueNumber是否已存在
    const existingIssue = await this.prisma.issue.findUnique({
      where: { issueNumber: issueData.issueNumber },
      select: { issueNumber: true }
    });

    // 提取用户ID
    const assigneeId = issueData.assigneeId || null;
    // version字段已由DTSService.applyColumnMapping动态映射（根据sProdRNoName/sProdCNoName/sProdBNoName字段）
    const versionName = issueData.version || '';

    // 验证用户并获取PL/XM
    const userValidation = await this.validateUsers(assigneeId, versionName);
    
    if (!userValidation.isValid) {
      return false;
    }

    // 构建Issue数据
    // 先查询Version表获取versionId
    let versionId: number | null = null;
    if (versionName) {
      const versionRecord = await this.prisma.version.findFirst({
        where: { version: versionName },
        select: { id: true }
      });
      versionId = versionRecord?.id || null;
    }

    // 提取影响版本（从applyColumnMapping映射后的字段，已是数组）
    // 再次过滤NA值，防止外部直接传入["NA"]
    const affectedVersions = (issueData.affectedVersions || [])
      .filter((v: string) => v && v.trim() !== '' && v.trim().toUpperCase() !== 'NA');

    const issue = {
      issueNumber: issueData.issueNumber,
      description: issueData.description || '',
      domain: this.mapDomain(issueData.domain || projectName),
      severity: this.mapSeverity(issueData.severity),
      tags: issueData.tags || [],
      status: issueData.status,
      versionId: versionId,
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
      affectedVersions: affectedVersions,
      createdAt: issueData.createdAt ? new Date(issueData.createdAt) : new Date(),
    };

    try {
      if (existingIssue) {
        // issueNumber已存在，根据DTS_COLUMN_MAP动态更新字段
        this.logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

        // 解析DTS_COLUMN_MAP，根据keys动态构建更新数据
        const columnMapStr = this.configService.get<string>('DTS_COLUMN_MAP') || '{}';
        const columnMap = JSON.parse(columnMapStr);
        const dbFieldMap: Record<string, string> = {};
        
        const updateData: any = {};
        for (const key of Object.keys(columnMap)) {
          if (key === 'issueNumber') continue;
          
          const dbField = dbFieldMap[key] || key;
          if (issue[dbField as keyof typeof issue] !== undefined) {
            updateData[dbField] = issue[dbField as keyof typeof issue];
          }
        }

        // version字段已在DTSService.applyColumnMapping中根据versionType动态映射
        // 使用已在构建issue对象时查询到的versionId
        if (versionId !== null) {
          updateData.versionId = versionId;
        }

        // 更新affectedVersions字段
        if (affectedVersions.length > 0) {
          updateData.affectedVersions = affectedVersions;
        }

        await this.prisma.issue.update({
          where: { issueNumber: issue.issueNumber },
          data: updateData,
        });

        this.logger.debug(`  Updated fields: ${Object.keys(updateData).join(', ')}`);

        // 维护IssueGroup分组关系（更新时也检查）
        await this.maintainIssueGroup(issue.issueNumber, issue.parentNo || null, versionId);

        return true;
      }

      // issueNumber不存在，插入新记录
      this.logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

      await this.prisma.issue.create({
        data: issue,
      });

      // 维护IssueGroup分组关系
      await this.maintainIssueGroup(issue.issueNumber, issue.parentNo || null, versionId);

      return true;
    } catch (error: any) {
      throw error;
    }
  }

  /**
   * 维护IssueGroup分组关系
   * @param issueNumber 问题单编号
   * @param parentNo 父问题单编号
   * @param versionId 版本ID
   */
  private async maintainIssueGroup(issueNumber: string, parentNo: string | null, versionId: number | null): Promise<void> {
    try {
      // 检查issueNumber是否已存在分组记录
      const existingGroup = await this.prisma.issueGroup.findUnique({
        where: { issueNumber }
      });

      if (existingGroup) { return; }

      let familyId: number;

      // 查询Version表获取problemVersion（版本名称）
      let problemVersion = '';
      if (versionId !== null) {
        const versionRecord = await this.prisma.version.findUnique({
          where: { id: versionId },
          select: { version: true }
        });
        problemVersion = versionRecord?.version || '';
      }

      if (!parentNo || parentNo.trim() === '') {
        // 无父单，生成新的familyId
        const maxFamilyId = await this.prisma.issueGroup.aggregate({
          _max: { familyId: true }
        });
        familyId = (maxFamilyId._max.familyId || 0) + 1;
      } else {
        // 有父单，查询父单的familyId
        const parentGroup = await this.prisma.issueGroup.findUnique({
          where: { issueNumber: parentNo }
        });

        if (!parentGroup) {
          // 父单不存在，生成新familyId并记录警告
          const maxFamilyId = await this.prisma.issueGroup.aggregate({
            _max: { familyId: true }
          });
          familyId = (maxFamilyId._max.familyId || 0) + 1;
        } else {
          // 继承父单familyId
          familyId = parentGroup.familyId;
        }
      }

      // 插入分组记录
      await this.prisma.issueGroup.create({
        data: {
          familyId,
          issueNumber,
          problemVersion,
        }
      });

      // 更新Issue表的family字段
      await this.prisma.issue.update({
        where: { issueNumber },
        data: { family: familyId }
      });

    } catch (error: any) {
      // 捕获唯一约束冲突（并发场景），视为成功
      if (error.code === 'P2002') {
        return;
      }
      throw error;
    }
  }

  /**
   * 验证用户并获取用户email
   * @param assigneeId 责任人ID（User表的id字段）
   * @param versionName 版本名称
   * @returns 验证结果，包含assigneeId、plId、xmId（都是email）或assigneeName
   */
  private async validateUsers(
    assigneeId: string | null,
    versionName: string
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
      where: { version: versionName },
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
