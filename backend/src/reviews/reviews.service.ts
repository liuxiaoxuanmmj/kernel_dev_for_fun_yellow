import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    mrRecordId: bigint;
    branchId?: bigint;
    reviewerId?: string;
    status?: string;
    reviewTime?: Date;
    content?: string;
  }) {
    return this.prisma.reviewRecord.create({
      data: {
        mrRecordId: data.mrRecordId,
        branchId: data.branchId,
        reviewerId: data.reviewerId,
        status: (data.status as any) ? (data.status as any) : 'PENDING',
        reviewTime: data.reviewTime,
        content: data.content,
      },
    });
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    branchId?: bigint;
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
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
    }

    if (filters?.branchId) {
      where.branchId = filters.branchId;
    }

    if (filters?.reviewerId) {
      where.reviewerId = filters.reviewerId;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    // 添加MR记录相关的筛选条件
    const mrRecordFilters: any[] = [
      filters?.mrType ? { mrTypes: { has: filters.mrType } } : {},
      filters?.problemType ? { problemType: filters.problemType } : {},
      filters?.impactFactor
        ? { impactFactors: { has: filters.impactFactor } }
        : {},
    ];

    // 规划商评日期筛选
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

    // 规划主干评审日期筛选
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

    // 兼容旧的 startDate/endDate 参数（使用商评日期）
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

    return this.prisma.reviewRecord.findMany({
      where,
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        ReviewBranch: {
          include: {
            User: true,
          },
        },
        User: true,
        ApprovalRecord: true,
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
        ReviewBranch: {
          include: {
            User: true,
          },
        },
        User: true,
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
      branchId?: bigint;
      reviewerId?: string;
      status?: string;
      reviewTime?: Date;
      content?: string;
    },
  ) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        ...data,
        status: data.status ? (data.status as any) : undefined,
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

  async assignReviewer(id: bigint, reviewerId: string) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        reviewerId,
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
        ReviewBranch: true,
        User: true,
      },
    });
  }

  async getReviewsByBranch(branchId: bigint) {
    return this.prisma.reviewRecord.findMany({
      where: {
        branchId,
      },
      include: {
        MRRecord: true,
        ReviewBranch: true,
        User: true,
      },
    });
  }

  async getReviewsByReviewer(reviewerId: string) {
    return this.prisma.reviewRecord.findMany({
      where: {
        reviewerId,
      },
      include: {
        MRRecord: true,
        ReviewBranch: true,
        User: true,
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
        ReviewBranch: true,
        User: true,
      },
    });
  }

  async submitReview(
    id: bigint,
    data: {
      status: string;
      content?: string;
    },
  ) {
    const review = await this.prisma.reviewRecord.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review record not found');
    }

    return this.prisma.reviewRecord.update({
      where: { id },
      data: {
        status: data.status as any,
        content: data.content,
        reviewTime: new Date(),
      },
    });
  }
}
