import { Injectable } from '@nestjs/common';
import { ForwarderService } from './forwarder.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';

@Injectable()
export class CustomTaskSenderService {
  constructor(
    private readonly forwarderService: ForwarderService,
    private readonly taskStatusService: TaskStatusService,
    private readonly deviceStatusService: DeviceStatusService,
  ) {}

  // 提交自定义任务
  async submitCustomTask(taskData: any): Promise<any> {
    // 选择合适的转发器
    const forwarder = await this.forwarderService.selectForwarder(taskData);
    if (!forwarder) {
      return { success: false, message: 'No available forwarder found' };
    }

    // 生成任务ID
    const taskId = `task_${Date.now()}`;

    // 标记设备忙碌
    await this.deviceStatusService.markDeviceBusy(
      taskData.deviceIp,
      taskData.deviceSn,
      taskId,
    );

    // 构建任务
    const task = {
      taskId,
      deviceId: taskData.deviceId,
      deviceSn: taskData.deviceSn,
      deviceIp: taskData.deviceIp,
      testCases: taskData.testCases,
      testType: taskData.testType,
      isRemote: taskData.isRemote,
      flashOptions: taskData.flashOptions,
      runDuration: taskData.runDuration,
    };

    // 保存任务状态
    await this.taskStatusService.create({
      taskId,
      status: 'PENDING',
      testCases: taskData.testCases,
      testType: taskData.testType,
      deviceId: taskData.deviceId,
      deviceSn: taskData.deviceSn,
      deviceIp: taskData.deviceIp,
      isLocal: !taskData.isRemote,
      submittedAt: new Date(),
    });

    // 提交任务到转发器
    const result = await this.forwarderService.submitTask(
      forwarder.forwarder_id,
      task,
    );

    if (result.success) {
      // 更新任务状态为运行中
      await this.taskStatusService.update(taskId, {
        status: 'RUNNING',
        forwarder: forwarder.forwarder_id,
      });
    }

    return {
      success: result.success,
      message: result.message,
      taskId,
    };
  }

  // 轮询任务结果
  async pollTaskResult(
    taskId: string,
    timeout: number = 3600000,
  ): Promise<any> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const taskStatus = await this.taskStatusService.findOne(taskId);
      if (!taskStatus) {
        return { success: false, message: 'Task not found' };
      }

      if (
        ['COMPLETED', 'FAILED', 'CANCELLED', 'ERROR'].includes(
          taskStatus.status,
        )
      ) {
        return {
          success: true,
          status: taskStatus.status,
          result: taskStatus.result,
          logLink: taskStatus.logLink,
        };
      }

      // 等待1秒后再次轮询
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return { success: false, message: 'Task timeout' };
  }

  // 保存任务结果
  async saveTaskResult(taskId: string, result: any): Promise<any> {
    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: result.status,
      result: result.result,
      logLink: result.logLink,
      completedAt: new Date(),
    });

    // 标记设备空闲
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (taskStatus && taskStatus.deviceIp && taskStatus.deviceSn) {
      await this.deviceStatusService.markDeviceFree(
        taskStatus.deviceIp,
        taskStatus.deviceSn,
      );
    }

    return { success: true, message: 'Task result saved' };
  }

  // 构建不同测试类型的命令
  buildCommand(testType: string, testCase: string): string {
    // 根据测试类型构建不同的命令
    switch (testType) {
      case 'CIDE':
        return `cide run ${testCase}`;
      case 'HULK':
        return `hulk --test ${testCase}`;
      case 'LONG_RUN':
        return `longrun --case ${testCase}`;
      case 'MICRO_PERF':
        return `microperf ${testCase}`;
      case 'SYSTEM_FUNC':
        return `system-func --test ${testCase}`;
      case 'SYSTEM_STABILITY':
        return `system-stability ${testCase}`;
      case 'SYSTEM_PERF':
        return `system-perf --test ${testCase}`;
      case 'COMPATIBILITY':
        return `compatibility --test ${testCase}`;
      case 'FUZZING':
        return `fuzzing --test ${testCase}`;
      case 'MODULE':
        return `module-test ${testCase}`;
      case 'CONSIST':
        return `consist --test ${testCase}`;
      default:
        return `test ${testCase}`;
    }
  }

  // 停止压测任务
  async stopStressTask(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 这里可以添加停止任务的逻辑
    // 例如：向转发器发送停止命令

    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: 'CANCELLED',
      completedAt: new Date(),
    });

    // 标记设备空闲
    if (taskStatus.deviceIp && taskStatus.deviceSn) {
      await this.deviceStatusService.markDeviceFree(
        taskStatus.deviceIp,
        taskStatus.deviceSn,
      );
    }

    return { success: true, message: 'Task stopped' };
  }

  // 获取压测日志
  async getStressLog(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 这里可以添加获取日志的逻辑
    // 例如：从转发器获取日志

    return {
      success: true,
      logLink: taskStatus.logLink || 'No log link available',
    };
  }

  // 获取压测状态
  async getStressStatus(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    return {
      success: true,
      taskId: taskStatus.taskId,
      status: taskStatus.status,
      progress: taskStatus.progress,
      currentTest: taskStatus.currentTest,
      message: taskStatus.message,
    };
  }
}
