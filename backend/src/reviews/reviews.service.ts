import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/index.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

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
    // 1. 检查MR状态
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrRecordId },
    });

    if (!mr || mr.reviewStatus !== 'COMMERCIAL_PENDING') {
      return []; // MR不在商分评审阶段，返回空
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

  async submitReview(
    id: bigint,
    data: {
      status: string;
      content?: string;
    },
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
      (r) => r.reviewerId === userId || r.reviewerId === userId,
    );
    
    if (!isReviewer) {
      throw new ForbiddenException('只有评审人才能提交评审');
    }

    // 3. 商分评审特殊处理
    if (data.status === 'COMMERCIAL_REVIEW_APPROVED') {
      return this.handleCommercialReviewApproved(id, review.mrRecordId, data);
    } else if (data.status === 'COMMERCIAL_REVIEW_REJECTED') {
      return this.handleCommercialReviewRejected(id, review.mrRecordId, data);
    }

    // 4. 其他评审状态（主干评审等）使用原有逻辑
    return this.prisma.$transaction(async (tx) => {
      // 更新评审记录
      const updatedReview = await tx.reviewRecord.update({
        where: { id },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 构建 MR 更新数据
      const mrUpdateData: any = {
        reviewStatus: data.status as any,
      };

      // 【新增】主干评审被拒绝时，重置规划日期为 1970-01-01，并将 MR 状态改回 PENDING
      if (data.status === 'MOUSE_REVIEW_REJECTED') {
        mrUpdateData.reviewStatus = 'PENDING';
        mrUpdateData.plannedMainReviewDate = new Date('1970-01-01');
        mrUpdateData.plannedCommercialReviewDate = new Date('1970-01-01');
      }

      // 同步更新MR状态
      await tx.mRRecord.update({
        where: { id: review.mrRecordId },
        data: mrUpdateData,
      });

      // 【新增】主干评审结论从 MOUSE_REVIEW_APPROVED 改为 MOUSE_REVIEW_REJECTED 或 REVIEW_WITH_MOUSE_ONLY 时，
      // 自动关闭同一 MR 下所有处于 COMMERCIAL_PENDING 的商分评审记录
      if (
        review.branchType === 'HIONE_MAIN' &&
        (data.status === 'MOUSE_REVIEW_REJECTED' || data.status === 'REVIEW_WITH_MOUSE_ONLY')
      ) {
        const systemComment =
          data.status === 'MOUSE_REVIEW_REJECTED'
            ? '主干评审结论从通过改成拒绝，系统自动关闭商分评审流程'
            : '主干评审结论从通过改成仅带小白鼠，系统自动关闭商分评审流程';

        // 查询该 MR 下所有待评审的商分评审记录
        const pendingCommercialReviews = await tx.reviewRecord.findMany({
          where: {
            mrRecordId: review.mrRecordId,
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
          },
        });

        // 批量更新为已拒绝，并回填系统评审意见
        for (const commercialReview of pendingCommercialReviews) {
          await tx.reviewRecord.update({
            where: { id: commercialReview.id },
            data: {
              status: 'COMMERCIAL_REVIEW_REJECTED' as any,
              content: systemComment,
              reviewTime: new Date(),
            },
          });
        }
      }

      return updatedReview;
    });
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
    data: { status: string; content?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. 更新当前评审记录为通过
      const updatedReview = await tx.reviewRecord.update({
        where: { id: reviewId },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 2. 查询该MR的所有商分评审（包含刚更新的这条）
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

      // 4. 判断是否需要重置规划商评日期
      // 规则：没有 PENDING 且存在 REJECTED 时，重置为 1970-01-01
      const hasPending = latestReviews.some(
        (r) => r.status === 'COMMERCIAL_PENDING',
      );
      const hasRejected = latestReviews.some(
        (r) => r.status === 'COMMERCIAL_REVIEW_REJECTED',
      );
      const mrUpdateData: any = {
        reviewStatus: newMRStatus as any,
      };
      if (!hasPending && hasRejected) {
        mrUpdateData.plannedCommercialReviewDate = new Date('1970-01-01');
      }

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
    data: { status: string; content?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. 更新当前评审记录为拒绝
      const updatedReview = await tx.reviewRecord.update({
        where: { id: reviewId },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 2. 查询该MR的所有商分评审（包含刚更新的这条）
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

      // 4. 判断是否需要重置规划商评日期
      // 规则：没有 PENDING 且存在 REJECTED 时，重置为 1970-01-01
      const hasPending = latestReviews.some(
        (r) => r.status === 'COMMERCIAL_PENDING',
      );
      const hasRejected = latestReviews.some(
        (r) => r.status === 'COMMERCIAL_REVIEW_REJECTED',
      );
      const mrUpdateData: any = {
        reviewStatus: newMRStatus as any,
      };
      if (!hasPending && hasRejected) {
        mrUpdateData.plannedCommercialReviewDate = new Date('1970-01-01');
      }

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
    impactFactor?: string;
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
        AND (${filters?.impactFactor ?? null}::"ImpactFactor" IS NULL OR ${filters?.impactFactor ?? null}::"ImpactFactor" = ANY(mr."impactFactors"))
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
    impactFactor?: string;
    startDate?: Date;
    endDate?: Date;
    mrTypes?: string[];
    reviewStatuses?: string[];
    createdByIds?: string[];
    branchIds?: number[];
    reviewerIds?: string[];
    reviewTimeStart?: Date;
    reviewTimeEnd?: Date;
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
  async getMainBranchReviewHistory(mrRecordId: bigint) {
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
    impactFactor?: string;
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
        AND (${filters?.impactFactor ?? null}::"ImpactFactor" IS NULL OR ${filters?.impactFactor ?? null}::"ImpactFactor" = ANY(mr."impactFactors"))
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
}
