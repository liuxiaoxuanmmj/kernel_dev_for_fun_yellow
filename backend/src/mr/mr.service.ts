import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  private transformMRData(mr: any): any {
    if (!mr) return mr;

    // 映射问题类型：数据库值 -> 前端值
    const problemTypeMap: Record<string, string> = {
      TWO_C_BETA: '2Cbeta',
      WEEKLY_MUST_FIX: 'weekly必解',
      MAIN_BRANCH: '主干',
      OTHER: '其他',
    };

    return {
      ...mr,
      arOrDtsNumbers: mr.arOrDtsNumbers || [],
      problemType: mr.problemType
        ? problemTypeMap[mr.problemType] || mr.problemType
        : undefined,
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
    branchIds: bigint[];
    mrTypes: string[];
    selfTestResult: string;
    problemType?: string;
    createdBy: string;
    impactFactors?: string[];
    performanceImpact?: string;
    powerImpact?: string;
    securityImpact?: string;
    compatibilityImpact?: string;
    consistencyImpact?: string;
    plannedReviewDate?: Date;
  }) {
    // 校验MR链接是否包含change_id=
    if (!data.mrUrl.includes('change_id=')) {
      throw new Error('MR链接必须包含change_id=');
    }

    // 映射问题类型：前端值 -> 数据库值
    const frontendToDbProblemTypeMap: Record<string, string> = {
      '2Cbeta': 'TWO_C_BETA',
      weekly必解: 'WEEKLY_MUST_FIX',
      主干: 'MAIN_BRANCH',
      其他: 'OTHER',
    };

    let dbProblemType;
    if (data.problemType === null) {
      dbProblemType = null;
    } else if (data.problemType) {
      dbProblemType =
        frontendToDbProblemTypeMap[data.problemType] || data.problemType;
    } else {
      dbProblemType = undefined;
    }

    // 创建MR记录
    const mrRecord = await this.prisma.mRRecord.create({
      data: {
        arOrDtsNumbers: data.arOrDtsNumbers,
        projectId: data.projectId,
        description: data.description,
        mrUrl: data.mrUrl,
        branchIds: data.branchIds,
        mrTypes: data.mrTypes as any,
        selfTestResult: data.selfTestResult,
        problemType: dbProblemType,
        createdBy: data.createdBy,
        impactFactors: data.impactFactors as any,
        performanceImpact: data.performanceImpact,
        powerImpact: data.powerImpact,
        securityImpact: data.securityImpact,
        compatibilityImpact: data.compatibilityImpact,
        consistencyImpact: data.consistencyImpact,
        plannedReviewDate: data.plannedReviewDate,
      },
    });

    return this.transformMRData(mrRecord);
  }

  async findAll(filters?: {
    createdBy?: string;
    projectId?: bigint;
    reviewStatus?: string;
    branchId?: bigint;
    mrType?: string;
    problemType?: string;
    impactFactor?: string;
    startDate?: Date;
    endDate?: Date;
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
    if (filters?.branchId) {
      where.branchIds = {
        has: filters.branchId,
      };
    }
    if (filters?.mrType) {
      where.mrTypes = {
        has: filters.mrType,
      };
    }
    if (filters?.problemType) {
      // 映射问题类型：前端值 -> 数据库值
      const frontendToDbProblemTypeMap: Record<string, string> = {
        '2Cbeta': 'TWO_C_BETA',
        weekly必解: 'WEEKLY_MUST_FIX',
        主干: 'MAIN_BRANCH',
        其他: 'OTHER',
      };
      where.problemType =
        frontendToDbProblemTypeMap[filters.problemType] || filters.problemType;
    }
    if (filters?.impactFactor) {
      where.impactFactors = {
        has: filters.impactFactor,
      };
    }
    if (filters?.startDate || filters?.endDate) {
      where.plannedReviewDate = {};
      if (filters?.startDate) {
        where.plannedReviewDate.gte = filters.startDate;
      }
      if (filters?.endDate) {
        where.plannedReviewDate.lte = filters.endDate;
      }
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
      },
      orderBy: {
        id: 'asc',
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
      branchIds?: bigint[];
      mrTypes?: string[];
      selfTestResult?: string;
      problemType?: string | null;
      impactFactors?: string[];
      performanceImpact?: string | null;
      powerImpact?: string | null;
      securityImpact?: string | null;
      compatibilityImpact?: string | null;
      consistencyImpact?: string | null;
      plannedReviewDate?: Date | null;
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
      throw new ForbiddenException('Permission denied: only ADMINISTRATOR or the creator can edit this MR');
    }

    // 校验MR链接是否包含change_id=
    if (data.mrUrl && !data.mrUrl.includes('change_id=')) {
      throw new Error('MR链接必须包含change_id=');
    }

    // 映射问题类型：前端值 -> 数据库值
    const frontendToDbProblemTypeMap: Record<string, string> = {
      '2Cbeta': 'TWO_C_BETA',
      weekly必解: 'WEEKLY_MUST_FIX',
      主干: 'MAIN_BRANCH',
      其他: 'OTHER',
    };

    let dbProblemType;
    if (data.problemType === null) {
      dbProblemType = null;
    } else if (data.problemType) {
      dbProblemType =
        frontendToDbProblemTypeMap[data.problemType] || data.problemType;
    } else {
      dbProblemType = undefined;
    }

    // 更新MR记录
    const updatedMr = await this.prisma.mRRecord.update({
      where: { id },
      data: {
        // 单独处理projectId，使用关联字段更新
        ...(data.projectId && { Project: { connect: { id: data.projectId } } }),
        // 其他字段
        arOrDtsNumbers: data.arOrDtsNumbers,
        description: data.description,
        mrUrl: data.mrUrl,
        branchIds: data.branchIds,
        mrTypes: data.mrTypes ? (data.mrTypes as any) : undefined,
        selfTestResult: data.selfTestResult,
        problemType: dbProblemType,
        impactFactors: data.impactFactors
          ? (data.impactFactors as any)
          : undefined,
        performanceImpact: data.performanceImpact,
        powerImpact: data.powerImpact,
        securityImpact: data.securityImpact,
        compatibilityImpact: data.compatibilityImpact,
        consistencyImpact: data.consistencyImpact,
        plannedReviewDate: data.plannedReviewDate,
        reviewStatus: data.reviewStatus
          ? (data.reviewStatus as any)
          : undefined,
      },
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
      throw new ForbiddenException('Permission denied: only ADMINISTRATOR or the creator can delete this MR');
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
