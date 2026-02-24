import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BuildsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    mrRecordId: bigint;
    buildType: string;
    createdBy: string;
  }) {
    return this.prisma.buildTask.create({
      data: {
        mrRecordId: data.mrRecordId,
        buildType: data.buildType as any,
        createdBy: data.createdBy,
      },
    });
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    buildType?: string;
    status?: string;
    createdBy?: string;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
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

    return this.prisma.buildTask.findMany({
      where,
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
        User: true,
      },
    });
  }

  async findOne(id: bigint) {
    const build = await this.prisma.buildTask.findUnique({
      where: { id },
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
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
        mrRecordId,
      },
      include: {
        MRRecord: true,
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
        MRRecord: true,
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
        MRRecord: true,
        User: true,
      },
    });
  }
}
