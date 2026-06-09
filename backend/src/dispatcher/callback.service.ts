import { Injectable, Logger } from '@nestjs/common';
import { TaskStatusService, TaskSyncData } from './task-status.service';
import { DeviceSyncService } from './device-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { StatisticsService } from './statistics.service';

export interface TestServiceItem {
  name: string;
  status: string;
  duration?: number;
  error?: string;
  progress?: number;
}

export interface TaskCallbackRequest {
  taskId: string | number;
  status: string;
  progress?: number;
  message?: string;
  currentTest?: any;
  
  deviceInfo?: {
    deviceId?: string;
    deviceSn: string;
    deviceModel?: string;
    status?: string;
    batteryLevel?: number;
    ohosVersion?: string;
    internalVersion?: string;
    executor?: string;
  };
  
  testServices?: Record<string, any>;
  
  creatorId?: string;
  creatorName?: string;
  
  logLinks?: Record<string, string>;
  reportLinks?: Record<string, string>;
  
  result?: {
    passed: number;
    failed: number;
    skipped?: number;
    total: number;
    duration?: number;
    testCaseResults?: any[];
    [key: string]: any;
  };
  
  performanceResults?: any[];
  
  supertestTaskId?: string;
  completedAt?: string;
  logLink?: string;
}

export interface DeviceCallbackRequest {
  deviceSn: string;
  deviceModel?: string;
  status?: string;
  taskId?: string;
  batteryLevel?: number;
  ohosVersion?: string;
  internalVersion?: string;
  executor?: string;
  message?: string;
}

export interface ProgressCallbackRequest {
  taskId: string | number;
  progress: number;
  currentTest?: {
    suite: string;
    case: string;
    status: string;
  };
  message?: string;
  testServices?: Record<string, any>;
}

@Injectable()
export class CallbackService {
  private readonly logger = new Logger(CallbackService.name);
  
  constructor(
    private readonly taskStatusService: TaskStatusService,
    private readonly deviceSyncService: DeviceSyncService,
    private readonly prisma: PrismaService,
    private readonly statisticsService: StatisticsService,
  ) {}

  async handleTaskCallback(taskId: string | number, data: TaskCallbackRequest) {
    this.logger.log(`[handleTaskCallback] 收到任务回调, taskId: ${taskId}`);
    this.logger.log(`[handleTaskCallback] status: ${data.status}, progress: ${data.progress}`);
    
    let task;
    if (typeof taskId === 'string') {
      task = await this.taskStatusService.findByTaskId(taskId);
    } else {
      task = await this.taskStatusService.findOne(taskId);
    }
    
    if (!task) {
      this.logger.warn(`[handleTaskCallback] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    this.logger.log(`[handleTaskCallback] 当前任务状态: ${task.status}, 新状态: ${data.status}`);

    const syncData: TaskSyncData = {
      status: data.status,
      progress: data.progress,
      message: data.message,
      currentTest: data.currentTest,
      testServices: data.testServices,
      creatorId: data.creatorId,
      creatorName: data.creatorName,
      result: data.result,
      deviceInfo: data.deviceInfo,
      logLinks: data.logLinks,
      reportLinks: data.reportLinks,
      logLink: data.logLink,
      supertestTaskId: data.supertestTaskId,
      completedAt: data.completedAt,
    };

    await this.taskStatusService.syncTaskStatus(task.id, syncData);
    
    let deviceUpdated = false;
    if (data.deviceInfo) {
      deviceUpdated = await this.deviceSyncService.syncDeviceFromCallback(data.deviceInfo);
    }

    // 处理任务完成时更新 BaseTestResult 的状态
    const status = data.status?.toUpperCase();
    if (status === 'COMPLETED' || status === 'FAILED') {
      await this.updateBaseTestResultsOnTaskComplete(task.id, data);
      
      // 任务完成时更新 worker 节点状态（减少任务数、更新心跳和评分）
      await this.updateWorkerNodeOnTaskComplete(task.id);
      
      // 任务完成后自动更新统计信息（错误次数等）
      try {
        this.logger.log(`[handleTaskCallback] 任务完成，开始更新统计信息, taskId: ${task.id}`);
        
        // 先清除缓存，确保重新计算统计信息
        this.logger.log(`[handleTaskCallback] 清除缓存, taskId: ${task.id}`);
        await this.statisticsService.clearStatisticsCache(task.id);
        this.logger.log(`[handleTaskCallback] 缓存已清除，获取统计信息, taskId: ${task.id}`);
        
        // 获取并更新统计信息（统计服务内部有重试机制处理日志文件延迟）
        const statistics = await this.statisticsService.getConsistStatistics(task.id);
        this.logger.log(`[handleTaskCallback] 统计信息获取完成, taskId: ${task.id}, statistics: ${JSON.stringify(statistics)}`);
      } catch (error) {
        this.logger.warn(`[handleTaskCallback] 更新统计信息失败: ${error.message}, stack: ${error.stack}`);
      }
    }
    
    this.logger.log(`[handleTaskCallback] 任务回调处理完成, taskId: ${taskId}`);
    return {
      success: true,
      message: '回调处理成功',
      data: {
        taskId: task.id,
        status: data.status,
        deviceUpdated,
      },
    };
  }

  private async updateBaseTestResultsOnTaskComplete(taskId: number, data: TaskCallbackRequest) {
    this.logger.log(`[updateBaseTestResultsOnTaskComplete] 更新任务 ${taskId} 的 BaseTestResult 状态`);
    
    try {
      // 查询该任务的所有 BaseTestResult 记录
      const baseTestResults = await this.prisma.baseTestResult.findMany({
        where: { task: BigInt(taskId) },
        orderBy: { id: 'asc' },
      });

      if (baseTestResults.length === 0) {
        this.logger.warn(`[updateBaseTestResultsOnTaskComplete] 任务 ${taskId} 没有 BaseTestResult 记录`);
        return;
      }

      const testType = data.result?.testType || 'COMPAT_TEST';
      
      // 对于一致性压测（KERNEL_STABILITY）的特殊处理
      if (testType.startsWith('KERNEL_STABILITY')) {
        this.logger.log(`[updateBaseTestResultsOnTaskComplete] 处理一致性压测任务 ${taskId}`);
        
        const hasErrors = data.result?.failed && data.result.failed > 0;
        
        if (!hasErrors) {
          // 没有发现问题，标记所有记录为 PASS
          this.logger.log(`[updateBaseTestResultsOnTaskComplete] 一致性压测通过，更新所有 BaseTestResult 为 PASS`);
          for (const result of baseTestResults) {
            await this.prisma.baseTestResult.update({
              where: { id: result.id },
              data: {
                result: 'PASS',
                conclusion: '一致性压测通过，未发现问题',
              },
            });
          }
        } else {
          // 有问题，第一个问题更新第一条记录，后续问题新增记录
          this.logger.log(`[updateBaseTestResultsOnTaskComplete] 一致性压测发现问题，更新第一条记录为 FAIL`);
          
          // 更新第一条记录
          if (baseTestResults[0]) {
            await this.prisma.baseTestResult.update({
              where: { id: baseTestResults[0].id },
              data: {
                result: 'FAIL',
                conclusion: data.message || '一致性压测失败',
                issueType: data.result?.issueType || 'OTHER',
              },
            });
          }
          
          // 如果有更多问题，新增记录
          const additionalErrors = data.result?.additionalErrors || [];
          for (let i = 0; i < additionalErrors.length; i++) {
            const error = additionalErrors[i];
            await this.prisma.baseTestResult.create({
              data: {
                id: BigInt(Date.now() * 1000 + i + 1),
                task: BigInt(taskId),
                version: data.deviceInfo?.ohosVersion || 'unknown',
                deviceType: data.deviceInfo?.deviceModel || 'unknown',
                sn: data.deviceInfo?.deviceSn || 'UNKNOWN',
                testcaseId: BigInt(0),
                testsuite: 'KERNEL_STABILITY',
                testcase: `Error_${i + 2}`,
                log: null,
                startTime: new Date(),
                testTime: 0,
                poweroffTimes: 0,
                result: 'FAIL',
                conclusion: error.message || '一致性压测发现问题',
                issueType: error.issueType || 'OTHER',
                dts: error.dts || null,
                module: testType,
              },
            });
          }
        }
      } else {
        // 非一致性压测，根据测试结果更新状态
        const passedCount = data.result?.passed || 0;
        const failedCount = data.result?.failed || 0;
        
        this.logger.log(`[updateBaseTestResultsOnTaskComplete] 更新 ${baseTestResults.length} 条 BaseTestResult 记录, passed: ${passedCount}, failed: ${failedCount}`);
        
        // 按顺序更新记录状态
        for (let i = 0; i < baseTestResults.length; i++) {
          const isPassed = i < passedCount;
          await this.prisma.baseTestResult.update({
            where: { id: baseTestResults[i].id },
            data: {
              result: isPassed ? 'PASS' : 'FAIL',
              conclusion: isPassed ? '测试通过' : data.message || '测试失败',
            },
          });
        }
      }
    } catch (error) {
      this.logger.error(`[updateBaseTestResultsOnTaskComplete] 更新 BaseTestResult 失败: ${error.message}`);
    }
  }

  async handleDeviceCallback(data: DeviceCallbackRequest) {
    this.logger.log(`[handleDeviceCallback] 收到设备回调, deviceSn: ${data.deviceSn}`);
    this.logger.log(`[handleDeviceCallback] status: ${data.status}, taskId: ${data.taskId}`);
    
    const deviceInfo = {
      deviceSn: data.deviceSn,
      deviceModel: data.deviceModel,
      status: data.status,
      batteryLevel: data.batteryLevel,
      ohosVersion: data.ohosVersion,
      internalVersion: data.internalVersion,
      executor: data.executor,
    };
    
    const updated = await this.deviceSyncService.syncDeviceFromCallback(deviceInfo);
    
    this.logger.log(`[handleDeviceCallback] 设备回调处理完成, deviceSn: ${data.deviceSn}`);
    return {
      success: true,
      message: '设备状态更新成功',
      data: {
        deviceSn: data.deviceSn,
        status: data.status,
        taskId: data.taskId,
      },
    };
  }

  async handleProgressCallback(data: ProgressCallbackRequest) {
    this.logger.log(`[handleProgressCallback] 收到进度回调, taskId: ${data.taskId}`);
    this.logger.log(`[handleProgressCallback] progress: ${data.progress}`);
    
    const task = await this.taskStatusService.findByTaskId(String(data.taskId));
    if (!task) {
      this.logger.warn(`[handleProgressCallback] 任务不存在, taskId: ${data.taskId}`);
      return { success: false, message: 'Task not found' };
    }

    const syncData: TaskSyncData = {
      progress: data.progress,
      message: data.message,
      currentTest: data.currentTest,
      testServices: data.testServices,
    };

    await this.taskStatusService.syncTaskStatus(task.id, syncData);
    
    this.logger.log(`[handleProgressCallback] 进度回调处理完成, taskId: ${data.taskId}`);
    return { success: true, message: '进度更新成功' };
  }

  handleForwarderCallback(forwarderId: string, data: any) {
    this.logger.log(`[handleForwarderCallback] 收到转发器回调, forwarderId: ${forwarderId}`);
    return {
      success: true,
      message: 'Forwarder callback handled successfully',
    };
  }

  /**
   * 任务完成时更新 worker 节点状态
   * @param taskId 任务ID
   */
  private async updateWorkerNodeOnTaskComplete(taskId: number) {
    this.logger.log(`[updateWorkerNodeOnTaskComplete] 任务完成，更新 worker 节点状态, taskId: ${taskId}`);
    
    try {
      // 获取任务信息，找到对应的 worker_ip 和设备ID
      const task = await this.taskStatusService.findOne(taskId);
      if (!task) {
        this.logger.warn(`[updateWorkerNodeOnTaskComplete] 任务不存在, taskId: ${taskId}`);
        return;
      }
      
      // 从 forwarder 中获取 workerIp 和 nodeCountDecreased 标记
      const forwarder = task.forwarder as Record<string, any> || {};
      
      // 检查是否已标记节点计数已减少，避免重复减少
      if (forwarder.nodeCountDecreased) {
        this.logger.log(`[updateWorkerNodeOnTaskComplete] 节点计数已减少过，跳过, taskId: ${taskId}`);
        return;
      }
      
      // 优先从 forwarder 中获取 workerIp，其次从 task 属性获取 deviceIp
      const workerIp = forwarder.workerIp || forwarder.worker_ip || task.deviceIp;
      
      // 更新设备状态为NORMAL（释放设备）
      await this.releaseDeviceOnTaskComplete(taskId);
      
      if (!workerIp) {
        this.logger.warn(`[updateWorkerNodeOnTaskComplete] 任务没有关联的 worker_ip, taskId: ${taskId}`);
        return;
      }
      
      // 根据 worker_ip 查找节点
      const workerNode = await this.prisma.node.findFirst({
        where: { ipAddress: workerIp },
        select: { id: true, currentDeviceCount: true, maxConcurrentDevices: true }
      });
      
      if (!workerNode) {
        this.logger.warn(`[updateWorkerNodeOnTaskComplete] 未找到IP为 ${workerIp} 的节点`);
        return;
      }
      
      // 减少任务数（最小为0）
      const newDeviceCount = Math.max(0, (workerNode.currentDeviceCount || 1) - 1);
      
      await this.prisma.node.update({
        where: { id: workerNode.id },
        data: {
          currentDeviceCount: newDeviceCount,
          lastHeartbeat: new Date(), // 更新心跳时间
        },
      });
      
      // 标记节点计数已减少，防止重复减少（存储在 forwarder 字段中）
      await this.taskStatusService.update(taskId, {
        forwarder: { ...forwarder, nodeCountDecreased: true },
      });
      
      this.logger.log(`[updateWorkerNodeOnTaskComplete] worker节点状态更新成功: currentDeviceCount=${newDeviceCount}`);
      
      // 重新计算负载评分
      const maxDevices = workerNode.maxConcurrentDevices || 4;
      const loadScore = Math.round(100 - (newDeviceCount / maxDevices) * 50);
      
      await this.prisma.node.update({
        where: { id: workerNode.id },
        data: { loadScore },
      });
      
      this.logger.log(`[updateWorkerNodeOnTaskComplete] worker节点负载评分更新成功: loadScore=${loadScore}`);
      
    } catch (error) {
      this.logger.error(`[updateWorkerNodeOnTaskComplete] 更新 worker 节点状态失败: ${error.message}`);
    }
  }

  /**
   * 任务完成时释放设备（更新设备状态为NORMAL）
   * @param taskId 任务ID
   */
  private async releaseDeviceOnTaskComplete(taskId: number) {
    this.logger.log(`[releaseDeviceOnTaskComplete] 任务完成，释放设备, taskId: ${taskId}`);
    
    try {
      // 获取任务关联的设备ID列表
      const deviceIds = await this.prisma.taskStatus.findUnique({
        where: { id: taskId },
        select: { deviceIdArray: true },
      });
      
      if (deviceIds?.deviceIdArray && deviceIds.deviceIdArray.length > 0) {
        for (const deviceId of deviceIds.deviceIdArray) {
          await this.prisma.device.update({
            where: { id: deviceId },
            data: { status: 'NORMAL' },
          });
          this.logger.log(`[releaseDeviceOnTaskComplete] 设备状态已更新为NORMAL: deviceId=${deviceId}`);
        }
      }
    } catch (error) {
      this.logger.error(`[releaseDeviceOnTaskComplete] 释放设备失败: ${error.message}`);
    }
  }
}
