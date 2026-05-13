import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class SyscallSupportService {
  constructor(private prisma: PrismaService) {}

  async findByDetailId(syscallDetailId: bigint) {
    return this.prisma.syscallSupport.findMany({
      where: { syscallDetailId },
      orderBy: [{ version: 'asc' }, { architecture: 'asc' }],
    });
  }

  async findByVersionAndArchitecture(version: string, architecture: string) {
    return this.prisma.syscallSupport.findMany({
      where: { version, architecture },
      include: {
        syscallDetail: true,
      },
      orderBy: [
        { syscallDetail: { module: 'asc' } },
        { syscallDetail: { syscallName: 'asc' } },
        { syscallDetail: { parameter: 'asc' } },
      ],
    });
  }

  async findByDetailIdVersionAndArchitecture(syscallDetailId: bigint, version: string, architecture: string) {
    return this.prisma.syscallSupport.findUnique({
      where: {
        syscallDetailId_version_architecture: {
          syscallDetailId,
          version,
          architecture,
        },
      },
    });
  }

  async create(data: {
    syscallDetailId: bigint;
    version: string;
    architecture: string;
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    return this.prisma.syscallSupport.create({
      data: {
        syscallDetailId: data.syscallDetailId,
        version: data.version,
        architecture: data.architecture,
        isSupported: data.isSupported ?? true,
        supportLevel: (data.supportLevel ?? 'UNSUPPORTED') as any,
        differenceDesc: data.differenceDesc,
        remark: data.remark,
        updatedBy: data.updatedBy || 'admin',
      },
    });
  }

  async upsert(data: {
    syscallDetailId: bigint;
    version: string;
    architecture: string;
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    return this.prisma.syscallSupport.upsert({
      where: {
        syscallDetailId_version_architecture: {
          syscallDetailId: data.syscallDetailId,
          version: data.version,
          architecture: data.architecture,
        },
      },
      update: {
        isSupported: data.isSupported,
        supportLevel: data.supportLevel as any,
        differenceDesc: data.differenceDesc,
        remark: data.remark,
        updatedBy: data.updatedBy || 'admin',
        updatedAt: new Date(),
      },
      create: {
        syscallDetailId: data.syscallDetailId,
        version: data.version,
        architecture: data.architecture,
        isSupported: data.isSupported ?? true,
        supportLevel: (data.supportLevel ?? 'UNSUPPORTED') as any,
        differenceDesc: data.differenceDesc,
        remark: data.remark,
        updatedBy: data.updatedBy || 'admin',
      },
    });
  }

  async update(syscallDetailId: bigint, version: string, architecture: string, data: {
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    return this.prisma.syscallSupport.update({
      where: {
        syscallDetailId_version_architecture: {
          syscallDetailId,
          version,
          architecture,
        },
      },
      data: {
        isSupported: data.isSupported,
        supportLevel: data.supportLevel as any,
        differenceDesc: data.differenceDesc,
        remark: data.remark,
        updatedBy: data.updatedBy || 'admin',
        updatedAt: new Date(),
      },
    });
  }

  async delete(syscallDetailId: bigint, version: string, architecture: string) {
    return this.prisma.syscallSupport.delete({
      where: {
        syscallDetailId_version_architecture: {
          syscallDetailId,
          version,
          architecture,
        },
      },
    });
  }

  async batchUpdateByDetailId(syscallDetailId: bigint, data: {
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    const result = await this.prisma.syscallSupport.updateMany({
      where: { syscallDetailId },
      data: {
        isSupported: data.isSupported,
        supportLevel: data.supportLevel as any,
        differenceDesc: data.differenceDesc,
        remark: data.remark,
        updatedBy: data.updatedBy || 'admin',
        updatedAt: new Date(),
      },
    });
    return { updatedCount: result.count };
  }

  async findAllVersions() {
    const result = await this.prisma.syscallSupport.findMany({
      distinct: ['version'],
      select: { version: true },
      orderBy: { version: 'asc' },
    });
    return result.map(item => item.version);
  }

  async findAllArchitectures() {
    const result = await this.prisma.syscallSupport.findMany({
      distinct: ['architecture'],
      select: { architecture: true },
      orderBy: { architecture: 'asc' },
    });
    return result.map(item => item.architecture);
  }
}
