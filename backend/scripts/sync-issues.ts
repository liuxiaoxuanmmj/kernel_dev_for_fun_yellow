#!/usr/bin/env node
/**
 * 手动同步DTS问题单到数据库的脚本
 *
 * 使用方法:
 *   npm run sync-issues
 *   或
 *   node scripts/sync-issues.ts
 *
 * 功能说明:
 *   1. 将6个月时间范围分割为3天片段
 *   2. 分片查询DTS系统问题单数据
 *   3. 解析flowLog字段，筛选包含"MO人员实施修改"的问题单
 *   4. 验证处理人ID在User表中存在
 *   5. 使用upsert策略增量更新数据库（issueNumber相同则更新，不同则插入）
 *   6. 记录同步日志到issue_sync_log表
 *
 * 新增功能:
 *   - 时间范围分片查询（解决API 3天限制）
 *   - 基于flowLog的数据筛选
 *   - 用户ID验证
 *   - 增量更新策略（不再清空表）
 *
 * 环境变量:
 *   DATABASE_URL - 数据库连接URL
 *   DTS_URL_PREFIX - DTS系统URL前缀
 *   DTS_PROJECT_ID_MAP - 项目ID映射配置
 *   SYNC_INTERVAL_DAYS - 时间分片大小（默认3天）
 *
 * 注意事项:
 *   - 使用upsert策略，issueNumber相同则更新，不同则插入
 *   - 同步时间范围为当前时间往前推6个月
 *   - 同步结果会记录到issue_sync_log表中
 *   - 多次运行脚本，数据会累积增加而非覆盖
 */

import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { DTSService } from '../src/dts/dts.service';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { IssueSeverityType, IssueCriticalType, IssueDomainType } from '../generated/prisma';
import { getStartTimeFromEnv } from '../src/utils/date-range.util';

const logger = new Logger('SyncIssuesScript');

/**
 * 时间范围接口
 */
interface TimeRange {
  startTime: number;  // 开始时间戳(毫秒)
  endTime: number;    // 结束时间戳(毫秒)
}

class IssueSyncScript {
  private prisma: PrismaService;
  private dtsService: DTSService;
  private configService: ConfigService;
  private syncIntervalDays: number;

  constructor() {
    this.prisma = new PrismaService();
    this.configService = new ConfigService();
    this.dtsService = new DTSService(this.configService, this.prisma);
    // 从环境变量读取时间分片大小,默认3天
    this.syncIntervalDays = parseInt(this.configService.get<string>('SYNC_INTERVAL_DAYS') || '3');
    logger.log(`Sync interval days: ${this.syncIntervalDays}`);
    
    // 读取并验证数据更新范围配置
    const dataRange = this.configService.get<string>('DTS_DATA_RANGE') || '6month';
    logger.log(`DTS data range: ${dataRange}`);
  }

  /**
   * 执行同步
   */
  async sync() {
    logger.log('Starting manual issue sync from DTS...');
    const startTime = Date.now();

    try {
      // 计算时间范围: 从环境变量读取数据范围
      const now = dayjs();
      const startTime = getStartTimeFromEnv(this.configService.get<string>('DTS_DATA_RANGE'), '6month');
      const startTimestamp = startTime.valueOf();
      const endTimestamp = now.valueOf();

      logger.log(`Syncing issues from ${dayjs(startTime).format('YYYY-MM-DD')} to ${now.format('YYYY-MM-DD')}`);

      // 获取所有项目
      const projects = await this.dtsService.getAllProjects();
      
      if (projects.length === 0) {
        logger.warn('No projects configured for sync');
        await this.recordSyncLog(0, 'FAILED', 'No projects configured for sync');
        return;
      }

      // 获取已存在的用户ID集合
      const existingUserIds = await this.getExistingUserIds();
      logger.log(`Loaded ${existingUserIds.size} existing user IDs`);

      let totalQueried = 0;
      let totalFiltered = 0;
      let totalSynced = 0;
      const errors: string[] = [];

      // 收集所有项目的issue数据
      const allProjectIssues: any[] = [];

      // 遍历所有项目进行同步
      for (const project of projects) {
        try {
          logger.log(`Syncing project: ${project.name} (ID: ${project.id})`);
          
          // 将时间范围分割为多个3天片段
          const timeIntervals = this.splitTimeRange(
            { startTime: startTimestamp, endTime: endTimestamp },
            this.syncIntervalDays
          );
          
          logger.log(`Split into ${timeIntervals.length} time intervals for project ${project.name}`);
          
          // 收集所有时间片段的数据
          const allIssues: any[] = [];
          for (const interval of timeIntervals) {
            try {
              // 添加请求详情日志
              logger.debug(`[API_REQUEST] Preparing to query DTS API`);
              logger.debug(`  Project: ${project.name} (ID: ${project.id})`);
              logger.debug(`  Time range: ${dayjs(interval.startTime).format('YYYY-MM-DD')} to ${dayjs(interval.endTime).format('YYYY-MM-DD')}`);
              logger.debug(`  Timestamp: ${new Date().toISOString()}`);

              const { data } = await this.dtsService.queryIssues(
                project.id,
                interval.startTime,
                interval.endTime,
              );
              allIssues.push(...data);

              // 添加数据统计日志
              logger.log(`[STATS] Interval completed: fetched ${data.length} issues, total ${allIssues.length} in project ${project.name}`);
              logger.debug(`Fetched ${data.length} issues from interval ${dayjs(interval.startTime).format('YYYY-MM-DD')} to ${dayjs(interval.endTime).format('YYYY-MM-DD')}`);
            } catch (error: any) {
              // 增强API调用错误处理
              logger.error(`[API_ERROR] Failed to query interval`);
              logger.error(`  Project: ${project.name} (ID: ${project.id})`);
              logger.error(`  Time range: ${dayjs(interval.startTime).format('YYYY-MM-DD')} to ${dayjs(interval.endTime).format('YYYY-MM-DD')}`);
              logger.error(`  Error: ${error.message}`);
              logger.error(`  Stack: ${error.stack}`);
              errors.push(`Interval query failed: ${error.message}`);
            }
          }
          
          totalQueried += allIssues.length;
          logger.log(`Total fetched ${allIssues.length} issues from project ${project.name}`);
          
          // 为每个issue添加projectName
          const issuesWithProject = allIssues.map(issue => ({
            ...issue,
            projectName: project.name
          }));
          allProjectIssues.push(...issuesWithProject);
          
          logger.log(`[STATS] Project ${project.name} completed: total issues collected`);
        } catch (error: any) {
          logger.error(`Failed to sync project ${project.name}: ${error.message}`);
          errors.push(`Project ${project.name} sync failed: ${error.message}`);
        }
      }

      // 去重数据
      const uniqueIssues = this.deduplicateIssues(allProjectIssues);
      logger.log(`After deduplication: ${uniqueIssues.length} unique issues`);
      
      // 按createdAt从小到大排序
      const sortedIssues = uniqueIssues.sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aTime - bTime;
      });
      logger.log(`Sorted ${sortedIssues.length} issues by createdAt (ascending)`);
      
      // 筛选并插入数据
      for (const issueData of sortedIssues) {
        try {
          const success = await this.upsertIssue(issueData, issueData.projectName);
          if (success) {
            totalSynced++;
          } else {
            totalFiltered++;
          }
        } catch (error: any) {
          // 增强数据库操作错误处理
          logger.error(`[DB_ERROR] Failed to upsert issue`);
          logger.error(`  IssueNumber: ${issueData.issueNumber}`);
          logger.error(`  Error: ${error.message}`);
          logger.error(`  Stack: ${error.stack}`);
          errors.push(`Issue upsert failed: ${error.message}`);
        }
      }

      const duration = Date.now() - startTime;
      logger.log(`Issue sync completed. Queried: ${totalQueried}, Filtered: ${totalFiltered}, Synced: ${totalSynced}, Duration: ${duration}ms`);

      // 记录同步日志
      if (errors.length > 0) {
        await this.recordSyncLog(totalSynced, 'FAILED', errors.join('\n'));
      } else {
        await this.recordSyncLog(totalSynced, 'SUCCESS');
      }

      logger.log('Manual sync finished successfully');
    } catch (error: any) {
      logger.error(`Issue sync failed: ${error.message}`);
      await this.recordSyncLog(0, 'FAILED', error.message);
      throw error;
    } finally {
      await this.prisma.$disconnect();
    }
  }

  /**
   * 更新或插入问题单数据
   * @returns true表示成功插入，false表示跳过
   */
  private async upsertIssue(issueData: any, projectName: string): Promise<boolean> {
    try {
      // 验证必要字段
      if (!issueData.issueNumber) {
        logger.warn(`[DTS_DATA_UPDATE] [SKIP] Missing required field: issueNumber`);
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
        logger.warn(`[DTS_DATA_UPDATE] [SKIP] Issue ${issueData.issueNumber}: ${userValidation.reason}`);
        return false;
      }

      // 查询Version表获取versionId
      const versionRecord = await this.prisma.version.findFirst({
        where: { version: versionName },
        select: { id: true }
      });
      const versionId = versionRecord?.id || null;

      // 提取影响版本（从applyColumnMapping映射后的字段，已是数组）
      // 再次过滤NA值，防止外部直接传入["NA"]
      const affectedVersions = (issueData.affectedVersions || [])
        .filter((v: string) => v && v.trim() !== '' && v.trim().toUpperCase() !== 'NA');

      // 构建Issue数据
      const issue = {
        issueNumber: issueData.issueNumber,
        description: issueData.description || '',
        domain: this.mapDomain(issueData.domain || projectName),
        severity: this.mapSeverity(issueData.severity),
        tags: issueData.tags || [],
        status: issueData.status,
        versionId,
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

      if (existingIssue) {
        logger.debug(`[DTS_DATA_UPDATE] Updating existing issue: ${issue.issueNumber}`);
        logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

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

        logger.debug(`[DTS_DATA_UPDATE] Successfully updated issue: ${issue.issueNumber}`);
        logger.debug(`  Updated fields: ${Object.keys(updateData).join(', ')}`);

        // 维护IssueGroup分组关系（更新时也检查）
        await this.maintainIssueGroup(issue.issueNumber, issue.parentNo || null, versionId);

        return true;
      }

      logger.debug(`[DTS_DATA_UPDATE] Inserting issue: ${issue.issueNumber}`);
      logger.debug(`  Assignee: ${issue.assigneeId || issue.assigneeName}, PL: ${issue.plId}, XM: ${issue.xmId}`);

      await this.prisma.issue.create({
        data: issue,
      });

      // 维护IssueGroup分组关系
      await this.maintainIssueGroup(issue.issueNumber, issue.parentNo || null, versionId);

      logger.debug(`[DTS_DATA_UPDATE] Successfully inserted issue: ${issue.issueNumber}`);
      return true;
    } catch (error: any) {
      logger.error(`[DTS_DATA_UPDATE] [INSERT FAILED] Issue ${issueData.issueNumber || 'UNKNOWN'}: ${error.message}`);
      logger.error(`[DTS_DATA_UPDATE] [INSERT FAILED] Data: ${JSON.stringify(issueData, null, 2)}`);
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
   * @param versionName R版本名称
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
        logger.debug(`Assignee not found in User table (FULL_SCOPE): ${assigneeId}, saving to assigneeName`);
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
   * 映射领域类型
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
      'STORAGE': IssueDomainType.STORAGE,
      'PERFORMANCE': IssueDomainType.PERFORMANCE,
      'STABILITY': IssueDomainType.STABILITY,
      'FUNCTION': IssueDomainType.FUNCTION,
      'COMPATIBILITY': IssueDomainType.COMPATIBILITY,
      'RELIABILITY': IssueDomainType.RELIABILITY,
      'SECURITY': IssueDomainType.SECURITY,
    };
    return domainMap[domain] || IssueDomainType.OTHER;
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
  private mapCriticalType(criticalType?: string): IssueCriticalType | null {
    if (!criticalType) return null;
    
    const typeMap: Record<string, IssueCriticalType> = {
      'PERFORMANCE_POWER': IssueCriticalType.PERFORMANCE_POWER,
      'TWO_D': IssueCriticalType.TWO_D,
      'STABILITY': IssueCriticalType.STABILITY,
      '性能功耗专项': IssueCriticalType.PERFORMANCE_POWER,
      '2D专项': IssueCriticalType.TWO_D,
      '稳定性专项': IssueCriticalType.STABILITY,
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
    } catch (error: any) {
      logger.error(`Failed to record sync log: ${error.message}`);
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
      logger.warn('Invalid time range: endTime must be greater than startTime');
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
    
    logger.debug(`Split time range into ${intervals.length} intervals of ${intervalDays} days`);
    return intervals;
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
          logger.warn(`[DEDUP] Invalid issue found: ${issueStr}`);
        } catch (e) {
          logger.warn(`[DEDUP] Invalid issue found (cannot stringify)`);
        }
        return false;
      }

      const key = issue.issueNumber as string;
      if (seen.has(key)) {
        logger.debug(`Duplicate issue found: ${key}`);
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}

// 执行同步
async function main() {
  const script = new IssueSyncScript();
  try {
    await script.sync();
    process.exit(0);
  } catch (error) {
    process.exit(1);
  }
}

main();
