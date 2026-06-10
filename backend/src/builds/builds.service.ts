import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JenkinsService } from '../jenkins/jenkins.service.js';

@Injectable()
export class BuildsService {
  constructor(
    private prisma: PrismaService,
    private jenkinsService: JenkinsService,
  ) {}

  /**
   * 创建构建任务
   *
   * 1. 自动查找 HIONE_DEV 分支作为构建分支；
   * 2. 创建 BuildTask 及其 MR 关联；
   * 3. 成功后触发 Jenkins XBS 构建；
   * 4. Jenkins 调用失败时回滚（删除 BuildTask）。
   *
   * @param data.mrRecordIds - 关联的 MR ID 列表（固定 + 用户自选）
   * @param data.createdBy - 触发人邮箱（从 JWT 获取）
   * @returns 创建成功的 BuildTask
   * @throws BadRequestException - 无 HIONE_DEV 分支、未选 MR、或 Jenkins 调用失败
   */
  async create(data: {
    mrRecordIds?: bigint[];
    remark?: string;
    createdBy?: string;
  }) {
    const { mrRecordIds, remark, createdBy } = data;

    // 1. 自动查找 HIONE_DEV 分支
    const hioneDevBranch = await this.prisma.reviewBranch.findFirst({
      where: { type: 'HIONE_DEV' },
    });
    if (!hioneDevBranch) {
      throw new BadRequestException('系统中不存在 HIONE_DEV 类型的分支');
    }

    // 2. 校验至少选一个 MR
    if (!mrRecordIds || mrRecordIds.length === 0) {
      throw new BadRequestException('至少需要选择一个 MR');
    }

    // 3. 创建 BuildTask 及关联 MR
    const buildTask = await this.prisma.buildTask.create({
      data: {
        branchId: hioneDevBranch.id,
        status: 'PENDING' as any,
        ...(remark ? { remark } : {}),
        ...(createdBy ? { createdBy } : {}),
        mrRecords: {
          create: mrRecordIds.map((mrId) => ({
            mrRecordId: mrId,
          })),
        },
      },
      include: {
        mrRecords: {
          include: {
            MRRecord: {
              include: {
                User: true,
                Project: true,
              },
            },
          },
        },
        User: true,
        ReviewBranch: true,
      },
    });

    // 4. 触发 Jenkins XBS 构建
    try {
      await this.jenkinsService.triggerXbsBuild(buildTask);
    } catch (error) {
      // Jenkins 调用失败，回滚 BuildTask（级联删除关联的 BuildTaskMRRecord）
      await this.prisma.buildTask.delete({
        where: { id: buildTask.id },
      });
      throw error;
    }

    return buildTask;
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    branchId?: bigint;
    status?: string;
    createdBy?: string;
    remark?: string;
    buildUrl?: string;
    createdAtStart?: Date;
    createdAtEnd?: Date;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecords = {
        some: {
          mrRecordId: filters.mrRecordId,
        },
      };
    }

    if (filters?.branchId) {
      where.branchId = filters.branchId;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    if (filters?.createdBy) {
      where.createdBy = filters.createdBy;
    }

    if (filters?.remark) {
      where.remark = {
        contains: filters.remark,
        mode: 'insensitive',
      };
    }

    if (filters?.buildUrl) {
      where.buildUrl = {
        contains: filters.buildUrl,
        mode: 'insensitive',
      };
    }

    if (filters?.createdAtStart || filters?.createdAtEnd) {
      where.createdAt = {};
      if (filters?.createdAtStart) {
        where.createdAt.gte = filters.createdAtStart;
      }
      if (filters?.createdAtEnd) {
        where.createdAt.lte = filters.createdAtEnd;
      }
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const total = await this.prisma.buildTask.count({ where });

    const data = await this.prisma.buildTask.findMany({
      where,
      include: {
        mrRecords: {
          include: {
            MRRecord: {
              include: {
                User: true,
                Project: true,
              },
            },
          },
        },
        User: true,
        ReviewBranch: true,
      },
      orderBy: {
        id: 'desc',
      },
      skip,
      take: pageSize,
    });

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: bigint) {
    const build = await this.prisma.buildTask.findUnique({
      where: { id },
      include: {
        mrRecords: {
          include: {
            MRRecord: {
              include: {
                User: true,
                Project: true,
              },
            },
          },
        },
        User: true,
        ReviewBranch: true,
      },
    });

    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return build;
  }

  async update(
    id: bigint,
    data: {
      branchId?: bigint;
      status?: string;
      buildUrl?: string;
      jenkinsTaskUrl?: string;
      remark?: string;
    },
  ) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: {
        ...data,
        status: data.status ? (data.status as any) : undefined,
      },
    });
  }

  /**
   * 仅更新构建备注
   *
   * 遵循单一职责原则（SRP）：与通用的 update 方法分离，
   * 职责边界清晰，仅处理 remark 字段的更新逻辑。
   *
   * @param id - 构建任务 ID
   * @param remark - 新的备注内容（undefined 表示清空）
   * @returns 更新后的 BuildTask
   * @throws NotFoundException - 构建任务不存在
   */
  async updateRemark(id: bigint, remark?: string) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: { remark },
    });
  }

  async remove(id: bigint) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.delete({
      where: { id },
    });
  }

  async updateStatus(id: bigint, status: string) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: {
        status: status as any,
      },
    });
  }

  async startBuild(id: bigint) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: {
        status: 'BUILDING' as any,
      },
    });
  }

  async completeBuild(id: bigint, buildUrl: string) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: {
        status: 'SUCCESS' as any,
        buildUrl,
      },
    });
  }

  async failBuild(id: bigint, buildUrl?: string) {
    const build = await this.prisma.buildTask.findUnique({ where: { id } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTask.update({
      where: { id },
      data: {
        status: 'FAILED' as any,
        buildUrl,
      },
    });
  }

  async getBuildsByMR(mrRecordId: bigint) {
    return this.prisma.buildTask.findMany({
      where: {
        mrRecords: {
          some: {
            mrRecordId,
          },
        },
      },
      include: {
        mrRecords: {
          include: {
            MRRecord: true,
          },
        },
        User: true,
        ReviewBranch: true,
      },
    });
  }

  async getBuildsByUser(createdBy: string) {
    return this.prisma.buildTask.findMany({
      where: {
        createdBy,
      },
      include: {
        mrRecords: {
          include: {
            MRRecord: true,
          },
        },
        User: true,
        ReviewBranch: true,
      },
    });
  }

  async getBuildsByStatus(status: string) {
    return this.prisma.buildTask.findMany({
      where: {
        status: status as any,
      },
      include: {
        mrRecords: {
          include: {
            MRRecord: true,
          },
        },
        User: true,
        ReviewBranch: true,
      },
    });
  }

  async addMRToBuild(buildTaskId: bigint, mrRecordId: bigint) {
    const build = await this.prisma.buildTask.findUnique({ where: { id: buildTaskId } });
    if (!build) {
      throw new NotFoundException('Build task not found');
    }

    return this.prisma.buildTaskMRRecord.create({
      data: {
        buildTaskId,
        mrRecordId,
      },
    });
  }

  async removeMRFromBuild(buildTaskId: bigint, mrRecordId: bigint) {
    return this.prisma.buildTaskMRRecord.deleteMany({
      where: {
        buildTaskId,
        mrRecordId,
      },
    });
  }
}
