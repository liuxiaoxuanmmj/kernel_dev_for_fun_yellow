import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryIssuesDto } from './dto/query-issues.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { IssueDomainType } from '../../generated/prisma';
import dayjs from 'dayjs';

@Injectable()
export class IssuesService {
  private versionIdMap: Map<number, string>;
  private versionList: Array<{ id: number; name: string }>;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.versionIdMap = new Map();
    this.versionList = [];
  }

  /**
   * 初始化版本映射（从数据库获取）
   */
  private async initVersionMap() {
    if (this.versionList.length === 0) {
      const versions = await this.prisma.version.findMany({
        where: { isActive: true },
        select: { id: true, rVersion: true },
        orderBy: { id: 'asc' },
      });
      
      this.versionList = versions.map(v => ({
        id: v.id,
        name: v.rVersion,
      }));
      
      this.versionIdMap = new Map(
        versions.map(v => [v.id, v.rVersion])
      );
    }
  }

  /**
   * 获取所有版本列表
   * @returns 版本列表
   */
  async getVersions() {
    await this.initVersionMap();
    return this.versionList;
  }

  /**
   * 根据版本ID获取版本名称
   * @param versionId 版本ID
   * @returns 版本名称
   */
  private async getVersionName(versionId: number): Promise<string | null> {
    await this.initVersionMap();
    return this.versionIdMap.get(versionId) || null;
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
      hideClosed,
    } = query;

    // 构建where条件
    const where: any = {};

    // 版本筛选（根据versionId转换为rVersion名称）
    if (versionId) {
      const versionName = await this.getVersionName(versionId);
      if (versionName) {
        where.rVersion = versionName;
      }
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

    // 问题单号筛选
    if (issueNumbers && issueNumbers.length > 0) {
      where.issueNumber = { in: issueNumbers };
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

    // 版本列表筛选（筛选rVersion）
    if (versions && versions.length > 0) {
      where.rVersion = { in: versions };
    }

    // B版本列表筛选
    if (bVersions && bVersions.length > 0) {
      where.bVersion = { in: bVersions };
    }

    // 责任人筛选
    if (assignees && assignees.length > 0) {
      where.assignee = { in: assignees };
    }

    // 状态筛选（需要考虑hideClosed）
    if (hideClosed) {
      // 如果有状态筛选，从中排除"关闭"
      if (statuses && statuses.length > 0) {
        const filteredStatuses = statuses.filter(s => s !== '关闭');
        if (filteredStatuses.length > 0) {
          where.status = { in: filteredStatuses };
        } else {
          // 如果筛选后为空，则排除关闭状态
          where.status = { not: '关闭' };
        }
      } else {
        // 没有状态筛选，直接排除关闭状态
        where.status = { not: '关闭' };
      }
    } else if (statuses && statuses.length > 0) {
      // 不隐藏关闭，只使用状态筛选
      where.status = { in: statuses };
    }

    // XM筛选
    if (xms && xms.length > 0) {
      where.xmId = { in: xms };
    }

    // PL筛选
    if (pls && pls.length > 0) {
      where.plId = { in: pls };
    }

    // 关键问题标记筛选
    if (criticalType) {
      where.criticalType = criticalType;
    }

    // 查询总数
    const total = await this.prisma.issue.count({ where });

    // 查询数据
    const data = await this.prisma.issue.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        plannedResolutionTime: 'desc',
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
      },
    });

    return {
      data,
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

  /**
   * 获取所有用户列表
   * @param rVersion R版本（可选）
   * @returns 用户列表
   */
  async getUsers(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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

  /**
   * 获取所有状态列表
   * @param rVersion R版本（可选）
   * @returns 状态列表
   */
  async getStatuses(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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

  /**
   * 获取所有B版本列表
   * @param rVersion R版本（可选）
   * @returns B版本列表
   */
  async getBVersions(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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

  /**
   * 获取所有XM用户列表
   * @param rVersion R版本（可选）
   * @returns XM用户列表
   */
  async getXMUsers(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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

  /**
   * 获取所有PL用户列表
   * @param rVersion R版本（可选）
   * @returns PL用户列表
   */
  async getPLUsers(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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

  /**
   * 获取所有问题单号列表
   * @param rVersion R版本（可选）
   * @returns 问题单号列表
   */
  async getIssueNumbers(rVersion?: string) {
    const where: any = {};
    if (rVersion) {
      where.rVersion = rVersion;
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
    if (updateIssueDto.rVersion) {
      updateData.rVersion = updateIssueDto.rVersion;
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
      where: { status: 'SUCCESS' },
      orderBy: { syncTime: 'desc' },
    });

    if (!log) {
      return null;
    }

    const formattedTime = dayjs(log.syncTime).format('YYYY-MM-DD HH:mm:ss');
    return {
      syncTime: log.syncTime,
      message: `【数据更新仅涉及近半年的问题单】最新同步时间：${formattedTime}`,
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
        rVersion: dto.rVersion,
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
}
