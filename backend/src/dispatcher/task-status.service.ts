import { Injectable, Logger, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { mapMasterStatusToDb, isValidDbStatus, mapDbStatusToServiceStatus } from './status-mapper';
import { ExternalServiceClient } from './external-service.client';
import { DataSyncService } from './data-sync.service';
import { TestType, ModuleType } from '../../generated/prisma/index.js';

interface FieldMapping {
  target: string;
  sources: string[];
  defaultValue?: any;
}

const TASK_CREATE_FIELD_MAPPINGS: FieldMapping[] = [
  { target: 'status', sources: ['status'] },
  { target: 'message', sources: ['message'] },
  { target: 'progress', sources: ['progress'] },
  { target: 'result', sources: ['result'] },
  { target: 'forwarder', sources: ['forwarder'] },
  { target: 'currentTest', sources: ['currentTest', 'current_test'] },
  { target: 'testType', sources: ['testType', 'test_type'] },
  { target: 'isLocal', sources: ['isLocal', 'is_local'] },
  { target: 'deviceIdArray', sources: ['deviceIdArray', 'device_id_array'] },
  { target: 'supertestTaskId', sources: ['supertestTaskId', 'supertest_task_id'] },
  { target: 'logLink', sources: ['logLink', 'log_link'] },
  { target: 'submittedAt', sources: ['submittedAt', 'submitted_at'] },
  { target: 'completedAt', sources: ['completedAt', 'completed_at'] },
  { target: 'constructionId', sources: ['constructionId', 'construction_id'] },
  { target: 'flashVersion', sources: ['flashVersion', 'flash_version'] },
  { target: 'createdBy', sources: ['createdBy', 'created_by'], defaultValue: 'system@example.com' },
  { target: 'creatorId', sources: ['creatorId', 'creator_id'] },
  { target: 'creatorName', sources: ['creatorName', 'creator_name'] },
  { target: 'testServices', sources: ['testServices', 'test_services'] },
  { target: 'taskSource', sources: ['taskSource', 'task_source'], defaultValue: 'PERSONAL' },
  { target: 'taskName', sources: ['taskName', 'task_name'] },
  { target: 'taskId', sources: ['taskId', 'task_id'], defaultValue: () => `temp_${Date.now()}_${process.pid}_${Math.floor(Math.random() * 1000000)}` },
];

function mapFields(source: any, mappings: FieldMapping[]): any {
  const result: any = {};

  for (const mapping of mappings) {
    let value: any = undefined;

    for (const sourceField of mapping.sources) {
      if (source[sourceField] !== undefined) {
        value = source[sourceField];
        break;
      }
    }

    if (value === undefined && mapping.defaultValue !== undefined) {
      value = typeof mapping.defaultValue === 'function'
        ? mapping.defaultValue()
        : mapping.defaultValue;
    }

    if (value !== undefined) {
      result[mapping.target] = value;
    }
  }

  return result;
}

export interface TaskSyncData {
  status?: string;
  progress?: number;
  message?: string;
  currentTest?: any;
  testServices?: any;
  result?: any;
  testResults?: any;
  deviceInfo?: {
    deviceSn?: string;
    deviceId?: string;
    deviceIp?: string;
    deviceModel?: string;
    deviceName?: string;
    ohosVersion?: string;
    internalVersion?: string;
    executor?: string;
    batteryLevel?: number;
    status?: string;
  };
  creatorId?: string;
  creatorName?: string;
  logLinks?: any;
  reportLinks?: any;
  logLink?: string;
  supertestTaskId?: string;
  completedAt?: string | Date;
  submittedAt?: string | Date;
  testType?: string;
  args?: any;
}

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly externalServiceClient: ExternalServiceClient,
    @Inject(forwardRef(() => DataSyncService))
    private readonly dataSyncService: DataSyncService,
  ) {}

  async create(data: any): Promise<any> {
    this.logger.log(`[create] 开始创建任务状态, data: ${JSON.stringify(data)}`);

    const prismaData = mapFields(data, TASK_CREATE_FIELD_MAPPINGS);

    if (prismaData.creatorId === undefined && prismaData.createdBy) {
      prismaData.creatorId = prismaData.createdBy;
    }

    if (prismaData.creatorName === undefined && prismaData.creatorId) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { email: prismaData.creatorId },
          select: { username: true, displayName: true },
        });
        prismaData.creatorName = user?.displayName || user?.username || null;
        this.logger.log(`[create] 从数据库查询creatorName: ${prismaData.creatorName}, creatorId: ${prismaData.creatorId}`);
      } catch (error) {
        this.logger.warn(`[create] 查询用户名失败: ${error.message}`);
      }
    }

    if (!data.taskId && !data.task_id) {
      this.logger.log(`[create] 未提供taskId，自动生成: ${prismaData.taskId}`);
    }

    this.logger.log(`[create] 转换后的prisma数据: ${JSON.stringify(prismaData)}`);

    try {
      const result = await this.prisma.taskStatus.create({ data: prismaData });
      this.logger.log(`[create] 任务状态创建成功, id: ${result.id}`);
      return { ...result, id: Number(result.id) };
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
      if (data.status !== undefined) {
        const existingTask = await this.prisma.taskStatus.findUnique({
          where: { id },
          select: { taskSource: true, testType: true, testServices: true },
        });

        const isPersonalTask = !existingTask?.taskSource || existingTask?.taskSource === 'PERSONAL';
        if (isPersonalTask && existingTask?.testType) {
          const existingTestServices = (existingTask.testServices as any) || {};
          const existingEntry = existingTestServices[existingTask.testType] || {};
          const mergedTestServices = {
            ...existingTestServices,
            [existingTask.testType]: {
              ...existingEntry,
              status: data.status,
            },
          };

          if (data.testServices) {
            const incomingTestServices = data.testServices as any;
            if (typeof incomingTestServices === 'object') {
              for (const [key, value] of Object.entries(incomingTestServices)) {
                mergedTestServices[key] = {
                  ...(mergedTestServices[key] || {}),
                  ...(value as any),
                };
              }
            }
          }

          data.testServices = mergedTestServices;
          this.logger.log(`[update] 个人任务状态变更，同步更新testServices: ${JSON.stringify(mergedTestServices)}`);
        }
      }

      const result = await this.prisma.taskStatus.update({ where: { id }, data });
      this.logger.log(`[update] 任务状态更新成功, id: ${id}, 新状态: ${result.status}`);
      return result;
    } catch (error) {
      this.logger.error(`[update] 更新任务状态失败, id: ${id}, error: ${error.message}`, error.stack);
      throw error;
    }
  }

  async syncTaskStatus(taskId: number | string, syncData: TaskSyncData, options?: { skipStatusCheck?: boolean }): Promise<any> {
    const taskIdNum = typeof taskId === 'string' ? parseInt(taskId, 10) : taskId;
    this.logger.log(`[syncTaskStatus] ========== 开始同步任务状态 ==========`);
    this.logger.log(`[syncTaskStatus] taskId: ${taskIdNum}, syncData: ${JSON.stringify(syncData)}`);

    const existingTask = await this.prisma.taskStatus.findUnique({
      where: { id: taskIdNum },
    });

    if (!existingTask) {
      this.logger.warn(`[syncTaskStatus] 任务不存在, taskId: ${taskIdNum}`);
      return null;
    }

    const updateData: any = {};
    const isPersonalTask = !existingTask.taskSource || existingTask.taskSource === 'PERSONAL';
    this.logger.log(`[syncTaskStatus] 任务来源: ${existingTask.taskSource}, 是否个人任务: ${isPersonalTask}`);

    const isStarting = syncData.status !== undefined && 
                       existingTask.status !== 'RUNNING' && 
                       mapMasterStatusToDb(syncData.status) === 'RUNNING';
    const testType = existingTask.testType || syncData.testType;
    const isConsistencyTest = testType?.startsWith('KERNEL_STABILITY') || false;
    this.logger.log(`[syncTaskStatus] 测试类型: ${testType}, 是否一致性测试: ${isConsistencyTest}`);

    if (syncData.status !== undefined) {
      const dbStatus = mapMasterStatusToDb(syncData.status);
      updateData.status = dbStatus;
      this.logger.log(`[syncTaskStatus] 状态转换: ${syncData.status} -> ${dbStatus}`);
    }

    if (isStarting && isConsistencyTest) {
      await this.createBaseTestResultForConsistency(taskIdNum, existingTask, syncData);
    }

    if (syncData.progress !== undefined) {
      updateData.progress = syncData.progress;
    }
    if (syncData.message !== undefined) {
      updateData.message = syncData.message;
    }
    if (syncData.currentTest !== undefined) {
      updateData.currentTest = syncData.currentTest;
    }

    if (isPersonalTask) {
      const existingTestServices = (existingTask.testServices as any) || {};
      let mergedTestServices = { ...existingTestServices };

      if (syncData.testServices) {
        mergedTestServices = { ...mergedTestServices, ...syncData.testServices };
        this.logger.log(`[syncTaskStatus] 从同步数据合并testServices`);
      }

      const resultData = syncData.result || syncData.testResults;
      const testType = existingTask.testType || syncData.testType;
      if (testType) {
        const existingEntry = mergedTestServices[testType] || {};
        const testServiceEntry: any = { ...existingEntry };

        if (resultData) {
          if (resultData.passed !== undefined) testServiceEntry.passed = resultData.passed;
          if (resultData.failed !== undefined) testServiceEntry.failed = resultData.failed;
          if (resultData.skipped !== undefined) testServiceEntry.skipped = resultData.skipped;
          if (resultData.total !== undefined) testServiceEntry.total = resultData.total;
        }

        const statusForEntry = updateData.status || existingTask.status;
        if (statusForEntry) {
          testServiceEntry.status = mapDbStatusToServiceStatus(statusForEntry);
        }

        if (Object.keys(testServiceEntry).length > 0) {
          mergedTestServices[testType] = testServiceEntry;
          this.logger.log(`[syncTaskStatus] 更新testServices[${testType}]: ${JSON.stringify(testServiceEntry)}`);
        }
      }

      if (Object.keys(mergedTestServices).length > 0) {
        updateData.testServices = mergedTestServices;
        this.logger.log(`[syncTaskStatus] testServices最终结果: ${JSON.stringify(updateData.testServices)}`);
      }

      if (syncData.creatorId && !existingTask.creatorId) {
        updateData.creatorId = syncData.creatorId;
      }
      if (!existingTask.creatorName) {
        if (syncData.creatorName) {
          updateData.creatorName = syncData.creatorName;
        } else {
          const lookupId = syncData.creatorId || existingTask.creatorId || existingTask.createdBy;
          if (lookupId) {
            try {
              const user = await this.prisma.user.findUnique({
                where: { email: lookupId },
                select: { username: true, displayName: true },
              });
              const resolvedName = user?.displayName || user?.username;
              if (resolvedName) {
                updateData.creatorName = resolvedName;
                this.logger.log(`[syncTaskStatus] 从数据库查询creatorName: ${resolvedName}`);
              }
            } catch (error) {
              this.logger.warn(`[syncTaskStatus] 查询用户名失败: ${error.message}`);
            }
          }
        }
      }
    } else {
      if (syncData.testServices) {
        updateData.testServices = syncData.testServices;
      }
    }

    const deviceInfo = syncData.deviceInfo || {};
    const args = syncData.args || {};
    
    const mergedDeviceInfo = {
      deviceSn: deviceInfo.deviceSn || args.device_sn,
      deviceId: deviceInfo.deviceId || args.device_id,
      deviceIp: deviceInfo.deviceIp || deviceInfo.executor || args.device_ip || args.executor,
      deviceName: deviceInfo.deviceName || args.device_name,
      deviceModel: deviceInfo.deviceModel || args.device_model,
      ohosVersion: deviceInfo.ohosVersion || args.ohos_version,
      internalVersion: deviceInfo.internalVersion || args.internal_version,
      batteryLevel: deviceInfo.batteryLevel ?? args.battery_level,
      status: deviceInfo.status,
    };

    if (mergedDeviceInfo.deviceSn || mergedDeviceInfo.deviceId || mergedDeviceInfo.deviceIp || mergedDeviceInfo.deviceModel) {
      const existingForwarder = (existingTask.forwarder as any) || {};
      updateData.forwarder = {
        ...existingForwarder,
        ...(mergedDeviceInfo.deviceSn && { deviceSn: mergedDeviceInfo.deviceSn }),
        ...(mergedDeviceInfo.deviceId && { deviceId: mergedDeviceInfo.deviceId }),
        ...(mergedDeviceInfo.deviceIp && { deviceIp: mergedDeviceInfo.deviceIp }),
        ...(mergedDeviceInfo.deviceName && { deviceName: mergedDeviceInfo.deviceName }),
        ...(mergedDeviceInfo.deviceModel && { deviceModel: mergedDeviceInfo.deviceModel }),
        ...(mergedDeviceInfo.ohosVersion && { ohosVersion: mergedDeviceInfo.ohosVersion }),
        ...(mergedDeviceInfo.internalVersion && { internalVersion: mergedDeviceInfo.internalVersion }),
        ...(mergedDeviceInfo.batteryLevel !== undefined && { batteryLevel: mergedDeviceInfo.batteryLevel }),
        ...(mergedDeviceInfo.status && { deviceStatus: mergedDeviceInfo.status }),
      };
      this.logger.log(`[syncTaskStatus] 更新forwarder设备信息`);
    }

    if (syncData.submittedAt) {
      updateData.submittedAt = syncData.submittedAt;
    }

    const dbStatus = updateData.status || existingTask.status;
    
    if (syncData.logLinks) updateData.tasklogLinks = syncData.logLinks;
    if (syncData.reportLinks) updateData.taskreportLinks = syncData.reportLinks;
    if (syncData.logLink) updateData.logLink = syncData.logLink;

    // ============================================================
    // supertestTaskId 更新规则（重要！后续修改请遵照此逻辑）
    // ============================================================
    // 当且仅当任务处于 "before running" 状态时，supertestTaskId 才可被修改。
    // 
    // "before running" 状态定义：任务已创建但尚未开始执行
    // - CREATED: 任务刚创建
    // - PENDING: 任务待执行
    // - QUEUED: 任务排队中
    // - SCHEDULED: 任务已调度
    // 
    // 为什么只在 before running 状态下允许更新？
    // 1. supertestTaskId 是任务下发到测试系统后返回的 ID
    // 2. 任务下发成功后，状态会从 PENDING 转换为 RUNNING
    // 3. 一旦任务开始执行（RUNNING）或已完成（COMPLETED/FAILED 等），
    //    supertestTaskId 不应再被修改，因为：
    //    - RUNNING: 任务正在执行，ID 已确定
    //    - TERMINATED: 任务被终止
    //    - COMPLETED/FAILED/CANCELLED/ERROR: 任务已结束
    // 
    // 如果需要在其他状态下更新 supertestTaskId，请先确认业务场景，
    // 并更新此注释说明原因。
    // ============================================================
    const beforeRunningStates = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED'];
    const terminalStates = ['COMPLETED', 'FAILED', 'CANCELLED', 'ERROR'];
    
    // Use existingTask.status (not the new status) for the supertestTaskId gate.
    // The callback carries both status=running and supertestTaskId in one request;
    // judging by the *new* status would always reject the update.
    if (beforeRunningStates.includes(existingTask.status)) {
      if (syncData.supertestTaskId) {
        updateData.supertestTaskId = syncData.supertestTaskId;
        this.logger.log(`[syncTaskStatus] 更新 supertestTaskId: ${syncData.supertestTaskId} (旧状态: ${existingTask.status}, 新状态: ${dbStatus})`);
      }
    } else if (syncData.supertestTaskId) {
      this.logger.warn(`[syncTaskStatus] 忽略 supertestTaskId 更新请求: 当前状态 ${existingTask.status} 不允许更新 (仅 CREATED/PENDING/QUEUED/SCHEDULED 状态可更新)`);
    }

    if (terminalStates.includes(dbStatus)) {
      this.logger.log(`[syncTaskStatus] 任务终态, 处理完成数据`);
      updateData.completedAt = syncData.completedAt ? new Date(syncData.completedAt) : new Date();

      if (syncData.result) updateData.testResults = syncData.result;
    }

    if (Object.keys(updateData).length === 0) {
      this.logger.log(`[syncTaskStatus] 没有需要更新的数据`);
      return existingTask;
    }

    this.logger.log(`[syncTaskStatus] 最终更新数据: ${JSON.stringify(updateData)}`);

    try {
      const result = await this.prisma.taskStatus.update({
        where: { id: taskIdNum },
        data: updateData,
      });
      this.logger.log(`[syncTaskStatus] 同步成功, taskId: ${taskIdNum}, 新状态: ${result.status}`);
      return result;
    } catch (error) {
      this.logger.error(`[syncTaskStatus] 同步失败, taskId: ${taskIdNum}, error: ${error.message}`);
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

      const runningTasks = tasks.filter(t => 
        t.status === 'RUNNING' || t.status === 'PENDING'
      );
      
      if (runningTasks.length > 0) {
        this.logger.log(`[getTasks] 发现 ${runningTasks.length} 个运行中任务, 开始从Master同步状态`);
        
        for (const task of runningTasks) {
          try {
            const masterData = await this.externalServiceClient.getTaskStatusFromMaster(Number(task.id));
            if (masterData) {
              await this.dataSyncService.syncTaskDataFromMaster(Number(task.id), masterData);
            }
          } catch (error) {
            this.logger.warn(`[getTasks] 同步任务 ${task.id} 状态失败: ${error.message}`);
          }
        }
        
        const updatedTasks = await this.prisma.taskStatus.findMany({
          skip,
          take,
          where,
          orderBy,
        });
        
        const transformedTasks = updatedTasks.map(task => ({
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
      }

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
    const kernelFuncTypes = [
      'KERNEL_FUNC_MEMORY',
      'KERNEL_FUNC_STORAGE',
      'KERNEL_FUNC_NETWORK',
      'KERNEL_FUNC_DRIVER',
      'KERNEL_FUNC_SCHEDULE',
      'KERNEL_FUNC_POWER',
      'KERNEL_FUNC_DFX',
      'KERNEL_FUNC_SECURITY',
      'KERNEL_FUNC_MICROKERNEL'
    ];
    if (kernelFuncTypes.includes(task.testType as string)) {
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
          
          if (deviceIps.length > 0 && deviceIps[0]) {
            logHost = deviceIps[0]!;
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

  private async createBaseTestResultForConsistency(taskId: number, existingTask: any, syncData: TaskSyncData): Promise<void> {
    this.logger.log(`[createBaseTestResultForConsistency] 为数据一致性压测任务创建BaseTestResult, taskId: ${taskId}`);

    try {
      const forwarder = existingTask.forwarder as any || {};
      const deviceSn = forwarder.deviceSn || (syncData.deviceInfo as any)?.deviceSn || 'UNKNOWN';
      const deviceModel = forwarder.deviceModel || (syncData.deviceInfo as any)?.deviceModel || 'UNKNOWN';
      const version = existingTask.flashVersion || 'UNKNOWN';

      let testCase = await this.prisma.testCase.findFirst({
        where: { testType: TestType.KERNEL_STABILITY_STORAGE },
      });

      if (!testCase) {
        testCase = await this.prisma.testCase.create({
          data: {
            name: '数据一致性压测',
            suiteName: '存储一致性压测',
            testType: TestType.KERNEL_STABILITY_STORAGE,
            auto: true,
          },
        });
        this.logger.log(`[createBaseTestResultForConsistency] 创建新测试用例: ${testCase.name}`);
      }

      const existingResult = await this.prisma.baseTestResult.findFirst({
        where: { task: BigInt(taskId) },
      });

      if (!existingResult) {
        const maxIdResult = await this.prisma.baseTestResult.aggregate({
          _max: { id: true },
        });
        const nextId = (maxIdResult._max.id || 0n) + 1n;

        await this.prisma.baseTestResult.create({
          data: {
            id: nextId,
            task: BigInt(taskId),
            version,
            deviceType: deviceModel,
            sn: deviceSn,
            testcaseId: testCase.id,
            testsuite: testCase.suiteName,
            testcase: testCase.name,
            startTime: new Date(),
            testTime: 0,
            poweroffTimes: 0,
            module: ModuleType.FUNCTION,
          },
        });
        this.logger.log(`[createBaseTestResultForConsistency] 创建BaseTestResult成功, taskId: ${taskId}`);
      } else {
        this.logger.log(`[createBaseTestResultForConsistency] BaseTestResult已存在, 跳过创建`);
      }
    } catch (error) {
      this.logger.error(`[createBaseTestResultForConsistency] 创建BaseTestResult失败: ${error.message}`, error.stack);
    }
  }
}
