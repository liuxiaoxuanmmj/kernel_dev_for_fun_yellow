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
export class TaskService {
  constructor(private readonly prisma: PrismaService) {}

  // 创建任务
  async create(data: any): Promise<any> {
    return this.prisma.taskStatus.create({ data });
  }

  // 获取任务列表
  async findAll(params: {
    skip?: number;
    take?: number;
    where?: any;
  }): Promise<any[]> {
    return this.prisma.taskStatus.findMany(params);
  }

  // 获取单个任务
  async findOne(taskId: string): Promise<any | null> {
    return this.prisma.taskStatus.findUnique({ where: { taskId } });
  }

  // 更新任务
  async update(taskId: string, data: any): Promise<any> {
    return this.prisma.taskStatus.update({ where: { taskId }, data });
  }

  // 删除任务
  async delete(taskId: string): Promise<any> {
    return this.prisma.taskStatus.delete({ where: { taskId } });
  }

  // 更新任务状态
  async updateStatus(taskId: string, status: string): Promise<any> {
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: {
        status: status as any,
        updatedAt: new Date(),
      },
    });
  }
}
