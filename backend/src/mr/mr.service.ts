import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRService {
  constructor(private prisma: PrismaService) {}

  /**
   * 标准化URL：去除首尾空格和末尾斜杠
   */
  private normalizeUrl(url: string): string {
    if (!url) return url;
    return url.trim().replace(/\/+$/, '');
  }

  /**
   * 校验URL格式：必须包含 change_id=
   */
  private validateUrlFormat(url: string, fieldName: string = 'MR URL'): void {
    if (!url.includes('change_id=')) {
      throw new BadRequestException(`${fieldName}必须包含change_id=`);
    }
  }

  /**
   * 获取 hione_dev 分支，不存在则抛出错误
   */
  private async getHioneDevBranch(): Promise<{ id: bigint; name: string }> {
    const hioneDevBranch = await this.prisma.reviewBranch.findFirst({
      where: { name: 'hione_dev' },
    });

    if (!hioneDevBranch) {
      throw new BadRequestException(
        '系统中不存在 hione_dev 分支，请先联系管理员创建该分支后再提交MR',
      );
    }

    return hioneDevBranch;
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
      otherMrUrls: mr.otherMrUrls || {},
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
    otherMrUrls?: Record<string, string>;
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
    // 获取 hione_dev 分支（必须存在）
    const hioneDevBranch = await this.getHioneDevBranch();

    // 标准化并校验主MR URL（hione_dev MR URL）
    const normalizedMrUrl = this.normalizeUrl(data.mrUrl);
    if (!normalizedMrUrl) {
      throw new BadRequestException('hione_dev MR URL不能为空');
    }
    this.validateUrlFormat(normalizedMrUrl, 'hione_dev MR URL');

    // 校验MR URL唯一性
    const existingMR = await this.prisma.mRRecord.findUnique({
      where: { mrUrl: normalizedMrUrl },
    });
    if (existingMR) {
      throw new ConflictException('MR URL已存在');
    }

    // 处理其他MR URLs：校验必填（但不校验change_id）
    const otherMrUrls: Record<string, string> = {};
    if (data.otherMrUrls) {
      for (const [branchId, url] of Object.entries(data.otherMrUrls)) {
        const normalizedUrl = this.normalizeUrl(url);
        if (!normalizedUrl) {
          throw new BadRequestException(`分支 ${branchId} 的MR URL不能为空`);
        }
        // 校验分支不能是 hione_dev
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchId) },
        });
        if (branch && branch.name === 'hione_dev') {
          throw new BadRequestException('其他MR URL不能选择hione_dev分支，hione_dev分支的MR URL请填写在主MR URL中');
        }
        otherMrUrls[branchId] = normalizedUrl;
      }
    }

    // 计算 branchIds
    const branchIds = this.calculateBranchIds(hioneDevBranch.id, otherMrUrls);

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
        mrUrl: normalizedMrUrl,
        otherMrUrls: otherMrUrls,
        branchIds: branchIds,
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
      otherMrUrls?: Record<string, string>;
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

    // 获取 hione_dev 分支（必须存在）
    const hioneDevBranch = await this.getHioneDevBranch();

    let normalizedMrUrl: string | undefined;
    let normalizedOtherMrUrls: Record<string, string> | undefined;

    // 处理主MR URL更新
    if (data.mrUrl !== undefined) {
      normalizedMrUrl = this.normalizeUrl(data.mrUrl);
      if (!normalizedMrUrl) {
        throw new BadRequestException('hione_dev MR URL不能为空');
      }
      this.validateUrlFormat(normalizedMrUrl, 'hione_dev MR URL');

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

    // 处理其他MR URLs
    if (data.otherMrUrls !== undefined) {
      normalizedOtherMrUrls = {};
      for (const [branchId, url] of Object.entries(data.otherMrUrls)) {
        const normalizedUrl = this.normalizeUrl(url);
        if (!normalizedUrl) {
          throw new BadRequestException(`分支 ${branchId} 的MR URL不能为空`);
        }
        // 校验分支不能是 hione_dev
        const branch = await this.prisma.reviewBranch.findUnique({
          where: { id: BigInt(branchId) },
        });
        if (branch && branch.name === 'hione_dev') {
          throw new BadRequestException('其他MR URL不能选择hione_dev分支，hione_dev分支的MR URL请填写在主MR URL中');
        }
        normalizedOtherMrUrls[branchId] = normalizedUrl;
      }
    }

    // 计算 branchIds
    const branchIds = this.calculateBranchIds(
      hioneDevBranch.id,
      normalizedOtherMrUrls || (mr.otherMrUrls as Record<string, string>) || {},
    );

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
        mrUrl: normalizedMrUrl,
        otherMrUrls: normalizedOtherMrUrls,
        branchIds: branchIds,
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
