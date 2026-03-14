import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { DeviceInfo, ForwarderInfo } from './interface/dispatcher.interface';

@Injectable()
export class ForwarderService {
  constructor(private readonly redisService: RedisService) {}

  // 生成Redis key
  private getForwarderKey(forwarderId: string): string {
    return `dispatcher:forwarder:${forwarderId}`;
  }

  private getOnlineForwardersKey(): string {
    return 'dispatcher:forwarder:online';
  }

  private getForwarderDevicesKey(forwarderId: string): string {
    return `dispatcher:forwarder:${forwarderId}:devices`;
  }

  // 注册转发器
  async registerForwarder(forwarder: any) {
    const forwarderId =
      forwarder.forwarder_id || forwarder.id || `forwarder_${Date.now()}`;
    const now = new Date().toISOString();
    const redisClient = this.redisService.getClient();

    const forwarderData = {
      forwarder_id: forwarderId,
      name: forwarder.name,
      host: forwarder.host,
      port: forwarder.port,
      supertest_port: forwarder.supertest_port || forwarder.supertestPort,
      callback_url: forwarder.callback_url || forwarder.callbackUrl,
      status: 'online',
      registered_at: now,
      last_heartbeat: now,
    };

    // 存储转发器信息
    await redisClient.set(
      this.getForwarderKey(forwarderId),
      JSON.stringify(forwarderData),
      'EX',
      3600, // 1小时过期
    );

    // 添加到在线集合
    await redisClient.sadd(this.getOnlineForwardersKey(), forwarderId);

    // 处理设备列表
    if (forwarder.devices && forwarder.devices.length > 0) {
      for (const device of forwarder.devices) {
        await redisClient.sadd(
          this.getForwarderDevicesKey(forwarderId),
          JSON.stringify(device),
        );
      }
    }

    return forwarderData;
  }

  // 更新转发器心跳
  async updateHeartbeat(forwarderId: string) {
    const forwarderKey = this.getForwarderKey(forwarderId);
    const redisClient = this.redisService.getClient();
    const forwarderData = await redisClient.get(forwarderKey);

    if (!forwarderData) {
      return null;
    }

    const forwarder = JSON.parse(forwarderData);
    forwarder.last_heartbeat = new Date().toISOString();
    forwarder.status = 'online';

    // 更新转发器信息
    await redisClient.set(
      forwarderKey,
      JSON.stringify(forwarder),
      'EX',
      3600, // 1小时过期
    );

    // 确保在在线集合中
    await redisClient.sadd(this.getOnlineForwardersKey(), forwarderId);

    return forwarder;
  }

  // 注销转发器
  async unregisterForwarder(forwarderId: string) {
    const forwarderKey = this.getForwarderKey(forwarderId);
    const redisClient = this.redisService.getClient();
    const forwarderData = await redisClient.get(forwarderKey);

    if (!forwarderData) {
      return null;
    }

    // 从在线集合中移除
    await redisClient.srem(this.getOnlineForwardersKey(), forwarderId);

    // 删除设备列表
    await redisClient.del(this.getForwarderDevicesKey(forwarderId));

    // 删除转发器信息
    await redisClient.del(forwarderKey);

    return JSON.parse(forwarderData);
  }

  // 获取所有转发器
  async getForwarders() {
    const redisClient = this.redisService.getClient();
    const onlineForwarderIds = await redisClient.smembers(
      this.getOnlineForwardersKey(),
    );
    const forwarders: any[] = [];

    for (const id of onlineForwarderIds) {
      const forwarderData = await redisClient.get(this.getForwarderKey(id));
      if (forwarderData) {
        const forwarder = JSON.parse(forwarderData);
        // 获取设备列表
        const devices = await this.getForwarderDevices(id);
        forwarder.devices = devices;
        forwarders.push(forwarder);
      }
    }

    return forwarders;
  }

  // 根据ID获取转发器
  async getForwarderById(forwarderId: string) {
    const redisClient = this.redisService.getClient();
    const forwarderData = await redisClient.get(
      this.getForwarderKey(forwarderId),
    );
    if (!forwarderData) {
      return null;
    }

    const forwarder = JSON.parse(forwarderData);
    // 获取设备列表
    const devices = await this.getForwarderDevices(forwarderId);
    forwarder.devices = devices;

    return forwarder;
  }

  // 获取转发器的设备列表
  async getForwarderDevices(forwarderId: string) {
    const redisClient = this.redisService.getClient();
    const devicesData = await redisClient.smembers(
      this.getForwarderDevicesKey(forwarderId),
    );
    return devicesData.map((device) => JSON.parse(device));
  }

  // 清理过期的转发器
  async cleanupExpiredForwarders() {
    const redisClient = this.redisService.getClient();
    const onlineForwarderIds = await redisClient.smembers(
      this.getOnlineForwardersKey(),
    );

    for (const id of onlineForwarderIds) {
      const forwarderData = await redisClient.get(this.getForwarderKey(id));
      if (!forwarderData) {
        // 转发器信息已过期，从在线集合中移除
        await redisClient.srem(this.getOnlineForwardersKey(), id);
        await redisClient.del(this.getForwarderDevicesKey(id));
      }
    }
  }

  // 注册转发器（符合新接口要求）
  async register(forwarder: any) {
    return this.registerForwarder(forwarder);
  }

  // 心跳更新（符合新接口要求）
  async heartbeat(forwarderId: string) {
    return this.updateHeartbeat(forwarderId);
  }

  // 刷新设备列表
  async refreshDevices(forwarderId: string, devices: DeviceInfo[]) {
    const redisClient = this.redisService.getClient();
    // 先清空现有设备列表
    await redisClient.del(this.getForwarderDevicesKey(forwarderId));

    // 添加新设备列表
    for (const device of devices) {
      await redisClient.sadd(
        this.getForwarderDevicesKey(forwarderId),
        JSON.stringify(device),
      );
    }

    return devices;
  }

  // 注销转发器（符合新接口要求）
  async unregister(forwarderId: string) {
    return this.unregisterForwarder(forwarderId);
  }

  // 获取在线转发器（符合新接口要求）
  async getOnlineForwarders() {
    return this.getForwarders();
  }

  // 获取单个转发器（符合新接口要求）
  async getForwarder(forwarderId: string) {
    return this.getForwarderById(forwarderId);
  }

  // 选择转发器
  async selectForwarder(criteria: any): Promise<ForwarderInfo | null> {
    const forwarders = await this.getForwarders();

    // 简单的选择逻辑：选择第一个在线且有空闲设备的转发器
    for (const forwarder of forwarders) {
      if (
        forwarder.status === 'online' &&
        forwarder.devices &&
        forwarder.devices.length > 0
      ) {
        // 检查是否有空闲设备
        const hasFreeDevice = forwarder.devices.some(
          (device: DeviceInfo) =>
            device.status === 'online' || device.status === 'free',
        );
        if (hasFreeDevice) {
          return forwarder;
        }
      }
    }

    return null;
  }

  // 提交任务
  async submitTask(forwarderId: string, task: any) {
    // 这里可以添加任务提交逻辑
    // 例如：向转发器发送任务请求
    return {
      success: true,
      message: `Task submitted to forwarder ${forwarderId}`,
      taskId: task.taskId,
    };
  }

  // 获取设备统计信息
  async getDeviceStats(): Promise<any> {
    const forwarders = await this.getForwarders();
    let totalDevices = 0;
    let onlineDevices = 0;
    let busyDevices = 0;
    let freeDevices = 0;

    for (const forwarder of forwarders) {
      if (forwarder.devices) {
        totalDevices += forwarder.devices.length;
        for (const device of forwarder.devices) {
          switch (device.status) {
            case 'online':
              onlineDevices++;
              break;
            case 'busy':
              busyDevices++;
              break;
            case 'free':
              freeDevices++;
              break;
          }
        }
      }
    }

    return {
      total: totalDevices,
      online: onlineDevices,
      busy: busyDevices,
      free: freeDevices,
      forwarders: forwarders.length,
    };
  }
}
