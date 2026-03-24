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
    // 转换下划线命名到驼峰命名
    const prismaData = {
      taskId: data.task_id,
      deviceId: data.device_id,
      deviceSn: data.device_sn,
      deviceIp: data.device_ip,
      testCases: data.test_cases,
      testType: data.test_type,
      isLocal: data.is_local,
      status: data.status,
      message: data.message,
      progress: data.progress,
      result: data.result,
      forwarder: data.forwarder,
      supertestTaskId: data.supertest_task_id,
      logLink: data.log_link,
      currentTest: data.current_test,
      submittedAt: data.submitted_at,
      completedAt: data.completed_at,
    };
    return this.prisma.taskStatus.create({ data: prismaData });
  }

  // 获取单个任务状态
  async findOne(taskId: string): Promise<any | null> {
    const task = await this.prisma.taskStatus.findUnique({ where: { taskId } });
    if (task) {
      // 转换字段名，确保符合前端期望
      return {
        ...task,
        task_id: task.taskId,
        taskId: undefined,
        device_id: task.deviceId,
        deviceId: undefined,
        device_sn: task.deviceSn,
        deviceSn: undefined,
        device_ip: task.deviceIp,
        deviceIp: undefined,
        created_at: task.createdAt,
        createdAt: undefined,
        updated_at: task.updatedAt,
        updatedAt: undefined,
        submitted_at: task.submittedAt,
        submittedAt: undefined,
        completed_at: task.completedAt,
        completedAt: undefined,
        test_type: task.testType,
        testType: undefined,
        test_cases: task.testCases,
        testCases: undefined,
        current_test: task.currentTest,
        currentTest: undefined,
        log_link: task.logLink,
        logLink: undefined,
        supertest_task_id: task.supertestTaskId,
        supertestTaskId: undefined,
        progress: task.progress,
      };
    }
    return null;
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

    // 转换任务列表中的字段名，确保符合前端期望
    const transformedTasks = tasks.map(task => ({
      ...task,
      task_id: task.taskId,
      taskId: undefined,
      device_id: task.deviceId,
      deviceId: undefined,
      device_sn: task.deviceSn,
      deviceSn: undefined,
      device_ip: task.deviceIp,
      deviceIp: undefined,
      created_at: task.createdAt,
      createdAt: undefined,
      updated_at: task.updatedAt,
      updatedAt: undefined,
      submitted_at: task.submittedAt,
      submittedAt: undefined,
      completed_at: task.completedAt,
      completedAt: undefined,
      test_type: task.testType,
      testType: undefined,
      log_link: task.logLink,
      logLink: undefined,
      supertest_task_id: task.supertestTaskId,
      supertestTaskId: undefined
    }));

    return { tasks: transformedTasks, total };
  }

  // 更新supertest信息
  async updateSupertestInfo(
    taskId: string,
    supertestTaskId: string,
  ): Promise<any> {
    // 先获取任务信息，以便知道任务类型和设备信息
    const task = await this.prisma.taskStatus.findUnique({ where: { taskId } });
    if (!task) {
      throw new Error('Task not found');
    }

    // 构建日志链接（如果是 CIDA 测试类型）
    let logLink: string | undefined;
    if (task.testType === 'CIDA') {
      // 构建 CIDA 测试类型的日志访问 URL
      let logHost: string;
      if (!task.isLocal && task.deviceIp) {
        // 对于远程任务，使用远程设备的 IP
        logHost = task.deviceIp;
      } else {
        // 对于本地任务，从配置中读取
        logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
      }
      logLink = `http://${logHost}/robot/${supertestTaskId}/0/log`;
    }

    // 更新任务信息
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: {
        supertestTaskId,
        ...(logLink && { logLink }),
      },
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
    const tasks = await this.prisma.taskStatus.findMany({
      where: { status: status as any },
    });

    // 转换任务列表中的字段名，确保符合前端期望
    return tasks.map(task => ({
      ...task,
      task_id: task.taskId,
      taskId: undefined,
      device_id: task.deviceId,
      deviceId: undefined,
      device_sn: task.deviceSn,
      deviceSn: undefined,
      device_ip: task.deviceIp,
      deviceIp: undefined,
      created_at: task.createdAt,
      createdAt: undefined,
      updated_at: task.updatedAt,
      updatedAt: undefined,
      submitted_at: task.submittedAt,
      submittedAt: undefined,
      completed_at: task.completedAt,
      completedAt: undefined,
      test_type: task.testType,
      testType: undefined,
      log_link: task.logLink,
      logLink: undefined,
      supertest_task_id: task.supertestTaskId,
      supertestTaskId: undefined
    }));
  }

  // 根据设备ID获取任务
  async getTasksByDeviceId(deviceId: string): Promise<any[]> {
    const tasks = await this.prisma.taskStatus.findMany({
      where: { deviceId },
    });

    // 转换任务列表中的字段名，确保符合前端期望
    return tasks.map(task => ({
      ...task,
      task_id: task.taskId,
      taskId: undefined,
      device_id: task.deviceId,
      deviceId: undefined,
      device_sn: task.deviceSn,
      deviceSn: undefined,
      device_ip: task.deviceIp,
      deviceIp: undefined,
      created_at: task.createdAt,
      createdAt: undefined,
      updated_at: task.updatedAt,
      updatedAt: undefined,
      submitted_at: task.submittedAt,
      submittedAt: undefined,
      completed_at: task.completedAt,
      completedAt: undefined,
      test_type: task.testType,
      testType: undefined,
      log_link: task.logLink,
      logLink: undefined,
      supertest_task_id: task.supertestTaskId,
      supertestTaskId: undefined
    }));
  }
}
