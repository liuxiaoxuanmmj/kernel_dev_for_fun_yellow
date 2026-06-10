import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryIssuesDto } from './dto/query-issues.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { IssueDomainType } from '../../generated/prisma';
import dayjs from 'dayjs';
import axios from 'axios';
import * as https from 'node:https';

@Injectable()
export class IssuesService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}


  /**
   * 获取所有版本列表（实时从数据库查询，不使用缓存）
   * @returns 版本列表
   */
  async getVersions() {
    const versions = await this.prisma.version.findMany({
      where: { isActive: true },
      select: { id: true, version: true, versionType: true, isActive: true },
      orderBy: { id: 'asc' },
    });
    
    return versions.map(v => ({
      id: v.id,
      name: v.version,
      versionType: v.versionType,
      isActive: v.isActive,
    }));
  }

  private async getVersionName(versionId: number): Promise<string | null> {
    const version = await this.prisma.version.findUnique({
      where: { id: versionId },
      select: { version: true }
    });
    return version?.version || null;
  }

  /**
   * 查询问题单列表
   * @param query 查询参数
   * @returns 问题单列表和总数
   */
  async queryIssues(query: QueryIssuesDto) {
    const {
      versionId,
      startDate,
      endDate,
      page = 1,
      pageSize = 10,
      issueNumbers,
      domains,
      tags,
      severities,
      versions,
      bVersions,
      assignees,
      statuses,
      xms,
      pls,
      criticalType,
      affectedVersions,
      hideClosed,
    } = query;

    // 构建where条件
    const where: any = {};

    if (versionId) {
      where.versionId = versionId;
    }

    // 时间范围筛选
    if (startDate || endDate) {
      where.plannedResolutionTime = {};
      if (startDate) {
        where.plannedResolutionTime.gte = new Date(startDate);
      }
      if (endDate) {
        where.plannedResolutionTime.lte = new Date(endDate);
      }
    }

    // 问题单号筛选（模糊匹配）
    if (issueNumbers && issueNumbers.length > 0) {
      where.OR = issueNumbers.map(num => ({
        issueNumber: { contains: num, mode: 'insensitive' }
      }));
    }

    // 领域筛选
    if (domains && domains.length > 0) {
      where.domain = { in: domains };
    }

    // 标签筛选
    if (tags && tags.length > 0) {
      where.tags = { hasSome: tags };
    }

    // 严重程度筛选
    if (severities && severities.length > 0) {
      where.severity = { in: severities };
    }

    if (versions && versions.length > 0) {
      const versionIds = versions.map(v => parseInt(v, 10)).filter(id => !isNaN(id));
      if (versionIds.length > 0) {
        where.versionId = { in: versionIds };
      }
    }

    // B版本列表筛选
    if (bVersions && bVersions.length > 0) {
      where.bVersion = { in: bVersions };
    }

    // 责任人筛选（模糊匹配）
    if (assignees && assignees.length > 0) {
      const assigneeUsers = await this.prisma.user.findMany({
        where: {
          OR: assignees.map(assignee => ({
            OR: [
              { email: { contains: assignee, mode: 'insensitive' } },
              { username: { contains: assignee, mode: 'insensitive' } },
              { displayName: { contains: assignee, mode: 'insensitive' } },
            ],
          })),
        },
        select: { email: true },
      });
      const assigneeEmails = assigneeUsers.map(u => u.email);
      if (assigneeEmails.length > 0) {
        where.assigneeId = { in: assigneeEmails };
      } else {
        // 如果没有找到匹配的用户，使用一个不存在的email确保查询结果为空
        where.assigneeId = { in: ['__NON_EXISTENT_USER__'] };
      }
    }

    // 状态筛选（需要考虑hideClosed）
    if (hideClosed) {
      // 如果有状态筛选，从中排除"关闭"和"撤销"
      if (statuses && statuses.length > 0) {
        const filteredStatuses = statuses.filter(s => s !== '关闭' && s !== '撤销');
        if (filteredStatuses.length > 0) {
          where.status = { in: filteredStatuses };
        } else {
          // 如果筛选后为空，则排除关闭和撤销状态
          where.status = { notIn: ['关闭', '撤销'] };
        }
      } else {
        // 没有状态筛选，直接排除关闭和撤销状态
        where.status = { notIn: ['关闭', '撤销'] };
      }
    } else if (statuses && statuses.length > 0) {
      // 不隐藏关闭，只使用状态筛选
      where.status = { in: statuses };
    }

    // XM筛选
    if (xms && xms.length > 0) {
      where.xmId = { in: xms };
    }

    // PL筛选（模糊匹配）
    if (pls && pls.length > 0) {
      const plUsers = await this.prisma.user.findMany({
        where: {
          OR: pls.map(pl => ({
            OR: [
              { email: { contains: pl, mode: 'insensitive' } },
              { username: { contains: pl, mode: 'insensitive' } },
              { displayName: { contains: pl, mode: 'insensitive' } },
            ],
          })),
        },
        select: { email: true },
      });
      const plEmails = plUsers.map(u => u.email);
      if (plEmails.length > 0) {
        where.plId = { in: plEmails };
      } else {
        // 如果没有找到匹配的用户，使用一个不存在的email确保查询结果为空
        where.plId = { in: ['__NON_EXISTENT_USER__'] };
      }
    }

    // 关键问题标记筛选
    if (criticalType) {
      where.criticalType = criticalType;
    }

    // 影响版本筛选（数组包含筛选）
    if (affectedVersions && affectedVersions.length > 0) {
      where.affectedVersions = { hasSome: affectedVersions };
    }

    // 查询总数
    const total = await this.prisma.issue.count({ where });

    // 查询数据
    const data = await this.prisma.issue.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        assignee: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        pl: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        xm: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        issueGroupByFamily: {
          select: {
            id: true,
            problemVersion: true,
            isWarning: true,
          },
        },
      },
    });

    // 获取所有family ID，批量查询所有相关的IssueGroup记录
    const familyIds = data
      .map(issue => issue.family)
      .filter((id): id is bigint => id !== null);
    
    let issueGroupWarningsMap: Record<string, Record<string, boolean>> = {};
    // 改用issueNumber作为key的映射
    let issueGroupByIssueNumberMap: Record<string, Record<string, {
      problemVersion: string;
      reviewConclusion: string | null;
      reviewTime: Date | null;
      isWarning: boolean | null;
      legacyIssue: string | null;
    }>> = {};
    
    if (familyIds.length > 0) {
      // 先查询这些family ID对应的IssueGroup记录，获取familyId
      const issueGroupsByFamilyId = await this.prisma.issueGroup.findMany({
        where: {
          id: { in: familyIds },
        },
        select: {
          id: true,
          familyId: true,
        },
      });
      
      // 构建 familyId 到所有关联的 issue.family (IssueGroup.id) 的映射
      const familyIdToFamilyIdsMap = new Map<string, bigint[]>();
      issueGroupsByFamilyId.forEach(group => {
        if (group.familyId) {
          const existing = familyIdToFamilyIdsMap.get(group.familyId) || [];
          existing.push(group.id);
          familyIdToFamilyIdsMap.set(group.familyId, existing);
        }
      });
      
      // 获取所有唯一的familyId
      const uniqueFamilyIds = Array.from(familyIdToFamilyIdsMap.keys());
      
      // 查询所有相同familyId的IssueGroup记录
      const allIssueGroups = await this.prisma.issueGroup.findMany({
        where: {
          familyId: { in: uniqueFamilyIds },
        },
        select: {
          familyId: true,
          problemVersion: true,
          isWarning: true,
          reviewConclusion: true,
          reviewTime: true,
          legacyIssue: true,
          issueNumber: true,
        },
      });
      
      // 构建预警映射：{familyId: {version: isWarning}}
      // 构建IssueGroup映射：{familyId: {issueNumber: issueGroupData}}
      allIssueGroups.forEach(group => {
        if (group.familyId) {
          const familyIds = familyIdToFamilyIdsMap.get(group.familyId);
          if (familyIds) {
            familyIds.forEach(familyId => {
              const familyIdStr = familyId.toString();
              if (!issueGroupWarningsMap[familyIdStr]) {
                issueGroupWarningsMap[familyIdStr] = {};
              }
              if (!issueGroupByIssueNumberMap[familyIdStr]) {
                issueGroupByIssueNumberMap[familyIdStr] = {};
              }
              if (group.problemVersion) {
                if (group.isWarning !== null) {
                  issueGroupWarningsMap[familyIdStr][group.problemVersion] = group.isWarning;
                }
                // 用issueNumber作为key
                issueGroupByIssueNumberMap[familyIdStr][group.issueNumber] = {
                  problemVersion: group.problemVersion,
                  reviewConclusion: group.reviewConclusion,
                  reviewTime: group.reviewTime,
                  isWarning: group.isWarning,
                  legacyIssue: group.legacyIssue,
                };
              }
            });
          }
        }
      });
    }

    // 为每个issue添加issueGroupWarnings字段和issueGroupData字段
    const dataWithWarnings = data.map(issue => {
      const familyIdStr = issue.family?.toString();
      return {
        ...issue,
        issueGroupWarnings: familyIdStr ? issueGroupWarningsMap[familyIdStr] || {} : {},
        issueGroupData: familyIdStr ? issueGroupByIssueNumberMap[familyIdStr] || {} : {},
      };
    });

    return {
      data: dataWithWarnings,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 根据ID获取问题单详情
   * @param id 问题单ID
   * @returns 问题单详情
   */
  async getIssueById(id: number) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        assignee: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        pl: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        xm: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with id ${id} not found`);
    }

    return issue;
  }

  /**
   * 获取所有标签列表
   * @returns 标签列表
   */
  async getTags() {
    return await this.prisma.problemTag.findMany({
      select: {
        id: true,
        name: true,
        description: true,
      },
    });
  }

  /**
   * 获取所有领域列表
   * @returns 领域列表
   */
  async getDomains() {
    return Object.values(IssueDomainType);
  }

  async getUsers(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        assigneeId: true,
      },
      distinct: ['assigneeId'],
    });
    
    const userIds = issues.map(item => item.assigneeId).filter(id => id !== null) as string[];
    if (userIds.length === 0) {
      return [];
    }
    
    return await this.prisma.user.findMany({
      where: {
        email: { in: userIds },
      },
      select: {
        email: true,
        username: true,
        displayName: true,
      },
    });
  }

  async getStatuses(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const statuses = await this.prisma.issue.findMany({
      where,
      select: {
        status: true,
      },
      distinct: ['status'],
    });
    return statuses.map(item => item.status);
  }

  async getBVersions(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const versions = await this.prisma.issue.findMany({
      where,
      select: {
        bVersion: true,
      },
      distinct: ['bVersion'],
    });
    return versions
      .map(item => item.bVersion)
      .filter(version => version && version.trim() !== '');
  }

  async getAffectedVersions(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        affectedVersions: true,
      },
    });
    
    const versionSet = new Set<string>();
    issues.forEach(issue => {
      if (issue.affectedVersions && Array.isArray(issue.affectedVersions)) {
        issue.affectedVersions.forEach(v => {
          if (v && v.trim() !== '') {
            versionSet.add(v);
          }
        });
      }
    });
    
    return Array.from(versionSet).sort();
  }

  async getXMUsers(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        xmId: true,
      },
      distinct: ['xmId'],
    });
    
    const userIds = issues
      .map(item => item.xmId)
      .filter(id => id !== null) as string[];
    
    if (userIds.length === 0) {
      return [];
    }
    
    return await this.prisma.user.findMany({
      where: {
        email: { in: userIds },
      },
      select: {
        email: true,
        username: true,
        displayName: true,
      },
    });
  }

  async getPLUsers(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        plId: true,
      },
      distinct: ['plId'],
    });
    
    const userIds = issues
      .map(item => item.plId)
      .filter(id => id !== null) as string[];
    
    if (userIds.length === 0) {
      return [];
    }
    
    return await this.prisma.user.findMany({
      where: {
        email: { in: userIds },
      },
      select: {
        email: true,
        username: true,
        displayName: true,
      },
    });
  }

  async getIssueNumbers(versionId?: number) {
    const where: any = {};
    if (versionId) {
      where.versionId = versionId;
    }
    
    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        issueNumber: true,
      },
      distinct: ['issueNumber'],
    });
    return issues.map(item => item.issueNumber);
  }

  /**
   * 获取所有状态列表
        role: 'XM',
      },
      select: {
        email: true,
        username: true,
        displayName: true,
      },
    });
  }

  /**
   * 更新问题单
   * @param id 问题单ID
   * @param updateIssueDto 更新数据
   * @returns 更新后的问题单
   */
  async updateIssue(id: number, updateIssueDto: UpdateIssueDto) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with id ${id} not found`);
    }

    const updateData: any = {};

    if (updateIssueDto.description) {
      updateData.description = updateIssueDto.description;
    }
    if (updateIssueDto.domain) {
      updateData.domain = updateIssueDto.domain;
    }
    if (updateIssueDto.severity) {
      updateData.severity = updateIssueDto.severity;
    }
    if (updateIssueDto.tags) {
      updateData.tags = updateIssueDto.tags;
    }
    if (updateIssueDto.status) {
      updateData.status = updateIssueDto.status;
    }
    if (updateIssueDto.versionId !== undefined) {
      updateData.versionId = updateIssueDto.versionId;
    }
    if (updateIssueDto.bVersion) {
      updateData.bVersion = updateIssueDto.bVersion;
    }
    if (updateIssueDto.plannedResolutionTime) {
      updateData.plannedResolutionTime = new Date(updateIssueDto.plannedResolutionTime);
    }
    if (updateIssueDto.criticalType !== undefined) {
      updateData.criticalType = updateIssueDto.criticalType;
    }
    if (updateIssueDto.impactScope) {
      updateData.impactScope = updateIssueDto.impactScope;
    }
    if (updateIssueDto.rootCause) {
      updateData.rootCause = updateIssueDto.rootCause;
    }
    if (updateIssueDto.progress !== undefined) {
      updateData.progress = updateIssueDto.progress;
    }
    if (updateIssueDto.fourElements !== undefined) {
      updateData.fourElements = updateIssueDto.fourElements;
    }

    return await this.prisma.issue.update({
      where: { id },
      data: updateData,
      include: {
        assignee: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        pl: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        xm: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });
  }

  /**
   * 创建问题进展记录
   * @param issueId 问题单ID
   * @param content 进展内容
   * @param userEmail 更新人邮箱
   * @returns 创建的进展记录
   */
  async createProgress(issueId: number, content: string, userEmail: string) {
    // 验证问题单是否存在
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with id ${issueId} not found`);
    }

    // 创建进展记录
    return await this.prisma.issueProgress.create({
      data: {
        issueId,
        content,
        updatedBy: userEmail,
      },
      include: {
        user: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });
  }

  /**
   * 获取问题单的进展记录列表
   * @param issueId 问题单ID
   * @returns 进展记录列表（按时间倒序）
   */
  async getProgressByIssueId(issueId: number) {
    return await this.prisma.issueProgress.findMany({
      where: { issueId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });
  }

  /**
   * 获取最新数据同步时间
   * @returns 同步时间信息
   */
  async getLastSyncTime() {
    const log = await this.prisma.issueSyncLog.findFirst({
      orderBy: { syncTime: 'desc' },
    });

    if (!log) {
      return null;
    }

    const formattedTime = dayjs(log.syncTime).format('YYYY-MM-DD HH:mm:ss');
    const statusText = log.status === 'SUCCESS' ? '成功' : '失败';
    
    // 错误信息只打印到日志，不在message中展示
    if (log.status === 'FAILED' && log.errorMsg) {
      Logger.error(`[IssueSync] 同步失败: ${log.errorMsg.substring(0, 200)}`);
    }
    
    return {
      syncTime: log.syncTime,
      message: `【数据更新仅涉及近半年的问题单】最新同步时间：${formattedTime} (${statusText})`,
    };
  }

  /**
   * 删除问题单
   * @param id 问题单ID
   * @returns 删除结果
   */
  async deleteIssue(id: number) {
    await this.prisma.issue.delete({
      where: { id: BigInt(id) },
    });
    return { success: true, message: '删除成功' };
  }

  /**
   * 新增问题单
   * @param dto 新增数据
   * @returns 创建的问题单
   */
  async createIssue(dto: any) {
    // 查询责任人信息
    const assignee = await this.prisma.user.findUnique({
      where: { email: dto.assigneeId },
      include: {
        groupsAsMember: {
          include: {
            xmteam: true,
          },
        },
      },
    });

    if (!assignee) {
      throw new Error('责任人不存在');
    }

    // 提取PL和XM
    let plId = dto.assigneeId; // 默认责任人自己
    let xmId = dto.assigneeId;

    // 如果责任人是某个组的成员，取该组的PL和XM
    if (assignee.groupsAsMember && assignee.groupsAsMember.length > 0) {
      const group = assignee.groupsAsMember[0];
      if (group.plId) plId = group.plId;
      if (group.xmteam && group.xmteam.xmId) {
        xmId = group.xmteam.xmId;
      }
    }

    // 创建Issue
    return this.prisma.issue.create({
      data: {
        issueNumber: dto.issueNumber,
        description: dto.description,
        domain: dto.domain,
        versionId: dto.versionId,
        bVersion: dto.bVersion,
        assigneeId: dto.assigneeId,
        plId: plId,
        xmId: xmId,
        plannedResolutionTime: new Date(dto.plannedResolutionTime),
        status: '开发人员实施修改',
        severity: 'GENERAL',
        tags: [],
        impactScope: '',
        rootCause: '',
      },
      include: {
        assignee: true,
        pl: true,
        xm: true,
      },
    });
  }

  /**
   * 从taskLog中提取匹配ID
   * @param taskLog 任务日志内容
   * @returns 匹配ID或null
   */
  private extractMatchId(taskLog: string): string | null {
    const pattern = /MO人员实施修改,处理人:[^,]+\s([^,]+),/;
    const match = taskLog.match(pattern);
    return match ? match[1].trim() : null;
  }

  /**
   * 从flowLog中提取matchedUserId
   * @param data DTS返回的原始数据
   * @returns matchedUserId或null
   */
  private async extractMatchedUserId(data: any): Promise<string | null> {
    const existingUsers = await this.prisma.user.findMany({ select: { id: true } });
    const existingUserIds = new Set(existingUsers.map(u => u.id));

    if (data.flowLog && Array.isArray(data.flowLog)) {
      const reversedFlowLog = [...data.flowLog].reverse();
      for (const flowItem of reversedFlowLog) {
        const taskLog = flowItem.taskLog;
        if (!taskLog) continue;
        
        const matchId = this.extractMatchId(taskLog);
        if (matchId && existingUserIds.has(matchId)) {
          return matchId;
        }
      }
    }

    return null;
  }

  /**
   * 从DTS获取问题单数据的公共逻辑
   * @param issueNumber 问题单号
   * @returns DTS数据和解析结果
   */
  private async fetchIssueDataFromDTS(issueNumber: string) {
    const dtsApiUrl = this.configService.get<string>('DTS_API_SEARCH_BY_NO_URL');
    const headersStr = this.configService.get<string>('DTS_API_HEADERS') || '{}';
    
    if (!dtsApiUrl) {
      throw new Error('DTS_API_SEARCH_BY_NO_URL未配置');
    }

    let dtsApiHeaders: Record<string, string>;
    try {
      dtsApiHeaders = JSON.parse(headersStr);
    } catch (error) {
      dtsApiHeaders = {};
    }

    const httpsAgent = new https.Agent({ rejectUnauthorized: false });

    const response = await axios({
      method: 'POST',
      url: dtsApiUrl,
      headers: {
        'Content-Type': 'application/json',
        'Accept': '*/*',
        ...dtsApiHeaders,
      },
      data: {
        dtsNoList: [issueNumber],
        fields: [],
      },
      httpsAgent,
      timeout: 30000,
      proxy: false,
    });

    if (typeof response.data === 'string') {
      response.data = JSON.parse(response.data);
    }

    const result = response.data?.result?.[0];
    if (!result) {
      throw new Error('DTS返回数据为空');
    }

    const columnMapStr = this.configService.get<string>('DTS_COLUMN_MAP') || '{}';
    let columnMap: Record<string, string>;
    try {
      columnMap = JSON.parse(columnMapStr);
    } catch {
      columnMap = {};
    }

    const status = result[columnMap['status']] || result['status'];
    const description = result[columnMap['description']] || result['description'] || '';
    const severityRaw = result[columnMap['severity']] || result['severity'] || 'GENERAL';
    
    // 映射severity到有效的枚举值
    const severityMap: Record<string, string> = {
      '提示': 'HINT',
      '一般': 'GENERAL',
      '严重': 'SEVERE',
      '致命': 'FATAL',
      'HINT': 'HINT',
      'GENERAL': 'GENERAL',
      'SEVERE': 'SEVERE',
      'FATAL': 'FATAL',
    };
    const severity = severityMap[severityRaw] || 'GENERAL';
    
    const bVersion = result[columnMap['bVersion']] || result['bVersion'] || '';
    const parentNo = result[columnMap['parentNo']] || result['parentNo'] || '';
    
    // 获取影响版本（可能是逗号分隔的字符串或数组）
    let affectedVersions: string[] = [];
    const affectedVersionsRaw = result[columnMap['affectedVersions']] || result['affectedVersions'];
    if (affectedVersionsRaw) {
      if (Array.isArray(affectedVersionsRaw)) {
        affectedVersions = affectedVersionsRaw;
      } else if (typeof affectedVersionsRaw === 'string') {
        affectedVersions = affectedVersionsRaw.split(',').map(v => v.trim()).filter(v => v);
      }
    }
    
    // 获取问题版本
    const problemVersion = result[columnMap['problemVersion']] || result['problemVersion'] || '';
    
    const matchedUserId = await this.extractMatchedUserId(result);
    
    let assigneeId: string | null = null;
    let assigneeName: string | null = null;
    let plId: string | null = null;
    let xmId: string | null = null;

    if (matchedUserId) {
      const user = await this.prisma.user.findUnique({
        where: { id: matchedUserId },
        select: { email: true },
      });

      if (user) {
        assigneeId = user.email;
        
        const userWithGroups = await this.prisma.user.findUnique({
          where: { email: user.email },
          include: {
            groupsAsMember: {
              include: { xmteam: true },
            },
          },
        });

        if (userWithGroups && userWithGroups.groupsAsMember && userWithGroups.groupsAsMember.length > 0) {
          const group = userWithGroups.groupsAsMember[0];
          
          plId = group.plId || null;
          if (plId) {
            const plUser = await this.prisma.user.findUnique({
              where: { email: plId },
            });
            if (!plUser) plId = null;
          }
          
          if (group.xmteam) {
            xmId = group.xmteam.xmId || null;
            if (xmId) {
              const xmUser = await this.prisma.user.findUnique({
                where: { email: xmId },
              });
              if (!xmUser) xmId = null;
            }
          }
        }
      } else {
        assigneeName = matchedUserId;
      }
    }

    return {
      status,
      description,
      severity,
      bVersion,
      parentNo,
      affectedVersions,
      problemVersion,
      assigneeId,
      assigneeName,
      plId,
      xmId,
    };
  }

  /**
   * 从DTS刷新单个问题单数据
   * @param issueNumber 问题单号
   * @returns 更新结果
   */
  async refreshIssueFromDTS(issueNumber: string) {
    try {
      const issueData = await this.fetchIssueDataFromDTS(issueNumber);

      const issue = await this.prisma.issue.findFirst({
        where: { issueNumber },
      });

      if (!issue) {
        throw new NotFoundException(`问题单 ${issueNumber} 不存在`);
      }

      // 更新Issue
      const updated = await this.prisma.issue.update({
        where: { id: issue.id },
        data: {
          status: issueData.status,
          parentNo: issueData.parentNo || issue.parentNo,
          assigneeId: issueData.assigneeId || null,
          assigneeName: issueData.assigneeName,
          plId: issueData.plId,
          xmId: issueData.xmId,
        },
        include: {
          assignee: { select: { email: true, username: true, displayName: true } },
          pl: { select: { email: true, username: true, displayName: true } },
          xm: { select: { email: true, username: true, displayName: true } },
        },
      });

      // 处理IssueGroup和family字段
      // 查找或创建IssueGroup记录
      let issueGroup = await this.prisma.issueGroup.findUnique({
        where: { issueNumber },
      });

      // 确定familyId：检查parentNo是否存在对应的IssueGroup
      // 使用从DTS获取的最新parentNo，而不是updated对象中的parentNo
      let familyId = issueNumber; // 默认使用自己的issueNumber
      
      if (issueData.parentNo) {
        const parentIssueGroup = await this.prisma.issueGroup.findUnique({
          where: { issueNumber: issueData.parentNo },
        });
        
        if (parentIssueGroup && parentIssueGroup.familyId) {
          familyId = parentIssueGroup.familyId;
        }
      }

      if (issueGroup) {
        // 更新IssueGroup的familyId和problemVersion
        issueGroup = await this.prisma.issueGroup.update({
          where: { issueNumber },
          data: { 
            familyId,
            ...(issueData.problemVersion && { problemVersion: issueData.problemVersion }),
          },
        });
      } else {
        // 创建IssueGroup记录
        let problemVersionForGroup = issueData.problemVersion;
        
        // 如果DTS没有返回problemVersion，使用一个默认版本
        if (!problemVersionForGroup) {
          const versionForGroup = await this.prisma.version.findFirst();
          if (!versionForGroup) {
            throw new Error('系统中不存在版本数据，无法创建IssueGroup');
          }
          problemVersionForGroup = versionForGroup.version;
        }
        
        issueGroup = await this.prisma.issueGroup.create({
          data: {
            familyId,
            issueNumber,
            problemVersion: problemVersionForGroup,
          },
        });
      }

      // 更新Issue的family字段
      await this.prisma.issue.update({
        where: { id: issue.id },
        data: { family: issueGroup.id },
      });

      const serializedData = JSON.parse(JSON.stringify(updated, (key, value) =>
        typeof value === 'bigint' ? value.toString() : value
      ));

      return { success: true, data: serializedData };
    } catch (error) {
      Logger.error(`刷新问题单失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 从DTS同步问题单数据（不存在则插入）
   * @param issueNumber 问题单号
   * @returns 同步结果
   */
  async syncIssueFromDTS(issueNumber: string) {
    try {
      const issueData = await this.fetchIssueDataFromDTS(issueNumber);

      const existingIssue = await this.prisma.issue.findFirst({
        where: { issueNumber },
      });

      let issue;
      let action: string;

      if (existingIssue) {
        issue = await this.prisma.issue.update({
          where: { id: existingIssue.id },
          data: {
            status: issueData.status,
            description: issueData.description,
            severity: issueData.severity as any,
            bVersion: issueData.bVersion,
            parentNo: issueData.parentNo || existingIssue.parentNo,
            affectedVersions: issueData.affectedVersions.length > 0 ? issueData.affectedVersions : existingIssue.affectedVersions,
            assigneeId: issueData.assigneeId || null,
            assigneeName: issueData.assigneeName,
            plId: issueData.plId,
            xmId: issueData.xmId,
          },
        });
        action = '更新';
      } else {
        // 查找一个存在的Version记录
        const existingVersion = await this.prisma.version.findFirst();
        if (!existingVersion) {
          throw new Error('系统中不存在版本数据，请先创建版本');
        }
        
        issue = await this.prisma.issue.create({
          data: {
            issueNumber,
            description: issueData.description,
            status: issueData.status,
            severity: issueData.severity as any,
            bVersion: issueData.bVersion,
            parentNo: issueData.parentNo,
            affectedVersions: issueData.affectedVersions,
            assigneeId: issueData.assigneeId || null,
            assigneeName: issueData.assigneeName,
            plId: issueData.plId,
            xmId: issueData.xmId,
            domain: 'OTHER',
            versionId: existingVersion.id,
            tags: [],
            impactScope: '',
            rootCause: '',
          },
        });
        action = '新增';
      }

      // 处理IssueGroup和family字段
      // 查找或创建IssueGroup记录
      let issueGroup = await this.prisma.issueGroup.findUnique({
        where: { issueNumber },
      });

      // 确定familyId：检查parentNo是否存在对应的IssueGroup
      // 使用从DTS获取的最新parentNo，而不是issue对象中的parentNo
      let familyId = issueNumber; // 默认使用自己的issueNumber
      
      if (issueData.parentNo) {
        const parentIssueGroup = await this.prisma.issueGroup.findUnique({
          where: { issueNumber: issueData.parentNo },
        });
        
        if (parentIssueGroup && parentIssueGroup.familyId) {
          familyId = parentIssueGroup.familyId;
        }
      }

      if (issueGroup) {
        // 更新IssueGroup的familyId和problemVersion
        issueGroup = await this.prisma.issueGroup.update({
          where: { issueNumber },
          data: { 
            familyId,
            ...(issueData.problemVersion && { problemVersion: issueData.problemVersion }),
          },
        });
      } else {
        // 创建IssueGroup记录
        let problemVersionForGroup = issueData.problemVersion;
        
        // 如果DTS没有返回problemVersion，使用一个默认版本
        if (!problemVersionForGroup) {
          const versionForGroup = await this.prisma.version.findFirst();
          if (!versionForGroup) {
            throw new Error('系统中不存在版本数据，无法创建IssueGroup');
          }
          problemVersionForGroup = versionForGroup.version;
        }
        
        issueGroup = await this.prisma.issueGroup.create({
          data: {
            familyId,
            issueNumber,
            problemVersion: problemVersionForGroup,
          },
        });
      }

      // 更新Issue的family字段
      issue = await this.prisma.issue.update({
        where: { id: issue.id },
        data: { family: issueGroup.id },
      });

      const serializedData = JSON.parse(JSON.stringify(issue, (key, value) =>
        typeof value === 'bigint' ? value.toString() : value
      ));

      return { success: true, message: `${action}成功`, data: serializedData };
    } catch (error) {
      Logger.error(`同步问题单失败: ${error.message}`);
      throw error;
    }
  }
}
