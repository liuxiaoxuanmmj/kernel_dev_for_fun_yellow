import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BuildsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    mrRecordIds?: bigint[];
    buildType: string;
    createdBy: string;
  }) {
    const { mrRecordIds, ...rest } = data;
    
    return this.prisma.buildTask.create({
      data: {
        buildType: rest.buildType as any,
        createdBy: rest.createdBy,
        ...(mrRecordIds && mrRecordIds.length > 0 ? {
          mrRecords: {
            create: mrRecordIds.map(mrId => ({
              mrRecordId: mrId,
            })),
          },
        } : {}),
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
      },
    });
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    buildType?: string;
    status?: string;
    createdBy?: string;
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

    if (filters?.buildType) {
      where.buildType = filters.buildType as any;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    if (filters?.createdBy) {
      where.createdBy = filters.createdBy;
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
      buildType?: string;
      status?: string;
      buildUrl?: string;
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
        buildType: data.buildType ? (data.buildType as any) : undefined,
        status: data.status ? (data.status as any) : undefined,
      },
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
