import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryIssuesDto } from './dto/query-issues.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';

@Injectable()
export class IssuesService {
  private readonly versionIdMap: Map<number, string>;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    // 初始化版本ID映射
    this.versionIdMap = new Map();
    const projectIdMapStr = this.configService.get<string>('DTS_PROJECT_ID_MAP') || '';
    if (projectIdMapStr) {
      try {
        const mappings = JSON.parse(projectIdMapStr);
        mappings.forEach((mapping: { id: string; name: string }) => {
          this.versionIdMap.set(Number(mapping.id), mapping.name);
        });
      } catch (error) {
        console.error('Failed to parse DTS_PROJECT_ID_MAP:', error);
      }
    }
  }

  /**
   * 根据版本ID获取版本名称
   * @param versionId 版本ID
   * @returns 版本名称
   */
  private getVersionName(versionId: number): string | null {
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
      assignees,
      statuses,
      xms,
      pls,
      criticalType,
    } = query;

    // 构建where条件
    const where: any = {};

    // 版本筛选（根据versionId转换为version名称）
    if (versionId) {
      const versionName = this.getVersionName(versionId);
      if (versionName) {
        where.version = versionName;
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

    // 版本列表筛选
    if (versions && versions.length > 0) {
      where.version = { in: versions };
    }

    // 责任人筛选
    if (assignees && assignees.length > 0) {
      where.assignee = { in: assignees };
    }

    // 状态筛选
    if (statuses && statuses.length > 0) {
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
   * 获取所有用户列表
   * @returns 用户列表
   */
  async getUsers() {
    return await this.prisma.user.findMany({
      select: {
        email: true,
        username: true,
        displayName: true,
      },
    });
  }

  /**
   * 获取XM用户列表
   * @returns XM用户列表
   */
  async getXMUsers() {
    return await this.prisma.user.findMany({
      where: {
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
    if (updateIssueDto.version) {
      updateData.version = updateIssueDto.version;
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
}
