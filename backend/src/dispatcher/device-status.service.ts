import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class DeviceStatusService {
  constructor(private readonly redisService: RedisService) {}

  // 生成设备忙碌状态的Redis key
  private getDeviceBusyKey(ip: string, sn: string): string {
    return `device:busy:${ip}:${sn}`;
  }

  // 标记设备忙碌
  async markDeviceBusy(
    ip: string,
    sn: string,
    taskId: string,
    expiration: number = 86400,
  ): Promise<boolean> {
    try {
      const key = this.getDeviceBusyKey(ip, sn);
      // 设置设备忙碌状态，存储taskId，默认24小时过期
      await this.redisService.getClient().set(key, taskId, 'EX', expiration);
      return true;
    } catch (error) {
      console.error('Error marking device as busy:', error);
      return false;
    }
  }

  // 标记设备空闲
  async markDeviceFree(ip: string, sn: string): Promise<boolean> {
    try {
      const key = this.getDeviceBusyKey(ip, sn);
      // 删除设备忙碌状态
      await this.redisService.getClient().del(key);
      return true;
    } catch (error) {
      console.error('Error marking device as free:', error);
      return false;
    }
  }

  // 获取设备状态
  async getDeviceStatus(
    ip: string,
    sn: string,
  ): Promise<{ status: 'busy' | 'free'; taskId?: string }> {
    try {
      const key = this.getDeviceBusyKey(ip, sn);
      // 检查设备是否忙碌
      const taskId = await this.redisService.getClient().get(key);
      if (taskId) {
        return { status: 'busy', taskId };
      }
      return { status: 'free' };
    } catch (error) {
      console.error('Error getting device status:', error);
      return { status: 'free' }; // 出错时默认返回空闲状态
    }
  }

  // 批量获取设备状态
  async getDevicesStatus(
    devices: Array<{ ip: string; sn: string }>,
  ): Promise<
    Array<{ ip: string; sn: string; status: 'busy' | 'free'; taskId?: string }>
  > {
    const statusPromises = devices.map(async (device) => {
      const { status, taskId } = await this.getDeviceStatus(
        device.ip,
        device.sn,
      );
      return {
        ip: device.ip,
        sn: device.sn,
        status,
        taskId,
      };
    });

    return Promise.all(statusPromises);
  }
}
