import { Injectable, Logger } from '@nestjs/common';
import { TaskStatusService } from './task-status.service';

@Injectable()
export class CallbackService {
  private readonly logger = new Logger(CallbackService.name);
  constructor(private readonly taskService: TaskStatusService) {}

  async handleTaskCallback(taskId: string | number, data: any) {
    this.logger.log(`[handleTaskCallback] 收到任务回调, taskId: ${taskId}, data: ${JSON.stringify(data)}`);
    
    let task;
    if (typeof taskId === 'string') {
      task = await this.taskService.findByTaskId(taskId);
    } else {
      task = await this.taskService.findOne(taskId);
    }
    
    if (!task) {
      this.logger.warn(`[handleTaskCallback] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    this.logger.log(`[handleTaskCallback] 当前任务状态: ${task.status}, 新状态: ${data.status}`);

    const updateData: any = {
      status: data.status,
      progress: data.progress,
      message: data.message,
      currentTest: data.currentTest,
    };

    if (
      data.status === 'COMPLETED' ||
      data.status === 'FAILED' ||
      data.status === 'CANCELLED'
    ) {
      this.logger.log(`[handleTaskCallback] 任务结束, status: ${data.status}, 更新结果和完成时间`);
      updateData.result = data.result;
      updateData.completedAt = new Date().toISOString();
      if (data.logLink) {
        updateData.logLink = data.logLink;
        this.logger.log(`[handleTaskCallback] 日志链接: ${data.logLink}`);
      }
    }

    this.logger.log(`[handleTaskCallback] 更新任务数据: ${JSON.stringify(updateData)}`);
    
    await this.taskService.update(task.id, updateData);
    
    this.logger.log(`[handleTaskCallback] 任务回调处理完成, taskId: ${taskId}`);
    return { success: true, message: 'Callback handled successfully' };
  }

  handleDeviceCallback(deviceId: string, data: any) {
    this.logger.log(`[handleDeviceCallback] 收到设备回调, deviceId: ${deviceId}, data: ${JSON.stringify(data)}`);
    return { success: true, message: 'Device callback handled successfully' };
  }

  handleForwarderCallback(forwarderId: string, data: any) {
    this.logger.log(`[handleForwarderCallback] 收到转发器回调, forwarderId: ${forwarderId}, data: ${JSON.stringify(data)}`);
    return {
      success: true,
      message: 'Forwarder callback handled successfully',
    };
  }
}
