import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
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

    // 3. 使用事务同时更新评审记录和MR状态
    return this.prisma.$transaction(async (tx) => {
      // 1. 更新评审记录
      const updatedReview = await tx.reviewRecord.update({
        where: { id },
        data: {
          status: data.status as any,
          content: data.content,
          reviewTime: new Date(),
        },
      });

      // 2. 同步更新MR的reviewStatus状态
      await tx.mRRecord.update({
        where: { id: review.mrRecordId },
        data: {
          reviewStatus: data.status as any,
        },
      });

      return updatedReview;
    });
  }
}
