import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  private transformMRData(mr: any): any {
    if (!mr) return mr;
    
    return {
      ...mr,
      arOrDtsNumbers: mr.ar_or_dts_Numbers || [],
    };
  }

  private transformMRList(mrs: any[]): any[] {
    return mrs.map(mr => this.transformMRData(mr));
  }

  async create(data: {
    ar_or_dts_Numbers: string[];
    projectId: bigint;
    description: string;
    mrUrl: string;
    mrType: string[];
    selfTestResult: string;
    problemType: string;
    impactFactors: string[];
    createdBy: string;
    plannedReviewDate?: Date;
    reviewType: string;
  }) {
    return this.prisma.mrRecord.create({
      data: {
        ar_or_dts_Numbers: data.ar_or_dts_Numbers,
        projectId: data.projectId,
        description: data.description,
        mrUrl: data.mrUrl,
        mrType: data.mrType as any,
        selfTestResult: data.selfTestResult,
        problemType: data.problemType as any,
        impactFactors: data.impactFactors as any,
        createdBy: data.createdBy,
        plannedReviewDate: data.plannedReviewDate,
        reviewType: data.reviewType,
      },
    });
  }

  async findAll(filters?: {
    createdBy?: string;
    projectId?: bigint;
    reviewStatus?: string;
    mrType?: string;
  }) {
    const where: any = {};
    if (filters?.createdBy) {
      where.createdBy = filters.createdBy;
    }

    if (filters?.projectId) {
      where.projectId = filters.projectId;
    }

    if (filters?.reviewStatus) {
      where.reviewStatus = filters.reviewStatus as any;
    }
    if (filters?.mrType) {
      where.mrType = {
        has: filters.mrType,
      };
    }
    const mrs = await this.prisma.mrRecord.findMany({
      where,
      include: {
        User: true,
        Project: true,
        ReviewRecord: true,
        BuildTask: true,
        TestResult: true,
        ApprovalRecord: true,
      },
    });
    return this.transformMRList(mrs);
  }

  async findOne(id: bigint) {
    const mr = await this.prisma.mrRecord.findUnique({
      where: { id },
      include: {
        User: true,
        Project: true,
        ReviewRecord: {
          include: {
            User: true,
            ReviewBranch: true,
          },
        },
        BuildTask: {
          include: {
            User: true,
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
      ar_or_dts_Numbers?: string[];
      projectId?: bigint;
      description?: string;
      mrUrl?: string;
      mrType?: string[];
      selfTestResult?: string;
      problemType?: string;
      impactFactors?: string[];
      plannedReviewDate?: Date;
      reviewStatus?: string;
      reviewType?: string;
    },
  ) {
    const mr = await this.prisma.mrRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    return this.prisma.mrRecord.update({
      where: { id },
      data: {
        ...data,
        mrType: data.mrType ? (data.mrType as any) : undefined,
        problemType: data.problemType ? (data.problemType as any) : undefined,
        impactFactors: data.impactFactors
          ? (data.impactFactors as any)
          : undefined,
        reviewStatus: data.reviewStatus
          ? (data.reviewStatus as any)
          : undefined,
      },
    });
  }

  async remove(id: bigint) {
    const mr = await this.prisma.mrRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    return this.prisma.mrRecord.delete({
      where: { id },
    });
  }

  async updateReviewStatus(id: bigint, status: string) {
    const mr = await this.prisma.mrRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    return this.prisma.mrRecord.update({
      where: { id },
      data: {
        reviewStatus: status as any,
      },
    });
  }

  async getMRsByProject(projectId: bigint) {
    const mrs = await this.prisma.mrRecord.findMany({
      where: {
        projectId,
      },
      include: {
        User: true,
        Project: true,
      },
    });
    return this.transformMRList(mrs);
  }

  async getMRsByUser(userId: string) {
    const mrs = await this.prisma.mrRecord.findMany({
      where: {
        createdBy: userId,
      },
      include: {
        User: true,
        Project: true,
      },
    });
    return this.transformMRList(mrs);
  }

  async getMRsByStatus(status: string) {
    const mrs = await this.prisma.mrRecord.findMany({
      where: {
        reviewStatus: status as any,
      },
      include: {
        User: true,
        Project: true,
      },
    });
    return this.transformMRList(mrs);
  }
}
