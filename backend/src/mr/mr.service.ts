import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  /**
   * 标准化URL：去除首尾空格和末尾斜杠
   */
  private normalizeUrl(url: string): string {
    if (!url) return url;
    return url.trim().replace(/\/+$/, '');
  }

  /**
   * 校验MR URL格式
   * 格式要求：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
   * 其中 xxx 为41位数字字母混合
   */
  private validateUrlFormat(url: string, fieldName: string = 'MR URL'): void {
    const mrUrlPattern = /^https:\/\/kirin-ci\.hisi\.huawei\.com\/#\/report\/report\?change_id=[a-zA-Z0-9]{41}$/;
    if (!mrUrlPattern.test(url)) {
      throw new BadRequestException(
        `${fieldName}格式必须为：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx（其中xxx为41位数字字母混合）`
      );
    }
  }

  /**
   * 校验内部(INTERNAL)分支MR URL格式
   * 格式要求：以 https://codehub-y.huawei.com/HongMengOS 开头
   */
  private validateInternalUrlFormat(url: string, fieldName: string = 'MR URL'): void {
    const internalUrlPattern = /^https:\/\/codehub-y\.huawei\.com\/HongMengOS/;
    if (!internalUrlPattern.test(url)) {
      throw new BadRequestException(
        `${fieldName}必须以 https://codehub-y.huawei.com/HongMengOS 开头`
      );
    }
  }

  /**
   * 根据分支类型校验MR URL格式
   * - INTERNAL 类型：使用 codehub-y 前缀
   * - COMMERCIAL, HIONE_DEV, HIONE_MAIN 类型：使用 kirin-ci 格式
   * @param url MR URL
   * @param branchType 分支类型
   * @param fieldName 字段名称（用于错误提示）
   */
  private validateUrlFormatByBranchType(
    url: string, 
    branchType: string, 
    fieldName: string = 'MR URL'
  ): void {
    if (branchType === 'INTERNAL') {
      this.validateInternalUrlFormat(url, fieldName);
    } else {
      // COMMERCIAL, HIONE_DEV, HIONE_MAIN 都使用kirin-ci格式
      this.validateUrlFormat(url, fieldName);
    }
  }

  /**
   * 获取 HIONE_DEV 类型的分支，不存在则抛出错误
   * 注意：通过分支类型查询，而非分支名，因为上生产后分支名可能变化
   * 系统中 HIONE_DEV 类型的分支有且只有一个
   */
  private async getHioneDevBranch(): Promise<{ id: bigint; name: string }> {
    const hioneDevBranch = await this.prisma.reviewBranch.findFirst({
      where: { type: 'HIONE_DEV' },
    });

    if (!hioneDevBranch) {
      throw new BadRequestException(
        '系统中不存在 HIONE_DEV 类型的分支，请先联系管理员创建该分支后再提交MR',
      );
    }

    return hioneDevBranch;
  }

  /**
   * 获取 HIONE_MAIN 类型的分支，不存在则抛出错误
   * 注意：通过分支类型查询，而非分支名，因为上生产后分支名可能变化
   * 系统中 HIONE_MAIN 类型的分支有且只有一个
   */
  private async getHioneMainBranch(): Promise<{ id: bigint; name: string }> {
    const hioneMainBranch = await this.prisma.reviewBranch.findFirst({
      where: { type: 'HIONE_MAIN' },
    });

    if (!hioneMainBranch) {
      throw new BadRequestException(
        '系统中不存在 HIONE_MAIN 类型的分支，请先联系管理员创建该分支',
      );
    }

    return hioneMainBranch;
  }

  /**
   * 检查指定日期是否有评审排班
   * @param date 评审日期
   * @returns 排班信息（含participants）
   * @throws BadRequestException 如果没有排班
   */
  private async checkReviewScheduleExists(date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!schedule) {
      const dateStr = date.toISOString().split('T')[0];
      throw new BadRequestException(
        `日期 ${dateStr} 无评审排班，请联系产品经理添加排班`,
      );
    }

    return schedule;
  }

  /**
   * 获取创建人所属责任组的属地SE列表
   * @param creatorEmail 创建人邮箱
   * @returns 属地SE邮箱列表（去重）
   */
  private async getCreatorLocalChiefSEs(creatorEmail: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({
      where: { email: creatorEmail },
      include: {
        groupsAsMember: {
          include: { localChiefSe: true },
        },
      },
    });

    if (!user || user.groupsAsMember.length === 0) {
      throw new BadRequestException(
        '您尚未分配到责任组，无法创建MR。请联系管理员将您添加到责任组',
      );
    }

    const localChiefSeEmails = new Set<string>();
    for (const group of user.groupsAsMember) {
      if (group.localChiefSeId && group.localChiefSe) {
        localChiefSeEmails.add(group.localChiefSeId);
      }
    }

    if (localChiefSeEmails.size === 0) {
      throw new BadRequestException(
        '您所属的责任组未配置属地SE，无法创建MR。请联系PL为您所属的责任组配置属地SE',
      );
    }

    return Array.from(localChiefSeEmails);
  }

  /**
   * 计算 branchIds：包含 hione_dev 分支和其他 MR URL 中的分支
   */
  private calculateBranchIds(
    hioneDevBranchId: bigint,
    otherMrUrls: Record<string, string>,
  ): bigint[] {
    const branchIds = [hioneDevBranchId];

    // 添加 otherMrUrls 中的分支ID
    for (const branchIdStr of Object.keys(otherMrUrls)) {
      const branchId = BigInt(branchIdStr);
      if (!branchIds.includes(branchId)) {
        branchIds.push(branchId);
      }
    }

    return branchIds;
  }

  private transformMRData(mr: any): any {
    if (!mr) return mr;

    return {
      ...mr,
      arOrDtsNumbers: mr.arOrDtsNumbers || [],
      problemTagIds: mr.problemTagIds || [],
      otherMrUrls: mr.otherMrUrls || {},
    };
  }

  private transformMRList(mrs: any[]): any[] {
    return mrs.map((mr) => this.transformMRData(mr));
  }

  async create(data: {
    arOrDtsNumbers: string[];
    projectId: bigint;
    description: string;
    mrUrl: string;
    otherMrUrls?: Record<string, string>;
    mrTypes: string[];
    selfTestResult: string;
    problemTagIds?: number[];
    createdBy: string;
    impactFactors?: string[];
    performanceImpact?: string;
    powerImpact?: string;
    securityImpact?: string;
    compatibilityImpact?: string;
    consistencyImpact?: string;
    plannedCommercialReviewDate: Date;
    plannedMainReviewDate: Date;
  }) {
    // 获取 hione_dev 分支（必须存在）
    const hioneDevBranch = await this.getHioneDevBranch();

    // 标准化并校验主MR URL（hione_dev MR URL）
    const normalizedMrUrl = this.normalizeUrl(data.mrUrl);
    if (!normalizedMrUrl) {
      throw new BadRequestException('hione_dev MR URL不能为空');
    }
    this.validateUrlFormat(normalizedMrUrl, 'hione_dev MR URL');

    // 校验MR URL唯一性
    const existingMR = await this.prisma.mRRecord.findUnique({
      where: { mrUrl: normalizedMrUrl },
    });
    if (existingMR) {
      throw new ConflictException('MR URL已存在');
    }

    // ============================================
    // 处理其他MR URLs：校验必填和URL格式
    // 根据分支类型采用不同的校验规则：
    // - INTERNAL 类型：使用 codehub-y 前缀
    // - COMMERCIAL, HIONE_DEV, HIONE_MAIN 类型：使用 kirin-ci 格式
    // ============================================
    const otherMrUrls: Record<string, string> = {};
    if (data.otherMrUrls) {
      for (const [branchId, url] of Object.entries(data.otherMrUrls)) {
        const normalizedUrl = this.normalizeUrl(url);
        if (!normalizedUrl) {
          throw new BadRequestException(`分支 ${branchId} 的MR URL不能为空`);
        }
        // 查询分支信息以获取分支类型
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchId) },
        });
        // 校验分支不能是 HIONE_DEV 类型
        if (branch && branch.type === 'HIONE_DEV') {
          throw new BadRequestException(
            '其他MR URL不能选择HIONE_DEV类型的分支，HIONE_DEV类型的MR URL请填写在主MR URL中',
          );
        }
        // 根据分支类型或名称校验URL格式
        // 特殊处理：分支名称为 hmcc 的也使用内部URL格式
        if (branch) {
          if (branch.name === 'hmcc' || branch.type === 'INTERNAL') {
            this.validateInternalUrlFormat(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          } else {
            this.validateUrlFormat(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          }
        } else {
          // 如果分支不存在，使用默认的kirin-ci格式校验
          this.validateUrlFormat(normalizedUrl, `分支 ${branchId} 的MR URL`);
        }
        otherMrUrls[branchId] = normalizedUrl;
      }
    }

    // 计算 branchIds
    const branchIds = this.calculateBranchIds(hioneDevBranch.id, otherMrUrls);

    // 校验 problemTagIds 是否存在
    if (data.problemTagIds && data.problemTagIds.length > 0) {
      const existingTags = await this.prisma.problemTag.findMany({
        where: {
          id: {
            in: data.problemTagIds,
          },
        },
        select: {
          id: true,
        },
      });
      const existingTagIds = existingTags.map((tag) => tag.id.toString());
      const invalidTagIds = data.problemTagIds.filter(
        (id) =>
          !existingTagIds.some((existingId) => existingId === id.toString()),
      );
      if (invalidTagIds.length > 0) {
        throw new BadRequestException(
          `以下问题标签ID不存在: ${invalidTagIds.join(', ')}`,
        );
      }
    }

    // 校验项目状态是否为活跃状态
    const project = await this.prisma.project.findUnique({
      where: { id: data.projectId },
    });
    if (project && project.status !== 'ACTIVE') {
      throw new BadRequestException(
        `项目 "${project.name}" 已归档，无法创建MR记录`,
      );
    }

    // 获取 hione_main 分支（用于创建主干评审记录）
    const hioneMainBranch = await this.getHioneMainBranch();

    // 获取创建人责任组的属地SE列表（用于主干评审的评审人）
    const localChiefSeEmails = await this.getCreatorLocalChiefSEs(data.createdBy);

    // 【新增】检查plannedCommercialReviewDate是否有评审排班
    await this.checkReviewScheduleExists(data.plannedCommercialReviewDate);

    // 创建MR记录，并更新项目成员关联，同时创建主干评审记录
    const mrRecord = await this.prisma.$transaction(async (tx) => {
      // 创建MR记录
      const mr = await tx.mRRecord.create({
        data: {
          arOrDtsNumbers: data.arOrDtsNumbers,
          projectId: data.projectId,
          description: data.description,
          mrUrl: normalizedMrUrl,
          otherMrUrls: otherMrUrls,
          branchIds: branchIds,
          mrTypes: data.mrTypes as any,
          selfTestResult: data.selfTestResult,
          problemTagIds: data.problemTagIds || [],
          createdBy: data.createdBy,
          impactFactors: data.impactFactors as any,
          performanceImpact: data.performanceImpact,
          powerImpact: data.powerImpact,
          securityImpact: data.securityImpact,
          compatibilityImpact: data.compatibilityImpact,
          consistencyImpact: data.consistencyImpact,
          plannedCommercialReviewDate: data.plannedCommercialReviewDate,
          plannedMainReviewDate: data.plannedMainReviewDate,
        },
      });

      // 将创建人添加到项目成员列表中（如果尚未存在）
      const project = await tx.project.findUnique({
        where: { id: data.projectId },
        include: { members: true },
      });

      if (project) {
        const memberExists = project.members.some(
          (member) => member.email === data.createdBy,
        );
        if (!memberExists) {
          await tx.project.update({
            where: { id: data.projectId },
            data: {
              members: {
                connect: { email: data.createdBy },
              },
            },
          });
        }
      }

      // 创建主干评审记录
      await tx.reviewRecord.create({
        data: {
          mrRecordId: mr.id,
          branchId: hioneMainBranch.id,
          branchType: 'HIONE_MAIN',
          status: 'PENDING',
          reviewTime: data.plannedMainReviewDate,
          reviewers: {
            create: localChiefSeEmails.map((email) => ({ reviewerId: email })),
          },
        },
      });

      return mr;
    });

    return this.transformMRData(mrRecord);
  }

  async findAll(filters?: {
    createdBy?: string;
    createdByIds?: string[];
    projectId?: bigint;
    projectIds?: number[];
    reviewStatus?: string;
    reviewStatuses?: string[];
    branchId?: bigint;
    branchIds?: number[];
    mrType?: string;
    mrTypes?: string[];
    problemTagIds?: number[];
    problemTagKeyword?: string;
    impactFactor?: string;
    startDate?: Date;
    endDate?: Date;
    commercialStartDate?: Date;
    commercialEndDate?: Date;
    mainStartDate?: Date;
    mainEndDate?: Date;
    plannedMainReviewDateStart?: Date;
    plannedMainReviewDateEnd?: Date;
    plannedCommercialReviewDateStart?: Date;
    plannedCommercialReviewDateEnd?: Date;
    createdAtStart?: Date;
    createdAtEnd?: Date;
    keyword?: string;
    excludeWithCommercialReview?: boolean;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters?.createdBy) {
      where.createdBy = filters.createdBy;
    }
    if (filters?.createdByIds && filters.createdByIds.length > 0) {
      where.createdBy = {
        in: filters.createdByIds,
      };
    }

    if (filters?.projectId) {
      where.projectId = filters.projectId;
    }
    if (filters?.projectIds && filters.projectIds.length > 0) {
      where.projectId = {
        in: filters.projectIds,
      };
    }

    if (filters?.reviewStatus) {
      where.reviewStatus = filters.reviewStatus as any;
    }
    if (filters?.reviewStatuses && filters.reviewStatuses.length > 0) {
      where.reviewStatus = {
        in: filters.reviewStatuses,
      };
    }
    if (filters?.branchId) {
      where.branchIds = {
        has: filters.branchId,
      };
    }
    if (filters?.branchIds && filters.branchIds.length > 0) {
      where.branchIds = {
        hasSome: filters.branchIds,
      };
    }
    if (filters?.mrType) {
      where.mrTypes = {
        has: filters.mrType,
      };
    }
    if (filters?.mrTypes && filters.mrTypes.length > 0) {
      where.mrTypes = {
        hasSome: filters.mrTypes,
      };
    }
    // 问题标签过滤逻辑
    // 支持两种方式：1) 直接指定标签ID列表 2) 通过关键词搜索标签
    // 当同时指定时，取两者的交集（AND关系）
    const hasProblemTagIds =
      filters?.problemTagIds && filters.problemTagIds.length > 0;
    const hasProblemTagKeyword =
      filters?.problemTagKeyword && filters.problemTagKeyword.trim().length > 0;

    if (hasProblemTagIds || hasProblemTagKeyword) {
      let targetTagIds: bigint[] = [];

      if (hasProblemTagIds && hasProblemTagKeyword) {
        // 同时指定了ID列表和关键词：取交集
        // 先查询关键词匹配的标签ID
        const matchingTags = await this.prisma.problemTag.findMany({
          where: {
            name: {
              contains: filters.problemTagKeyword,
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
          },
        });

        if (matchingTags.length === 0) {
          // 关键词没有匹配到任何标签，返回空结果
          where.problemTagIds = { hasSome: [] };
        } else {
          // 取关键词匹配的标签ID与指定ID列表的交集
          const matchingTagIds = matchingTags.map((tag) => tag.id);
          const intersection = filters.problemTagIds!.filter((id) =>
            matchingTagIds.some(
              (matchId) => matchId.toString() === id.toString(),
            ),
          );
          targetTagIds = intersection.length > 0 ? intersection.map(id => BigInt(id)) : [];
          where.problemTagIds = { hasSome: targetTagIds };
        }
      } else if (hasProblemTagIds) {
        // 只指定了ID列表：包含任意一个选中标签
        where.problemTagIds = {
          hasSome: filters.problemTagIds?.map(id => BigInt(id)) ?? [],
        };
      } else if (hasProblemTagKeyword) {
        // 只指定了关键词：查询标签名称包含关键词的标签
        const matchingTags = await this.prisma.problemTag.findMany({
          where: {
            name: {
              contains: filters.problemTagKeyword,
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
          },
        });

        if (matchingTags.length > 0) {
          targetTagIds = matchingTags.map((tag) => tag.id);
          where.problemTagIds = {
            hasSome: targetTagIds,
          };
        } else {
          // 关键词没有匹配到任何标签，返回空结果
          where.problemTagIds = {
            hasSome: [],
          };
        }
      }
    }
    if (filters?.impactFactor) {
      where.impactFactors = {
        has: filters.impactFactor,
      };
    }
    // 规划商评日期筛选
    if (filters?.commercialStartDate || filters?.commercialEndDate) {
      where.plannedCommercialReviewDate = {};
      if (filters?.commercialStartDate) {
        where.plannedCommercialReviewDate.gte = filters.commercialStartDate;
      }
      if (filters?.commercialEndDate) {
        where.plannedCommercialReviewDate.lte = filters.commercialEndDate;
      }
    }
    // 规划主干评审日期筛选
    if (filters?.mainStartDate || filters?.mainEndDate) {
      where.plannedMainReviewDate = {};
      if (filters?.mainStartDate) {
        where.plannedMainReviewDate.gte = filters.mainStartDate;
      }
      if (filters?.mainEndDate) {
        where.plannedMainReviewDate.lte = filters.mainEndDate;
      }
    }
    // 规划主干评审日期范围筛选（新参数）
    if (filters?.plannedMainReviewDateStart || filters?.plannedMainReviewDateEnd) {
      where.plannedMainReviewDate = where.plannedMainReviewDate || {};
      if (filters?.plannedMainReviewDateStart) {
        where.plannedMainReviewDate.gte = filters.plannedMainReviewDateStart;
      }
      if (filters?.plannedMainReviewDateEnd) {
        where.plannedMainReviewDate.lte = filters.plannedMainReviewDateEnd;
      }
    }
    // 规划商评日期范围筛选
    if (filters?.plannedCommercialReviewDateStart || filters?.plannedCommercialReviewDateEnd) {
      where.plannedCommercialReviewDate = {};
      if (filters?.plannedCommercialReviewDateStart) {
        where.plannedCommercialReviewDate.gte = filters.plannedCommercialReviewDateStart;
      }
      if (filters?.plannedCommercialReviewDateEnd) {
        where.plannedCommercialReviewDate.lte = filters.plannedCommercialReviewDateEnd;
      }
    }
    // 创建时间范围筛选
    if (filters?.createdAtStart || filters?.createdAtEnd) {
      where.createdAt = {};
      if (filters?.createdAtStart) {
        where.createdAt.gte = filters.createdAtStart;
      }
      if (filters?.createdAtEnd) {
        where.createdAt.lte = filters.createdAtEnd;
      }
    }

    // 关键词搜索（description）
    if (filters?.keyword && filters.keyword.trim()) {
      where.description = {
        contains: filters.keyword.trim(),
        mode: 'insensitive',
      };
    }

    // 排除已有商分评审的MR
    if (filters?.excludeWithCommercialReview) {
      const mrIdsWithCommercialReview = await this.prisma.reviewRecord.findMany({
        where: {
          branchType: 'COMMERCIAL',
        },
        select: {
          mrRecordId: true,
        },
        distinct: ['mrRecordId'],
      });
      const excludeIds = mrIdsWithCommercialReview.map((r) => r.mrRecordId);
      if (excludeIds.length > 0) {
        where.id = {
          notIn: excludeIds,
        };
      }
    }

    // 分页参数处理
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    // 查询总数
    const total = await this.prisma.mRRecord.count({ where });

    // 查询分页数据
    const mrs = await this.prisma.mRRecord.findMany({
      where,
      include: {
        User: true,
        Project: true,
        ReviewRecord: true,
        buildTasks: {
          include: {
            BuildTask: {
              include: {
                User: true,
              },
            },
          },
        },
        TestResult: true,
        ApprovalRecord: true,
      },
      orderBy: {
        id: 'desc',
      },
      skip,
      take: pageSize,
    });

    return {
      data: this.transformMRList(mrs),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: bigint) {
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id },
      include: {
        User: true,
        Project: true,
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
          },
        },
        buildTasks: {
          include: {
            BuildTask: {
              include: {
                User: true,
              },
            },
          },
        },
        TestResult: {
          include: {
            User: true,
          },
        },
        ApprovalRecord: true,
      },
    });

    if (!mr) {
      throw new NotFoundException('MR record not found');
    }
    return this.transformMRData(mr);
  }

  async update(
    id: bigint,
    data: {
      arOrDtsNumbers?: string[];
      projectId?: bigint;
      description?: string;
      mrUrl?: string;
      otherMrUrls?: Record<string, string>;
      mrTypes?: string[];
      selfTestResult?: string;
      problemTagIds?: number[];
      impactFactors?: string[];
      performanceImpact?: string | null;
      powerImpact?: string | null;
      securityImpact?: string | null;
      compatibilityImpact?: string | null;
      consistencyImpact?: string | null;
      plannedCommercialReviewDate?: Date | null;
      plannedMainReviewDate?: Date | null;
      reviewStatus?: string;
    },
    userId: string,
    userRole?: string,
  ) {
    const mr = await this.prisma.mRRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    // 权限校验：ADMINISTRATOR可以编辑所有评审，其他人只能编辑自己的
    if (userRole !== 'ADMINISTRATOR' && mr.createdBy !== userId) {
      throw new ForbiddenException(
        'Permission denied: only ADMINISTRATOR or the creator can edit this MR',
      );
    }

    // 校验：如果关联的评审记录已通过（MOUSE_REVIEW_APPROVED），则禁止编辑
    const approvedReview = await this.prisma.reviewRecord.findFirst({
      where: {
        mrRecordId: id,
        status: 'MOUSE_REVIEW_APPROVED',
      },
    });
    
    if (approvedReview) {
      throw new ForbiddenException(
        '该MR已通过评审，禁止编辑',
      );
    }

    // 获取 hione_dev 分支（必须存在）
    const hioneDevBranch = await this.getHioneDevBranch();

    let normalizedMrUrl: string | undefined;
    let normalizedOtherMrUrls: Record<string, string> | undefined;

    // 处理主MR URL更新
    if (data.mrUrl !== undefined) {
      normalizedMrUrl = this.normalizeUrl(data.mrUrl);
      if (!normalizedMrUrl) {
        throw new BadRequestException('hione_dev MR URL不能为空');
      }
      this.validateUrlFormat(normalizedMrUrl, 'hione_dev MR URL');

      // 如果MR URL发生变化，校验唯一性（排除当前记录）
      if (normalizedMrUrl !== mr.mrUrl) {
        const existingMR = await this.prisma.mRRecord.findUnique({
          where: { mrUrl: normalizedMrUrl },
        });
        if (existingMR && existingMR.id !== id) {
          throw new ConflictException('MR URL已存在');
        }
      }
    }

    // ============================================
    // 处理其他MR URLs：校验必填和URL格式
    // 根据分支类型采用不同的校验规则：
    // - INTERNAL 类型：使用 codehub-y 前缀
    // - COMMERCIAL, HIONE_DEV, HIONE_MAIN 类型：使用 kirin-ci 格式
    // ============================================
    if (data.otherMrUrls !== undefined) {
      normalizedOtherMrUrls = {};
      for (const [branchId, url] of Object.entries(data.otherMrUrls)) {
        const normalizedUrl = this.normalizeUrl(url);
        if (!normalizedUrl) {
          throw new BadRequestException(`分支 ${branchId} 的MR URL不能为空`);
        }
        // 查询分支信息以获取分支类型
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchId) },
        });
        // 校验分支不能是 HIONE_DEV 类型
        if (branch && branch.type === 'HIONE_DEV') {
          throw new BadRequestException(
            '其他MR URL不能选择HIONE_DEV类型的分支，HIONE_DEV类型的MR URL请填写在主MR URL中',
          );
        }
        // 根据分支类型或名称校验URL格式
        // 特殊处理：分支名称为 hmcc 的也使用内部URL格式
        if (branch) {
          if (branch.name === 'hmcc' || branch.type === 'INTERNAL') {
            this.validateInternalUrlFormat(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          } else {
            this.validateUrlFormat(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          }
        } else {
          // 如果分支不存在，使用默认的kirin-ci格式校验
          this.validateUrlFormat(normalizedUrl, `分支 ${branchId} 的MR URL`);
        }
        normalizedOtherMrUrls[branchId] = normalizedUrl;
      }
    }

    // 计算 branchIds
    const branchIds = this.calculateBranchIds(
      hioneDevBranch.id,
      normalizedOtherMrUrls || (mr.otherMrUrls as Record<string, string>) || {},
    );

    // 校验 problemTagIds 是否存在
    if (data.problemTagIds && data.problemTagIds.length > 0) {
      const existingTags = await this.prisma.problemTag.findMany({
        where: {
          id: {
            in: data.problemTagIds,
          },
        },
        select: {
          id: true,
        },
      });
      const existingTagIds = existingTags.map((tag) => tag.id.toString());
      const invalidTagIds = data.problemTagIds.filter(
        (id) =>
          !existingTagIds.some((existingId) => existingId === id.toString()),
      );
      if (invalidTagIds.length > 0) {
        throw new BadRequestException(
          `以下问题标签ID不存在: ${invalidTagIds.join(', ')}`,
        );
      }
    }

    // 更新MR记录
    const updateData: any = {
      // 单独处理projectId，使用关联字段更新
      ...(data.projectId && { Project: { connect: { id: data.projectId } } }),
      // 其他字段
      arOrDtsNumbers: data.arOrDtsNumbers,
      description: data.description,
      mrUrl: normalizedMrUrl,
      otherMrUrls: normalizedOtherMrUrls,
      branchIds: branchIds,
      mrTypes: data.mrTypes ? (data.mrTypes as any) : undefined,
      selfTestResult: data.selfTestResult,
      problemTagIds: data.problemTagIds,
      impactFactors: data.impactFactors
        ? (data.impactFactors as any)
        : undefined,
      performanceImpact: data.performanceImpact,
      powerImpact: data.powerImpact,
      securityImpact: data.securityImpact,
      compatibilityImpact: data.compatibilityImpact,
      consistencyImpact: data.consistencyImpact,
      reviewStatus: data.reviewStatus
        ? (data.reviewStatus as any)
        : undefined,
    };

    // 处理日期字段更新：只有当日期字段有有效值时才更新，避免将null写入必填字段
    if (data.plannedCommercialReviewDate) {
      updateData.plannedCommercialReviewDate = data.plannedCommercialReviewDate;
    }
    if (data.plannedMainReviewDate) {
      updateData.plannedMainReviewDate = data.plannedMainReviewDate;
    }

    const updatedMr = await this.prisma.mRRecord.update({
      where: { id },
      data: updateData,
    });

    return this.transformMRData(updatedMr);
  }

  async remove(id: bigint, userId: string, userRole?: string) {
    const mr = await this.prisma.mRRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    // 权限校验：ADMINISTRATOR可以删除所有评审，其他人只能删除自己的
    if (userRole !== 'ADMINISTRATOR' && mr.createdBy !== userId) {
      throw new ForbiddenException(
        'Permission denied: only ADMINISTRATOR or the creator can delete this MR',
      );
    }

    return this.prisma.mRRecord.delete({
      where: { id },
    });
  }

  async updateReviewStatus(id: bigint, status: string) {
    const mr = await this.prisma.mRRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    return this.prisma.mRRecord.update({
      where: { id },
      data: {
        reviewStatus: status as any,
      },
    });
  }

  async getMRsByProject(projectId: bigint) {
    const mrs = await this.prisma.mRRecord.findMany({
      where: {
        projectId,
      },
      include: {
        User: true,
        Project: true,
      },
      orderBy: {
        id: 'asc',
      },
    });
    return this.transformMRList(mrs);
  }

  async getMRsByUser(userId: string) {
    const mrs = await this.prisma.mRRecord.findMany({
      where: {
        createdBy: userId,
      },
      include: {
        User: true,
        Project: true,
      },
      orderBy: {
        id: 'asc',
      },
    });
    return this.transformMRList(mrs);
  }

  async getMRsByStatus(status: string) {
    const mrs = await this.prisma.mRRecord.findMany({
      where: {
        reviewStatus: status as any,
      },
      include: {
        User: true,
        Project: true,
      },
      orderBy: {
        id: 'asc',
      },
    });
    return this.transformMRList(mrs);
  }
}
