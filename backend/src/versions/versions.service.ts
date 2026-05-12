import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class VersionsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    id: number;
    version: string;
    versionType?: string;
    coverageScope?: string;
    isActive?: boolean;
    remark?: string;
  }) {
    const version = await this.prisma.version.create({
      data: {
        id: data.id,
        version: data.version,
        versionType: data.versionType as any ?? 'sProdRNoName',
        coverageScope: data.coverageScope as any ?? 'SYSTEM_MEMBERS_ONLY',
        isActive: data.isActive ?? true,
        remark: data.remark,
      },
    });

    return version;
  }

  async findAll(filters?: {
    isActive?: boolean;
    keyword?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters?.keyword && filters.keyword.trim()) {
      const keyword = filters.keyword.trim();
      where.OR = [
        { version: { contains: keyword, mode: 'insensitive' } },
        { remark: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const sortField = filters?.sortField || 'createdAt';
    const sortOrder = filters?.sortOrder || 'desc';
    
    const orderBy: any = {};
    orderBy[sortField] = sortOrder;

    const [total, data] = await Promise.all([
      this.prisma.version.count({ where }),
      this.prisma.version.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
      }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: number) {
    const version = await this.prisma.version.findUnique({
      where: { id },
    });

    if (!version) {
      throw new NotFoundException('Version not found');
    }

    return version;
  }

  async update(
    id: number,
    data: {
      version?: string;
      versionType?: string;
      coverageScope?: string;
      isActive?: boolean;
      remark?: string;
    },
  ) {
    const version = await this.prisma.version.findUnique({ where: { id } });
    if (!version) {
      throw new NotFoundException('Version not found');
    }

    const updatedVersion = await this.prisma.version.update({
      where: { id },
      data: {
        version: data.version,
        versionType: data.versionType as any,
        coverageScope: data.coverageScope as any,
        isActive: data.isActive,
        remark: data.remark,
      },
    });

    return updatedVersion;
  }

  async remove(id: number) {
    const version = await this.prisma.version.findUnique({
      where: { id },
    });
    
    if (!version) {
      throw new NotFoundException('Version not found');
    }

    const deletedVersion = await this.prisma.version.delete({
      where: { id },
    });

    return deletedVersion;
  }

  async getStats() {
    const activeCount = await this.prisma.version.count({
      where: { isActive: true },
    });

    const inactiveCount = await this.prisma.version.count({
      where: { isActive: false },
    });

    const total = await this.prisma.version.count();

    return {
      total,
      active: activeCount,
      inactive: inactiveCount,
    };
  }
}
