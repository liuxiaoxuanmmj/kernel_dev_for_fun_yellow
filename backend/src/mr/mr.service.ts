import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  private transformMRData(mr: any): any {
    if (!mr) return mr;
    
    return {
      ...mr,
      arOrDtsNumbers: mr.arOrDtsNumbers || [],
    };
  }

  private transformMRList(mrs: any[]): any[] {
    return mrs.map(mr => this.transformMRData(mr));
  }

  async create(data: {
    arOrDtsNumbers: string[];
    projectId: bigint;
    description: string;
    mrUrl: string;
    branchType: string[];
    mrType: string[];
    selfTestResult: string;
    problemType?: string;
    createdBy: string;
    isPenetrationProblem: boolean;
    performanceImpact?: string;
    powerImpact?: string;
    plannedReviewDate?: Date;
  }) {
    // 校验MR链接是否包含change_id=
    if (!data.mrUrl.includes('change_id=')) {
      throw new Error('MR链接必须包含change_id=');
    }

    // 校验分支类型互斥性（商业版分支和HIONE分支不能同时选择）
    const hasCommercial = data.branchType.includes('COMMERCIAL');
    const hasHione = data.branchType.some(type => type.includes('HIONE'));
    if (hasCommercial && hasHione) {
      throw new Error('商业版分支和HIONE分支不能同时选择');
    }

    // 创建MR记录
    const mrRecord = await this.prisma.mRRecord.create({
      data: {
        arOrDtsNumbers: data.arOrDtsNumbers,
        projectId: data.projectId,
        description: data.description,
        mrUrl: data.mrUrl,
        branchType: data.branchType as any,
        selfTestResult: data.selfTestResult,
        problemType: data.problemType,
        createdBy: data.createdBy,
        isPenetrationProblem: data.isPenetrationProblem,
        performanceImpact: data.performanceImpact,
        powerImpact: data.powerImpact,
        plannedReviewDate: data.plannedReviewDate,
      },
    });

    // 关联MR类型
    if (data.mrType && data.mrType.length > 0) {
      for (const mrTypeId of data.mrType) {
        await this.prisma.mRTypeRelation.create({
          data: {
            mrRecordId: mrRecord.id,
            mrTypeId: BigInt(mrTypeId),
          },
        });
      }
    }

    return mrRecord;
  }

  async findAll(filters?: {
    createdBy?: string;
    projectId?: bigint;
    reviewStatus?: string;
    branchType?: string;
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
    if (filters?.branchType) {
      where.branchType = {
        has: filters.branchType,
      };
    }
    const mrs = await this.prisma.mRRecord.findMany({
      where,
      include: {
        User: true,
        Project: true,
        ReviewRecord: true,
        BuildTask: true,
        TestResult: true,
        ApprovalRecord: true,
        mrTypes: {
          include: {
            mrType: true,
          },
        },
      },
    });
    return this.transformMRList(mrs);
  }

  async findOne(id: bigint) {
    const mr = await this.prisma.mRRecord.findUnique({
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
        mrTypes: {
          include: {
            mrType: true,
          },
        },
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
      branchType?: string[];
      mrType?: string[];
      selfTestResult?: string;
      problemType?: string;
      isPenetrationProblem?: boolean;
      performanceImpact?: string;
      powerImpact?: string;
      plannedReviewDate?: Date;
      reviewStatus?: string;
    },
  ) {
    const mr = await this.prisma.mRRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
    }

    // 校验MR链接是否包含change_id=
    if (data.mrUrl && !data.mrUrl.includes('change_id=')) {
      throw new Error('MR链接必须包含change_id=');
    }

    // 校验分支类型互斥性（商业版分支和HIONE分支不能同时选择）
    if (data.branchType) {
      const hasCommercial = data.branchType.includes('COMMERCIAL');
      const hasHione = data.branchType.some(type => type.includes('HIONE'));
      if (hasCommercial && hasHione) {
        throw new Error('商业版分支和HIONE分支不能同时选择');
      }
    }

    // 更新MR记录
    const updatedMr = await this.prisma.mRRecord.update({
      where: { id },
      data: {
        ...data,
        branchType: data.branchType ? (data.branchType as any) : undefined,
        reviewStatus: data.reviewStatus
          ? (data.reviewStatus as any)
          : undefined,
      },
    });

    // 更新MR类型关联
    if (data.mrType) {
      // 删除现有的关联
      await this.prisma.mRTypeRelation.deleteMany({
        where: { mrRecordId: id },
      });

      // 创建新的关联
      for (const mrTypeId of data.mrType) {
        await this.prisma.mRTypeRelation.create({
          data: {
            mrRecordId: id,
            mrTypeId: BigInt(mrTypeId),
          },
        });
      }
    }

    return updatedMr;
  }

  async remove(id: bigint) {
    const mr = await this.prisma.mRRecord.findUnique({ where: { id } });
    if (!mr) {
      throw new NotFoundException('MR record not found');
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
        mrTypes: {
          include: {
            mrType: true,
          },
        },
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
        mrTypes: {
          include: {
            mrType: true,
          },
        },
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
        mrTypes: {
          include: {
            mrType: true,
          },
        },
      },
    });
    return this.transformMRList(mrs);
  }
}
