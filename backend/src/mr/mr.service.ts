import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import { MRUrlValidator } from './mr-url.validator.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  /**
   * URL 校验器实例
   * 负责所有 MR URL 的格式校验，配置从 .env 读取
   */
  private readonly urlValidator = new MRUrlValidator();

  /**
   * 标准化URL：去除首尾空格和末尾斜杠
   */
  private normalizeUrl(url: string): string {
    if (!url) return url;
    return url.trim().replace(/\/+$/, '');
  }

  /**
   * [2026-04-17] 校验规划日期不能为过去日期
   * 规则：日期必须大于等于今天 00:00，今天及以后的日期可选
   * @param date 待校验的日期
   * @param fieldName 字段名称（用于错误提示）
   */
  private validateFutureDate(date: Date, fieldName: string): void {
    const todayStr = new Date().toISOString().split('T')[0];
    const today = new Date(`${todayStr}T00:00:00.000Z`);
    if (date.getTime() < today.getTime()) {
      throw new BadRequestException(`${fieldName} 不能选择过去的日期`);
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
    const dateStr = date.toISOString().split('T')[0];
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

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

  /**
   * 重新发起商分评审
   * 当 MR 处于 COMMERCIAL_REVIEW_REJECTED 或 COMMERCIAL_REVIEW_PARTIAL_APPROVED 状态，
   * 且用户在 /mr 页面修改了 plannedCommercialReviewDate 时触发。
   *
   * 规则：
   * 1. 检查新日期是否有评审排班；
   * 2. 遍历 MR 的 otherMrUrls 中类型为 COMMERCIAL 的分支；
   * 3. 跳过已有 COMMERCIAL_PENDING 或 COMMERCIAL_REVIEW_APPROVED 的 ReviewRecord 的分支；
   * 4. 为剩余分支创建新的 COMMERCIAL_PENDING 评审记录。
   */
  private async recreateCommercialReviews(
    mrRecordId: bigint,
    newPlannedDate: Date,
  ) {
    // 1. 检查新日期是否有评审排班
    const dateStr = newPlannedDate.toISOString().split('T')[0];
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      const dateStr = newPlannedDate.toISOString().split('T')[0];
      throw new BadRequestException(
        `日期 ${dateStr} 无评审排班，无法重新发起商分评审`,
      );
    }

    const reviewerIds = [...new Set(schedule.participants.map((p) => p.userEmail))];

    // 2. 获取 MR 和 COMMERCIAL 分支
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
    });

    if (!mr) {
      throw new NotFoundException('MR记录不存在');
    }

    const commercialBranchIds: bigint[] = [];
    for (const branchIdStr of Object.keys(mr.otherMrUrls || {})) {
      const branch = await this.prisma.reviewBranch.findUnique({
        where: { id: BigInt(branchIdStr) },
      });
      if (branch?.type === 'COMMERCIAL') {
        commercialBranchIds.push(branch.id);
      }
    }

    if (commercialBranchIds.length === 0) {
      throw new BadRequestException('MR没有关联的商业分支');
    }

    // 3. 遍历分支，为需要重新发起的分支创建评审记录
    await this.prisma.$transaction(async (tx) => {
      let createdCount = 0;

      for (const branchId of commercialBranchIds) {
        // 查询该分支最新的商分评审记录
        const existingReview = await tx.reviewRecord.findFirst({
          where: {
            mrRecordId,
            branchId,
            branchType: 'COMMERCIAL',
          },
          orderBy: {
            createdAt: 'desc',
          },
        });

        // 跳过已有 PENDING 或 APPROVED 的分支
        if (
          existingReview &&
          (existingReview.status === 'COMMERCIAL_PENDING' ||
            existingReview.status === 'COMMERCIAL_REVIEW_APPROVED')
        ) {
          continue;
        }

        // 创建新的商分评审记录
        await tx.reviewRecord.create({
          data: {
            mrRecordId,
            branchId,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
            reviewers: {
              create: reviewerIds.map((id) => ({ reviewerId: id })),
            },
          },
        });
        createdCount++;
      }

      // [2026-04-14] 修复：只要成功创建了新的商分评审记录，
      // 就意味着 MR 下存在 COMMERCIAL_PENDING 的评审，
      // 必须将 MR 状态同步回 COMMERCIAL_PENDING，保持数据一致性。
      if (createdCount > 0) {
        await tx.mRRecord.update({
          where: { id: mrRecordId },
          data: {
            reviewStatus: 'COMMERCIAL_PENDING' as any,
          },
        });
      }
    });
  }

  /**
   * 同步商分评审记录的评审人
   * 当用户修改了 plannedCommercialReviewDate 时触发。
   * 根据新日期的排班，更新所有 COMMERCIAL_PENDING 状态的 ReviewRecord 的评审人。
   */
  private async syncCommercialReviewers(
    mrRecordId: bigint,
    newPlannedDate: Date,
  ) {
    // 1. 检查新日期是否有评审排班
    const dateStr = newPlannedDate.toISOString().split('T')[0];
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      throw new BadRequestException(
        `日期 ${dateStr} 无评审排班，无法同步商分评审人`,
      );
    }

    const reviewerIds = [...new Set(schedule.participants.map((p) => p.userEmail))];

    // 2. 获取 MR 的 COMMERCIAL 分支
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
    });

    if (!mr) {
      throw new NotFoundException('MR记录不存在');
    }

    const commercialBranchIds: bigint[] = [];
    for (const branchIdStr of Object.keys(mr.otherMrUrls || {})) {
      const branch = await this.prisma.reviewBranch.findUnique({
        where: { id: BigInt(branchIdStr) },
      });
      if (branch?.type === 'COMMERCIAL') {
        commercialBranchIds.push(branch.id);
      }
    }

    if (commercialBranchIds.length === 0) {
      return;
    }

    // 3. 遍历分支，更新 COMMERCIAL_PENDING 状态的评审记录的评审人
    await this.prisma.$transaction(async (tx) => {
      for (const branchId of commercialBranchIds) {
        const existingReview = await tx.reviewRecord.findFirst({
          where: {
            mrRecordId,
            branchId,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
          },
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            reviewers: true,
          },
        });

        if (existingReview) {
          // 删除旧评审人
          await tx.reviewRecordReviewer.deleteMany({
            where: { reviewRecordId: existingReview.id },
          });
          // 添加新评审人
          await tx.reviewRecordReviewer.createMany({
            data: reviewerIds.map((reviewerId) => ({
              reviewRecordId: existingReview.id,
              reviewerId,
            })),
          });
        }
      }
    });
  }

  /**
   * 自动重新发起被拒绝的评审流程
   * 用户编辑 MR 并保存后，检查各分支最新评审记录，对被拒绝的分支新建 PENDING 评审记录
   * - 主干评审：最新 HIONE_MAIN 记录为 MOUSE_REVIEW_REJECTED 时，新建 PENDING 记录
   * - 商分评审：各 COMMERCIAL 分支最新记录为 COMMERCIAL_REVIEW_REJECTED 时，新建 COMMERCIAL_PENDING 记录
   * 新建商分记录后，重新计算并同步 MR 的商分评审状态
   */
  /**
   * 自动重新发起被拒绝的评审流程
   * 用户编辑 MR 并保存后，检查各分支最新评审记录，对被拒绝的分支新建 PENDING 评审记录
   * - 主干评审：最新 HIONE_MAIN 记录为 MOUSE_REVIEW_REJECTED 时，新建 PENDING 记录
   * - 商分评审：各 COMMERCIAL 分支最新记录为 COMMERCIAL_REVIEW_REJECTED 时，新建 COMMERCIAL_PENDING 记录
   * 新建商分记录后，重新计算并同步 MR 的商分评审状态
   */
  private async recreateRejectedReviews(
    mrRecordId: bigint,
    userId: string,
  ) {
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
    });
    if (!mr) return;

    const hioneMainBranch = await this.getHioneMainBranch();
    const localChiefSeEmails = await this.getCreatorLocalChiefSEs(userId);

    await this.prisma.$transaction(async (tx) => {
      let createdMainReview = false;
      let createdCommercialCount = 0;

      // 1. 检查主干评审：最新记录为拒绝状态或补丁集校验失败时，新建主干待评审记录
      const latestMainReview = await tx.reviewRecord.findFirst({
        where: {
          mrRecordId,
          branchType: 'HIONE_MAIN',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // 主干评审被拒绝时，重建待评审记录
      const shouldRecreateMainReview = latestMainReview &&
        latestMainReview.status === 'MOUSE_REVIEW_REJECTED';

      if (shouldRecreateMainReview) {
        await tx.reviewRecord.create({
          data: {
            mrRecordId,
            branchId: hioneMainBranch.id,
            branchType: 'HIONE_MAIN',
            status: 'PENDING',
            reviewers: {
              create: localChiefSeEmails.map((email) => ({
                reviewerId: email,
              })),
            },
          },
        });
        createdMainReview = true;
      }

      // [2026-04-23] 修复：主干评审被拒绝后编辑MR时，不应重建商分评审
      // 核心原则：主干评审ReviewRecord和商分评审ReviewRecord不可能同时创建，
      // 一定是先有主干ReviewRecord，经过准出流程才会有商分ReviewRecord。
      // 因此只有当MR已进入商分阶段时，才允许重建被拒绝的商分评审。
      const commercialPhaseStatuses = [
        'COMMERCIAL_PENDING',
        'COMMERCIAL_REVIEW_APPROVED',
        'COMMERCIAL_REVIEW_REJECTED',
        'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
        'COMMERCIAL_MOUSE_WAIT_RELEASE',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      ];
      const shouldRecreateCommercial = commercialPhaseStatuses.includes(mr.reviewStatus || '');

      // 2. 检查商分评审：遍历 COMMERCIAL 分支，最新记录为拒绝状态时新建待评审记录
      // 仅在MR已进入商分阶段时才执行重建，避免主干评审阶段同时创建主干和商分评审
      const commercialBranchIds: bigint[] = [];
      for (const branchIdStr of Object.keys(mr.otherMrUrls || {})) {
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchIdStr) },
        });
        if (branch?.type === 'COMMERCIAL') {
          commercialBranchIds.push(branch.id);
        }
      }

      if (shouldRecreateCommercial && commercialBranchIds.length > 0 && mr.plannedCommercialReviewDate) {
        const dateStr = mr.plannedCommercialReviewDate.toISOString().split('T')[0];
        const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
        const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

        const schedule = await this.prisma.reviewSchedule.findFirst({
          where: {
            scheduleDate: {
              gte: startOfDay,
              lte: endOfDay,
            },
          },
          include: {
            participants: true,
          },
        });

        const reviewerIds = schedule ? [...new Set(schedule.participants.map((p) => p.userEmail))] : [];

        for (const branchId of commercialBranchIds) {
          const latestCommercialReview = await tx.reviewRecord.findFirst({
            where: {
              mrRecordId,
              branchId,
              branchType: 'COMMERCIAL',
            },
            orderBy: {
              createdAt: 'desc',
            },
          });

          if (
            latestCommercialReview &&
            latestCommercialReview.status === 'COMMERCIAL_REVIEW_REJECTED'
          ) {
            await tx.reviewRecord.create({
              data: {
                mrRecordId,
                branchId,
                branchType: 'COMMERCIAL',
                status: 'COMMERCIAL_PENDING',
                reviewers: {
                  create: reviewerIds.map((reviewerId) => ({ reviewerId })),
                },
              },
            });
            createdCommercialCount++;
          }
        }
      }

      // 3. 如果新建了商分记录，重新计算 MR 的商分评审状态并同步更新
      if (createdCommercialCount > 0) {
        const allCommercialReviews = await tx.reviewRecord.findMany({
          where: {
            mrRecordId,
            branchType: 'COMMERCIAL',
          },
        });

        const latestReviews = ReviewsService.getLatestCommercialReviewPerBranch(
          allCommercialReviews,
        );
        const newMRStatus = ReviewsService.calculateMRStatusFromCommercialReviews(
          latestReviews,
        );

        await tx.mRRecord.update({
          where: { id: mrRecordId },
          data: {
            reviewStatus: newMRStatus as any,
          },
        });
      }

      // 4. 若新建了主干评审记录，同步更新 MR 状态为 PENDING
      if (createdMainReview && !createdCommercialCount) {
        await tx.mRRecord.update({
          where: { id: mrRecordId },
          data: {
            reviewStatus: 'PENDING' as any,
          },
        });
      }
    });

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
    this.urlValidator.validateExternalUrl(normalizedMrUrl, 'hione_dev MR URL');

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
    let hasCommercialBranch = false;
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
        if (branch?.type === 'COMMERCIAL') {
          hasCommercialBranch = true;
        }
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
            this.urlValidator.validateInternalUrl(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          } else {
            this.urlValidator.validateExternalUrl(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          }
        } else {
          // 如果分支不存在，使用默认的kirin-ci格式校验
          this.urlValidator.validateExternalUrl(normalizedUrl, `分支 ${branchId} 的MR URL`);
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

    // [2026-04-17] 校验规划日期不能为过去日期（创建MR时两个日期均必填，均需校验）
    this.validateFutureDate(data.plannedMainReviewDate, '规划主干评审日期');
    this.validateFutureDate(data.plannedCommercialReviewDate, '规划商评日期');

    // 【新增】检查plannedCommercialReviewDate是否有评审排班
    if (hasCommercialBranch) {
      await this.checkReviewScheduleExists(data.plannedCommercialReviewDate);
    }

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
      // [2026-04-15] 修复：创建时不再自动赋值 reviewTime，评审时间应在实际评审时设置
      await tx.reviewRecord.create({
        data: {
          mrRecordId: mr.id,
          branchId: hioneMainBranch.id,
          branchType: 'HIONE_MAIN',
          status: 'PENDING',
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
    description?: string;
    arOrDtsNumber?: string;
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

    // 关键词搜索（description 或 mrUrl）
    if (filters?.keyword && filters.keyword.trim()) {
      const keyword = filters.keyword.trim();
      where.OR = [
        {
          description: {
            contains: keyword,
            mode: 'insensitive',
          },
        },
        {
          mrUrl: {
            contains: keyword,
            mode: 'insensitive',
          },
        },
      ];
    }

    // 描述模糊筛选
    if (filters?.description && filters.description.trim()) {
      where.description = {
        contains: filters.description.trim(),
        mode: 'insensitive',
      };
    }

    // AR/DTS 编号模糊筛选（支持数组内元素的模糊匹配）
    if (filters?.arOrDtsNumber && filters.arOrDtsNumber.trim()) {
      const keyword = filters.arOrDtsNumber.trim();
      const matchingMRs: { id: bigint }[] = await this.prisma.$queryRaw`
        SELECT id FROM "MRRecord"
        WHERE EXISTS (
          SELECT 1 FROM UNNEST("arOrDtsNumbers") AS num
          WHERE num ILIKE ${'%' + keyword + '%'}
        )
      `;
      const matchingIds = matchingMRs.map((m) => m.id);
      if (matchingIds.length === 0) {
        where.id = { ...(where.id || {}), in: [] };
      } else {
        where.id = { ...(where.id || {}), in: matchingIds };
      }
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

    // [2026-04-23] MR 编辑权限：以下状态完全禁止编辑（商分终态、商分准出、归档）
    const lockedStatuses = [
      'COMMERCIAL_REVIEW_APPROVED',
      'COMMERCIAL_MOUSE_WAIT_RELEASE',
      'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      'COMMERCIAL_MOUSE_RELEASE_REJECTED',
      'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      'ARCHIVED',
    ];
    if (lockedStatuses.includes(mr.reviewStatus)) {
      throw new ForbiddenException('当前MR已进入后续流程，禁止编辑');
    }

    // 获取该 MR 最新的 HIONE_MAIN 评审记录，根据评审结论控制编辑权限
    const mainBranchReview = await this.prisma.reviewRecord.findFirst({
      where: {
        mrRecordId: id,
        branchType: 'HIONE_MAIN',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // [2026-05-27] 字段白名单模式：以下状态仅允许编辑 plannedCommercialReviewDate 和 otherMrUrls
    // REVIEW_WITH_MOUSE_ONLY 与 MOUSE_REVIEW_APPROVED 采用同等受限编辑策略
    const limitedEditStatuses = [
      'MOUSE_RELEASE_APPROVED',
      'COMMERCIAL_PENDING',
    ];
    const isMouseReviewApproved = mainBranchReview && mainBranchReview.status === 'MOUSE_REVIEW_APPROVED';
    const isMouseReviewWithMouseOnly = mainBranchReview && mainBranchReview.status === 'REVIEW_WITH_MOUSE_ONLY';
    const isLimitedEdit = isMouseReviewApproved || isMouseReviewWithMouseOnly || limitedEditStatuses.includes(mr.reviewStatus);

    // 获取 hione_dev 分支（必须存在）
    const hioneDevBranch = await this.getHioneDevBranch();

    let normalizedMrUrl: string | undefined;
    let normalizedOtherMrUrls: Record<string, string> | undefined;

    // 处理主MR URL更新（仅在非 MOUSE_REVIEW_APPROVED 状态下允许修改）
    if (!isMouseReviewApproved && data.mrUrl !== undefined) {
      normalizedMrUrl = this.normalizeUrl(data.mrUrl);
      if (!normalizedMrUrl) {
        throw new BadRequestException('hione_dev MR URL不能为空');
      }
      this.urlValidator.validateExternalUrl(normalizedMrUrl, 'hione_dev MR URL');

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

    // 判断更新后是否有 COMMERCIAL 分支
    let hasCommercialBranch = false;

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
        if (branch?.type === 'COMMERCIAL') {
          hasCommercialBranch = true;
        }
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
            this.urlValidator.validateInternalUrl(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          } else {
            this.urlValidator.validateExternalUrl(normalizedUrl, `分支 ${branch.name} 的MR URL`);
          }
        } else {
          // 如果分支不存在，使用默认的kirin-ci格式校验
          this.urlValidator.validateExternalUrl(normalizedUrl, `分支 ${branchId} 的MR URL`);
        }
        normalizedOtherMrUrls[branchId] = normalizedUrl;
      }
    } else {
      // 未修改 otherMrUrls，基于现有 MR 判断是否有 COMMERCIAL 分支
      for (const branchIdStr of Object.keys(mr.otherMrUrls || {})) {
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchIdStr) },
        });
        if (branch?.type === 'COMMERCIAL') {
          hasCommercialBranch = true;
          break;
        }
      }
    }

    // 计算 branchIds
    const branchIds = this.calculateBranchIds(
      hioneDevBranch.id,
      normalizedOtherMrUrls || (mr.otherMrUrls as Record<string, string>) || {},
    );

    // 校验 problemTagIds 是否存在（仅在非 MOUSE_REVIEW_APPROVED 状态下校验）
    if (!isMouseReviewApproved && data.problemTagIds && data.problemTagIds.length > 0) {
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

    // [2026-04-17] 校验规划日期不能为过去日期（仅当字段被修改时校验）
    // 白名单模式下仅 plannedCommercialReviewDate 可被传入，因此自然只校验该字段
    if (data.plannedMainReviewDate !== undefined && data.plannedMainReviewDate !== null) {
      this.validateFutureDate(data.plannedMainReviewDate, '规划主干评审日期');
    }
    if (data.plannedCommercialReviewDate !== undefined && data.plannedCommercialReviewDate !== null) {
      this.validateFutureDate(data.plannedCommercialReviewDate, '规划商评日期');
    }

    // [2026-04-17] 白名单模式严格校验：若请求中包含非白名单字段，直接拒绝
    if (isLimitedEdit) {
      const allowedFields = ['otherMrUrls', 'plannedCommercialReviewDate'];
      const submittedFields = Object.keys(data).filter((key) => data[key as keyof typeof data] !== undefined);
      const disallowedFields = submittedFields.filter((field) => !allowedFields.includes(field));
      if (disallowedFields.length > 0) {
        throw new ForbiddenException(
          '当前MR处于受限编辑状态，只允许编辑规划商评日期和其他分支MR字段'
        );
      }
    }

    // 更新MR记录
    let updateData: any;

    // [2026-04-17] 计算商分分支的增删
    // 不再依赖 isLimitedEdit，只要传了 otherMrUrls 就计算
    // 实际是否触发自动处理由 shouldHandleCommercialChanges 根据 MR 状态决定
    let addedCommercialBranches: bigint[] = [];
    let removedCommercialBranches: bigint[] = [];
    if (data.otherMrUrls !== undefined) {
      const oldOtherMrUrls = (mr.otherMrUrls as Record<string, string>) || {};
      const newOtherMrUrls = normalizedOtherMrUrls || {};

      const oldCommercial = new Set<string>();
      const newCommercial = new Set<string>();

      for (const branchIdStr of Object.keys(oldOtherMrUrls)) {
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchIdStr) },
        });
        if (branch?.type === 'COMMERCIAL') {
          oldCommercial.add(branchIdStr);
        }
      }

      for (const branchIdStr of Object.keys(newOtherMrUrls)) {
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchIdStr) },
        });
        if (branch?.type === 'COMMERCIAL') {
          newCommercial.add(branchIdStr);
        }
      }

      for (const branchIdStr of newCommercial) {
        if (!oldCommercial.has(branchIdStr)) {
          addedCommercialBranches.push(BigInt(branchIdStr));
        }
      }

      for (const branchIdStr of oldCommercial) {
        if (!newCommercial.has(branchIdStr)) {
          removedCommercialBranches.push(BigInt(branchIdStr));
        }
      }
    }

    if (isLimitedEdit) {
      // 【字段白名单模式】仅允许编辑商分评审时间和其他分支信息
      updateData = {
        otherMrUrls: normalizedOtherMrUrls,
        branchIds: branchIds,
      };
      if (data.plannedCommercialReviewDate !== undefined) {
        updateData.plannedCommercialReviewDate = data.plannedCommercialReviewDate;
      }
    } else {
      // 正常编辑模式：允许更新所有字段
      updateData = {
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
    }

    // 判断是否需要同步处理 HIONE_MAIN 评审记录
    const shouldSyncMainReview =
      !isLimitedEdit &&
      data.plannedMainReviewDate !== undefined &&
      data.plannedMainReviewDate !== null &&
      new Date(data.plannedMainReviewDate).getTime() !==
        new Date(mr.plannedMainReviewDate || 0).getTime();

    // [2026-04-17] 新增分支：在 MOUSE_RELEASE_APPROVED、COMMERCIAL_PENDING 或 REVIEW_WITH_MOUSE_ONLY 时创建商分评审
    const shouldCreateCommercialReviews =
      (mr.reviewStatus === 'MOUSE_RELEASE_APPROVED' ||
        mr.reviewStatus === 'COMMERCIAL_PENDING' ||
        mr.reviewStatus === 'REVIEW_WITH_MOUSE_ONLY') &&
      addedCommercialBranches.length > 0;

    // [2026-04-17] 删除分支：无条件触发（只要有删除就处理）
    // 后续会查数据库做健壮性校验，没有评审记录的分支自然跳过
    const shouldRejectRemovedReviews = removedCommercialBranches.length > 0;

    // [2026-04-17] 新增或删除分支后都需要重新计算 MR 商分状态
    const shouldRecalculateStatus = shouldCreateCommercialReviews || shouldRejectRemovedReviews;

    let updatedMr: any;

    if (shouldSyncMainReview || shouldCreateCommercialReviews || shouldRejectRemovedReviews) {
      // 获取 hione_main 分支（用于创建主干评审记录）
      const hioneMainBranch = await this.getHioneMainBranch();
      // 获取创建人责任组的属地SE列表
      const localChiefSeEmails = await this.getCreatorLocalChiefSEs(userId);

      updatedMr = await this.prisma.$transaction(async (tx) => {
        // 更新 MR 记录
        const mrRecord = await tx.mRRecord.update({
          where: { id },
          data: updateData,
        });

        if (shouldSyncMainReview) {
          // 查询该 MR 最新的 HIONE_MAIN 评审记录
          const latestMainReview = await tx.reviewRecord.findFirst({
            where: {
              mrRecordId: id,
              branchType: 'HIONE_MAIN',
            },
            orderBy: {
              createdAt: 'desc',
            },
          });

          if (latestMainReview && latestMainReview.status === 'PENDING') {
            // [2026-04-15] 修复：pending 状态的 reviewTime 不应在编辑时自动赋值，
            // 评审时间应在实际评审提交时设置
            // 此处不再同步更新 reviewTime
          } else if (!latestMainReview || latestMainReview.status === 'MOUSE_REVIEW_REJECTED') {
            // 若最新记录为拒绝状态（已通过的情况外层已拦截不会走到这里），创建新的主干评审记录重新发起评审
            // [2026-04-15] 修复：创建新的主干评审记录时不再自动赋值 reviewTime
            await tx.reviewRecord.create({
              data: {
                mrRecordId: id,
                branchId: hioneMainBranch.id,
                branchType: 'HIONE_MAIN',
                status: 'PENDING',
                reviewers: {
                  create: localChiefSeEmails.map((email) => ({
                    reviewerId: email,
                  })),
                },
              },
            });
          }
        }

        if (shouldCreateCommercialReviews) {
          // [2026-04-17] 处理新增商分分支：查排班并创建商分评审记录
          let reviewerIds: string[] = [];
          const plannedDate = data.plannedCommercialReviewDate as Date;
          const dateStr = plannedDate.toISOString().split('T')[0];
          const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
          const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

          const schedule = await tx.reviewSchedule.findFirst({
            where: {
              scheduleDate: {
                gte: startOfDay,
                lte: endOfDay,
              },
            },
            include: {
              participants: true,
            },
          });

          if (!schedule) {
            const dateStr = plannedDate.toISOString().split('T')[0];
            throw new BadRequestException(
              `该日期 ${dateStr} 暂无评审排班，请联系相关人员添加评审排班`,
            );
          }

          reviewerIds = [...new Set(schedule.participants.map((p: any) => p.userEmail))];

          // 为新增分支创建商分评审记录（增加健壮性检查，避免重复创建）
          for (const branchId of addedCommercialBranches) {
            // [2026-04-17] 健壮性检查：查该分支是否已有有效评审记录
            const existingReview = await tx.reviewRecord.findFirst({
              where: {
                mrRecordId: id,
                branchId,
                branchType: 'COMMERCIAL',
              },
              orderBy: {
                createdAt: 'desc',
              },
            });

            // 没有记录 或 最新是 REJECTED → 创建新评审
            // 最新是 PENDING 或 APPROVED → 跳过（已有有效评审，不重复创建）
            if (!existingReview || existingReview.status === 'COMMERCIAL_REVIEW_REJECTED') {
              await tx.reviewRecord.create({
                data: {
                  mrRecordId: id,
                  branchId,
                  branchType: 'COMMERCIAL',
                  status: 'COMMERCIAL_PENDING',
                  reviewers: {
                    create: reviewerIds.map((reviewerId) => ({ reviewerId })),
                  },
                },
              });
            }
          }
        }

        if (shouldRejectRemovedReviews) {
          // [2026-04-17] 处理删除商分分支：按最新评审状态区分处理
          // - PENDING：update 原记录为 REJECTED（临时状态可直接覆盖）
          // - APPROVED：新建 REJECTED 记录（终态不动，新建承载结论）
          // - REJECTED：跳过（已拒绝不用再拒绝一次）
          for (const branchId of removedCommercialBranches) {
            const latestReview = await tx.reviewRecord.findFirst({
              where: {
                mrRecordId: id,
                branchId,
                branchType: 'COMMERCIAL',
              },
              orderBy: {
                createdAt: 'desc',
              },
              include: {
                reviewers: true,
              },
            });

            if (!latestReview) continue; // 从来没有评审记录，跳过

            if (latestReview.status === 'COMMERCIAL_PENDING') {
              // 待评审：直接 update 为拒绝
              await tx.reviewRecord.update({
                where: { id: latestReview.id },
                data: {
                  status: 'COMMERCIAL_REVIEW_REJECTED',
                  content: '用户编辑MR信息，删除了该分支，评审自动拒绝',
                  reviewTime: new Date(),
                },
              });
            } else if (latestReview.status === 'COMMERCIAL_REVIEW_APPROVED') {
              // 已通过：新建拒绝记录（终态不动，新建承载结论）
              await tx.reviewRecord.create({
                data: {
                  mrRecordId: id,
                  branchId,
                  branchType: 'COMMERCIAL',
                  status: 'COMMERCIAL_REVIEW_REJECTED',
                  content: '用户编辑MR信息，删除了该分支，评审自动拒绝',
                  reviewTime: new Date(),
                  reviewers: {
                    create: latestReview.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
                  },
                },
              });
            }
            // REJECTED：跳过（已拒绝不用再拒绝一次）
          }
        }

        if (shouldRecalculateStatus) {
          // 重新计算 MR 的商分评审状态
          const allCommercialReviews = await tx.reviewRecord.findMany({
            where: {
              mrRecordId: id,
              branchType: 'COMMERCIAL',
            },
          });

          const latestReviews = ReviewsService.getLatestCommercialReviewPerBranch(
            allCommercialReviews,
          );

          // [2026-04-15] 修正：删除 latestReviews.length === 0 的保护分支
          // 原因：
          // 1. 场景一（MOUSE_RELEASE_APPROVED）：若 MR 原本有 COMMERCIAL 分支，系统已自动创建商分评审记录；
          //    编辑时删除所有商分分支，也会将最新 Pending 记录自动拒绝，latestReviews 仍非空。
          // 2. 场景二（COMMERCIAL_PENDING）：同理，删除分支仅会触发自动拒绝，不会删除 ReviewRecord，latestReviews 仍非空。
          // 因此 latestReviews.length === 0 在当前业务逻辑下是不可能触发的死代码，直接计算状态即可。
          const newMRStatus = ReviewsService.calculateMRStatusFromCommercialReviews(
            latestReviews,
          );
          await tx.mRRecord.update({
            where: { id },
            data: {
              reviewStatus: newMRStatus as any,
            },
          });
        }

        return mrRecord;
      });
    } else {
      updatedMr = await this.prisma.mRRecord.update({
        where: { id },
        data: updateData,
      });
    }

    // [2026-04-14] 重新发起商分评审
    // 条件：MR 处于商分拒绝或部分通过状态，且用户修改了规划商评日期
    const shouldRecreateCommercialReviews =
      hasCommercialBranch &&
      (mr.reviewStatus === 'COMMERCIAL_REVIEW_REJECTED' ||
        mr.reviewStatus === 'COMMERCIAL_REVIEW_PARTIAL_APPROVED') &&
      data.plannedCommercialReviewDate !== undefined &&
      data.plannedCommercialReviewDate !== null &&
      new Date(data.plannedCommercialReviewDate).getTime() !==
        new Date(mr.plannedCommercialReviewDate || 0).getTime();

    if (shouldRecreateCommercialReviews) {
      await this.recreateCommercialReviews(
        id,
        data.plannedCommercialReviewDate as Date,
      );
    }

    // [2026-05-26] 同步商分评审人：当规划商评日期改变时，
    // 更新所有 COMMERCIAL_PENDING 状态的 ReviewRecord 的评审人
    const shouldSyncCommercialReviewers =
      hasCommercialBranch &&
      data.plannedCommercialReviewDate !== undefined &&
      data.plannedCommercialReviewDate !== null &&
      new Date(data.plannedCommercialReviewDate).getTime() !==
        new Date(mr.plannedCommercialReviewDate || 0).getTime();

    if (shouldSyncCommercialReviewers) {
      await this.syncCommercialReviewers(
        id,
        data.plannedCommercialReviewDate as Date,
      );
    }

    // [2026-04-17] 新增：用户编辑 MR 后，自动为存在拒绝评审记录的分支重新发起评审流程
    await this.recreateRejectedReviews(id, userId);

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

  /**
   * 查询可用于主干小白鼠构建的 MR 列表
   *
   * 分为固定带入和可选两类：
   * - 固定带入：当天主干评审通过（MOUSE_REVIEW_APPROVED）的 MR；
   *           以及以往主干评审仅带小白鼠（REVIEW_WITH_MOUSE_ONLY）且在 mouseDays 有效期内的 MR。
   * - 可选：主干评审通过或仅带小白鼠，但不符合固定带入条件的 MR。
   *
   * 以 reviewTime 为时间判定基准。
   *
   * @returns { fixedMRs: 固定带入MR列表, optionalMRs: 可选MR列表 }
   */
  async findBuildAvailableMRs(keyword?: string): Promise<{
    fixedMRs: any[];
    optionalMRs: any[];
  }> {
    // 1. 查询 HIONE_MAIN 分支下所有评审记录（不限状态），按创建时间倒序
    // 必须查全部状态，否则 MR 先通过后又拒绝时，拒绝记录不会被查到，
    // 旧通过记录仍被当成"最新"而错误地固定带入。
    const reviews = await this.prisma.reviewRecord.findMany({
      where: {
        branchType: 'HIONE_MAIN',
      },
      orderBy: { createdAt: 'desc' },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
      },
    });

    // 2. 按 mrRecordId 去重，只保留每个 MR 的最新评审记录
    const latestReviewMap = new Map<bigint, (typeof reviews)[0]>();
    for (const review of reviews) {
      if (!latestReviewMap.has(review.mrRecordId)) {
        latestReviewMap.set(review.mrRecordId, review);
      }
    }

    // 3. 计算今天零点（UTC 对齐，与数据库日期比较保持一致性）
    const todayStr = new Date().toISOString().split('T')[0];
    const today = new Date(`${todayStr}T00:00:00.000Z`);

    const fixedMRs: any[] = [];
    const optionalMRs: any[] = [];

    const buildMRWithReview = (mr: any, review: any) => ({
      ...this.transformMRData(mr),
      reviewInfo: {
        reviewTime: review.reviewTime,
        status: review.status,
        mouseDays: review.mouseDays,
      },
    });

    for (const [, review] of latestReviewMap) {
      const mr = review.MRRecord;
      if (!mr) continue;

      if (review.status === 'MOUSE_REVIEW_APPROVED') {
        // 主干评审通过：仅当天评审的固定带入（以 reviewTime 为准）
        const reviewTime = review.reviewTime;
        if (reviewTime) {
          const reviewDateStr = new Date(reviewTime).toISOString().split('T')[0];
          const reviewDate = new Date(`${reviewDateStr}T00:00:00.000Z`);
          if (reviewDate.getTime() === today.getTime()) {
            fixedMRs.push(buildMRWithReview(mr, review));
            continue;
          }
        }
        // 非当天的 APPROVED 放入可选池
        optionalMRs.push(buildMRWithReview(mr, review));
      } else if (
        review.status === 'REVIEW_WITH_MOUSE_ONLY' &&
        review.mouseDays &&
        review.mouseDays > 0
      ) {
        // 仅带小白鼠：判断是否在 mouseDays 有效期内
        const timeRef = review.reviewTime || review.createdAt;
        const reviewDateStr = new Date(timeRef).toISOString().split('T')[0];
        const reviewDate = new Date(`${reviewDateStr}T00:00:00.000Z`);
        const diffMs = today.getTime() - reviewDate.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays < review.mouseDays) {
          fixedMRs.push(buildMRWithReview(mr, review));
        } else {
          optionalMRs.push(buildMRWithReview(mr, review));
        }
      }
    }

    // 4. 未提供关键词时 optionalMRs 返回空数组，避免数据量过大导致前端卡死
    if (!keyword || keyword.trim() === '') {
      return { fixedMRs, optionalMRs: [] };
    }

    // 5. 按关键词过滤 optionalMRs 的描述或 mrUrl（case-insensitive）
    const lowerKeyword = keyword.trim().toLowerCase();
    const filteredOptionalMRs = optionalMRs.filter((mr) =>
      (mr.description && mr.description.toLowerCase().includes(lowerKeyword)) ||
      (mr.mrUrl && mr.mrUrl.toLowerCase().includes(lowerKeyword)),
    );

    return { fixedMRs, optionalMRs: filteredOptionalMRs };
  }

  /**
   * 获取 MR URL 校验配置
   *
   * 用于前端动态获取校验规则，实现前后端配置同步
   * @returns 当前生效的 URL 校验配置
   */
  getUrlConfig() {
    return this.urlValidator.getConfig();
  }
}
