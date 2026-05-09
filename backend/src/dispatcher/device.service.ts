import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { DeviceInfo } from './interface/dispatcher.interface';

@Injectable()
export class DeviceService {
  private readonly logger = new Logger(DeviceService.name);
  constructor(private readonly redisService: RedisService) {}

  // 生成Redis key
  private getDeviceKey(deviceId: string): string {
    return `dispatcher:device:${deviceId}`;
  }

  private getAllDevicesKey(): string {
    return 'dispatcher:devices:all';
  }

  private getLocalDevicesKey(): string {
    return 'dispatcher:devices:local';
  }

  private getRemoteDevicesKey(): string {
    return 'dispatcher:devices:remote';
  }

  private getDeviceByStatusKey(status: string): string {
    return `dispatcher:devices:status:${status}`;
  }

  // 注册设备
  async registerDevice(device: any): Promise<DeviceInfo> {
    const deviceId = device.device_id || device.id || `device_${Date.now()}`;
    const now = new Date().toISOString();

    const deviceData: DeviceInfo = {
      device_id: deviceId,
      device_name: device.device_name || device.name,
      device_model: device.device_model || device.model,
      device_sn: device.device_sn || device.sn,
      ip_address: device.ip_address || device.ip,
      status: device.status || 'online',
    };

    // 存储设备信息
    await this.redisService.getClient().set(
      this.getDeviceKey(deviceId),
      JSON.stringify(deviceData),
      'EX',
      3600, // 1小时过期
    );

    // 添加到所有设备集合
    await this.redisService.getClient().sadd(this.getAllDevicesKey(), deviceId);

    // 添加到状态集合
    await this.redisService
      .getClient()
      .sadd(this.getDeviceByStatusKey(deviceData.status), deviceId);

    // 添加到本地或远程设备集合
    if (device.isLocal) {
      await this.redisService
        .getClient()
        .sadd(this.getLocalDevicesKey(), deviceId);
    } else {
      await this.redisService
        .getClient()
        .sadd(this.getRemoteDevicesKey(), deviceId);
    }

    return deviceData;
  }

  // 更新设备心跳
  async updateHeartbeat(deviceId: string): Promise<DeviceInfo | null> {
    const deviceKey = this.getDeviceKey(deviceId);
    const deviceData = await this.redisService.getClient().get(deviceKey);

    if (!deviceData) {
      return null;
    }

    const device = JSON.parse(deviceData);
    device.status = 'online';

    // 更新设备信息
    await this.redisService.getClient().set(
      deviceKey,
      JSON.stringify(device),
      'EX',
      3600, // 1小时过期
    );

    // 确保在在线状态集合中
    await this.redisService
      .getClient()
      .sadd(this.getDeviceByStatusKey('online'), deviceId);

    return device;
  }

  // 更新设备状态
  async updateStatus(
    deviceId: string,
    status: 'online' | 'offline' | 'busy' | 'free',
  ): Promise<DeviceInfo | null> {
    const deviceKey = this.getDeviceKey(deviceId);
    const deviceData = await this.redisService.getClient().get(deviceKey);

    if (!deviceData) {
      return null;
    }

    const device = JSON.parse(deviceData);
    const oldStatus = device.status;
    device.status = status;

    // 更新设备信息
    await this.redisService.getClient().set(
      deviceKey,
      JSON.stringify(device),
      'EX',
      3600, // 1小时过期
    );

    // 从旧状态集合中移除
    await this.redisService
      .getClient()
      .srem(this.getDeviceByStatusKey(oldStatus), deviceId);

    // 添加到新状态集合中
    await this.redisService
      .getClient()
      .sadd(this.getDeviceByStatusKey(status), deviceId);

    return device;
  }

  // 注销设备
  async unregisterDevice(deviceId: string): Promise<DeviceInfo | null> {
    const deviceKey = this.getDeviceKey(deviceId);
    const deviceData = await this.redisService.getClient().get(deviceKey);

    if (!deviceData) {
      return null;
    }

    const device = JSON.parse(deviceData);

    // 从所有集合中移除
    await this.redisService.getClient().srem(this.getAllDevicesKey(), deviceId);
    await this.redisService
      .getClient()
      .srem(this.getDeviceByStatusKey(device.status), deviceId);
    await this.redisService
      .getClient()
      .srem(this.getLocalDevicesKey(), deviceId);
    await this.redisService
      .getClient()
      .srem(this.getRemoteDevicesKey(), deviceId);

    // 删除设备信息
    await this.redisService.getClient().del(deviceKey);

    return device;
  }

  // 获取所有设备
  async getDevices(): Promise<DeviceInfo[]> {
    const deviceIds = await this.redisService
      .getClient()
      .smembers(this.getAllDevicesKey());
    const devices: DeviceInfo[] = [];

    for (const id of deviceIds) {
      const deviceData = await this.redisService
        .getClient()
        .get(this.getDeviceKey(id));
      if (deviceData) {
        devices.push(JSON.parse(deviceData));
      }
    }

    return devices;
  }

  // 根据ID获取设备
  async getDeviceById(deviceId: string): Promise<DeviceInfo | null> {
    const deviceData = await this.redisService
      .getClient()
      .get(this.getDeviceKey(deviceId));
    if (!deviceData) {
      return null;
    }

    return JSON.parse(deviceData);
  }

  // 获取本地设备
  async getLocalDevices(): Promise<DeviceInfo[]> {
    this.logger.log('开始获取本地设备...');
    const deviceIds = await this.redisService
      .getClient()
      .smembers(this.getLocalDevicesKey());
    this.logger.debug('获取到的本地设备ID列表:', deviceIds);
    const devices: DeviceInfo[] = [];

    for (const id of deviceIds) {
      this.logger.debug('处理设备ID:', id);
      const deviceData = await this.redisService
        .getClient()
        .get(this.getDeviceKey(id));
      this.logger.debug('获取到的设备数据:', deviceData);
      if (deviceData) {
        const device = JSON.parse(deviceData);
        this.logger.debug('解析后的设备信息:', device);

        // 检查设备是否被本地任务锁定
        const lockKey = `device:busy:${device.ip_address || 'unknown'}:${device.device_id || id}`;
        const lockTaskId = await this.redisService.getClient().get(lockKey);
        if (lockTaskId) {
          device.status = 'busy';
          device.locked_by = lockTaskId;
        }

        devices.push(device);
      } else {
        this.logger.warn('设备ID', id, '的设备数据不存在');
      }
    }

    this.logger.log('最终获取到的本地设备列表:', devices);
    return devices;
  }

  // 获取远程设备
  async getRemoteDevices(): Promise<DeviceInfo[]> {
    const deviceIds = await this.redisService
      .getClient()
      .smembers(this.getRemoteDevicesKey());
    const devices: DeviceInfo[] = [];

    for (const id of deviceIds) {
      const deviceData = await this.redisService
        .getClient()
        .get(this.getDeviceKey(id));
      if (deviceData) {
        devices.push(JSON.parse(deviceData));
      }
    }

    return devices;
  }

  // 根据状态获取设备
  async getDevicesByStatus(
    status: 'online' | 'offline' | 'busy' | 'free',
  ): Promise<DeviceInfo[]> {
    const deviceIds = await this.redisService
      .getClient()
      .smembers(this.getDeviceByStatusKey(status));
    const devices: DeviceInfo[] = [];

    for (const id of deviceIds) {
      const deviceData = await this.redisService
        .getClient()
        .get(this.getDeviceKey(id));
      if (deviceData) {
        devices.push(JSON.parse(deviceData));
      }
    }

    return devices;
  }

  // 清理过期的设备
  async cleanupExpiredDevices() {
    const deviceIds = await this.redisService
      .getClient()
      .smembers(this.getAllDevicesKey());

    for (const id of deviceIds) {
      const deviceData = await this.redisService
        .getClient()
        .get(this.getDeviceKey(id));
      if (!deviceData) {
        // 设备信息已过期，从所有集合中移除
        await this.redisService.getClient().srem(this.getAllDevicesKey(), id);
        await this.redisService.getClient().srem(this.getLocalDevicesKey(), id);
        await this.redisService
          .getClient()
          .srem(this.getRemoteDevicesKey(), id);
        await this.redisService
          .getClient()
          .srem(this.getDeviceByStatusKey('online'), id);
        await this.redisService
          .getClient()
          .srem(this.getDeviceByStatusKey('offline'), id);
        await this.redisService
          .getClient()
          .srem(this.getDeviceByStatusKey('busy'), id);
        await this.redisService
          .getClient()
          .srem(this.getDeviceByStatusKey('free'), id);
      }
    }
  }
}
