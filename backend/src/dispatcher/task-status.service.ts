import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
type TaskStatus = {
  id: number;
  taskId: string;
  status: string;
  message?: string;
  progress?: any;
  result?: any;
  forwarder?: any;
  supertestTaskId?: string;
  logLink?: string;
  isLocal: boolean;
  testCases: any;
  currentTest?: any;
  testType: string;
  deviceId?: string;
  deviceSn?: string;
  deviceIp?: string;
  createdAt: Date;
  updatedAt: Date;
  submittedAt?: Date;
  completedAt?: Date;
};

@Injectable()
export class TaskStatusService {
  constructor(private readonly prisma: PrismaService) {}

  // 创建任务状态
  async create(data: any): Promise<any> {
    return this.prisma.taskStatus.create({ data });
  }

  // 获取单个任务状态
  async findOne(taskId: string): Promise<any | null> {
    return this.prisma.taskStatus.findUnique({ where: { taskId } });
  }

  // 更新任务状态
  async update(taskId: string, data: any): Promise<any> {
    return this.prisma.taskStatus.update({ where: { taskId }, data });
  }

  // 删除任务状态
  async delete(taskId: string): Promise<any> {
    return this.prisma.taskStatus.delete({ where: { taskId } });
  }

  // 获取任务列表
  async getTasks(params?: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ tasks: any[]; total: number }> {
    const {
      skip = 0,
      take = 10,
      where = {},
      orderBy = { createdAt: 'desc' },
    } = params || {};

    const [tasks, total] = await Promise.all([
      this.prisma.taskStatus.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.taskStatus.count({ where }),
    ]);

    return { tasks, total };
  }

  // 更新supertest信息
  async updateSupertestInfo(
    taskId: string,
    supertestTaskId: string,
  ): Promise<any> {
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: { supertestTaskId },
    });
  }

  // 清理过期状态（7天前）
  async cleanupExpiredStatuses(): Promise<number> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const result = await this.prisma.taskStatus.deleteMany({
      where: {
        createdAt: {
          lt: sevenDaysAgo,
        },
      },
    });

    return result.count;
  }

  // 根据状态获取任务
  async getTasksByStatus(status: string): Promise<any[]> {
    return this.prisma.taskStatus.findMany({
      where: { status: status as any },
    });
  }

  // 根据设备ID获取任务
  async getTasksByDeviceId(deviceId: string): Promise<any[]> {
    return this.prisma.taskStatus.findMany({
      where: { deviceId },
    });
  }
}
