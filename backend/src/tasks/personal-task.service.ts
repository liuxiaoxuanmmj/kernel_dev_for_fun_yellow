import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  TaskStatus,
  TaskStatusEnum,
  TaskSource,
  Prisma,
} from '../../generated/prisma';
import { ExternalServiceClient } from '../dispatcher/external-service.client';
import { DataSyncService } from '../dispatcher/data-sync.service';
import { TaskStatusService } from '../dispatcher/task-status.service';

export enum TestServiceStatus {
  NOT_EXECUTED = 'NOT_EXECUTED',
  WAITING = 'WAITING',
  EXECUTING = 'EXECUTING',
  FINISHED = 'FINISHED',
  ERROR = 'ERROR',
}

@Injectable()
export class PersonalTaskService {
  private readonly logger = new Logger(PersonalTaskService.name);
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly externalServiceClient: ExternalServiceClient,
    private readonly dataSyncService: DataSyncService,
    private readonly taskStatusService: TaskStatusService,
  ) {}

  // 获取个人任务列表
  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.TaskStatusWhereInput;
    orderBy?: Prisma.TaskStatusOrderByWithRelationInput;
  }): Promise<{ tasks: any[]; total: number }> {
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

    const runningStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING'];
    const runningTasks = tasks.filter(t => runningStatuses.includes(t.status));
    
    let resultTasks = tasks;
    
    if (runningTasks.length > 0) {
      this.logger.log(`[findAll] 发现 ${runningTasks.length} 个运行中任务，开始从 Master 同步状态`);
      
      for (const task of runningTasks) {
        try {
          const masterData = await this.externalServiceClient.getTaskStatusFromMaster(Number(task.id));
          if (masterData) {
            await this.dataSyncService.syncTaskDataFromMaster(Number(task.id), masterData);
          }
        } catch (error) {
          this.logger.warn(`[findAll] 同步任务 ${task.id} 状态失败: ${error.message}`);
        }
      }
      
      resultTasks = await this.prisma.taskStatus.findMany({
        skip: params.skip,
        take: params.take,
        where: personalTaskWhere,
        orderBy: params.orderBy || { createdAt: 'desc' },
      });
    }
    
    // 格式化任务数据，计算 currentDuration
    const formattedTasks = await Promise.all(
      resultTasks.map(task => this.dataSyncService.formatTaskForResponse(task, false))
    );
    
    return { tasks: formattedTasks, total };
  }

  async findOne(taskId: string): Promise<any | null> {
    this.logger.log(`[findOne] ========== 开始查询个人任务 ==========`);
    this.logger.log(`[findOne] taskId: ${taskId}`);
    
    const task = await this.prisma.taskStatus.findUnique({
      where: { taskId },
    });
    
    if (!task) {
      this.logger.warn(`[findOne] 任务不存在, taskId: ${taskId}`);
      return null;
    }

    this.logger.log(`[findOne] 数据库查询结果:`);
    this.logger.log(`[findOne] - id: ${task.id}`);
    this.logger.log(`[findOne] - status: ${task.status}`);
    this.logger.log(`[findOne] - forwarder: ${JSON.stringify(task.forwarder)}`);
    this.logger.log(`[findOne] - testResults: ${JSON.stringify(task.testResults)}`);
    this.logger.log(`[findOne] - submittedAt: ${task.submittedAt}`);
    this.logger.log(`[findOne] - testType: ${task.testType}`);

    const runningStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING'];
    if (runningStatuses.includes(task.status)) {
      this.logger.log(`[findOne] 任务 ${taskId} 正在执行，查询 Master 实时状态`);
      try {
        const masterData = await this.externalServiceClient.getTaskStatusFromMaster(Number(task.id));
        this.logger.log(`[findOne] Master返回完整数据: ${JSON.stringify(masterData, null, 2)}`);
        
        if (masterData) {
          const updatedTask = await this.dataSyncService.syncTaskDataFromMaster(Number(task.id), masterData);
          if (updatedTask) {
            const refreshedTask = await this.prisma.taskStatus.findUnique({
              where: { taskId },
            });
            if (refreshedTask) {
              this.logger.log(`[findOne] 更新后数据库数据:`);
              this.logger.log(`[findOne] - forwarder: ${JSON.stringify(refreshedTask.forwarder)}`);
              this.logger.log(`[findOne] - testResults: ${JSON.stringify(refreshedTask.testResults)}`);
              return this.dataSyncService.formatTaskForResponse(refreshedTask, true);
            }
          }
        }
      } catch (error) {
        this.logger.error(`[findOne] 查询 Master 状态失败: ${error.message}`);
      }
    }
    
    return this.dataSyncService.formatTaskForResponse(task, true);
  }

  // 创建个人任务
  async create(data: {
    taskName: string;
    creatorId: string;
    creatorName?: string;
    testServices: Record<string, any>;
  }): Promise<TaskStatus> {
    const taskId = `PERSONAL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    return this.prisma.taskStatus.create({
      data: {
        taskId,
        taskName: data.taskName,
        creatorId: data.creatorId,
        creatorName: data.creatorName || null,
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
    const task = await this.prisma.taskStatus.findUnique({
      where: { taskId },
      select: { id: true },
    });

    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    const syncData: any = { status };
    if (status === TaskStatusEnum.COMPLETED) {
      syncData.completedAt = new Date();
    } else if (status === TaskStatusEnum.CANCELLED) {
      syncData.cancelledAt = new Date();
    }

    const result = await this.taskStatusService.syncTaskStatus(Number(task.id), syncData);
    return result as TaskStatus;
  }

  // 更新测试服务项状态
  async updateTestServices(
    taskId: string,
    testServices: Record<string, any>,
  ): Promise<TaskStatus> {
    const existingTask = await this.prisma.taskStatus.findUnique({
      where: { taskId },
      select: { testServices: true },
    });
    const existingTestServices = (existingTask?.testServices as any) || {};
    const mergedTestServices = {
      ...existingTestServices,
      ...testServices,
    };
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: { testServices: mergedTestServices },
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
