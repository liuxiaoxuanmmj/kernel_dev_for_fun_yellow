import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { mapMasterStatusToDb, isValidDbStatus } from './status-mapper';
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
  private readonly logger = new Logger(TaskStatusService.name);
  constructor(private readonly prisma: PrismaService) {}

  async create(data: any): Promise<any> {
    this.logger.log(`[create] 开始创建任务状态, data: ${JSON.stringify(data)}`);

    const prismaData: any = {};

    // 忽略 id 字段，由数据库自动生成
    // 忽略 taskId 字段，后面单独处理

    if (data.status !== undefined) {
      prismaData.status = data.status;
    }
    if (data.message !== undefined) {
      prismaData.message = data.message;
    }
    if (data.progress !== undefined) {
      prismaData.progress = data.progress;
    }
    if (data.result !== undefined) {
      prismaData.result = data.result;
    }
    if (data.forwarder !== undefined) {
      prismaData.forwarder = data.forwarder;
    }
    if (data.currentTest !== undefined || data.current_test !== undefined) {
      prismaData.currentTest = data.currentTest ?? data.current_test;
    }
    if (data.testType !== undefined || data.test_type !== undefined) {
      prismaData.testType = data.testType ?? data.test_type;
    }
    if (data.isLocal !== undefined || data.is_local !== undefined) {
      prismaData.isLocal = data.isLocal ?? data.is_local;
    }
    if (data.deviceIdArray !== undefined || data.device_id_array !== undefined) {
      prismaData.deviceIdArray = data.deviceIdArray ?? data.device_id_array;
    }
    if (data.supertestTaskId !== undefined || data.supertest_task_id !== undefined) {
      prismaData.supertestTaskId = data.supertestTaskId ?? data.supertest_task_id;
    }
    if (data.logLink !== undefined || data.log_link !== undefined) {
      prismaData.logLink = data.logLink ?? data.log_link;
    }
    if (data.submittedAt !== undefined || data.submitted_at !== undefined) {
      prismaData.submittedAt = data.submittedAt ?? data.submitted_at;
    }
    if (data.completedAt !== undefined || data.completed_at !== undefined) {
      prismaData.completedAt = data.completedAt ?? data.completed_at;
    }
    if (data.constructionId !== undefined || data.construction_id !== undefined) {
      prismaData.constructionId = data.constructionId ?? data.construction_id;
    }
    if (data.flashVersion !== undefined || data.flash_version !== undefined) {
      prismaData.flashVersion = data.flashVersion ?? data.flash_version;
    }
    if (data.createdBy !== undefined || data.created_by !== undefined) {
      prismaData.createdBy = data.createdBy ?? data.created_by;
    } else {
      prismaData.createdBy = 'system@example.com';
    }
    
    // taskId 必须提供，如果没有则生成一个唯一的
    if (data.taskId !== undefined || data.task_id !== undefined) {
      prismaData.taskId = data.taskId ?? data.task_id;
    } else {
      prismaData.taskId = `temp_${Date.now()}_${process.pid}_${Math.floor(Math.random() * 1000000)}`;
      this.logger.log(`[create] 未提供taskId，自动生成: ${prismaData.taskId}`);
    }

    this.logger.log(`[create] 转换后的prisma数据: ${JSON.stringify(prismaData)}`);

    try {
      const result = await this.prisma.taskStatus.create({ data: prismaData });
      this.logger.log(`[create] 任务状态创建成功, id: ${result.id}`);
      return result;
    } catch (error) {
      this.logger.error(`[create] 创建任务状态失败: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(id: number): Promise<any | null> {
    this.logger.log(`[findOne] 查询任务状态, id: ${id}`);
    
    const task = await this.prisma.taskStatus.findUnique({ where: { id } });
    
    if (!task) {
      this.logger.warn(`[findOne] 任务不存在, id: ${id}`);
      return null;
    }
    
    this.logger.log(`[findOne] 查询到任务: id=${id}, status=${task.status}, testType=${task.testType}`);

    const forwarder = task.forwarder as any || {};
    const testResults = task.testResults as any || {};
    
    return {
      ...task,
      task_id: task.id,
      device_id_array: task.deviceIdArray,
      created_at: task.createdAt,
      updated_at: task.updatedAt,
      submitted_at: task.submittedAt,
      completed_at: task.completedAt,
      test_type: task.testType,
      current_test: task.currentTest,
      log_link: task.logLink,
      supertest_task_id: task.supertestTaskId,
      deviceSn: forwarder.deviceSn || null,
      deviceId: forwarder.deviceId || null,
      deviceIp: forwarder.deviceIp || null,
      deviceName: forwarder.deviceName || null,
      deviceModel: forwarder.deviceModel || null,
      ohosVersion: forwarder.ohosVersion || null,
      testCaseCount: testResults.total || null,
      result: testResults,
    };
  }

  async findByTaskId(taskId: string): Promise<any | null> {
    this.logger.log(`[findByTaskId] 查询任务状态, taskId: ${taskId}`);
    
    const task = await this.prisma.taskStatus.findUnique({ where: { taskId } });
    
    if (!task) {
      this.logger.warn(`[findByTaskId] 任务不存在, taskId: ${taskId}`);
      return null;
    }
    
    this.logger.log(`[findByTaskId] 查询到任务: id=${task.id}, taskId=${taskId}, status=${task.status}, testType=${task.testType}`);

    const forwarder = task.forwarder as any || {};
    const testResults = task.testResults as any || {};
    
    return {
      ...task,
      task_id: task.id,
      device_id_array: task.deviceIdArray,
      created_at: task.createdAt,
      updated_at: task.updatedAt,
      submitted_at: task.submittedAt,
      completed_at: task.completedAt,
      test_type: task.testType,
      current_test: task.currentTest,
      log_link: task.logLink,
      supertest_task_id: task.supertestTaskId,
      deviceSn: forwarder.deviceSn || null,
      deviceId: forwarder.deviceId || null,
      deviceIp: forwarder.deviceIp || null,
      deviceName: forwarder.deviceName || null,
      deviceModel: forwarder.deviceModel || null,
      ohosVersion: forwarder.ohosVersion || null,
      testCaseCount: testResults.total || null,
      result: testResults,
    };
  }

  async update(id: number, data: any): Promise<any> {
    this.logger.log(`[update] 更新任务状态, id: ${id}, data: ${JSON.stringify(data)}`);
    
    try {
      const result = await this.prisma.taskStatus.update({ where: { id }, data });
      this.logger.log(`[update] 任务状态更新成功, id: ${id}, 新状态: ${result.status}`);
      return result;
    } catch (error) {
      this.logger.error(`[update] 更新任务状态失败, id: ${id}, error: ${error.message}`, error.stack);
      throw error;
    }
  }

  // 删除任务状态
  async delete(id: number): Promise<any> {
    return this.prisma.taskStatus.delete({ where: { id } });
  }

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

    this.logger.log(`[getTasks] 查询任务列表, skip: ${skip}, take: ${take}, where: ${JSON.stringify(where)}`);

    try {
      const [tasks, total] = await Promise.all([
        this.prisma.taskStatus.findMany({
          skip,
          take,
          where,
          orderBy,
        }),
        this.prisma.taskStatus.count({ where }),
      ]);

      this.logger.log(`[getTasks] 查询到 ${tasks.length} 条任务, 总数: ${total}`);

      const transformedTasks = tasks.map(task => ({
        ...task,
        task_id: task.id,
        device_id_array: task.deviceIdArray,
        created_at: task.createdAt,
        updated_at: task.updatedAt,
        submitted_at: task.submittedAt,
        completed_at: task.completedAt,
        test_type: task.testType,
        log_link: task.logLink,
        supertest_task_id: task.supertestTaskId,
      }));

      return { tasks: transformedTasks, total };
    } catch (error) {
      this.logger.error(`[getTasks] 查询任务列表失败: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateSupertestInfo(
    id: number,
    supertestTaskId: string,
  ): Promise<any> {
    this.logger.log(`[updateSupertestInfo] 更新Supertest信息, id: ${id}, supertestTaskId: ${supertestTaskId}`);
    
    const task = await this.prisma.taskStatus.findUnique({ where: { id } });
    if (!task) {
      this.logger.error(`[updateSupertestInfo] 任务不存在, id: ${id}`);
      throw new Error('Task not found');
    }

    this.logger.log(`[updateSupertestInfo] 任务信息: id=${id}, testType=${task.testType}, isLocal=${task.isLocal}`);
    this.logger.log(`[updateSupertestInfo] 设备ID数组: ${JSON.stringify(task.deviceIdArray)}`);

    let logLink: string | undefined;
    if (task.testType === 'CIDA') {
      this.logger.log(`[updateSupertestInfo] CIDA测试类型，构建日志链接`);
      
      let logHost: string;
      
      if (!task.isLocal && task.deviceIdArray && task.deviceIdArray.length > 0) {
        this.logger.log(`[updateSupertestInfo] 远程任务，查询设备信息`);
        
        const deviceIds = task.deviceIdArray.map(id => Number(id));
        this.logger.log(`[updateSupertestInfo] 设备ID列表: ${JSON.stringify(deviceIds)}`);
        
        const devices = await this.prisma.device.findMany({
          where: {
            id: { in: deviceIds }
          }
        });
        
        this.logger.log(`[updateSupertestInfo] 查询到 ${devices.length} 个设备`);
        
        if (devices.length > 0) {
          const deviceIps = devices
            .map(d => d.executor?.split('/')[0])
            .filter(ip => ip);
          
          this.logger.log(`[updateSupertestInfo] 设备IP列表: ${JSON.stringify(deviceIps)}`);
          
          if (deviceIps.length > 0) {
            logHost = deviceIps[0];
            this.logger.log(`[updateSupertestInfo] 使用第一个设备IP作为日志主机: ${logHost}`);
          } else {
            logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
            this.logger.log(`[updateSupertestInfo] 设备无有效IP，使用默认日志主机: ${logHost}`);
          }
        } else {
          logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
          this.logger.log(`[updateSupertestInfo] 未查询到设备，使用默认日志主机: ${logHost}`);
        }
      } else {
        logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
        this.logger.log(`[updateSupertestInfo] 本地任务，使用配置的日志主机: ${logHost}`);
      }
      
      logLink = `http://${logHost}/robot/${supertestTaskId}/0/log`;
      this.logger.log(`[updateSupertestInfo] 构建的日志链接: ${logLink}`);
    }

    this.logger.log(`[updateSupertestInfo] 更新任务信息, id: ${id}`);
    const result = await this.prisma.taskStatus.update({
      where: { id },
      data: {
        supertestTaskId,
        ...(logLink && { logLink }),
      },
    });
    
    this.logger.log(`[updateSupertestInfo] 更新完成, id: ${id}`);
    return result;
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

  async getTasksByStatus(status: string): Promise<any[]> {
    this.logger.log(`[getTasksByStatus] 查询指定状态的任务, status: ${status}`);
    
    const tasks = await this.prisma.taskStatus.findMany({
      where: { status: status as any },
    });

    this.logger.log(`[getTasksByStatus] 查询到 ${tasks.length} 条任务`);

    return tasks.map(task => ({
      ...task,
      task_id: task.id,
      device_id_array: task.deviceIdArray,
      created_at: task.createdAt,
      updated_at: task.updatedAt,
      submitted_at: task.submittedAt,
      completed_at: task.completedAt,
      test_type: task.testType,
      log_link: task.logLink,
      supertest_task_id: task.supertestTaskId,
    }));
  }

  async getRunningTaskIds(): Promise<bigint[]> {
    this.logger.log(`[getRunningTaskIds] 查询正在执行的任务ID列表`);
    
    const runningStatuses = ['CREATED', 'PENDING', 'QUEUED', 'RUNNING'];
    
    const tasks = await this.prisma.taskStatus.findMany({
      where: {
        status: { in: runningStatuses as any },
      },
      select: {
        id: true,
      },
    });

    const taskIds = tasks.map(task => task.id);
    this.logger.log(`[getRunningTaskIds] 查询到 ${taskIds.length} 个正在执行的任务`);

    return taskIds;
  }

  async updateTaskStatusFromMaster(taskId: number, masterStatus: any): Promise<any> {
    this.logger.log(`[updateTaskStatusFromMaster] ========== 开始更新任务状态 ==========`);
    this.logger.log(`[updateTaskStatusFromMaster] taskId: ${taskId}`);
    this.logger.log(`[updateTaskStatusFromMaster] masterStatus完整数据: ${JSON.stringify(masterStatus, null, 2)}`);
    
    if (!masterStatus || !masterStatus.status) {
      this.logger.warn(`[updateTaskStatusFromMaster] masterStatus无效, 跳过更新`);
      return null;
    }

    const dbStatus = mapMasterStatusToDb(masterStatus.status);
    this.logger.log(`[updateTaskStatusFromMaster] 状态转换: ${masterStatus.status} -> ${dbStatus}`);

    const updateData: any = {
      status: dbStatus,
    };

    if (masterStatus.progress !== undefined) {
      updateData.progress = masterStatus.progress;
    }

    if (masterStatus.currentTest !== undefined) {
      updateData.currentTest = masterStatus.currentTest;
    }

    if (masterStatus.message !== undefined) {
      updateData.message = masterStatus.message;
    }

    if (masterStatus.testServices !== undefined) {
      updateData.testServices = masterStatus.testServices;
    }

    if (masterStatus.submittedAt !== undefined || masterStatus.startedAt !== undefined) {
      updateData.submittedAt = masterStatus.submittedAt || masterStatus.startedAt;
    }

    const deviceInfo = masterStatus.deviceInfo || masterStatus.device || {};
    this.logger.log(`[updateTaskStatusFromMaster] deviceInfo: ${JSON.stringify(deviceInfo)}`);
    
    if (deviceInfo.deviceSn || deviceInfo.deviceId || deviceInfo.deviceIp || deviceInfo.deviceModel) {
      const existingTask = await this.prisma.taskStatus.findUnique({
        where: { id: taskId },
        select: { forwarder: true },
      });
      const existingForwarder = (existingTask?.forwarder as any) || {};
      
      this.logger.log(`[updateTaskStatusFromMaster] 现有forwarder: ${JSON.stringify(existingForwarder)}`);
      
      updateData.forwarder = {
        ...existingForwarder,
        deviceSn: deviceInfo.deviceSn || existingForwarder.deviceSn,
        deviceId: deviceInfo.deviceId || existingForwarder.deviceId,
        deviceIp: deviceInfo.deviceIp || deviceInfo.executor || existingForwarder.deviceIp,
        deviceName: deviceInfo.deviceName || existingForwarder.deviceName,
        deviceModel: deviceInfo.deviceModel || existingForwarder.deviceModel,
        ohosVersion: deviceInfo.ohosVersion || existingForwarder.ohosVersion,
      };
      
      this.logger.log(`[updateTaskStatusFromMaster] 更新后forwarder: ${JSON.stringify(updateData.forwarder)}`);
    }

    if (dbStatus === 'COMPLETED' || dbStatus === 'FAILED' || dbStatus === 'CANCELLED' || dbStatus === 'ERROR') {
      updateData.completedAt = masterStatus.completedAt ? new Date(masterStatus.completedAt) : new Date();

      if (masterStatus.logLinks !== undefined) {
        updateData.tasklogLinks = masterStatus.logLinks;
      }

      if (masterStatus.reportLinks !== undefined) {
        updateData.taskreportLinks = masterStatus.reportLinks;
      }

      if (masterStatus.logLink !== undefined) {
        updateData.logLink = masterStatus.logLink;
      }

      if (masterStatus.result !== undefined) {
        updateData.testResults = masterStatus.result;
        this.logger.log(`[updateTaskStatusFromMaster] 测试结果: ${JSON.stringify(masterStatus.result)}`);
      }

      if (masterStatus.supertestTaskId !== undefined) {
        updateData.supertestTaskId = masterStatus.supertestTaskId;
      }
    }

    this.logger.log(`[updateTaskStatusFromMaster] 最终更新数据: ${JSON.stringify(updateData, null, 2)}`);

    try {
      const result = await this.prisma.taskStatus.update({
        where: { id: taskId },
        data: updateData,
      });
      this.logger.log(`[updateTaskStatusFromMaster] 任务状态更新成功, taskId: ${taskId}, 新状态: ${result.status}`);
      return result;
    } catch (error) {
      this.logger.error(`[updateTaskStatusFromMaster] 更新任务状态失败, taskId: ${taskId}, error: ${error.message}`);
      return null;
    }
  }
}
