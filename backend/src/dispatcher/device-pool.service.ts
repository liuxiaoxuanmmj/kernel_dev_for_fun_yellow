import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { DeviceInfo } from './interface/dispatcher.interface';

export interface DevicePoolInfo {
  device_model: string;
  total_count: number;
  available_count: number;
  busy_count: number;
  offline_count: number;
  error_count: number;
}

export interface DevicePoolDetail extends DevicePoolInfo {
  devices: DeviceInfo[];
}

@Injectable()
export class DevicePoolService {
  private readonly logger = new Logger(DevicePoolService.name);

  constructor(private readonly redisService: RedisService) {}

  private getDevicePoolKey(): string {
    return 'dispatcher:device-pool';
  }

  private getDevicePoolModelKey(model: string): string {
    return `dispatcher:device-pool:${model}`;
  }

  async getDevicePool(): Promise<DevicePoolInfo[]> {
    const redisClient = this.redisService.getClient();
    const poolKey = this.getDevicePoolKey();
    
    const poolData = await redisClient.get(poolKey);
    if (poolData) {
      return JSON.parse(poolData);
    }

    return this.calculateDevicePool();
  }

  async calculateDevicePool(): Promise<DevicePoolInfo[]> {
    const redisClient = this.redisService.getClient();
    const forwardersKey = 'dispatcher:forwarder:online';
    
    const forwarderIds = await redisClient.smembers(forwardersKey);
    const modelMap = new Map<string, { total: number; available: number; busy: number; offline: number; error: number }>();

    for (const forwarderId of forwarderIds) {
      const devicesKey = `dispatcher:forwarder:${forwarderId}:devices`;
      const devicesData = await redisClient.smembers(devicesKey);
      
      for (const deviceData of devicesData) {
        try {
          const device: DeviceInfo = JSON.parse(deviceData);
          const model = device.device_model || 'Unknown';
          
          if (!modelMap.has(model)) {
            modelMap.set(model, { total: 0, available: 0, busy: 0, offline: 0, error: 0 });
          }
          
          const stats = modelMap.get(model)!;
          stats.total++;
          
          switch (device.status) {
            case 'online':
            case 'free':
              stats.available++;
              break;
            case 'busy':
              stats.busy++;
              break;
            case 'offline':
              stats.offline++;
              break;
            case 'error':
              stats.error++;
              break;
          }
        } catch (e) {
          this.logger.warn(`Failed to parse device data: ${deviceData}`);
        }
      }
    }

    const pool: DevicePoolInfo[] = Array.from(modelMap.entries()).map(([model, stats]) => ({
      device_model: model,
      total_count: stats.total,
      available_count: stats.available,
      busy_count: stats.busy,
      offline_count: stats.offline,
      error_count: stats.error,
    }));

    const redisClient2 = this.redisService.getClient();
    await redisClient2.set(this.getDevicePoolKey(), JSON.stringify(pool), 'EX', 60);

    return pool;
  }

  async getDevicePoolByModel(model: string): Promise<DevicePoolDetail | null> {
    const redisClient = this.redisService.getClient();
    const forwardersKey = 'dispatcher:forwarder:online';
    
    const forwarderIds = await redisClient.smembers(forwardersKey);
    const devices: DeviceInfo[] = [];
    let total = 0;
    let available = 0;
    let busy = 0;
    let offline = 0;
    let error = 0;

    for (const forwarderId of forwarderIds) {
      const devicesKey = `dispatcher:forwarder:${forwarderId}:devices`;
      const devicesData = await redisClient.smembers(devicesKey);
      
      for (const deviceData of devicesData) {
        try {
          const device: DeviceInfo = JSON.parse(deviceData);
          if ((device.device_model || 'Unknown') === model) {
            // 添加 forwarder_id 字段，标识设备所属的转发器
            devices.push({ ...device, forwarder_id: forwarderId });
            total++;
            
            switch (device.status) {
              case 'online':
              case 'free':
                available++;
                break;
              case 'busy':
                busy++;
                break;
              case 'offline':
                offline++;
                break;
              case 'error':
                error++;
                break;
            }
          }
        } catch (e) {
          this.logger.warn(`Failed to parse device data: ${deviceData}`);
        }
      }
    }

    if (total === 0) {
      return null;
    }

    return {
      device_model: model,
      total_count: total,
      available_count: available,
      busy_count: busy,
      offline_count: offline,
      error_count: error,
      devices,
    };
  }

  async invalidateCache(): Promise<void> {
    const redisClient = this.redisService.getClient();
    await redisClient.del(this.getDevicePoolKey());
    this.logger.log('Device pool cache invalidated');
  }
}
