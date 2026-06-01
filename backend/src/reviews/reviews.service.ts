import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/index.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JenkinsService } from '../jenkins/jenkins.service.js';
import { ReviewConclusionDto } from './dto/review-conclusion.dto.js';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private jenkinsService: JenkinsService,
  ) {}

  async create(data: {
    mrRecordId: bigint;
    branchId: bigint;
    branchType: string;
    reviewerIds?: string[];
    status?: string;
    reviewTime?: Date;
    content?: string;
  }) {
    const { reviewerIds, ...restData } = data;
    return this.prisma.reviewRecord.create({
      data: {
        ...restData,
        branchType: data.branchType as any,
        status: (data.status as any) ? (data.status as any) : 'PENDING',
        reviewers: reviewerIds
          ? {
              create: reviewerIds.map((reviewerId) => ({ reviewerId })),
            }
          : undefined,
      },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async findOne(id: bigint) {
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        reviewers: {
          include: {
            reviewer: true,
          },
        },
        ApprovalRecord: true,
      },
    });

    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return review;
  }

  async update(
    id: bigint,
    data: {
      mrRecordId?: bigint;
      branchType?: string;
      reviewerIds?: string[];
      status?: string;
      reviewTime?: Date;
      content?: string;
    },
  ) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    const { reviewerIds, ...restData } = data;

    if (reviewerIds) {
      await this.prisma.reviewRecordReviewer.deleteMany({
        where: { reviewRecordId: id },
      });

      await this.prisma.reviewRecordReviewer.createMany({
        data: reviewerIds.map((reviewerId) => ({
          reviewRecordId: id,
          reviewerId,
        })),
      });
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        ...restData,
        branchType: data.branchType ? (data.branchType as any) : undefined,
        status: data.status ? (data.status as any) : undefined,
      },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async remove(id: bigint) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return this.prisma.reviewRecord.delete({
      where: { id },
    });
  }

  async updateStatus(id: bigint, status: string) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        status: status as any,
        reviewTime: new Date(),
      },
    });
  }

  async assignReviewers(id: bigint, reviewerIds: string[]) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    await this.prisma.reviewRecordReviewer.deleteMany({
      where: { reviewRecordId: id },
    });

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        reviewers: {
          create: reviewerIds.map((reviewerId) => ({ reviewerId })),
        },
      },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  /**
   * [2026-04-17] 校验被操作的评审记录是否为该 MR + 该分支下的最新记录
   * 按 createdAt 降序取第一条，比较其 id 是否与传入的 reviewId 一致
   * 用途：防止页面不刷新时的并发误操作，以及直接调接口使用旧记录 ID 绕过前端
   *
   * [2026-04-18] 修复：增加 branchId 过滤条件。同一 MR 可能有多个商分分支，
   * 此前只按 mrRecordId + branchType 查询会导致分支 A 的新记录覆盖分支 B 的校验，
   * 造成撤回/修改分支 B 时误判为"记录已变更"。
   */
  private async validateIsLatestReview(
    reviewId: bigint,
    mrRecordId: bigint,
    branchType: string,
    branchId: bigint,
  ): Promise<void> {
    const latestReview = await this.prisma.reviewRecord.findFirst({
      where: { mrRecordId, branchType: branchType as any, branchId },
      orderBy: { createdAt: 'desc' },
    });
    if (!latestReview || latestReview.id !== reviewId) {
      throw new ConflictException('评审记录已变更，请刷新页面后重试');
    }
  }

  /**
   * [2026-04-22] 校验 MR 是否仍在商分评审阶段
   * 防止并发场景：主干评审修改结论为拒绝/仅带小白鼠后，商分评审仍被提交/修改/撤回
   * 必须在事务内调用，利用数据库事务隔离级别保证一致性
   *
   * @param tx Prisma 事务客户端
   * @param mrRecordId MR记录ID
   * @throws ConflictException 当 MR 不在商分评审阶段时抛出
   */
  private async validateMRInCommercialStage(
    tx: Prisma.TransactionClient,
    mrRecordId: bigint,
  ): Promise<void> {
    const mr = await tx.mRRecord.findUnique({
      where: { id: mrRecordId },
    });
    // 商分评审阶段允许的 MR 状态白名单
    const commercialMRStatuses = [
      'COMMERCIAL_PENDING',
      'COMMERCIAL_REVIEW_APPROVED',
      'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
      'COMMERCIAL_REVIEW_REJECTED',
      'COMMERCIAL_MOUSE_WAIT_RELEASE',
      'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      'COMMERCIAL_MOUSE_RELEASE_REJECTED',
      'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
    ];
    if (!mr || !commercialMRStatuses.includes(mr.reviewStatus)) {
      throw new ConflictException('MR已不在商分评审阶段，请刷新页面后重试');
    }
  }

  async addReviewer(id: bigint, reviewerId: string) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    const existing = await this.prisma.reviewRecordReviewer.findUnique({
      where: {
        reviewRecordId_reviewerId: {
          reviewRecordId: id,
          reviewerId,
        },
      },
    });

    if (existing) {
      return review;
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        reviewers: {
          create: { reviewerId },
        },
      },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async removeReviewer(id: bigint, reviewerId: string) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    await this.prisma.reviewRecordReviewer.delete({
      where: {
        reviewRecordId_reviewerId: {
          reviewRecordId: id,
          reviewerId,
        },
      },
    });

    return this.prisma.reviewRecord.findUnique({
      where: { id },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async getReviewsByMR(mrRecordId: bigint) {
    return this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId,
      },
      include: {
        MRRecord: true,
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async getReviewsByBranchType(branchType: string) {
    return this.prisma.reviewRecord.findMany({
      where: {
        branchType: branchType as any,
      },
      include: {
        MRRecord: true,
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async getReviewsByReviewer(reviewerId: string) {
    return this.prisma.reviewRecord.findMany({
      where: {
        reviewers: {
          some: {
            reviewerId,
          },
        },
      },
      include: {
        MRRecord: true,
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  async getReviewsByStatus(status: string) {
    return this.prisma.reviewRecord.findMany({
      where: {
        status: status as any,
      },
      include: {
        MRRecord: true,
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });
  }

  /**
   * 查询MR的所有商分评审
   * 只返回MR.reviewStatus = 'COMMERCIAL_PENDING'的评审
   */
  async getCommercialReviewsByMR(mrRecordId: bigint) {
    // 1. 检查MR是否存在
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
    });

    if (!mr) {
      return []; // MR不存在，返回空
    }

    // 2. 查询该MR的所有商分评审
    const reviews = await this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId,
        branchType: 'COMMERCIAL',
      },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
      },
    });

    // 3. 补充分支信息
    const reviewsWithBranch = await Promise.all(
      reviews.map(async (review) => {
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: review.branchId },
        });
        return {
          ...review,
          branchName: branch?.name || '未知分支',
        };
      }),
    );

    return reviewsWithBranch;
  }

  /**
   * 根据商业分支为MR创建商分评审
   * 遍历MR的otherMrUrls中类型为COMMERCIAL的分支，为每个分支创建ReviewRecord
   */
  async createCommercialReviewsForMR(mrRecordId: bigint) {
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
      include: {
        ReviewRecord: true,
      },
    });

    if (!mr) {
      throw new NotFoundException('MR记录不存在');
    }

    if (mr.reviewStatus !== 'COMMERCIAL_PENDING') {
      throw new BadRequestException('MR不在商分评审阶段');
    }

    // 获取MR的plannedCommercialReviewDate对应的排班
    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: {
          gte: new Date(
            new Date(mr.plannedCommercialReviewDate).setHours(0, 0, 0, 0),
          ),
          lt: new Date(
            new Date(mr.plannedCommercialReviewDate).setHours(23, 59, 59, 999),
          ),
        },
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      const dateStr = new Date(mr.plannedCommercialReviewDate)
        .toISOString()
        .split('T')[0];
      throw new BadRequestException(
        `日期 ${dateStr} 无评审排班，无法创建商分评审`,
      );
    }

    const reviewerIds = schedule.participants.map((p) => p.userEmail);

    // 获取otherMrUrls中的COMMERCIAL分支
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

    // 为每个COMMERCIAL分支创建ReviewRecord
    const createdReviews: any[] = [];
    for (const branchId of commercialBranchIds) {
      // 检查是否已存在
      const existing = await this.prisma.reviewRecord.findFirst({
        where: {
          mrRecordId,
          branchId,
          branchType: 'COMMERCIAL',
        },
      });

      if (!existing) {
        const review = await this.prisma.reviewRecord.create({
          data: {
            mrRecordId,
            branchId,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
            reviewers: {
              create: reviewerIds.map((id) => ({ reviewerId: id })),
            },
          },
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
          },
        });
        createdReviews.push(review);
      }
    }

    return createdReviews;
  }

  /**
   * 手动创建商分评审
   * @param data 包含mrRecordId, reviewerIds（必填）
   */
  async createCommercialReview(data: {
    mrRecordId: bigint;
    reviewerIds: string[];
  }) {
    // 验证评审人必填
    if (!data.reviewerIds || data.reviewerIds.length === 0) {
      throw new BadRequestException('评审人不能为空');
    }

    return this.prisma.$transaction(async (tx) => {
      const mr = await tx.mRRecord.findUnique({
        where: { id: data.mrRecordId },
      });

      if (!mr) {
        throw new NotFoundException('MR记录不存在');
      }

      if (mr.reviewStatus !== 'COMMERCIAL_PENDING') {
        throw new BadRequestException('MR不在商分评审阶段');
      }

      // 获取otherMrUrls中的COMMERCIAL分支
      const commercialBranches: any[] = [];
      for (const branchIdStr of Object.keys(mr.otherMrUrls || {})) {
        const branch = await tx.reviewBranch.findUnique({
          where: { id: BigInt(branchIdStr) },
        });
        if (branch?.type === 'COMMERCIAL') {
          commercialBranches.push(branch);
        }
      }

      if (commercialBranches.length === 0) {
        throw new BadRequestException('MR没有关联的商业分支');
      }

      // 方案二：为每个COMMERCIAL分支创建ReviewRecord，跳过已存在的
      const createdReviews: any[] = [];
      const skippedBranches: string[] = [];
      
      for (const branch of commercialBranches) {
        // 检查该分支是否已有商分评审
        const existingReview = await tx.reviewRecord.findFirst({
          where: {
            mrRecordId: data.mrRecordId,
            branchId: branch.id,
            branchType: 'COMMERCIAL',
          },
        });

        if (existingReview) {
          // 该分支已有评审记录，跳过
          skippedBranches.push(branch.name || String(branch.id));
          continue;
        }

        const review = await tx.reviewRecord.create({
          data: {
            mrRecordId: data.mrRecordId,
            branchId: branch.id,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
            reviewers: {
              create: data.reviewerIds.map((id) => ({ reviewerId: id })),
            },
          },
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
          },
        });
        createdReviews.push(review);
      }

      // 如果所有分支都已有评审记录，返回冲突错误
      if (createdReviews.length === 0 && skippedBranches.length > 0) {
        throw new ConflictException(
          `该MR的所有商业分支（${skippedBranches.join(', ')}）已存在商分评审记录`
        );
      }

      return createdReviews;
    });
  }

  /**
   * 撤回评审
   * 将 ReviewRecord 状态重置为 PENDING，清空 reviewTime 和 content
   * 并同步将关联 MRRecord 的 reviewStatus 更新为 PENDING
   *
   * @param id 评审记录ID
   * @param userId 当前操作用户ID
   */
  async withdrawReview(id: bigint, userId: string) {
    // 1. 查询评审记录，包含评审人信息
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id },
      include: { reviewers: true },
    });

    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    // 2. 权限校验：检查当前用户是否是评审人
    const isReviewer = review.reviewers.some(
      (r) => r.reviewerId === userId,
    );

    if (!isReviewer) {
      throw new ForbiddenException('只有评审人才能撤回评审');
    }

    // [2026-04-17] 校验：被撤回的评审记录必须是该分支下最新的记录
    // 覆盖场景：别人抢先撤回/修改结论（create 了新记录，id 变了）
    // [2026-04-18] 传入 branchId，确保同一 MR 下的多个商分分支互不干扰
    await this.validateIsLatestReview(id, review.mrRecordId, review.branchType, review.branchId);

    const isMainBranch = review.branchType === 'HIONE_MAIN';
    const isCommercialBranch = review.branchType === 'COMMERCIAL';

    // 3. 状态拦截：根据分支类型判断是否允许撤回
    if (isMainBranch) {
      // 主干评审：仅允许在 MR 处于三种主干评审终态时撤回
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: review.mrRecordId },
      });

      // [2026-04-23] 先看 MR 全流程状态：已进入商分终态/准出/归档后不允许撤回主干评审
      const frozenMRStatuses = [
        'COMMERCIAL_REVIEW_APPROVED',
        'COMMERCIAL_REVIEW_REJECTED',
        'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
        'COMMERCIAL_MOUSE_WAIT_RELEASE',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
        'ARCHIVED',
      ];
      if (mr && frozenMRStatuses.includes(mr.reviewStatus)) {
        throw new ConflictException('当前MR已进入后续流程，主干评审不允许撤回');
      }

      // 主干评审允许撤回的状态
      const allowedMRStatuses = [
        'MOUSE_REVIEW_APPROVED',
        'MOUSE_REVIEW_REJECTED',
        'REVIEW_WITH_MOUSE_ONLY',
      ];
      if (!mr || !allowedMRStatuses.includes(mr.reviewStatus)) {
        throw new BadRequestException('当前MR状态不允许撤回评审');
      }
    } else if (isCommercialBranch) {
      // 商分评审：后端根据 ReviewRecord 自身状态拦截真正的终态，防止绕过前端直接调接口
      const finalStatuses = [
        'ARCHIVED',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      ];
      if (finalStatuses.includes(review.status)) {
        throw new BadRequestException('当前评审记录已处于终态，不允许撤回');
      }
      // [2026-04-22] MR 状态校验：MR 必须仍在商分评审阶段
      // 防止主干评审修改结论为拒绝/仅带小白鼠后，商分评审仍被撤回
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: review.mrRecordId },
      });
      const commercialMRStatuses = [
        'COMMERCIAL_PENDING',
        'COMMERCIAL_REVIEW_APPROVED',
        'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
        'COMMERCIAL_REVIEW_REJECTED',
        'COMMERCIAL_MOUSE_WAIT_RELEASE',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      ];
      if (!mr || !commercialMRStatuses.includes(mr.reviewStatus)) {
        throw new ConflictException('MR已不在商分评审阶段，无法撤回评审，请刷新页面后重试');
      }
    }

    // 4. 在事务中处理撤回逻辑：原记录不动，先创建撤回标记记录，再创建新的待评审记录，最后更新 MR 状态
    return this.prisma.$transaction(async (tx) => {
      // 根据分支类型确定撤回标记记录和新记录的状态
      const withdrawStatus = isMainBranch ? 'MOUSE_REVIEW_REJECTED' : 'COMMERCIAL_REVIEW_REJECTED';
      const pendingStatus = isMainBranch ? 'PENDING' : 'COMMERCIAL_PENDING';
      const mrPendingStatus = isMainBranch ? 'PENDING' : 'COMMERCIAL_PENDING';

      // 4.1 创建撤回标记记录：状态为拒绝，意见为"用户撤回评审"
      await tx.reviewRecord.create({
        data: {
          mrRecordId: review.mrRecordId,
          branchId: review.branchId,
          branchType: review.branchType,
          status: withdrawStatus as any,
          content: '用户撤回评审',
          reviewTime: new Date(),
          reviewers: {
            create: review.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
          },
        },
      });

      // 4.2 创建新的待评审记录：状态为待评审，清空评审意见和时间
      const newPendingReview = await tx.reviewRecord.create({
        data: {
          mrRecordId: review.mrRecordId,
          branchId: review.branchId,
          branchType: review.branchType,
          status: pendingStatus as any,
          content: null,
          reviewTime: null,
          reviewers: {
            create: review.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
          },
        },
      });

      // 4.3 同步更新 MR 记录的评审状态为待评审
      await tx.mRRecord.update({
        where: { id: review.mrRecordId },
        data: {
          reviewStatus: mrPendingStatus as any,
        },
      });

      return newPendingReview;
    });
  }

  /**
   * [2026-04-20] 转他人评审
   * 将当前评审人的评审权转移给另一个用户
   * 处理逻辑：
   * 1. 校验当前用户是原记录评审人之一
   * 2. 校验原记录状态为 PENDING 或 COMMERCIAL_PENDING（只有待评审才能转）
   * 3. 校验新评审人不是已有评审人
   * 4. 校验原记录是该分支下最新记录（防止并发操作旧记录）
   * 5. UPDATE 旧记录：content 写为转移说明，reviewTime 设为操作时间
   * 6. CREATE 新记录：status 同旧记录，content 为空，reviewTime 为空，
   *    reviewers 中仅把当前用户的 reviewerId 替换为新用户 reviewerId
   * 7. 不更新 MR 状态（因为评审结论未变）
   */
  async transferReview(
    id: bigint,
    newReviewerId: string,
    userId: string,
  ) {
    // 1. 查询评审记录，包含评审人及其关联用户信息
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id },
      include: {
        reviewers: {
          include: {
            reviewer: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    // 2. 权限校验：检查当前用户是否是评审人之一
    const isReviewer = review.reviewers.some(
      (r) => r.reviewerId === userId,
    );

    if (!isReviewer) {
      throw new ForbiddenException('只有评审人才能转移评审');
    }

    // 3. 状态校验：只有待评审的记录才能转移评审
    if (
      review.status !== 'PENDING' &&
      review.status !== 'COMMERCIAL_PENDING'
    ) {
      throw new BadRequestException('只有待评审的记录才能转移评审');
    }

    // 4. 校验新评审人不是当前已有评审人之一
    const isAlreadyReviewer = review.reviewers.some(
      (r) => r.reviewerId === newReviewerId,
    );

    if (isAlreadyReviewer) {
      throw new BadRequestException('该用户已是评审人');
    }

    // 5. 校验：被转移的评审记录必须是该分支下最新的记录
    // 覆盖场景：其他评审人在另一标签页已执行转移/评审/修改结论/撤回等操作，
    // 创建了新的 ReviewRecord，此时当前标签页操作的是旧记录，必须拦截
    await this.validateIsLatestReview(
      id,
      review.mrRecordId,
      review.branchType,
      review.branchId,
    );

    // [2026-04-22] 商分评审转他人时，校验 MR 必须仍在商分评审阶段
    // 防止主干评审修改结论为拒绝/仅带小白鼠后，商分评审仍被转移
    if (review.branchType === 'COMMERCIAL') {
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: review.mrRecordId },
      });
      const commercialMRStatuses = [
        'COMMERCIAL_PENDING',
        'COMMERCIAL_REVIEW_APPROVED',
        'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
        'COMMERCIAL_REVIEW_REJECTED',
        'COMMERCIAL_MOUSE_WAIT_RELEASE',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      ];
      if (!mr || !commercialMRStatuses.includes(mr.reviewStatus)) {
        throw new ConflictException('MR已不在商分评审阶段，无法转移评审，请刷新页面后重试');
      }
    }

    // 6. 获取旧评审人（当前操作人）和新评审人的用户信息，用于组装 content
    const oldReviewer = review.reviewers.find(
      (r) => r.reviewerId === userId,
    )?.reviewer;

    // 如果 reviewers 关联未加载到 reviewer 对象，单独查询用户信息
    let oldReviewerUser: typeof oldReviewer | null = oldReviewer;
    if (!oldReviewerUser) {
      oldReviewerUser = await this.prisma.user.findUnique({
        where: { email: userId },
      });
    }

    const newReviewerUser = await this.prisma.user.findUnique({
      where: { email: newReviewerId },
    });

    if (!newReviewerUser) {
      throw new NotFoundException('新评审人不存在');
    }

    // 组装转移说明：旧评审人 username + 空格 + id 转移评审至 新评审人 username + 空格 + id
    const oldReviewerText = oldReviewerUser
      ? `${oldReviewerUser.username} ${oldReviewerUser.id}`
      : userId;
    const newReviewerText = `${newReviewerUser.username} ${newReviewerUser.id}`;
    const transferContent = `${oldReviewerText} 转移评审至 ${newReviewerText}`;

    // 7. 在事务中处理：UPDATE 旧记录 + CREATE 新记录
    return this.prisma.$transaction(async (tx) => {
      // 7.1 UPDATE 旧记录：写入转移说明和操作时间，状态保持不变
      await tx.reviewRecord.update({
        where: { id },
        data: {
          content: transferContent,
          reviewTime: new Date(),
        },
      });

      // 7.2 CREATE 新记录：复制旧记录关键字段，content 为空，reviewTime 为空，
      // reviewers 列表中仅将当前用户的 reviewerId 替换为新用户的 reviewerId
      const newReview = await tx.reviewRecord.create({
        data: {
          mrRecordId: review.mrRecordId,
          branchId: review.branchId,
          branchType: review.branchType,
          status: review.status,
          content: null,
          reviewTime: null,
          reviewers: {
            create: review.reviewers.map((r) => ({
              reviewerId: r.reviewerId === userId ? newReviewerId : r.reviewerId,
            })),
          },
        },
        include: {
          reviewers: {
            include: {
              reviewer: true,
            },
          },
        },
      });

      return newReview;
    });
  }

  /**
   * [2026-04-17] 首次评审：针对待评审（PENDING）记录提交评审结论
   * 后端刚性校验：记录状态必须是 PENDING，否则拒绝
   * 适用于主干评审和商分评审的首次提交
   */
  /**
   * [2026-04-17] 首次评审：针对待评审（PENDING）记录提交评审结论
   * 后端刚性校验：记录状态必须是 PENDING，否则拒绝
   * 适用于主干评审和商分评审的首次提交
   *
   * @param id - 评审记录ID
   * @param data - 评审结论DTO，包含状态、评审意见和可选的带入天数
   * @param userId - 当前操作用户ID
   */
  async review(
    id: bigint,
    data: ReviewConclusionDto,
    userId: string,
  ) {
    // 1. 获取评审记录，包含评审人信息
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id },
      include: { reviewers: true },
    });

    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    // 2. 权限校验：检查当前用户是否是评审人
    const isReviewer = review.reviewers.some(
      (r) => r.reviewerId === userId,
    );

    if (!isReviewer) {
      throw new ForbiddenException('只有评审人才能提交评审');
    }

    // 3. [2026-04-17] 刚性校验：首次评审时，记录必须仍是 PENDING 状态
    // 如果别人已抢先提交，status 已变为终态，则直接拒绝
    if (review.status !== 'PENDING' && review.status !== 'COMMERCIAL_PENDING') {
      throw new ConflictException('当前评审记录不是待评审状态，无法提交首次评审，请刷新页面后重试');
    }

    // [2026-04-20] 校验：被首次评审的记录必须是该分支下最新的记录
    // 覆盖场景：其他评审人在另一标签页执行了"转他人"操作（旧记录 status 仍为 PENDING，
    // 仅通过上面的 PENDING 校验无法拦截），通过 validateIsLatestReview 确保操作的是最新记录
    await this.validateIsLatestReview(
      id,
      review.mrRecordId,
      review.branchType,
      review.branchId,
    );

    // 4. 商分评审特殊处理
    if (data.status === 'COMMERCIAL_REVIEW_APPROVED') {
      return this.handleCommercialReviewApproved(id, review.mrRecordId, data);
    } else if (data.status === 'COMMERCIAL_REVIEW_REJECTED') {
      return this.handleCommercialReviewRejected(id, review.mrRecordId, data);
    }

    // 5. 主干首次评审：直接 update 原记录
    // 评审结论为通过或仅带小白鼠时，触发 Jenkins 补丁集校验，但 MR 状态保持原结论不变
    const shouldTriggerPatchsetCheck =
      data.status === 'MOUSE_REVIEW_APPROVED' ||
      data.status === 'REVIEW_WITH_MOUSE_ONLY';

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedReview = await tx.reviewRecord.update({
        where: { id },
        data: {
          status: data.status as any,
          content: data.content,
          mouseDays: data.mouseDays,
          reviewTime: new Date(),
        },
      });

      // 同步更新 MR 状态为评审结论
      await tx.mRRecord.update({
        where: { id: review.mrRecordId },
        data: {
          reviewStatus: data.status as any,
        },
      });

      return { updatedReview, mrRecordId: review.mrRecordId };
    });

    // 事务提交后异步触发 Jenkins 补丁集校验
    if (shouldTriggerPatchsetCheck) {
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: result.mrRecordId },
      });
      if (mr) {
        this.jenkinsService.triggerPatchsetCheck(mr).catch((err) => {
          console.error('触发 Jenkins 补丁集校验失败:', err);
        });
      }
    }

    return result.updatedReview;
  }

  /**
   * [2026-04-17] 修改结论：针对已评审（非 PENDING）记录修改评审结论
   * 后端刚性校验：
   *  1. 记录必须不是 PENDING 状态
   *  2. 必须是该分支下最新的记录（防止基于旧记录修改）
   * 适用于主干评审和商分评审的结论变更
   */
  /**
   * [2026-04-17] 修改结论：针对已评审（非 PENDING）记录修改评审结论
   * 后端刚性校验：
   *  1. 记录必须不是 PENDING 状态
   *  2. 必须是该分支下最新的记录（防止基于旧记录修改）
   * 适用于主干评审和商分评审的结论变更
   *
   * @param id - 评审记录ID
   * @param data - 评审结论DTO，包含状态、评审意见和可选的带入天数
   * @param userId - 当前操作用户ID
   */
  async modifyConclusion(
    id: bigint,
    data: ReviewConclusionDto,
    userId: string,
  ) {
    // 1. 获取评审记录，包含评审人信息
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id },
      include: { reviewers: true },
    });

    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    // 2. 权限校验：检查当前用户是否是评审人
    const isReviewer = review.reviewers.some(
      (r) => r.reviewerId === userId,
    );

    if (!isReviewer) {
      throw new ForbiddenException('只有评审人才能修改结论');
    }

    // 3. [2026-04-17] 校验：被修改结论的评审记录必须是该分支下最新的记录
    // 覆盖场景：别人抢先撤回/修改结论（create 了新记录，id 变了）
    // [2026-04-18] 传入 branchId，确保同一 MR 下的多个商分分支互不干扰
    await this.validateIsLatestReview(id, review.mrRecordId, review.branchType, review.branchId);

    // 4. [2026-04-17] 刚性校验：修改结论时，记录必须不是 PENDING 状态
    if (review.status === 'PENDING' || review.status === 'COMMERCIAL_PENDING') {
      throw new ConflictException('当前评审记录仍为待评审状态，无法修改结论，请刷新页面后重试');
    }

    // [2026-04-23] 主干评审修改结论前，先校验 MR 全流程状态：已进入商分终态/准出/归档后不允许修改
    if (review.branchType === 'HIONE_MAIN') {
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: review.mrRecordId },
      });
      const frozenMRStatuses = [
        'COMMERCIAL_REVIEW_APPROVED',
        'COMMERCIAL_REVIEW_REJECTED',
        'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
        'COMMERCIAL_MOUSE_WAIT_RELEASE',
        'COMMERCIAL_MOUSE_RELEASE_APPROVED',
        'COMMERCIAL_MOUSE_RELEASE_REJECTED',
        'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
        'ARCHIVED',
      ];
      if (mr && frozenMRStatuses.includes(mr.reviewStatus)) {
        throw new ConflictException('当前MR已进入后续流程，主干评审结论不允许修改');
      }
    }

    // 5. 商分评审特殊处理
    if (data.status === 'COMMERCIAL_REVIEW_APPROVED') {
      return this.handleCommercialReviewApproved(id, review.mrRecordId, data);
    } else if (data.status === 'COMMERCIAL_REVIEW_REJECTED') {
      return this.handleCommercialReviewRejected(id, review.mrRecordId, data);
    }

    // 6. 主干修改结论：不修改原记录，新建一条 ReviewRecord 承载新结论和评审意见
    // 评审结论为通过或仅带小白鼠时，触发 Jenkins 补丁集校验，但 MR 状态保持原结论不变
    const shouldTriggerPatchsetCheck =
      data.status === 'MOUSE_REVIEW_APPROVED' ||
      data.status === 'REVIEW_WITH_MOUSE_ONLY';

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedReview = await tx.reviewRecord.create({
        data: {
          mrRecordId: review.mrRecordId,
          branchId: review.branchId,
          branchType: 'HIONE_MAIN',
          status: data.status as any,
          content: data.content,
          mouseDays: data.mouseDays,
          reviewTime: new Date(),
          reviewers: {
            create: review.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
          },
        },
      });

      // [2026-04-22] 同步更新MR状态
      // 主干评审改为通过或仅带小白鼠时，已准出的MR或有商分评审历史的MR需要触发商分评审创建/评估
      let finalMrStatus: string | undefined = undefined;

      if (data.status === 'MOUSE_REVIEW_APPROVED' || data.status === 'REVIEW_WITH_MOUSE_ONLY') {
        const mr = await tx.mRRecord.findUnique({ where: { id: review.mrRecordId } });
        if (!mr) {
          throw new NotFoundException('MR记录不存在');
        }

        // [2026-04-23] 新增：查询是否存在商分评审历史
        // 场景：MR曾经进入过商分阶段（已有商分ReviewRecord），主干评审被改为拒绝后，
        // 再次改回通过/仅带小白鼠时，需要重新创建商分评审
        const hasCommercialReviewHistory = await tx.reviewRecord.findFirst({
          where: { mrRecordId: mr.id, branchType: 'COMMERCIAL' },
        });

        const shouldTriggerCommercialSync =
          mr?.reviewStatus === 'MOUSE_RELEASE_APPROVED' ||
          mr?.reviewStatus === 'MOUSE_RELEASE_PARTIAL_APPROVED' ||
          hasCommercialReviewHistory;

        if (shouldTriggerCommercialSync) {
          // MR已准出通过 或 有商分评审历史：触发商分评审同步创建/评估
          const newStatus = await this.syncCommercialReviewsOnMainApproved(tx, mr);
          if (newStatus) {
            finalMrStatus = newStatus;
          } else if (hasCommercialReviewHistory) {
            // [2026-04-23] 有商分历史但当前无活跃商分分支（如分支被删除），回退到主干结论状态
            finalMrStatus = data.status;
          }
          // 无商分历史且无商分分支（BS-015-1场景）：保持原准出状态，不执行 update
        } else {
          // MR未准出且无商分历史：按原逻辑更新MR状态
          finalMrStatus = data.status;
        }
      } else {
        // 拒绝结论：按原逻辑更新MR状态
        finalMrStatus = data.status;
      }

      if (finalMrStatus !== undefined) {
        await tx.mRRecord.update({
          where: { id: review.mrRecordId },
          data: { reviewStatus: finalMrStatus as any },
        });
      }

      // [2026-04-22] 主干评审结论改为拒绝时，自动拒绝所有商分 ReviewRecord
      // 场景：MR已进入商分评审阶段，主干评审修改结论为拒绝导致商分评审无意义，需自动拒绝并填写原因
      // [2026-05-27] 仅带小白鼠不再自动拒绝商分评审，与通过同等对待
      if (data.status === 'MOUSE_REVIEW_REJECTED') {
        await this.rejectCommercialReviewsOnMainConclusionChange(
          tx,
          review.mrRecordId,
          data.status,
        );
      }

      return { updatedReview, mrRecordId: review.mrRecordId };
    });

    // 事务提交后异步触发 Jenkins 补丁集校验
    if (shouldTriggerPatchsetCheck) {
      const mr = await this.prisma.mRRecord.findUnique({
        where: { id: result.mrRecordId },
      });
      if (mr) {
        this.jenkinsService.triggerPatchsetCheck(mr).catch((err) => {
          console.error('触发 Jenkins 补丁集校验失败:', err);
        });
      }
    }

    return result.updatedReview;
  }

  /**
   * [2026-04-22] 主干评审结论变更时，自动拒绝所有商分 ReviewRecord
   *
   * 当主干评审从通过改为拒绝/仅带小白鼠时，商分评审已无意义，需自动拒绝：
   * - COMMERCIAL_PENDING 的记录：直接 update 为 COMMERCIAL_REVIEW_REJECTED
   * - 终态（APPROVED/PARTIAL_APPROVED）的记录：新建 REJECTED 记录覆盖
   * - 已是 REJECTED 的记录：跳过
   * - content 自动填写原因文案，按新结论区分
   *
   * @param tx Prisma 事务客户端
   * @param mrRecordId MR记录ID
   * @param newMainStatus 主干评审新结论状态
   */
  private async rejectCommercialReviewsOnMainConclusionChange(
    tx: Prisma.TransactionClient,
    mrRecordId: bigint,
    newMainStatus: string,
  ) {
    // 根据新结论生成原因文案
    const rejectReason = newMainStatus === 'MOUSE_REVIEW_REJECTED'
      ? '主干评审结论修改为拒绝'
      : '主干评审结论修改为仅带小白鼠';

    // [2026-04-22] 先获取MR的branchIds，只查询MR关联的商分分支（修复性能隐患）
    const mr = await tx.mRRecord.findUnique({
      where: { id: mrRecordId },
      select: { branchIds: true },
    });

    const commercialBranches = await tx.reviewBranch.findMany({
      where: {
        type: 'COMMERCIAL',
        id: { in: mr?.branchIds || [] },
      },
      select: { id: true },
    });

    for (const branch of commercialBranches) {
      // 取每个商分分支最新的 ReviewRecord
      const latestReview = await tx.reviewRecord.findFirst({
        where: {
          mrRecordId,
          branchId: branch.id,
          branchType: 'COMMERCIAL',
        },
        orderBy: { createdAt: 'desc' },
        include: { reviewers: true },
      });

      if (!latestReview) {
        // 该分支无评审记录，跳过
        continue;
      }

      if (latestReview.status === 'COMMERCIAL_REVIEW_REJECTED') {
        // 已是拒绝状态，跳过
        continue;
      }

      if (latestReview.status === 'COMMERCIAL_PENDING') {
        // 待评审记录：直接 update 为拒绝
        await tx.reviewRecord.update({
          where: { id: latestReview.id },
          data: {
            status: 'COMMERCIAL_REVIEW_REJECTED',
            content: rejectReason,
            reviewTime: new Date(),
          },
        });
      } else {
        // 终态记录（COMMERCIAL_REVIEW_APPROVED / COMMERCIAL_REVIEW_PARTIAL_APPROVED 等）：
        // 不修改原记录，新建一条 REJECTED 记录覆盖
        await tx.reviewRecord.create({
          data: {
            mrRecordId,
            branchId: branch.id,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_REVIEW_REJECTED',
            content: rejectReason,
            reviewTime: new Date(),
            reviewers: {
              create: latestReview.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
            },
          },
        });
      }
    }
  }

  /**
   * [2026-04-22] 主干评审改为通过后，同步创建/评估商分评审并计算MR状态
   *
   * 前置条件：MR已处于准出通过状态（MOUSE_RELEASE_APPROVED / MOUSE_RELEASE_PARTIAL_APPROVED）
   *
   * 逻辑：
   * 1. 检查 plannedCommercialReviewDate 是否有排班，无排班抛异常
   * 2. 获取MR关联的商分分支，无分支返回 null（保持原准出状态）
   * 3. 遍历分支：
   *    - 无评审 或 COMMERCIAL_REVIEW_REJECTED → 新建 COMMERCIAL_PENDING（带评审人）
   *    - 其他状态（PENDING/APPROVED/...）→ 跳过，收集其最新状态
   * 4. 使用 calculateMRStatusFromCommercialReviews 计算MR状态
   *    由于 REJECTED 已被重建为 PENDING，结果只会是：
   *    - COMMERCIAL_PENDING（至少一个分支非 APPROVED）
   *    - COMMERCIAL_REVIEW_APPROVED（全部分支都是 APPROVED）
   *
   * @param tx Prisma 事务客户端
   * @param mr MR记录
   * @returns 计算后的MR状态，无商分分支时返回 null
   */
  private async syncCommercialReviewsOnMainApproved(
    tx: Prisma.TransactionClient,
    mr: any,
  ): Promise<string | null> {
    // 1. 检查排班
    const schedule = await tx.reviewSchedule.findFirst({
      where: {
        scheduleDate: mr.plannedCommercialReviewDate,
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      throw new BadRequestException(
        `日期 ${mr.plannedCommercialReviewDate.toISOString().split('T')[0]} 没有评审排班，请联系相关人员增加排期`,
      );
    }

    // 2. 获取MR关联的商分分支
    const commercialBranches = await tx.reviewBranch.findMany({
      where: {
        id: { in: mr.branchIds || [] },
        type: 'COMMERCIAL',
      },
    });

    if (commercialBranches.length === 0) {
      return null; // 无商分分支，保持原准出状态
    }

    const reviewerEmails = schedule.participants.map((p) => p.userEmail);
    const branchStatuses: string[] = [];

    // 3. 遍历分支，创建缺失的评审
    for (const branch of commercialBranches) {
      const latestReview = await tx.reviewRecord.findFirst({
        where: {
          mrRecordId: mr.id,
          branchId: branch.id,
          branchType: 'COMMERCIAL',
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!latestReview || latestReview.status === 'COMMERCIAL_REVIEW_REJECTED') {
        // 无评审 或 已拒绝：新建 COMMERCIAL_PENDING
        const newReview = await tx.reviewRecord.create({
          data: {
            mrRecordId: mr.id,
            branchId: branch.id,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
          },
        });

        // 创建评审人关联
        for (const email of reviewerEmails) {
          await tx.reviewRecordReviewer.create({
            data: {
              reviewRecordId: newReview.id,
              reviewerId: email,
            },
          });
        }

        branchStatuses.push('COMMERCIAL_PENDING');
      } else {
        // 已有 PENDING/APPROVED/其他：跳过，收集其状态
        branchStatuses.push(latestReview.status);
      }
    }

    // 4. 计算MR状态
    // 结果只会是 COMMERCIAL_PENDING 或 COMMERCIAL_REVIEW_APPROVED
    return ReviewsService.calculateMRStatusFromCommercialReviews(
      branchStatuses.map((s) => ({ status: s })),
    );
  }

  /**
   * 从所有商分评审记录中，按 branchId 分组并取每个分支最新的一条
   * 因为同一分支可能经过多次评审（重新发起评审会创建新记录），
   * 计算 MR 状态时只能以每个分支最新评审记录为准。
   */
  /**
   * 按分支获取最新的商分评审记录
   * [2026-04-15] 改为 public static，供外部模块复用
   */
  public static getLatestCommercialReviewPerBranch(
    reviews: Array<{ branchId: bigint; status: string; createdAt: Date }>,
  ): Array<{ status: string }> {
    const map = new Map<string, (typeof reviews)[0]>();
    for (const review of reviews) {
      const key = review.branchId.toString();
      const existing = map.get(key);
      if (
        !existing ||
        new Date(review.createdAt).getTime() > new Date(existing.createdAt).getTime()
      ) {
        map.set(key, review);
      }
    }
    return Array.from(map.values()).map((r) => ({ status: r.status }));
  }

  /**
   * 根据所有商分评审记录计算MR状态
   * 规则：
   * - 任一评审仍处于 COMMERCIAL_PENDING → MR 保持 COMMERCIAL_PENDING
   * - 全部通过 → COMMERCIAL_REVIEW_APPROVED
   * - 全部拒绝 → COMMERCIAL_REVIEW_REJECTED
   * - 既有通过又有拒绝 → COMMERCIAL_REVIEW_PARTIAL_APPROVED
   */
  /**
   * 根据所有商分评审记录计算MR状态
   * 规则：
   * - 任一评审仍处于 COMMERCIAL_PENDING → MR 保持 COMMERCIAL_PENDING
   * - 全部通过 → COMMERCIAL_REVIEW_APPROVED
   * - 全部拒绝 → COMMERCIAL_REVIEW_REJECTED
   * - 既有通过又有拒绝 → COMMERCIAL_REVIEW_PARTIAL_APPROVED
   * 
   * [2026-04-15] 改为 public static，供外部模块复用
   */
  public static calculateMRStatusFromCommercialReviews(
    reviews: Array<{ status: string }>,
  ): string {
    const statuses = new Set(reviews.map((r) => r.status));

    const hasPending = statuses.has('COMMERCIAL_PENDING');
    const hasApproved = statuses.has('COMMERCIAL_REVIEW_APPROVED');
    const hasRejected = statuses.has('COMMERCIAL_REVIEW_REJECTED');

    // [2026-04-13] 修复：只要还有未评审的分支，MR就保持待评审状态
    if (hasPending) {
      return 'COMMERCIAL_PENDING';
    }

    // 全部通过（没有拒绝，没有待评审）
    if (hasApproved && !hasRejected) {
      return 'COMMERCIAL_REVIEW_APPROVED';
    }

    // 全部拒绝（没有通过，没有待评审）
    if (hasRejected && !hasApproved) {
      return 'COMMERCIAL_REVIEW_REJECTED';
    }

    // 既有通过又有拒绝（没有待评审）
    return 'COMMERCIAL_REVIEW_PARTIAL_APPROVED';
  }

  /**
   * 处理商分评审通过
   * [2026-04-13] 修复：改为统一状态计算逻辑，不再"任一通过即整体通过"
   * 现在需要根据所有分支的评审结果综合计算MR状态
   * 
   * [2026-04-14] 补充：每次提交商分评审后，若所有商分都已终态且存在拒绝，
   * 则将 MR 的 plannedCommercialReviewDate 重置为 1970-01-01
   */
  private async handleCommercialReviewApproved(
    reviewId: bigint,
    mrRecordId: bigint,
    data: ReviewConclusionDto,
  ) {
    // 先查询当前评审记录，判断是首次评审还是修改结论
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id: reviewId },
      include: { reviewers: true },
    });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }
    const isModifyConclusion = review.status !== 'COMMERCIAL_PENDING';

    return this.prisma.$transaction(async (tx) => {
      // [2026-04-22] 并发校验：MR 必须仍在商分评审阶段
      // 防止主干评审修改结论为拒绝/仅带小白鼠后，商分评审仍被提交
      await this.validateMRInCommercialStage(tx, mrRecordId);

      let updatedReview;

      if (isModifyConclusion) {
        // 修改结论：不修改原记录，新建一条 ReviewRecord 承载新结论
        updatedReview = await tx.reviewRecord.create({
          data: {
            mrRecordId: review.mrRecordId,
            branchId: review.branchId,
            branchType: 'COMMERCIAL',
            status: data.status as any,
            content: data.content,
            mouseDays: data.mouseDays,
            reviewTime: new Date(),
            reviewers: {
              create: review.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
            },
          },
        });
      } else {
        // 首次评审：直接更新原记录
        updatedReview = await tx.reviewRecord.update({
          where: { id: reviewId },
          data: {
            status: data.status as any,
            content: data.content,
            mouseDays: data.mouseDays,
            reviewTime: new Date(),
          },
        });
      }

      // 2. 查询该MR的所有商分评审（包含刚新建/更新的这条）
      const allCommercialReviews = await tx.reviewRecord.findMany({
        where: {
          mrRecordId,
          branchType: 'COMMERCIAL',
        },
      });

      // 3. 按分支取最新评审记录，再计算MR应处于的状态
      // [2026-04-14] 修复：同一分支可能存在多条评审记录（重新发起评审），
      // 必须以每个分支最新的记录为准，不能混入历史记录
      const latestReviews = ReviewsService.getLatestCommercialReviewPerBranch(
        allCommercialReviews,
      );
      const newMRStatus = ReviewsService.calculateMRStatusFromCommercialReviews(
        latestReviews,
      );

      // 4. 更新MR状态，不再重置规划商评日期
      const mrUpdateData: any = {
        reviewStatus: newMRStatus as any,
      };

      // 5. 更新MR状态及日期
      await tx.mRRecord.update({
        where: { id: mrRecordId },
        data: mrUpdateData,
      });

      return updatedReview;
    });
  }

  /**
   * 处理商分评审拒绝
   * [2026-04-13] 修复：改为统一状态计算逻辑，不再"全部拒绝才更新"
   * 现在需要根据所有分支的评审结果综合计算MR状态
   * 
   * [2026-04-14] 补充：每次提交商分评审后，若所有商分都已终态且存在拒绝，
   * 则将 MR 的 plannedCommercialReviewDate 重置为 1970-01-01
   */
  private async handleCommercialReviewRejected(
    reviewId: bigint,
    mrRecordId: bigint,
    data: ReviewConclusionDto,
  ) {
    // 先查询当前评审记录，判断是首次评审还是修改结论
    const review = await this.prisma.reviewRecord.findUnique({
      where: { id: reviewId },
      include: { reviewers: true },
    });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }
    const isModifyConclusion = review.status !== 'COMMERCIAL_PENDING';

    return this.prisma.$transaction(async (tx) => {
      // [2026-04-22] 并发校验：MR 必须仍在商分评审阶段
      // 防止主干评审修改结论为拒绝/仅带小白鼠后，商分评审仍被提交
      await this.validateMRInCommercialStage(tx, mrRecordId);

      let updatedReview;

      if (isModifyConclusion) {
        // 修改结论：不修改原记录，新建一条 ReviewRecord 承载新结论
        updatedReview = await tx.reviewRecord.create({
          data: {
            mrRecordId: review.mrRecordId,
            branchId: review.branchId,
            branchType: 'COMMERCIAL',
            status: data.status as any,
            content: data.content,
            mouseDays: data.mouseDays,
            reviewTime: new Date(),
            reviewers: {
              create: review.reviewers.map((r) => ({ reviewerId: r.reviewerId })),
            },
          },
        });
      } else {
        // 首次评审：直接更新原记录
        updatedReview = await tx.reviewRecord.update({
          where: { id: reviewId },
          data: {
            status: data.status as any,
            content: data.content,
            mouseDays: data.mouseDays,
            reviewTime: new Date(),
          },
        });
      }

      // 2. 查询该MR的所有商分评审（包含刚新建/更新的这条）
      const allCommercialReviews = await tx.reviewRecord.findMany({
        where: {
          mrRecordId,
          branchType: 'COMMERCIAL',
        },
      });

      // 3. 按分支取最新评审记录，再计算MR应处于的状态
      // [2026-04-14] 修复：同一分支可能存在多条评审记录（重新发起评审），
      // 必须以每个分支最新的记录为准，不能混入历史记录
      const latestReviews = ReviewsService.getLatestCommercialReviewPerBranch(
        allCommercialReviews,
      );
      const newMRStatus = ReviewsService.calculateMRStatusFromCommercialReviews(
        latestReviews,
      );

      // 4. 更新MR状态，不再重置规划商评日期
      const mrUpdateData: any = {
        reviewStatus: newMRStatus as any,
      };

      // 5. 更新MR状态及日期
      await tx.mRRecord.update({
        where: { id: mrRecordId },
        data: mrUpdateData,
      });

      return updatedReview;
    });
  }

  /**
   * 查询主干评审列表（mainbranch-reviews 页面专用）
   * 按 MR 维度聚合，每个 MR 只返回 HIONE_MAIN 分支下最新的一条 ReviewRecord
   * 所有过滤、分页逻辑均在服务端完成
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  async findMainBranchReviews(filters?: {
    mrRecordId?: bigint;
    mrRecordIds?: bigint[];
    // 修复：status 改为数组类型，支持多选过滤
    status?: string[];
    mrType?: string;
    impactFactors?: string[];
    startDate?: Date;
    endDate?: Date;
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    mrTypes?: string[];
    reviewStatuses?: string[];
    createdByIds?: string[];
    branchIds?: number[];
    reviewerIds?: string[];
    reviewTimeStart?: Date;
    reviewTimeEnd?: Date;
    arOrDtsNumber?: string;
    page?: number;
    pageSize?: number;
    // 新增：排序字段和排序方向
    sortField?: string;
    sortOrder?: string;
  }) {
    const page = filters?.page ?? 1;
    const pageSize = filters?.pageSize ?? 10;
    const skip = (page - 1) * pageSize;

    // 构建数组条件
    const mrRecordIds = filters?.mrRecordIds && filters.mrRecordIds.length > 0 ? filters.mrRecordIds : null;
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 条件
    const mrTypes = filters?.mrTypes && filters.mrTypes.length > 0 ? filters.mrTypes : null;
    const reviewStatuses = filters?.reviewStatuses && filters.reviewStatuses.length > 0 ? filters.reviewStatuses : null;
    const createdByIds = filters?.createdByIds && filters.createdByIds.length > 0 ? filters.createdByIds : null;
    const branchIds = filters?.branchIds && filters.branchIds.length > 0 ? filters.branchIds : null;
    const reviewerIds = filters?.reviewerIds && filters.reviewerIds.length > 0 ? filters.reviewerIds : null;
    // 修复：构建 status 数组条件，支持多选过滤
    const statusArray = filters?.status && filters.status.length > 0 ? filters.status : null;
    // 影响因素多选过滤：构建数组条件
    const impactFactors = filters?.impactFactors && filters.impactFactors.length > 0 ? filters.impactFactors : null;
    // AR/DTS 编号模糊匹配模式
    const arOrDtsNumberPattern = filters?.arOrDtsNumber ? `%${filters.arOrDtsNumber}%` : null;

    // 步骤1：使用 DISTINCT ON 获取每个 MR 在 HIONE_MAIN 分支下最新的 ReviewRecord ID
    const rawResults: { id: bigint }[] = await this.prisma.$queryRaw`
      SELECT DISTINCT ON (rr."mrRecordId") rr.id
      FROM "ReviewRecord" rr
      INNER JOIN "MRRecord" mr ON rr."mrRecordId" = mr.id
      LEFT JOIN "ReviewRecordReviewer" rrr ON rr.id = rrr."reviewRecordId"
      WHERE rr."branchType" = 'HIONE_MAIN'
        AND (${filters?.mrRecordId ?? null}::bigint IS NULL OR rr."mrRecordId" = ${filters?.mrRecordId ?? null})
        AND (${mrRecordIds}::bigint[] IS NULL OR rr."mrRecordId" = ANY(${mrRecordIds}::bigint[]))
        -- 修复：使用 = ANY() 语法支持多状态过滤，将数组转换为 PostgreSQL 数组类型
        AND (${statusArray}::"ReviewStatus"[] IS NULL OR rr.status = ANY(${statusArray}::"ReviewStatus"[]))
        AND (${filters?.mrType ?? null}::"MrType" IS NULL OR ${filters?.mrType ?? null}::"MrType" = ANY(mr."mrTypes"))
        AND (${impactFactors}::"ImpactFactor"[] IS NULL OR mr."impactFactors" && ${impactFactors}::"ImpactFactor"[])
        -- 规划主干评审日期按日期部分比较，避免 timestamp 与时区转换导致跨天问题
        -- 例：数据库中 2024-02-15 23:19:54 (UTC) 若按完整 timestamp 比较会被前端展示为 2024-02-16 (+8)
        AND (${filters?.startDate ?? null}::timestamp IS NULL OR mr."plannedMainReviewDate"::date >= (${filters?.startDate ?? null})::date)
        AND (${filters?.endDate ?? null}::timestamp IS NULL OR mr."plannedMainReviewDate"::date <= (${filters?.endDate ?? null})::date)
        -- [2026-04-08] 移除项目筛选功能：删除 projectIds 筛选条件
        AND (${mrTypes}::"MrType"[] IS NULL OR mr."mrTypes" && ${mrTypes}::"MrType"[])
        AND (${reviewStatuses}::"ReviewStatus"[] IS NULL OR mr."reviewStatus" = ANY(${reviewStatuses}::"ReviewStatus"[]))
        AND (${createdByIds}::text[] IS NULL OR mr."createdBy" = ANY(${createdByIds}::text[]))
        AND (${branchIds}::bigint[] IS NULL OR rr."branchId" = ANY(${branchIds}::bigint[]))
        AND (${reviewerIds}::text[] IS NULL OR rrr."reviewerId" = ANY(${reviewerIds}::text[]))
        -- 评审时间按日期部分比较，只比较年月日，不比较时分秒
        AND (${filters?.reviewTimeStart ?? null}::timestamp IS NULL OR rr."reviewTime"::date >= (${filters?.reviewTimeStart ?? null})::date)
        AND (${filters?.reviewTimeEnd ?? null}::timestamp IS NULL OR rr."reviewTime"::date <= (${filters?.reviewTimeEnd ?? null})::date)
        -- AR/DTS 编号模糊筛选：匹配 MRRecord.arOrDtsNumbers 数组中的任意元素
        AND (${arOrDtsNumberPattern}::text IS NULL OR EXISTS (
          SELECT 1 FROM UNNEST(mr."arOrDtsNumbers") AS num
          WHERE num ILIKE ${arOrDtsNumberPattern}
        ))
      ORDER BY rr."mrRecordId", rr."createdAt" DESC
    `;

    // 步骤1.5：根据排序参数对 rawResults 进行排序
    // 支持的排序字段：plannedMainReviewDate（规划主干评审日期）、reviewTime（评审时间）
    if (filters?.sortField && filters.sortOrder) {
      const sortField = filters.sortField;
      const sortOrder = filters.sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
      
      // 根据排序字段获取对应的值用于排序
      if (sortField === 'plannedMainReviewDate' || sortField === 'reviewTime') {
        // 获取需要排序的记录详情
        const reviewsWithData = await this.prisma.reviewRecord.findMany({
          where: { id: { in: rawResults.map(r => r.id) } },
          include: {
            MRRecord: {
              select: {
                plannedMainReviewDate: true,
              },
            },
          },
        });
        
        // 创建 id -> 排序值的映射
        const sortValueMap = new Map<bigint, Date | null>();
        for (const review of reviewsWithData) {
          if (sortField === 'plannedMainReviewDate') {
            sortValueMap.set(review.id, review.MRRecord?.plannedMainReviewDate || null);
          } else if (sortField === 'reviewTime') {
            sortValueMap.set(review.id, review.reviewTime);
          }
        }
        
        // 对 rawResults 进行排序
        rawResults.sort((a, b) => {
          const dateA = sortValueMap.get(a.id);
          const dateB = sortValueMap.get(b.id);
          
          // null 值排到最后
          if (!dateA && !dateB) return 0;
          if (!dateA) return 1;
          if (!dateB) return -1;
          
          const timeA = new Date(dateA).getTime();
          const timeB = new Date(dateB).getTime();
          
          return sortOrder === 'ASC' ? timeA - timeB : timeB - timeA;
        });
      }
    } else {
      // 【默认排序】用户未指定排序字段时，按主键 id 降序排列（后创建的放前面）
      rawResults.sort((a, b) => (b.id > a.id ? 1 : b.id < a.id ? -1 : 0));
    }

    const total = rawResults.length;
    const pageIds = rawResults.slice(skip, skip + pageSize).map((r) => r.id);

    let data: any[] = [];
    if (pageIds.length > 0) {
      data = await this.prisma.reviewRecord.findMany({
        where: { id: { in: pageIds } },
        include: {
          MRRecord: {
            include: {
              User: true,
              Project: true,
            },
          },
          reviewers: {
            include: {
              reviewer: true,
            },
          },
          ReviewBranch: true,
        },
        // 注意：不指定 orderBy，因为 findMany 的 in 查询不保证顺序
        // 需要在查询后按照 pageIds 的顺序重新排序
      });
      
      // 按照 pageIds 的顺序对返回的数据进行排序（保持排序后的顺序）
      const idOrderMap = new Map<bigint, number>();
      pageIds.forEach((id, index) => idOrderMap.set(id, index));
      data.sort((a, b) => {
        const orderA = idOrderMap.get(a.id) ?? 0;
        const orderB = idOrderMap.get(b.id) ?? 0;
        return orderA - orderB;
      });
    }

    // 补充每个 MR 的历史记录数量，用于前端判断是否展示行展开按钮
    if (data.length > 0) {
      const mrRecordIds = data.map((d) => d.mrRecordId);
      const historyCounts: { mrRecordId: bigint; historyCount: bigint }[] =
        await this.prisma.$queryRaw`
          SELECT "mrRecordId", COUNT(*) - 1 as "historyCount"
          FROM "ReviewRecord"
          WHERE "branchType" = 'HIONE_MAIN'
            AND "mrRecordId" IN (${Prisma.join(mrRecordIds)})
          GROUP BY "mrRecordId"
        `;
      const countMap = new Map(
        historyCounts.map((h) => [h.mrRecordId, Number(h.historyCount)]),
      );
      data = data.map((d) => ({
        ...d,
        historyCount: countMap.get(d.mrRecordId) || 0,
      }));
    }

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 导出主干评审列表（mainbranch-reviews 页面专用）
   * 复用 findMainBranchReviews 的查询逻辑，但去掉分页限制，返回全部过滤后的数据
   * 后端只返回 JSON 数组，不生成文件，避免阻塞 Node.js 事件循环
   *
   * [2026-04-15] 新增导出方法
   */
  async exportMainBranchReviews(filters?: {
    mrRecordId?: bigint;
    mrRecordIds?: bigint[];
    status?: string[];
    mrType?: string;
    impactFactors?: string[];
    startDate?: Date;
    endDate?: Date;
    mrTypes?: string[];
    reviewStatuses?: string[];
    createdByIds?: string[];
    branchIds?: number[];
    reviewerIds?: string[];
    reviewTimeStart?: Date;
    reviewTimeEnd?: Date;
    arOrDtsNumber?: string;
    sortField?: string;
    sortOrder?: string;
  }) {
    // 通过设置超大 pageSize 来取消分页，直接获取全部数据
    const result = await this.findMainBranchReviews({
      ...filters,
      page: 1,
      pageSize: 100000,
    });
    return result.data;
  }

  /**
   * 查询指定 MR 在 HIONE_MAIN 分支下的历史评审记录
   * 返回除最新记录外的所有历史记录，按创建时间倒序排列
   */
  async getMainBranchReviewHistory(mrRecordId: bigint, includeLatest = false) {
    // 先获取该 MR 在 HIONE_MAIN 下最新记录的 ID
    const latest = await this.prisma.reviewRecord.findFirst({
      where: {
        mrRecordId,
        branchType: 'HIONE_MAIN',
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (!latest) {
      return [];
    }

    return this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId,
        branchType: 'HIONE_MAIN',
        ...(includeLatest ? {} : { id: { not: latest.id } }),
      },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        reviewers: {
          include: {
            reviewer: true,
          },
        },
        ApprovalRecord: true,
        ReviewBranch: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * 查询商分评审列表（commercial-reviews 页面专用）
   * 按 (MR, 分支) 维度聚合，每个 (MR, 分支) 组合只返回最新的一条 ReviewRecord
   * 支持分页、筛选、排序
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  async findCommercialReviews(filters?: {
    mrRecordId?: bigint;
    mrRecordIds?: bigint[];
    status?: string[];
    mrType?: string;
    impactFactors?: string[];
    startDate?: Date;
    endDate?: Date;
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    mrTypes?: string[];
    reviewStatuses?: string[];
    createdByIds?: string[];
    branchIds?: number[];
    reviewerIds?: string[];
    reviewTimeStart?: Date;
    reviewTimeEnd?: Date;
    arOrDtsNumber?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortOrder?: string;
  }) {
    const page = filters?.page ?? 1;
    const pageSize = filters?.pageSize ?? 10;
    const skip = (page - 1) * pageSize;

    // 构建数组条件
    const mrRecordIds = filters?.mrRecordIds && filters.mrRecordIds.length > 0 ? filters.mrRecordIds : null;
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 条件
    const mrTypes = filters?.mrTypes && filters.mrTypes.length > 0 ? filters.mrTypes : null;
    const reviewStatuses = filters?.reviewStatuses && filters.reviewStatuses.length > 0 ? filters.reviewStatuses : null;
    const createdByIds = filters?.createdByIds && filters.createdByIds.length > 0 ? filters.createdByIds : null;
    const branchIds = filters?.branchIds && filters.branchIds.length > 0 ? filters.branchIds : null;
    const reviewerIds = filters?.reviewerIds && filters.reviewerIds.length > 0 ? filters.reviewerIds : null;
    const statusArray = filters?.status && filters.status.length > 0 ? filters.status : null;
    // 影响因素多选过滤：构建数组条件
    const impactFactors = filters?.impactFactors && filters.impactFactors.length > 0 ? filters.impactFactors : null;
    // AR/DTS 编号模糊匹配模式
    const arOrDtsNumberPattern = filters?.arOrDtsNumber ? `%${filters.arOrDtsNumber}%` : null;

    // 步骤1：使用 DISTINCT ON 获取每个 (MR, 分支) 组合在 COMMERCIAL 分支下最新的 ReviewRecord ID
    // 使用 mrRecordId 和 branchId 的组合作为分组依据
    const rawResults: { id: bigint }[] = await this.prisma.$queryRaw`
      SELECT DISTINCT ON (rr."mrRecordId", rr."branchId") rr.id
      FROM "ReviewRecord" rr
      INNER JOIN "MRRecord" mr ON rr."mrRecordId" = mr.id
      LEFT JOIN "ReviewRecordReviewer" rrr ON rr.id = rrr."reviewRecordId"
      WHERE rr."branchType" = 'COMMERCIAL'
        AND (${filters?.mrRecordId ?? null}::bigint IS NULL OR rr."mrRecordId" = ${filters?.mrRecordId ?? null})
        AND (${mrRecordIds}::bigint[] IS NULL OR rr."mrRecordId" = ANY(${mrRecordIds}::bigint[]))
        AND (${statusArray}::"ReviewStatus"[] IS NULL OR rr.status = ANY(${statusArray}::"ReviewStatus"[]))
        AND (${filters?.mrType ?? null}::"MrType" IS NULL OR ${filters?.mrType ?? null}::"MrType" = ANY(mr."mrTypes"))
        AND (${impactFactors}::"ImpactFactor"[] IS NULL OR mr."impactFactors" && ${impactFactors}::"ImpactFactor"[])
        -- 规划商分评审日期按日期部分比较
        AND (${filters?.startDate ?? null}::timestamp IS NULL OR mr."plannedCommercialReviewDate"::date >= (${filters?.startDate ?? null})::date)
        AND (${filters?.endDate ?? null}::timestamp IS NULL OR mr."plannedCommercialReviewDate"::date <= (${filters?.endDate ?? null})::date)
        -- [2026-04-08] 移除项目筛选功能：删除 projectIds 筛选条件
        AND (${mrTypes}::"MrType"[] IS NULL OR mr."mrTypes" && ${mrTypes}::"MrType"[])
        AND (${reviewStatuses}::"ReviewStatus"[] IS NULL OR mr."reviewStatus" = ANY(${reviewStatuses}::"ReviewStatus"[]))
        AND (${createdByIds}::text[] IS NULL OR mr."createdBy" = ANY(${createdByIds}::text[]))
        AND (${branchIds}::bigint[] IS NULL OR rr."branchId" = ANY(${branchIds}::bigint[]))
        AND (${reviewerIds}::text[] IS NULL OR rrr."reviewerId" = ANY(${reviewerIds}::text[]))
        -- 评审时间按日期部分比较
        AND (${filters?.reviewTimeStart ?? null}::timestamp IS NULL OR rr."reviewTime"::date >= (${filters?.reviewTimeStart ?? null})::date)
        AND (${filters?.reviewTimeEnd ?? null}::timestamp IS NULL OR rr."reviewTime"::date <= (${filters?.reviewTimeEnd ?? null})::date)
        -- AR/DTS 编号模糊筛选：匹配 MRRecord.arOrDtsNumbers 数组中的任意元素
        AND (${arOrDtsNumberPattern}::text IS NULL OR EXISTS (
          SELECT 1 FROM UNNEST(mr."arOrDtsNumbers") AS num
          WHERE num ILIKE ${arOrDtsNumberPattern}
        ))
      ORDER BY rr."mrRecordId", rr."branchId", rr."createdAt" DESC
    `;

    // 步骤1.5：根据排序参数对 rawResults 进行排序
    // 支持的排序字段：plannedCommercialReviewDate（规划商分评审日期）、reviewTime（评审时间）
    if (filters?.sortField && filters.sortOrder) {
      const sortField = filters.sortField;
      const sortOrder = filters.sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
      
      if (sortField === 'plannedCommercialReviewDate' || sortField === 'reviewTime') {
        // 获取需要排序的记录详情
        const reviewsWithData = await this.prisma.reviewRecord.findMany({
          where: { id: { in: rawResults.map(r => r.id) } },
          include: {
            MRRecord: {
              select: {
                plannedCommercialReviewDate: true,
              },
            },
          },
        });
        
        // 创建 id -> 排序值的映射
        const sortValueMap = new Map<bigint, Date | null>();
        for (const review of reviewsWithData) {
          if (sortField === 'plannedCommercialReviewDate') {
            sortValueMap.set(review.id, review.MRRecord?.plannedCommercialReviewDate || null);
          } else if (sortField === 'reviewTime') {
            sortValueMap.set(review.id, review.reviewTime);
          }
        }
        
        // 对 rawResults 进行排序
        rawResults.sort((a, b) => {
          const dateA = sortValueMap.get(a.id);
          const dateB = sortValueMap.get(b.id);
          
          // null 值排到最后
          if (!dateA && !dateB) return 0;
          if (!dateA) return 1;
          if (!dateB) return -1;
          
          const timeA = new Date(dateA).getTime();
          const timeB = new Date(dateB).getTime();
          
          return sortOrder === 'ASC' ? timeA - timeB : timeB - timeA;
        });
      }
    } else {
      // 【默认排序】用户未指定排序字段时，按主键 id 降序排列（后创建的放前面）
      rawResults.sort((a, b) => (b.id > a.id ? 1 : b.id < a.id ? -1 : 0));
    }

    const total = rawResults.length;
    const pageIds = rawResults.slice(skip, skip + pageSize).map((r) => r.id);

    let data: any[] = [];
    if (pageIds.length > 0) {
      data = await this.prisma.reviewRecord.findMany({
        where: { id: { in: pageIds } },
        include: {
          MRRecord: {
            include: {
              User: true,
              Project: true,
            },
          },
          reviewers: {
            include: {
              reviewer: true,
            },
          },
          ReviewBranch: true,
        },
      });
      
      // 按照 pageIds 的顺序对返回的数据进行排序
      const idOrderMap = new Map<bigint, number>();
      pageIds.forEach((id, index) => idOrderMap.set(id, index));
      data.sort((a, b) => {
        const orderA = idOrderMap.get(a.id) ?? 0;
        const orderB = idOrderMap.get(b.id) ?? 0;
        return orderA - orderB;
      });
    }

    // 补充每个 (MR, 分支) 组合的历史记录数量
    // 用于前端判断是否展示行展开按钮
    if (data.length > 0) {
      const mrRecordIds = data.map((d) => d.mrRecordId);
      const branchIds = data.map((d) => d.branchId);
      
      // 查询这些 MR 和分支对应的历史记录数量
      // 使用子查询来计算每个 (mrRecordId, branchId) 组合的记录数
      const historyCounts: { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[] =
        await this.prisma.$queryRaw`
          SELECT "mrRecordId", "branchId", COUNT(*) - 1 as "historyCount"
          FROM "ReviewRecord"
          WHERE "branchType" = 'COMMERCIAL'
            AND "mrRecordId" = ANY(${mrRecordIds}::bigint[])
            AND "branchId" = ANY(${branchIds}::bigint[])
          GROUP BY "mrRecordId", "branchId"
        `;
      
      const countMap = new Map(
        historyCounts.map((h) => [`${h.mrRecordId}-${h.branchId}`, Number(h.historyCount)]),
      );
      
      data = data.map((d) => ({
        ...d,
        historyCount: countMap.get(`${d.mrRecordId}-${d.branchId}`) || 0,
      }));
    }

    // 补充每个MR对应的主干评审（HIONE_MAIN）最新记录信息
    // 用于商分评审页面显示主干评审人和主干评审意见
    if (data.length > 0) {
      const mrRecordIds = [...new Set(data.map((d) => d.mrRecordId))];
      
      // 查询这些MR在HIONE_MAIN分支下的最新评审记录
      const mainBranchReviews = await this.prisma.reviewRecord.findMany({
        where: {
          mrRecordId: { in: mrRecordIds },
          branchType: 'HIONE_MAIN',
        },
        orderBy: { createdAt: 'desc' },
        distinct: ['mrRecordId'],
        include: {
          reviewers: {
            include: {
              reviewer: true,
            },
          },
        },
      });
      
      // 创建mrRecordId到主干评审记录的映射
      const mainBranchReviewMap = new Map(
        mainBranchReviews.map((r) => [r.mrRecordId, r]),
      );
      
      // 将主干评审信息合并到每条商分评审记录中
      data = data.map((d) => {
        const mainBranchReview = mainBranchReviewMap.get(d.mrRecordId);
        return {
          ...d,
          mainBranchReview: mainBranchReview
            ? {
                reviewers: mainBranchReview.reviewers,
                content: mainBranchReview.content,
              }
            : undefined,
        };
      });
    }

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 导出商分评审列表（commercial-reviews 页面专用）
   * 复用 findCommercialReviews 的查询逻辑，但去掉分页限制，返回全部过滤后的数据
   * 后端只返回 JSON 数组，不生成文件，避免阻塞 Node.js 事件循环
   *
   * [2026-05-15] 新增导出方法
   */
  async exportCommercialReviews(filters?: {
    mrRecordId?: bigint;
    mrRecordIds?: bigint[];
    status?: string[];
    mrType?: string;
    impactFactors?: string[];
    startDate?: Date;
    endDate?: Date;
    mrTypes?: string[];
    reviewStatuses?: string[];
    createdByIds?: string[];
    branchIds?: number[];
    reviewerIds?: string[];
    reviewTimeStart?: Date;
    reviewTimeEnd?: Date;
    arOrDtsNumber?: string;
    sortField?: string;
    sortOrder?: string;
  }) {
    // 通过设置超大 pageSize 来取消分页，直接获取全部数据
    const result = await this.findCommercialReviews({
      ...filters,
      page: 1,
      pageSize: 100000,
    });
    return result.data;
  }

  /**
   * 查询指定 MR + 分支的商分评审历史记录
   * 返回除最新记录外的所有历史记录，按创建时间倒序排列
   * @param mrRecordId MR ID
   * @param branchId 分支 ID
   */
  async getCommercialReviewHistory(mrRecordId: bigint, branchId: bigint) {
    // 先获取该 MR + 分支组合在 COMMERCIAL 下最新记录的 ID
    const latest = await this.prisma.reviewRecord.findFirst({
      where: {
        mrRecordId,
        branchId,
        branchType: 'COMMERCIAL',
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (!latest) {
      return [];
    }

    return this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId,
        branchId,
        branchType: 'COMMERCIAL',
        id: { not: latest.id },
      },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        reviewers: {
          include: {
            reviewer: true,
          },
        },
        ApprovalRecord: true,
        ReviewBranch: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ========== 仅带小白鼠评审有效期查询（公开接口） ==========

  /**
   * 获取当前处于有效期内的"仅带小白鼠"主干评审的 change_id 列表
   *
   * 有效期计算与页面 reviewTime 筛选逻辑保持一致：
   * - reviewTime 和当前日期均在 SQL 层截断为纯日期（::date）
   * - 截止日期 = reviewTime::date + (mouseDays - 1)
   * - 当前日期 <= 截止日期 时有效
   *
   * @returns change_id 字符串数组，无符合条件时返回空数组
   */
  async findActiveMouseOnlyChangeIds(): Promise<string[]> {
    // 当前日期字符串，格式与页面 reviewTimeStart 传参一致（YYYY-MM-DD）
    const today = new Date().toISOString().split('T')[0];

    const rawResults = await this.prisma.$queryRaw<Array<{
      id: bigint;
      mrRecordId: bigint;
      reviewTime: Date;
      mouseDays: number;
      mrUrl: string;
    }>>`
      WITH latest_main_reviews AS (
        SELECT DISTINCT ON ("mrRecordId") *
        FROM "ReviewRecord"
        WHERE "branchType" = 'HIONE_MAIN'
        ORDER BY "mrRecordId", "createdAt" DESC
      )
      SELECT
        lr.id,
        lr."mrRecordId",
        lr."reviewTime",
        lr."mouseDays",
        mr."mrUrl"
      FROM latest_main_reviews lr
      INNER JOIN "MRRecord" mr ON lr."mrRecordId" = mr.id
      WHERE lr.status = 'REVIEW_WITH_MOUSE_ONLY'
        AND lr."mouseDays" IS NOT NULL
        AND lr."reviewTime" IS NOT NULL
        AND lr."reviewTime"::date + (lr."mouseDays" - 1) >= ${today}::timestamp::date
    `;

    return rawResults
      .map((r) => this.extractChangeId(r.mrUrl))
      .filter((id): id is string => id !== null);
  }

  /**
   * 从 MR URL 的 hash query string 中解析 change_id
   *
   * mrUrl 格式示例：
   * https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
   *
   * 注意：change_id 位于 URL hash 的 query string 中，
   * 标准 URL 解析器不会自动解析 hash 后的参数，需手动提取。
   *
   * @param mrUrl - MR 的 URL 地址
   * @returns change_id 字符串，解析失败时返回 null
   */
  private extractChangeId(mrUrl: string): string | null {
    try {
      const hashIndex = mrUrl.indexOf('#');
      if (hashIndex === -1) return null;

      const hashPart = mrUrl.substring(hashIndex + 1);
      const queryIndex = hashPart.indexOf('?');
      if (queryIndex === -1) return null;

      const queryString = hashPart.substring(queryIndex + 1);
      return new URLSearchParams(queryString).get('change_id');
    } catch {
      return null;
    }
  }
}
