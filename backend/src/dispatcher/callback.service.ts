import { Injectable } from '@nestjs/common';
import { TaskStatusService } from './task-status.service';

@Injectable()
export class CallbackService {
  constructor(private readonly taskService: TaskStatusService) {}

  // 处理任务状态回调
  async handleTaskCallback(taskId: number, data: any) {
    // 更新任务状态
    const task = await this.taskService.findOne(taskId);
    if (!task) {
      return { success: false, message: 'Task not found' };
    }

    // 构建更新数据
    const updateData: any = {
      status: data.status,
      progress: data.progress,
      message: data.message,
      currentTest: data.currentTest,
    };

    // 如果任务完成，更新结果和完成时间
    if (
      data.status === 'COMPLETED' ||
      data.status === 'FAILED' ||
      data.status === 'CANCELLED'
    ) {
      updateData.result = data.result;
      updateData.completedAt = new Date().toISOString();
      if (data.logLink) {
        updateData.logLink = data.logLink;
      }
    }

    // 更新任务
    await this.taskService.update(taskId, updateData);
    return { success: true, message: 'Callback handled successfully' };
  }

  // 处理设备状态回调
  handleDeviceCallback(deviceId: string, data: any) {
    // 这里可以添加设备状态更新逻辑
    // 例如：更新设备状态、心跳时间等
    return { success: true, message: 'Device callback handled successfully' };
  }

  // 处理转发器心跳回调
  handleForwarderCallback(forwarderId: string, data: any) {
    // 这里可以添加转发器心跳更新逻辑
    return {
      success: true,
      message: 'Forwarder callback handled successfully',
    };
  }
}
