import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  TaskStatus,
  TaskStatusEnum,
  TaskSource,
  Prisma,
} from '../../generated/prisma';

// 测试服务项状态枚举
export enum TestServiceStatus {
  NOT_EXECUTED = 'NOT_EXECUTED', // 未执行
  WAITING = 'WAITING', // 等待中
  EXECUTING = 'EXECUTING', // 执行中
  FINISHED = 'FINISHED', // 执行结束
  ERROR = 'ERROR', // 执行异常
}

@Injectable()
export class PersonalTaskService {
  constructor(private readonly prisma: PrismaService) {}

  // 获取个人任务列表
  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.TaskStatusWhereInput;
    orderBy?: Prisma.TaskStatusOrderByWithRelationInput;
  }): Promise<{ tasks: TaskStatus[]; total: number }> {
    // 添加条件筛选个人任务
    const personalTaskWhere = {
      ...params.where,
      taskSource: TaskSource.PERSONAL,
    };
    
    const [tasks, total] = await Promise.all([
      this.prisma.taskStatus.findMany({
        skip: params.skip,
        take: params.take,
        where: personalTaskWhere,
        orderBy: params.orderBy || { createdAt: 'desc' },
      }),
      this.prisma.taskStatus.count({ where: personalTaskWhere }),
    ]);

    return { tasks, total };
  }

  // 获取单个个人任务
  async findOne(taskId: string): Promise<TaskStatus | null> {
    return this.prisma.taskStatus.findUnique({
      where: { taskId },
    });
  }

  // 创建个人任务
  async create(data: {
    taskName: string;
    creatorId: string;
    testServices: Record<string, TestServiceStatus[]>;
  }): Promise<TaskStatus> {
    const taskId = `PERSONAL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    return this.prisma.taskStatus.create({
      data: {
        taskId,
        taskName: data.taskName,
        createdBy: data.creatorId,
        taskSource: TaskSource.PERSONAL,
        testServices: data.testServices,
        status: TaskStatusEnum.RUNNING,
      },
    });
  }

  // 更新个人任务状态
  async updateStatus(
    taskId: string,
    status: TaskStatusEnum,
  ): Promise<TaskStatus> {
    const updateData: any = { status };

    if (status === TaskStatusEnum.COMPLETED) {
      updateData.completedAt = new Date();
    } else if (status === TaskStatusEnum.CANCELLED) {
      updateData.cancelledAt = new Date();
    }

    return this.prisma.taskStatus.update({
      where: { taskId },
      data: updateData,
    });
  }

  // 更新测试服务项状态
  async updateTestServices(
    taskId: string,
    testServices: Record<string, TestServiceStatus[]>,
  ): Promise<TaskStatus> {
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: { testServices },
    });
  }

  // 更新执行时长
  async updateDuration(taskId: string, duration: number): Promise<TaskStatus> {
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: { currentDuration: BigInt(duration) },
    });
  }

  // 更新日志和报告链接
  async updateLinks(
    taskId: string,
    logLinks?: Record<string, string>,
    reportLinks?: Record<string, string>,
  ): Promise<TaskStatus> {
    const updateData: any = {};
    if (logLinks) updateData.tasklogLinks = logLinks;
    if (reportLinks) updateData.taskreportLinks = reportLinks;

    return this.prisma.taskStatus.update({
      where: { taskId },
      data: updateData,
    });
  }

  // 删除个人任务
  async delete(taskId: string): Promise<TaskStatus> {
    return this.prisma.taskStatus.delete({
      where: { taskId },
    });
  }

  // 获取任务统计信息
  async getStatistics(createdBy?: string): Promise<{
    total: number;
    running: number;
    completed: number;
    terminated: number;
    cancelled: number;
  }> {
    const where = createdBy ? { createdBy, taskSource: TaskSource.PERSONAL } : { taskSource: TaskSource.PERSONAL };

    const [total, running, completed, terminated, cancelled] = await Promise.all([
      this.prisma.taskStatus.count({ where }),
      this.prisma.taskStatus.count({
        where: { ...where, status: TaskStatusEnum.RUNNING },
      }),
      this.prisma.taskStatus.count({
        where: { ...where, status: TaskStatusEnum.COMPLETED },
      }),
      this.prisma.taskStatus.count({
        where: { ...where, status: TaskStatusEnum.TERMINATED },
      }),
      this.prisma.taskStatus.count({
        where: { ...where, status: TaskStatusEnum.CANCELLED },
      }),
    ]);

    return { total, running, completed, terminated, cancelled };
  }
}
