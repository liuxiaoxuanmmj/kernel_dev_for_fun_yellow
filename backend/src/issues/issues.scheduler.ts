import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { DTSService } from '../dts/dts.service.js';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { IssueSeverityType, IssueCriticalType } from '../../generated/prisma';

@Injectable()
export class IssuesScheduler {
  private readonly logger = new Logger(IssuesScheduler.name);
  private readonly isSchedulerEnabled: boolean;

  constructor(
    private prisma: PrismaService,
    private dtsService: DTSService,
    private configService: ConfigService,
  ) {
    // 从环境变量读取是否启用定时任务,默认启用
    this.isSchedulerEnabled = this.configService.get<string>('ENABLE_ISSUE_SYNC') !== 'false';
    this.logger.log(`Issue sync scheduler enabled: ${this.isSchedulerEnabled}`);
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

      let totalSynced = 0;
      const errors: string[] = [];

      // 遍历所有项目进行同步
      for (const project of projects) {
        try {
          this.logger.log(`Syncing project: ${project.name} (ID: ${project.id})`);
          
          // 从DTS查询问题单数据
          const { total, data } = await this.dtsService.queryIssues(
            project.id,
            startTimestamp,
            endTimestamp,
          );

          this.logger.log(`Fetched ${data.length} issues from project ${project.name}`);

          // 批量更新/插入问题单数据
          for (const issueData of data) {
            try {
              await this.upsertIssue(issueData, project.name);
              totalSynced++;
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
      this.logger.log(`Issue sync completed. Total synced: ${totalSynced}, Duration: ${duration}ms`);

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
      domain: issueData.domain || projectName,
      severity: this.mapSeverity(issueData.severity),
      tags: issueData.tags || [],
      status: issueData.status || '待处理',
      version: issueData.version || '',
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
}
