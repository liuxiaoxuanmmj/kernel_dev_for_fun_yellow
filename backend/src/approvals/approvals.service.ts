import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ApprovalsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    mrRecordId: bigint;
    reviewRecordId?: bigint;
    approverId: string;
    status?: string;
    comments?: string;
  }) {
    return this.prisma.approvalRecord.create({
      data: {
        mrRecordId: data.mrRecordId,
        reviewRecordId: data.reviewRecordId,
        approverId: data.approverId,
        status: (data.status as any) ? (data.status as any) : 'PENDING',
        comments: data.comments,
      },
    });
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    reviewRecordId?: bigint;
    approverId?: string;
    status?: string;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
    }

    if (filters?.reviewRecordId) {
      where.reviewRecordId = filters.reviewRecordId;
    }

    if (filters?.approverId) {
      where.approverId = filters.approverId;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    return this.prisma.approvalRecord.findMany({
      where,
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
          },
        },
        User: true, // 添加审批人用户信息关联
      },
    });
  }

  async findOne(id: bigint) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
          },
        },
        User: true,
      },
    });

    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return approval;
  }

  async update(
    id: bigint,
    data: {
      mrRecordId?: bigint;
      reviewRecordId?: bigint;
      approverId?: string;
      status?: string;
      comments?: string;
    },
  ) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.update({
      where: { id },
      data: {
        ...data,
        status: data.status ? (data.status as any) : undefined,
      },
    });
  }

  async remove(id: bigint) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.delete({
      where: { id },
    });
  }

  async updateStatus(id: bigint, status: string) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.update({
      where: { id },
      data: {
        status: status as any,
      },
    });
  }

  async approve(id: bigint, comments?: string) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.update({
      where: { id },
      data: {
        status: 'APPROVED' as any,
        comments,
      },
    });
  }

  async reject(id: bigint, comments?: string) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.update({
      where: { id },
      data: {
        status: 'REJECTED' as any,
        comments,
      },
    });
  }

  async getApprovalsByMR(mrRecordId: bigint) {
    return this.prisma.approvalRecord.findMany({
      where: {
        mrRecordId,
      },
      include: {
        MRRecord: true,
        ReviewRecord: true,
      },
    });
  }

  async getApprovalsByReviewer(approverId: string) {
    return this.prisma.approvalRecord.findMany({
      where: {
        approverId,
      },
      include: {
        MRRecord: true,
        ReviewRecord: true,
      },
    });
  }

  async getApprovalsByStatus(status: string) {
    return this.prisma.approvalRecord.findMany({
      where: {
        status: status as any,
      },
      include: {
        MRRecord: true,
        ReviewRecord: true,
      },
    });
  }
}
