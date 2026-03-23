import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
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

  async findAll(filters?: {
    mrRecordId?: bigint;
    branchType?: string;
    reviewerId?: string;
    status?: string;
    mrType?: string;
    problemType?: string;
    impactFactor?: string;
    startDate?: Date;
    endDate?: Date;
    commercialStartDate?: Date;
    commercialEndDate?: Date;
    mainStartDate?: Date;
    mainEndDate?: Date;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
    }

    if (filters?.branchType) {
      where.branchType = filters.branchType as any;
    }

    if (filters?.reviewerId) {
      where.reviewers = {
        some: {
          reviewerId: filters.reviewerId,
        },
      };
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    const mrRecordFilters: any[] = [
      filters?.mrType ? { mrTypes: { has: filters.mrType } } : {},
      filters?.problemType ? { problemType: filters.problemType } : {},
      filters?.impactFactor
        ? { impactFactors: { has: filters.impactFactor } }
        : {},
    ];

    if (filters?.commercialStartDate || filters?.commercialEndDate) {
      const commercialDateFilter: any = {};
      if (filters?.commercialStartDate) {
        commercialDateFilter.gte = filters.commercialStartDate;
      }
      if (filters?.commercialEndDate) {
        commercialDateFilter.lte = filters.commercialEndDate;
      }
      mrRecordFilters.push({ plannedCommercialReviewDate: commercialDateFilter });
    }

    if (filters?.mainStartDate || filters?.mainEndDate) {
      const mainDateFilter: any = {};
      if (filters?.mainStartDate) {
        mainDateFilter.gte = filters.mainStartDate;
      }
      if (filters?.mainEndDate) {
        mainDateFilter.lte = filters.mainEndDate;
      }
      mrRecordFilters.push({ plannedMainReviewDate: mainDateFilter });
    }

    if (filters?.startDate || filters?.endDate) {
      const dateFilter: any = {};
      if (filters?.startDate) {
        dateFilter.gte = filters.startDate;
      }
      if (filters?.endDate) {
        dateFilter.lte = filters.endDate;
      }
      mrRecordFilters.push({ plannedCommercialReviewDate: dateFilter });
    }

    where.MRRecord = {
      AND: mrRecordFilters.filter(
        (f) => Object.keys(f).length > 0,
      ),
    };

    const page = filters?.page ?? 1;
    const pageSize = filters?.pageSize ?? 10;
    const skip = (page - 1) * pageSize;

    const [data, total] = await Promise.all([
      this.prisma.reviewRecord.findMany({
        where,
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
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.reviewRecord.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
    };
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

      // 同步更新MR的reviewStatus状态
      await tx.mRRecord.update({
        where: { id: review.mrRecordId },
        data: {
          reviewStatus: data.status as any,
        },
      });

      return updatedReview;
    });
  }

  /**
   * 处理商分评审通过
   * 任一通过即整体通过
   */
  private async handleCommercialReviewApproved(
    reviewId: bigint,
    mrRecordId: bigint,
    data: { status: string; content?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 更新评审记录
      const updatedReview = await tx.reviewRecord.update({
        where: { id: reviewId },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 任一通过即更新MR状态为通过
      await tx.mRRecord.update({
        where: { id: mrRecordId },
        data: {
          reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
        },
      });

      return updatedReview;
    });
  }

  /**
   * 处理商分评审拒绝
   * 全部拒绝才更新MR状态为拒绝
   */
  private async handleCommercialReviewRejected(
    reviewId: bigint,
    mrRecordId: bigint,
    data: { status: string; content?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 更新评审记录
      const updatedReview = await tx.reviewRecord.update({
        where: { id: reviewId },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 检查该MR的所有商分评审是否全部拒绝
      const allCommercialReviews = await tx.reviewRecord.findMany({
        where: {
          mrRecordId,
          branchType: 'COMMERCIAL',
        },
      });

      const allRejected = allCommercialReviews.every(
        (r) => r.status === 'COMMERCIAL_REVIEW_REJECTED',
      );

      // 全部拒绝才更新MR状态
      if (allRejected) {
        await tx.mRRecord.update({
          where: { id: mrRecordId },
          data: {
            reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
          },
        });
      }

      return updatedReview;
    });
  }
}
