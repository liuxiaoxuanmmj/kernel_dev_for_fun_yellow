import { Injectable, Logger } from '@nestjs/common';
import { TaskStatusService, TaskSyncData } from './task-status.service';
import { DeviceSyncService } from './device-sync.service';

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
}
