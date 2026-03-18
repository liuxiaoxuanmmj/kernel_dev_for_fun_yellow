import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BranchesService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    name: string;
    type: string;
    description?: string;
    pmOwnerId?: string;
    wikiUrl?: string;
  }) {
    return this.prisma.reviewBranch.create({
      data: {
        name: data.name,
        type: data.type as any,
        description: data.description,
        pmOwnerId: data.pmOwnerId,
        wikiUrl: data.wikiUrl,
      },
    });
  }

  async findAll() {
    return this.prisma.reviewBranch.findMany({
      include: {
        User: true,
      },
    });
  }

  async findOne(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
      include: {
        User: true,
        ReviewRecord: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  async findByName(name: string) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { name },
      include: {
        User: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  async findByType(type: string) {
    return this.prisma.reviewBranch.findMany({
      where: {
        type: type as any,
      },
      include: {
        User: true,
      },
    });
  }

  async update(
    id: bigint,
    data: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.reviewBranch.update({
      where: { id },
      data: {
        ...data,
        type: data.type ? (data.type as any) : undefined,
        status: data.status ? (data.status as any) : undefined,
      },
    });
  }

  async remove(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
    });
    
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 使用Prisma API查询关联的排班记录
    const relatedSchedules = await this.prisma.reviewSchedule.findMany({
      where: {
        branchIds: {
          has: id,
        },
      },
      select: {
        scheduleDate: true,
      },
    });

    if (relatedSchedules.length > 0) {
      const scheduleDates = relatedSchedules
        .map((s) => {
          const date = new Date(s.scheduleDate);
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        })
        .join('、');

      throw new BadRequestException(
        `该分支已被以下排班记录关联：${scheduleDates}，请先删除相关排班记录后再删除分支`,
      );
    }

    return this.prisma.reviewBranch.delete({
      where: { id },
    });
  }

  async updateStatus(id: bigint, status: string) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.reviewBranch.update({
      where: { id },
      data: {
        status: status as any,
      },
    });
  }

  async assignPMOwner(id: bigint, pmOwnerId: string) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.reviewBranch.update({
      where: { id },
      data: {
        pmOwnerId,
      },
    });
  }

  async removePMOwner(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.reviewBranch.update({
      where: { id },
      data: {
        pmOwnerId: null,
      },
    });
  }
}
