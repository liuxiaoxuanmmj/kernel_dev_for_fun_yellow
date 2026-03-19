import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TestsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    mrRecordId: bigint;
    versionType: string;
    testType: string;
    deviceType?: string;
    createdBy: string;
  }) {
    return this.prisma.testResult.create({
      data: {
        mrRecordId: data.mrRecordId,
        versionType: data.versionType as any,
        testType: data.testType as any,
        deviceType: data.deviceType,
        createdBy: data.createdBy,
      },
    });
  }

  async findAll(filters?: {
    mrRecordId?: bigint;
    versionType?: string;
    testType?: string;
    status?: string;
    createdBy?: string;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
    }

    if (filters?.versionType) {
      where.versionType = filters.versionType as any;
    }

    if (filters?.testType) {
      where.testType = filters.testType as any;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    if (filters?.createdBy) {
      where.createdBy = filters.createdBy;
    }

    return this.prisma.testResult.findMany({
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
    const test = await this.prisma.testResult.findUnique({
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

    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return test;
  }

  async update(
    id: bigint,
    data: {
      versionType?: string;
      testType?: string;
      deviceType?: string;
      status?: string;
      testUrl?: string;
      summary?: string;
    },
  ) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.update({
      where: { id },
      data: {
        ...data,
        versionType: data.versionType ? (data.versionType as any) : undefined,
        testType: data.testType ? (data.testType as any) : undefined,
        status: data.status ? (data.status as any) : undefined,
      },
    });
  }

  async remove(id: bigint) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.delete({
      where: { id },
    });
  }

  async updateStatus(id: bigint, status: string) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.update({
      where: { id },
      data: {
        status: status as any,
      },
    });
  }

  async startTest(id: bigint) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.update({
      where: { id },
      data: {
        status: 'TESTING' as any,
      },
    });
  }

  async completeTest(id: bigint, data: { testUrl: string; summary: string }) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.update({
      where: { id },
      data: {
        status: 'PASSED' as any,
        testUrl: data.testUrl,
        summary: data.summary,
      },
    });
  }

  async failTest(id: bigint, data: { testUrl?: string; summary: string }) {
    const test = await this.prisma.testResult.findUnique({ where: { id } });
    if (!test) {
      throw new NotFoundException('Test result not found');
    }

    return this.prisma.testResult.update({
      where: { id },
      data: {
        status: 'FAILED' as any,
        testUrl: data.testUrl,
        summary: data.summary,
      },
    });
  }

  async getTestsByMR(mrRecordId: bigint) {
    return this.prisma.testResult.findMany({
      where: {
        mrRecordId,
      },
      include: {
        MRRecord: true,
        User: true,
      },
    });
  }

  async getTestsByUser(createdBy: string) {
    return this.prisma.testResult.findMany({
      where: {
        createdBy,
      },
      include: {
        MRRecord: true,
        User: true,
      },
    });
  }

  async getTestsByStatus(status: string) {
    return this.prisma.testResult.findMany({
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
