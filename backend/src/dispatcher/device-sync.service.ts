import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceStatus } from '../../generated/prisma';

export interface MasterDeviceData {
  device_id: string;
  device_sn?: string;
  device_model?: string;
  device_name?: string;
  status?: string;
  forwarder_id?: string;
  executor?: string;
  worker_host?: string;
  asset_code?: string;
  cpu?: string;
  ram?: string;
  rom?: string;
  storage_device?: string;
  storageDevice?: string;
  ohos_version?: string;
  os_version?: string;
  internal_version?: string;
  battery_level?: number;
  remark?: string;
  [key: string]: any;
}

export interface DeviceCallbackInfo {
  deviceId?: string;
  deviceSn: string;
  deviceModel?: string;
  status?: string;
  batteryLevel?: number;
  ohosVersion?: string;
  internalVersion?: string;
  executor?: string;
}

export interface MasterDevicePoolData {
  total_devices: number;
  total_available: number;
  devices?: MasterDeviceData[];
  device_pool?: Record<string, MasterDeviceData[]>;
  [key: string]: any;
}

@Injectable()
export class DeviceSyncService {
  private readonly logger = new Logger(DeviceSyncService.name);

  public static readonly BASE_FIELDS = [
    'deviceModel', 'deviceName', 'cpu', 'ram', 'rom', 'storageDevice', 'assetCode', 'imei1', 'boardSn',
  ] as const;

  public static readonly DYNAMIC_FIELDS = [
    'executor', 'status', 'ohosVersion', 'internalVersion', 'batteryLevel',
  ] as const;

  public static isAbnormalValue(value: any): boolean {
    if (value === null || value === undefined || value === '') return true;
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower === 'unknown') return true;
      if (lower === 'device not found') return true;
      if (lower.startsWith('/bin/sh') || lower.startsWith('/bin/bash')) return true;
      if (/get parameter.*fail!\s*errnum is/i.test(value)) return true;
    }
    return false;
  }

  public static buildSmartUpdate(existing: any, newData: Record<string, any>): Record<string, any> {
    const updateData: Record<string, any> = {};

    for (const field of DeviceSyncService.BASE_FIELDS) {
      if (newData[field] !== undefined && !DeviceSyncService.isAbnormalValue(newData[field])) {
        if (DeviceSyncService.isAbnormalValue(existing[field])) {
          updateData[field] = newData[field];
        }
      }
    }

    for (const field of DeviceSyncService.DYNAMIC_FIELDS) {
      if (newData[field] !== undefined && !DeviceSyncService.isAbnormalValue(newData[field])) {
        updateData[field] = newData[field];
      }
    }

    return updateData;
  }

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 从Master设备ID中提取SN号
   * @param masterDeviceId Master返回的设备ID，格式：hdc:sn号
   * @returns SN号
   */
  private extractSnFromMasterDeviceId(masterDeviceId: string): string {
    if (masterDeviceId.includes(':')) {
      return masterDeviceId.split(':')[1];
    }
    return masterDeviceId;
  }

  /**
   * 映射设备状态
   * @param status Master返回的设备状态
   * @returns 数据库设备状态枚举
   */
  private mapDeviceStatus(status?: string): DeviceStatus {
    if (!status) {
      return DeviceStatus.NORMAL;
    }
    
    const statusMap: Record<string, DeviceStatus> = {
      'available': DeviceStatus.NORMAL,
      'busy': DeviceStatus.NORMAL,
      'offline': DeviceStatus.OFFLINE,
      'normal': DeviceStatus.NORMAL,
      'fastboot': DeviceStatus.FASTBOOT,
      'recovery': DeviceStatus.RECOVERY,
    };
    
    return statusMap[status.toLowerCase()] || DeviceStatus.NORMAL;
  }

  /**
   * 同步单个设备数据到数据库
   * @param deviceData Master返回的设备数据
   * @returns 数据库中的设备ID
   */
  async syncDeviceFromMaster(deviceData: MasterDeviceData): Promise<bigint | null> {
    this.logger.log(`[syncDeviceFromMaster] 开始同步设备: ${JSON.stringify(deviceData)}`);

    try {
      // 从device_id中提取SN号
      const deviceSn = this.extractSnFromMasterDeviceId(deviceData.device_id);
      
      this.logger.log(`[syncDeviceFromMaster] 提取的SN: ${deviceSn}`);

      // 查找现有设备
      const existingDevice = await this.prisma.device.findFirst({
        where: { sn: deviceSn },
      });

      if (existingDevice) {
        this.logger.log(`[syncDeviceFromMaster] 设备已存在，更新设备: id=${existingDevice.id}, sn=${deviceSn}`);
        
        const incoming: Record<string, any> = {};
        if (deviceData.device_model) incoming.deviceModel = deviceData.device_model;
        if (deviceData.device_name) incoming.deviceName = deviceData.device_name;
        if (deviceData.status) incoming.status = this.mapDeviceStatus(deviceData.status);
        if (deviceData.forwarder_id || deviceData.executor) incoming.executor = deviceData.forwarder_id || deviceData.executor || deviceData.worker_host || 'unknown';
        if (deviceData.asset_code) incoming.assetCode = deviceData.asset_code;
        if (deviceData.cpu) incoming.cpu = deviceData.cpu;
        if (deviceData.ram) incoming.ram = deviceData.ram;
        if (deviceData.rom) incoming.rom = deviceData.rom;
        if (deviceData.storage_device || deviceData.storageDevice) incoming.storageDevice = deviceData.storage_device || deviceData.storageDevice;
        if (deviceData.ohos_version || deviceData.os_version) incoming.ohosVersion = deviceData.ohos_version || deviceData.os_version;
        if (deviceData.internal_version) incoming.internalVersion = deviceData.internal_version;
        if (deviceData.battery_level !== undefined) {
          incoming.batteryLevel = typeof deviceData.battery_level === 'number' && deviceData.battery_level >= 0 && deviceData.battery_level <= 100 
            ? deviceData.battery_level 
            : 50;
        }
        if (deviceData.remark) incoming.remark = deviceData.remark;

        const updateData = DeviceSyncService.buildSmartUpdate(existingDevice, incoming);
        if (deviceData.remark) updateData.remark = deviceData.remark;

        // 如果有更新字段，执行更新
        if (Object.keys(updateData).length > 0) {
          await this.prisma.device.update({
            where: { id: existingDevice.id },
            data: updateData,
          });
          this.logger.log(`[syncDeviceFromMaster] 设备更新成功: id=${existingDevice.id}`);
        }
        
        return existingDevice.id;
      } else {
        // 设备不存在，自动创建新设备
        this.logger.log(`[syncDeviceFromMaster] 设备不存在，创建新设备: sn=${deviceSn}`);
        
        try {
          const newDevice = await this.prisma.device.create({
            data: {
              sn: deviceSn,
              deviceModel: deviceData.device_model || 'Unknown',
              deviceName: deviceData.device_name || deviceData.device_model || `Device-${deviceSn}`,
              executor: deviceData.forwarder_id || deviceData.executor || deviceData.worker_host || 'unknown',
              assetCode: deviceData.asset_code || deviceSn,
              cpu: deviceData.cpu || 'unknown',
              ram: deviceData.ram || 'unknown',
              rom: deviceData.rom || 'unknown',
              storageDevice: deviceData.storage_device || deviceData.storageDevice,
              ohosVersion: deviceData.ohos_version || deviceData.os_version,
              internalVersion: deviceData.internal_version,
              // 兼容 battery_level 为空字符串的情况，使用默认值 50
              batteryLevel: (typeof deviceData.battery_level === 'number' && deviceData.battery_level >= 0 && deviceData.battery_level <= 100) 
                ? deviceData.battery_level 
                : 50,
              remark: deviceData.remark,
              status: this.mapDeviceStatus(deviceData.status),
            },
          });
          
          this.logger.log(`[syncDeviceFromMaster] 设备创建成功: id=${newDevice.id}, sn=${deviceSn}`);
          return newDevice.id;
        } catch (createError) {
          this.logger.error(`[syncDeviceFromMaster] 创建设备失败: ${createError.message}`);
          return null;
        }
      }
    } catch (error) {
      this.logger.error(`[syncDeviceFromMaster] 同步设备失败: ${error.message}`);
      this.logger.error(`[syncDeviceFromMaster] 设备数据: ${JSON.stringify(deviceData)}`);
      return null;
    }
  }

  /**
   * 批量同步设备池数据到数据库
   * @param poolData Master返回的设备池数据
   */
  async syncDevicesFromPool(poolData: MasterDevicePoolData): Promise<void> {
    this.logger.log(`[syncDevicesFromPool] 开始同步设备池数据`);
    this.logger.log(`[syncDevicesFromPool] 总设备数: ${poolData.total_devices}, 可用设备数: ${poolData.total_available}`);

    try {
      let syncCount = 0;
      let updateCount = 0;
      let failCount = 0;

      // 处理devices数组格式
      if (poolData.devices && Array.isArray(poolData.devices)) {
        this.logger.log(`[syncDevicesFromPool] 处理devices数组，共 ${poolData.devices.length} 个设备`);
        
        for (const deviceData of poolData.devices) {
          const result = await this.syncDeviceFromMaster(deviceData);
          if (result) {
            syncCount++;
          } else {
            failCount++;
          }
        }
      }

      // 处理device_pool对象格式（按型号分组）
      if (poolData.device_pool && typeof poolData.device_pool === 'object') {
        this.logger.log(`[syncDevicesFromPool] 处理device_pool对象`);
        
        for (const [model, devices] of Object.entries(poolData.device_pool)) {
          if (Array.isArray(devices)) {
            this.logger.log(`[syncDevicesFromPool] 处理型号 ${model} 的设备，共 ${devices.length} 个`);
            
            for (const deviceData of devices) {
              const result = await this.syncDeviceFromMaster(deviceData);
              if (result) {
                syncCount++;
              } else {
                failCount++;
              }
            }
          }
        }
      }

      this.logger.log(`[syncDevicesFromPool] 设备同步完成: 成功=${syncCount}, 失败=${failCount}`);
    } catch (error) {
      this.logger.error(`[syncDevicesFromPool] 同步设备池失败: ${error.message}`);
      this.logger.error(`[syncDevicesFromPool] 设备池数据: ${JSON.stringify(poolData)}`);
    }
  }

  /**
   * 根据Master设备ID查找数据库中的设备ID
   * @param masterDeviceId Master返回的设备ID，格式：hdc:sn号
   * @returns 数据库中的设备ID，如果未找到返回null
   */
  async findDeviceIdByMasterId(masterDeviceId: string): Promise<bigint | null> {
    this.logger.log(`[findDeviceIdByMasterId] 查找设备: masterDeviceId=${masterDeviceId}`);

    try {
      const deviceSn = this.extractSnFromMasterDeviceId(masterDeviceId);
      
      this.logger.log(`[findDeviceIdByMasterId] 提取的SN: ${deviceSn}`);

      const device = await this.prisma.device.findFirst({
        where: { sn: deviceSn },
        select: { id: true, sn: true }
      });

      if (device) {
        this.logger.log(`[findDeviceIdByMasterId] 找到设备: id=${device.id}, sn=${device.sn}`);
        return device.id;
      } else {
        this.logger.warn(`[findDeviceIdByMasterId] 未找到设备: sn=${deviceSn}`);
        return null;
      }
    } catch (error) {
      this.logger.error(`[findDeviceIdByMasterId] 查找设备失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 从回调数据同步设备信息
   * @param deviceInfo 回调中的设备信息
   * @returns 是否更新成功
   */
  async syncDeviceFromCallback(deviceInfo: DeviceCallbackInfo): Promise<boolean> {
    this.logger.log(`[syncDeviceFromCallback] 开始同步设备回调数据: ${JSON.stringify(deviceInfo)}`);

    try {
      const deviceSn = deviceInfo.deviceSn || this.extractSnFromMasterDeviceId(deviceInfo.deviceId || '');
      
      if (!deviceSn) {
        this.logger.warn(`[syncDeviceFromCallback] 无法获取设备SN，跳过同步`);
        return false;
      }

      const existingDevice = await this.prisma.device.findFirst({
        where: { sn: deviceSn },
      });

      if (existingDevice) {
        this.logger.log(`[syncDeviceFromCallback] 设备已存在，更新设备: id=${existingDevice.id}, sn=${deviceSn}`);
        
        const incoming: Record<string, any> = {};
        if (deviceInfo.deviceModel) incoming.deviceModel = deviceInfo.deviceModel;
        if (deviceInfo.status) incoming.status = this.mapDeviceStatus(deviceInfo.status);
        if (deviceInfo.batteryLevel !== undefined) incoming.batteryLevel = deviceInfo.batteryLevel;
        if (deviceInfo.ohosVersion) incoming.ohosVersion = deviceInfo.ohosVersion;
        if (deviceInfo.internalVersion) incoming.internalVersion = deviceInfo.internalVersion;
        if (deviceInfo.executor) incoming.executor = deviceInfo.executor;

        const updateData = DeviceSyncService.buildSmartUpdate(existingDevice, incoming);

        if (Object.keys(updateData).length > 0) {
          await this.prisma.device.update({
            where: { id: existingDevice.id },
            data: updateData,
          });
          this.logger.log(`[syncDeviceFromCallback] 设备更新成功: id=${existingDevice.id}`);
        }
        
        return true;
      } else {
        this.logger.log(`[syncDeviceFromCallback] 设备不存在，创建新设备: sn=${deviceSn}`);
        
        try {
          await this.prisma.device.create({
            data: {
              sn: deviceSn,
              deviceModel: deviceInfo.deviceModel || 'Unknown',
              deviceName: deviceInfo.deviceModel || `Device-${deviceSn}`,
              executor: deviceInfo.executor || 'unknown',
              assetCode: deviceSn,
              cpu: 'unknown',
              ram: 'unknown',
              rom: 'unknown',
              status: this.mapDeviceStatus(deviceInfo.status),
              batteryLevel: deviceInfo.batteryLevel || 100,
              ohosVersion: deviceInfo.ohosVersion,
              internalVersion: deviceInfo.internalVersion,
            },
          });
          
          this.logger.log(`[syncDeviceFromCallback] 设备创建成功: sn=${deviceSn}`);
          return true;
        } catch (createError) {
          this.logger.error(`[syncDeviceFromCallback] 创建设备失败: ${createError.message}`);
          return false;
        }
      }
    } catch (error) {
      this.logger.error(`[syncDeviceFromCallback] 同步设备失败: ${error.message}`);
      this.logger.error(`[syncDeviceFromCallback] 设备数据: ${JSON.stringify(deviceInfo)}`);
      return false;
    }
  }
}
