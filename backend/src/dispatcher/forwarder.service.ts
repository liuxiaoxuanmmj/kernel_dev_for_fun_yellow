import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { DeviceInfo, ForwarderInfo } from './interface/dispatcher.interface';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';
import * as yaml from 'yaml';
import axios from 'axios';

@Injectable()
export class ForwarderService {
  private readonly logger = new Logger(ForwarderService.name);
  constructor(private readonly redisService: RedisService, private readonly prismaService: PrismaService) {}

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
      status: forwarder.status || 'online',
      registered_at: now,
      last_heartbeat: now,
      maintenance: false,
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

  // 更新转发器状态
  async updateForwarderStatus(forwarderId: string, status: string) {
    const forwarderKey = this.getForwarderKey(forwarderId);
    const redisClient = this.redisService.getClient();
    const forwarderData = await redisClient.get(forwarderKey);

    if (!forwarderData) {
      return null;
    }

    const forwarder = JSON.parse(forwarderData);
    forwarder.status = status;
    forwarder.last_heartbeat = new Date().toISOString();

    // 更新转发器信息
    await redisClient.set(
      forwarderKey,
      JSON.stringify(forwarder),
      'EX',
      3600, // 1小时过期
    );

    // 根据状态更新在线集合
    if (status === 'online') {
      await redisClient.sadd(this.getOnlineForwardersKey(), forwarderId);
    } else if (status === 'offline' || status === 'maintenance') {
      await redisClient.srem(this.getOnlineForwardersKey(), forwarderId);
    }

    return forwarder;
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
    
    // 只有在非维护状态下才设置为在线
    if (!forwarder.maintenance) {
      forwarder.status = 'online';
    }

    // 更新转发器信息
    await redisClient.set(
      forwarderKey,
      JSON.stringify(forwarder),
      'EX',
      3600, // 1小时过期
    );

    // 确保在在线集合中（如果状态是在线）
    if (forwarder.status === 'online') {
      await redisClient.sadd(this.getOnlineForwardersKey(), forwarderId);
    }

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
      } else {
        // 检查心跳是否超时（超过5分钟）
        const forwarder = JSON.parse(forwarderData);
        const lastHeartbeat = new Date(forwarder.last_heartbeat);
        const now = new Date();
        const diffMinutes = (now.getTime() - lastHeartbeat.getTime()) / (1000 * 60);
        
        if (diffMinutes > 5 && forwarder.status === 'online') {
          // 心跳超时，设置为离线状态
          forwarder.status = 'offline';
          await redisClient.set(
            this.getForwarderKey(id),
            JSON.stringify(forwarder),
            'EX',
            3600, // 1小时过期
          );
          await redisClient.srem(this.getOnlineForwardersKey(), id);
        }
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
      // 确保设备状态和属性完整
      const deviceWithDefaults = {
        device_id: device.device_id || `device_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        device_name: device.device_name || device.device_id,
        device_sn: device.device_sn || '',
        ip_address: device.ip_address || '',
        status: device.status || 'online',
        device_model: device.device_model || 'Unknown',
        device_version: device.device_version || 'Unknown',
        capabilities: device.capabilities || [],
        last_health_check: new Date().toISOString(),
        error_message: device.error_message || '',
      };
      await redisClient.sadd(
        this.getForwarderDevicesKey(forwarderId),
        JSON.stringify(deviceWithDefaults),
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

  // 更新转发器状态（符合新接口要求）
  async updateStatus(forwarderId: string, status: string) {
    return this.updateForwarderStatus(forwarderId, status);
  }

  // 更新设备状态（符合新接口要求）
  async updateDeviceStatus(forwarderId: string, deviceId: string, status: string, errorMessage: string = '') {
    // 直接实现，避免递归调用
    const redisClient = this.redisService.getClient();
    const devicesData = await redisClient.smembers(
      this.getForwarderDevicesKey(forwarderId),
    );

    let updatedDevices: any[] = [];
    let deviceFound = false;

    for (const deviceData of devicesData) {
      const device = JSON.parse(deviceData);
      if (device.device_id === deviceId) {
        device.status = status;
        device.last_health_check = new Date().toISOString();
        if (errorMessage) {
          device.error_message = errorMessage;
        }
        deviceFound = true;
      }
      updatedDevices.push(device);
    }

    if (deviceFound) {
      // 重新存储设备列表
      await redisClient.del(this.getForwarderDevicesKey(forwarderId));
      for (const device of updatedDevices) {
        await redisClient.sadd(
          this.getForwarderDevicesKey(forwarderId),
          JSON.stringify(device),
        );
      }
    }

    return deviceFound;
  }

  // 执行设备健康检查（符合新接口要求）
  async checkDeviceHealth(forwarderId: string, deviceId: string) {
    // 直接实现，避免递归调用
    const redisClient = this.redisService.getClient();
    const devicesData = await redisClient.smembers(
      this.getForwarderDevicesKey(forwarderId),
    );

    for (const deviceData of devicesData) {
      const device = JSON.parse(deviceData);
      if (device.device_id === deviceId) {
        // 这里可以添加实际的健康检查逻辑
        // 例如：ping 设备、检查资源使用情况等
        device.last_health_check = new Date().toISOString();
        
        // 模拟健康检查结果
        // 实际实现中应该根据真实的健康检查结果更新状态
        device.status = 'online';
        device.error_message = '';

        // 更新设备信息
        await redisClient.del(this.getForwarderDevicesKey(forwarderId));
        for (const d of devicesData) {
          const dev = JSON.parse(d);
          if (dev.device_id === deviceId) {
            await redisClient.sadd(
              this.getForwarderDevicesKey(forwarderId),
              JSON.stringify(device),
            );
          } else {
            await redisClient.sadd(
              this.getForwarderDevicesKey(forwarderId),
              d,
            );
          }
        }

        return device;
      }
    }

    return null;
  }

  // 执行 Forwarder 健康检查
  async checkForwarderHealth(forwarderId: string) {
    const redisClient = this.redisService.getClient();
    const forwarderData = await redisClient.get(this.getForwarderKey(forwarderId));

    if (!forwarderData) {
      return null;
    }

    const forwarder = JSON.parse(forwarderData);
    const healthCheckResult = {
      forwarder_id: forwarderId,
      timestamp: new Date().toISOString(),
      status: forwarder.status,
      last_heartbeat: forwarder.last_heartbeat,
      devices: [] as any[],
      health_status: 'healthy',
      issues: [] as string[],
    };

    // 检查心跳是否超时
    const lastHeartbeat = new Date(forwarder.last_heartbeat);
    const now = new Date();
    const diffMinutes = (now.getTime() - lastHeartbeat.getTime()) / (1000 * 60);

    if (diffMinutes > 5) {
      healthCheckResult.health_status = 'unhealthy';
      healthCheckResult.issues.push('Heartbeat timeout');
    }

    // 检查设备状态
    const devices = await this.getForwarderDevices(forwarderId);
    healthCheckResult.devices = devices.map(device => ({
      device_id: device.device_id,
      status: device.status,
      last_health_check: device.last_health_check || 'N/A',
      error_message: device.error_message || '',
    }));

    // 检查是否有设备异常
    const errorDevices = devices.filter(device => device.status === 'error');
    if (errorDevices.length > 0) {
      healthCheckResult.health_status = 'degraded';
      healthCheckResult.issues.push(`${errorDevices.length} devices in error state`);
    }

    // 根据健康检查结果更新 Forwarder 状态
    if (healthCheckResult.health_status === 'unhealthy') {
      await this.updateForwarderStatus(forwarderId, 'offline');
    } else if (healthCheckResult.health_status === 'degraded' && forwarder.status === 'online') {
      // 降级状态但仍保持在线
      forwarder.health_status = 'degraded';
      await redisClient.set(
        this.getForwarderKey(forwarderId),
        JSON.stringify(forwarder),
        'EX',
        3600,
      );
    }

    return healthCheckResult;
  }

  // 获取 Forwarder 健康状态报告
  async getForwarderHealthReport(forwarderId: string) {
    return this.checkForwarderHealth(forwarderId);
  }

  // 执行所有 Forwarder 的健康检查
  async checkAllForwardersHealth() {
    const forwarders = await this.getForwarders();
    const healthReports: any[] = [];

    for (const forwarder of forwarders) {
      const report = await this.checkForwarderHealth(forwarder.forwarder_id);
      if (report) {
        healthReports.push(report);
      }
    }

    return healthReports;
  }

  // 记录 Forwarder 性能指标
  async recordPerformanceMetrics(forwarderId: string, metrics: any) {
    const redisClient = this.redisService.getClient();
    const metricsKey = `dispatcher:forwarder:${forwarderId}:performance`;
    const now = new Date().toISOString();

    const performanceData = {
      timestamp: now,
      ...metrics,
    };

    // 添加到性能指标列表
    await redisClient.lpush(metricsKey, JSON.stringify(performanceData));
    // 只保留最近 100 条记录
    await redisClient.ltrim(metricsKey, 0, 99);

    return performanceData;
  }

  // 获取 Forwarder 性能统计
  async getPerformanceStats(forwarderId: string, period: string = 'hour') {
    const redisClient = this.redisService.getClient();
    const metricsKey = `dispatcher:forwarder:${forwarderId}:performance`;
    const metricsData = await redisClient.lrange(metricsKey, 0, 99);

    const metrics = metricsData.map(data => JSON.parse(data));
    const now = new Date();
    let cutoffTime: Date;

    // 根据时间范围过滤数据
    switch (period) {
      case 'hour':
        cutoffTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        cutoffTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      default:
        cutoffTime = new Date(now.getTime() - 60 * 60 * 1000);
    }

    const filteredMetrics = metrics.filter(m => new Date(m.timestamp) >= cutoffTime);

    if (filteredMetrics.length === 0) {
      return {
        forwarder_id: forwarderId,
        period,
        metrics: [],
        stats: {
          avg_cpu: 0,
          avg_memory: 0,
          avg_disk: 0,
          avg_network: 0,
          min_cpu: 0,
          max_cpu: 0,
          min_memory: 0,
          max_memory: 0,
        },
      };
    }

    // 计算统计数据
    const cpuValues = filteredMetrics.map(m => m.cpu || 0);
    const memoryValues = filteredMetrics.map(m => m.memory || 0);
    const diskValues = filteredMetrics.map(m => m.disk || 0);
    const networkValues = filteredMetrics.map(m => m.network || 0);

    const stats = {
      avg_cpu: cpuValues.reduce((a, b) => a + b, 0) / cpuValues.length,
      avg_memory: memoryValues.reduce((a, b) => a + b, 0) / memoryValues.length,
      avg_disk: diskValues.reduce((a, b) => a + b, 0) / diskValues.length,
      avg_network: networkValues.reduce((a, b) => a + b, 0) / networkValues.length,
      min_cpu: Math.min(...cpuValues),
      max_cpu: Math.max(...cpuValues),
      min_memory: Math.min(...memoryValues),
      max_memory: Math.max(...memoryValues),
    };

    return {
      forwarder_id: forwarderId,
      period,
      metrics: filteredMetrics,
      stats,
    };
  }

  // 检查性能告警
  async checkPerformanceAlerts(forwarderId: string) {
    const stats = await this.getPerformanceStats(forwarderId, 'hour');
    const alerts: any[] = [];

    // 定义告警阈值
    const thresholds = {
      cpu: 80, // 80%
      memory: 90, // 90%
      disk: 95, // 95%
    };

    // 检查 CPU 使用率
    if (stats.stats.avg_cpu > thresholds.cpu) {
      alerts.push({
        type: 'cpu',
        level: 'warning',
        message: `CPU usage is high: ${stats.stats.avg_cpu.toFixed(2)}%`,
        timestamp: new Date().toISOString(),
      });
    }

    // 检查内存使用率
    if (stats.stats.avg_memory > thresholds.memory) {
      alerts.push({
        type: 'memory',
        level: 'warning',
        message: `Memory usage is high: ${stats.stats.avg_memory.toFixed(2)}%`,
        timestamp: new Date().toISOString(),
      });
    }

    // 检查磁盘使用率
    if (stats.stats.avg_disk > thresholds.disk) {
      alerts.push({
        type: 'disk',
        level: 'critical',
        message: `Disk usage is critical: ${stats.stats.avg_disk.toFixed(2)}%`,
        timestamp: new Date().toISOString(),
      });
    }

    return alerts;
  }

  // 获取所有 Forwarder 的性能统计
  async getAllPerformanceStats(period: string = 'hour') {
    const forwarders = await this.getForwarders();
    const allStats: any[] = [];

    for (const forwarder of forwarders) {
      const stats = await this.getPerformanceStats(forwarder.forwarder_id, period);
      allStats.push(stats);
    }

    return allStats;
  }

  // 获取 Forwarder 配置
  async getForwarderConfig(forwarderId: string) {
    const redisClient = this.redisService.getClient();
    const configKey = `dispatcher:forwarder:${forwarderId}:config`;
    const configData = await redisClient.get(configKey);

    if (!configData) {
      // 返回默认配置
      return {
        forwarder_id: forwarderId,
        version: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        config: {
          heartbeat_interval: 30, // 30秒
          max_tasks: 10,
          timeout: 300, // 5分钟
          retry_count: 3,
          log_level: 'info',
          health_check_interval: 60, // 60秒
        },
      };
    }

    return JSON.parse(configData);
  }

  // 更新 Forwarder 配置
  async updateForwarderConfig(forwarderId: string, config: any) {
    const redisClient = this.redisService.getClient();
    const configKey = `dispatcher:forwarder:${forwarderId}:config`;
    const currentConfig = await this.getForwarderConfig(forwarderId);

    // 验证配置
    const validatedConfig = this.validateConfig(config);

    // 生成新版本配置
    const newConfig = {
      forwarder_id: forwarderId,
      version: currentConfig.version + 1,
      created_at: currentConfig.created_at,
      updated_at: new Date().toISOString(),
      config: {
        ...currentConfig.config,
        ...validatedConfig,
      },
    };

    // 存储新配置
    await redisClient.set(configKey, JSON.stringify(newConfig));

    // 保存配置历史
    const historyKey = `dispatcher:forwarder:${forwarderId}:config:history`;
    await redisClient.lpush(historyKey, JSON.stringify(newConfig));
    // 只保留最近 10 个版本
    await redisClient.ltrim(historyKey, 0, 9);

    return newConfig;
  }

  // 验证配置
  private validateConfig(config: any) {
    const validated = {};

    // 验证心跳间隔
    if (config.heartbeat_interval !== undefined) {
      validated['heartbeat_interval'] = Math.max(10, Math.min(300, config.heartbeat_interval));
    }

    // 验证最大任务数
    if (config.max_tasks !== undefined) {
      validated['max_tasks'] = Math.max(1, Math.min(100, config.max_tasks));
    }

    // 验证超时时间
    if (config.timeout !== undefined) {
      validated['timeout'] = Math.max(30, Math.min(3600, config.timeout));
    }

    // 验证重试次数
    if (config.retry_count !== undefined) {
      validated['retry_count'] = Math.max(0, Math.min(10, config.retry_count));
    }

    // 验证日志级别
    if (config.log_level !== undefined) {
      const validLevels = ['debug', 'info', 'warn', 'error'];
      if (validLevels.includes(config.log_level)) {
        validated['log_level'] = config.log_level;
      }
    }

    // 验证健康检查间隔
    if (config.health_check_interval !== undefined) {
      validated['health_check_interval'] = Math.max(30, Math.min(600, config.health_check_interval));
    }

    return validated;
  }

  // 获取配置历史
  async getConfigHistory(forwarderId: string) {
    const redisClient = this.redisService.getClient();
    const historyKey = `dispatcher:forwarder:${forwarderId}:config:history`;
    const historyData = await redisClient.lrange(historyKey, 0, 9);

    return historyData.map(data => JSON.parse(data));
  }

  // 回滚配置到指定版本
  async rollbackConfig(forwarderId: string, version: number) {
    const history = await this.getConfigHistory(forwarderId);
    const targetConfig = history.find(config => config.version === version);

    if (!targetConfig) {
      throw new Error(`Config version ${version} not found`);
    }

    const redisClient = this.redisService.getClient();
    const configKey = `dispatcher:forwarder:${forwarderId}:config`;

    // 生成新的版本号
    const currentConfig = await this.getForwarderConfig(forwarderId);
    const rolledBackConfig = {
      ...targetConfig,
      version: currentConfig.version + 1,
      updated_at: new Date().toISOString(),
    };

    // 存储回滚后的配置
    await redisClient.set(configKey, JSON.stringify(rolledBackConfig));

    // 添加到配置历史
    const historyKey = `dispatcher:forwarder:${forwarderId}:config:history`;
    await redisClient.lpush(historyKey, JSON.stringify(rolledBackConfig));
    await redisClient.ltrim(historyKey, 0, 9);

    return rolledBackConfig;
  }

  // 记录 Forwarder 日志
  async recordForwarderLog(forwarderId: string, log: any) {
    const redisClient = this.redisService.getClient();
    const logKey = `dispatcher:forwarder:${forwarderId}:logs`;
    const now = new Date().toISOString();

    const logData = {
      timestamp: now,
      level: log.level || 'info',
      message: log.message,
      data: log.data || {},
      source: log.source || 'forwarder',
    };

    // 添加到日志列表
    await redisClient.lpush(logKey, JSON.stringify(logData));
    // 只保留最近 500 条日志
    await redisClient.ltrim(logKey, 0, 499);

    return logData;
  }

  // 查询 Forwarder 日志
  async getForwarderLogs(forwarderId: string, options: any = {}) {
    const redisClient = this.redisService.getClient();
    const logKey = `dispatcher:forwarder:${forwarderId}:logs`;
    const { limit = 50, offset = 0, level, start_time, end_time } = options;

    const logsData = await redisClient.lrange(logKey, offset, offset + limit - 1);
    let logs = logsData.map(data => JSON.parse(data));

    // 按时间排序（从新到旧）
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // 过滤日志级别
    if (level) {
      logs = logs.filter(log => log.level === level);
    }

    // 过滤时间范围
    if (start_time) {
      const startTime = new Date(start_time);
      logs = logs.filter(log => new Date(log.timestamp) >= startTime);
    }

    if (end_time) {
      const endTime = new Date(end_time);
      logs = logs.filter(log => new Date(log.timestamp) <= endTime);
    }

    return logs;
  }

  // 清理 Forwarder 日志
  async cleanupForwarderLogs(forwarderId: string, days: number = 7) {
    const redisClient = this.redisService.getClient();
    const logKey = `dispatcher:forwarder:${forwarderId}:logs`;
    const cutoffTime = new Date();
    cutoffTime.setDate(cutoffTime.getDate() - days);

    const logsData = await redisClient.lrange(logKey, 0, 499);
    const recentLogs = logsData.filter(data => {
      const log = JSON.parse(data);
      return new Date(log.timestamp) >= cutoffTime;
    });

    // 清空日志列表
    await redisClient.del(logKey);

    // 重新添加最近的日志
    for (const logData of recentLogs.reverse()) {
      await redisClient.lpush(logKey, logData);
    }

    return { cleaned: logsData.length - recentLogs.length, remaining: recentLogs.length };
  }

  // 获取 Forwarder 日志统计
  async getLogStats(forwarderId: string, period: string = 'day') {
    const redisClient = this.redisService.getClient();
    const logKey = `dispatcher:forwarder:${forwarderId}:logs`;
    const logsData = await redisClient.lrange(logKey, 0, 499);

    const logs = logsData.map(data => JSON.parse(data));
    const now = new Date();
    let cutoffTime: Date;

    // 根据时间范围过滤数据
    switch (period) {
      case 'hour':
        cutoffTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        cutoffTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      default:
        cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const filteredLogs = logs.filter(log => new Date(log.timestamp) >= cutoffTime);

    // 统计不同级别的日志数量
    const levelStats = filteredLogs.reduce((stats, log) => {
      stats[log.level] = (stats[log.level] || 0) + 1;
      return stats;
    }, {});

    return {
      forwarder_id: forwarderId,
      period,
      total_logs: filteredLogs.length,
      level_stats: levelStats,
    };
  }

  // 选择转发器
  async selectForwarder(criteria: any): Promise<ForwarderInfo | null> {
    const forwarders = await this.getForwarders();

    // 过滤出在线且非维护状态的转发器
    const eligibleForwarders = forwarders.filter(
      forwarder => forwarder.status === 'online' && !forwarder.maintenance
    );

    if (eligibleForwarders.length === 0) {
      return null;
    }

    // 计算每个转发器的负载
    const forwardersWithLoad = eligibleForwarders.map(forwarder => {
      const totalDevices = forwarder.devices ? forwarder.devices.length : 0;
      const busyDevices = forwarder.devices ? forwarder.devices.filter(
        device => device.status === 'busy'
      ).length : 0;
      const freeDevices = forwarder.devices ? forwarder.devices.filter(
        device => device.status === 'online' || device.status === 'free'
      ).length : 0;

      // 计算负载率（繁忙设备数 / 总设备数）
      const loadRate = totalDevices > 0 ? busyDevices / totalDevices : 1;

      return {
        forwarder,
        loadRate,
        freeDevices
      };
    });

    // 按负载率排序，负载率低的优先
    forwardersWithLoad.sort((a, b) => a.loadRate - b.loadRate);

    // 检查是否有设备能力要求
    if (criteria.capabilities) {
      // 过滤出具有所需能力的转发器
      const capableForwarders = forwardersWithLoad.filter(item => {
        const forwarder = item.forwarder;
        if (!forwarder.devices) return false;

        // 检查是否有设备具有所需能力
        return forwarder.devices.some(device => {
          if (device.status !== 'online' && device.status !== 'free') return false;
          if (!device.capabilities) return false;

          // 检查设备是否具有所有所需能力
          return criteria.capabilities.every(capability => 
            device.capabilities.includes(capability)
          );
        });
      });

      if (capableForwarders.length > 0) {
        // 从具有所需能力的转发器中选择负载最低的
        return capableForwarders[0].forwarder;
      }
    }

    // 选择负载最低且有空闲设备的转发器
    for (const item of forwardersWithLoad) {
      if (item.freeDevices > 0) {
        return item.forwarder;
      }
    }

    return null;
  }

  // 提交任务
  async submitTask(forwarderId: string, task: any) {
    this.logger.log('=== Starting task submission ===');
    this.logger.log('Forwarder ID:', forwarderId);
    this.logger.log('Task details:', JSON.stringify(task, null, 2));
    
    // 处理kernel-func测试类型的任务
    const kernelFuncTypes = [
      'KERNEL_FUNC_MEMORY',
      'KERNEL_FUNC_STORAGE',
      'KERNEL_FUNC_NETWORK',
      'KERNEL_FUNC_DRIVER',
      'KERNEL_FUNC_SCHEDULE',
      'KERNEL_FUNC_POWER',
      'KERNEL_FUNC_DFX',
      'KERNEL_FUNC_SECURITY',
      'KERNEL_FUNC_MICROKERNEL'
    ];
    if (kernelFuncTypes.includes(task.test_type)) {
      return this.processKernelFuncTask(forwarderId, task);
    } else if (task.test_type === 'KERNEL_STABILITY_STORAGE') {
      // 处理内核压测测试任务
      return this.processConsistTask(forwarderId, task);
    }
    
    // 非kernel-func测试类型的任务处理
    this.logger.log('Processing non-CIDA test task');
    const result = {
      success: true,
      message: `Task submitted to forwarder ${forwarderId}`,
      taskId: task.taskId,
    };
    
    this.logger.log('Non-kernel-func task submission completed');
    this.logger.log('Result:', JSON.stringify(result, null, 2));
    this.logger.log('=== Task submission finished ===');
    
    return result;
  }

  // 处理内核压测测试任务
  private async processConsistTask(forwarderId: string, task: any) {
    this.logger.log('Processing data consistency test task');
    
    // 1. 检查任务参数
    const { device_sn, device_ip, worker_ip, test_cases, commands, command_args, run_duration } = task;
    this.logger.log('Task parameters:');
    this.logger.log('  device_sn:', device_sn);
    this.logger.log('  device_ip:', device_ip);
    this.logger.log('  worker_ip:', worker_ip);
    this.logger.log('  test_cases:', test_cases);
    this.logger.log('  commands:', commands);
    this.logger.log('  command_args:', command_args);
    this.logger.log('  run_duration:', run_duration);
    
    // 2. 构建forwarder URL - 优先使用worker_ip连接到hdc_forwarder master
    this.logger.log('Building forwarder URL');
    const forwarderIp = worker_ip || device_ip;
    const forwarderUrl = `http://${forwarderIp}:8080`;
    this.logger.log('Forwarder URL:', forwarderUrl);
    
    // 3. 处理command_args和run_duration参数
    this.logger.log('Processing command args and run duration');
    let processedCommandArgs = command_args || [];
    if (run_duration) {
      // 将run_duration（分钟）转换为秒，并添加到command_args
      const runDurationSeconds = run_duration * 60;
      processedCommandArgs = [...processedCommandArgs, `--run-duration=${runDurationSeconds}`];
    }
    this.logger.log('Processed command args:', processedCommandArgs);
    
    // 4. 构建任务请求数据 - 使用从数据库获取的commands字段替换原来的testCase
    this.logger.log('Building task request data');
    
    let finalCommands: string[];
    if (commands && commands.length > 0) {
      finalCommands = test_cases.map((testCase: string, index: number) => {
        const cmd = (commands[index] || testCase).trim();
        return `cd /data/device_test/${cmd} && git pull && python main.py ${device_sn}`;
      });
    } else {
      finalCommands = test_cases.map((testCase: string) => `cd /data/device_test/${testCase} && git pull && python main.py ${device_sn}`);
    }
    
    const taskRequest = {
           task_id: task.taskId,
           device_sn: device_sn,
           device_ip: device_ip,
           worker_ip: worker_ip,
           commands: finalCommands,
           command_args: { run_duration: run_duration * 60 },
         };
    this.logger.log('Task request data:', JSON.stringify(taskRequest, null, 2));
    
    // 5. 向forwarder发送任务
    this.logger.log('Sending task to forwarder');
    try {
      const response = await axios.post(`${forwarderUrl}/api/v1/stress/run`, taskRequest, {
        timeout: 30000,
        proxy: false
      });
      this.logger.log('Forwarder response received:', JSON.stringify(response.data, null, 2));
      
      // 6. 构建日志链接并保存到数据库
      let logLink: string | undefined;
      try {
        const taskStatus = await this.prismaService.taskStatus.findUnique({ where: { id: task.id } });
        if (taskStatus) {
          logLink = `http://${device_ip}:8080/logs/${task.taskId}.log`;
          this.logger.log('Built CONSIST log URL:', logLink);
          
          await this.prismaService.taskStatus.update({
            where: { id: task.id },
            data: { logLink },
          });
          this.logger.log('Saved log link to database');
        }
      } catch (error) {
        this.logger.error('Failed to save log link to database:', error);
      }
      
      // 7. 处理响应结果
      const result = {
        success: response.status === 200 || response.status === 202,
        message: `Task submitted to forwarder ${forwarderId}`,
        taskId: task.taskId,
        status: 'submitted',
        forwarderResponse: response.data,
        logLink
      };
      
      this.logger.log('Task submission completed successfully');
      this.logger.log('Result:', JSON.stringify(result, null, 2));
      this.logger.log('=== Task submission finished ===');
      
      return result;
    } catch (error) {
      this.logger.error('Failed to send task to forwarder:', error);
      this.logger.error('Error details:', error.message);
      
      return {
        success: false,
        message: 'Failed to submit task to forwarder',
        taskId: task.taskId,
        status: 'failed',
        error: error.message
      };
    }
  }

  // 处理kernel-func测试任务
  private async processKernelFuncTask(forwarderId: string, task: any) {
    this.logger.log('Processing CIDA test task');
    
    // 1. 检查任务参数
    const { device_sn, device_ip, test_cases, is_remote, enable_flash, image_url, hm_test_branch } = task;
    this.logger.log('Task parameters:');
    this.logger.log('  device_sn:', device_sn);
    this.logger.log('  device_ip:', device_ip);
    this.logger.log('  test_cases:', test_cases);
    this.logger.log('  is_remote:', is_remote);
    if (is_remote) {
      this.logger.log('  enable_flash:', enable_flash);
      this.logger.log('  image_url:', image_url);
      this.logger.log('  hm_test_branch:', hm_test_branch);
    }
    
    // 2. 读取yaml配置文件，转换成json
    this.logger.log('Reading kernel-func config file');
    let cidaConfig = await this.readCidaConfig(is_remote);
    
    // 3. 根据device_ip查找对应的forwarder接口，获取supertest_port
    this.logger.log('Getting supertest port');
    const testPort = await this.getSupertestPort(forwarderId, is_remote);
    
    // 4. 用supertest_port替换yaml配置文件中的port字段
    this.logger.log('Replacing port in config with supertest_port:', testPort);
    cidaConfig = { ...cidaConfig, port: testPort };
    cidaConfig = await this.changeCidaConfig(cidaConfig, is_remote, device_sn, device_ip, test_cases, enable_flash, image_url, hm_test_branch);
    this.logger.log('Updated config:', JSON.stringify(cidaConfig, null, 2));
    
    // 5. 构建supertest URL
    this.logger.log('Building supertest URL');
    const supertestHost = process.env.SUPERTEST_HOST || device_ip;
    this.logger.log('Supertest host:', supertestHost);
    const supertestPort = process.env.SUPERTEST_PORT || 9999;
    this.logger.log('Using port from config:', supertestPort);
    const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/send`;
    this.logger.log('Supertest URL:', supertestUrl);
    
    // 6. 发送请求给supertest
    this.logger.log('Sending request to supertest');
    const supertestResponse = await this.sendRequestToSupertest(supertestUrl, cidaConfig);
    if (!supertestResponse) {
      return {
        success: false,
        message: 'Failed to submit task to supertest',
        taskId: task.taskId,
        status: 'failed'
      };
    }
    
    // 7. 提取supertest返回的task_id并保存到数据库
    let supertestTaskId = null;
    if (supertestResponse.data.msg) {
      // 从msg中提取task_id
      this.logger.log('Supertest response msg:', supertestResponse.data.msg);
      
      // 尝试从msg中提取task_id
      const taskIdMatch = supertestResponse.data.msg;
      if (taskIdMatch) {
        let supertestTaskId: string | null = String(taskIdMatch);
        this.logger.log('Extracted supertest task_id:', supertestTaskId);
        
        // 保存到数据库并构建日志链接
        try {
          // 先获取任务信息，以便知道任务类型和设备信息
          const taskStatus = await this.prismaService.taskStatus.findUnique({ where: { id: task.id } });
          const device = await this.prismaService.device.findUnique({ where: { id: task.deviceIdArray[0] } });
          if (taskStatus) {
            // 构建日志链接（如果是 kernel-func 测试类型）
            let logLink: string | undefined;
            const kernelFuncTypes = [
              'KERNEL_FUNC_MEMORY',
              'KERNEL_FUNC_STORAGE',
              'KERNEL_FUNC_NETWORK',
              'KERNEL_FUNC_DRIVER',
              'KERNEL_FUNC_SCHEDULE',
              'KERNEL_FUNC_POWER',
              'KERNEL_FUNC_DFX',
              'KERNEL_FUNC_SECURITY',
              'KERNEL_FUNC_MICROKERNEL'
            ];
            if (kernelFuncTypes.includes(taskStatus.testType as string)) {
              // 构建 kernel-func 测试类型的日志访问 URL
              let logHost: string;
              if (!taskStatus.isLocal && device?.executor && device.executor.split('/')[0]) {
                // 对于远程任务，使用远程设备的 IP
                logHost = device.executor.split('/')[0];
              } else {
                // 对于本地任务，从配置中读取
                logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
              }
              logLink = `http://${logHost}/robot/${supertestTaskId}/0/log`;
              this.logger.log('Built kernel-func log URL:', logLink);
            }
            
            // 更新任务信息
            await this.prismaService.taskStatus.update({
              where: { id: task.id },
              data: {
                supertestTaskId,
                ...(logLink && { logLink }),
              },
            });
            this.logger.log('Saved supertest task_id and log link to database');
          } else {
            this.logger.warn('Task not found when saving supertest task_id');
          }
        } catch (error) {
          this.logger.error('Failed to save supertest task_id and log link to database:', error);
        }
      } else {
        this.logger.log('No task_id found in supertest response msg');
      }
    }
    
    // 8. 根据接口返回结果设定任务状态
    this.logger.log('Processing supertest response');
    const taskStatus = supertestResponse.success ? 'submitted' : 'failed';
    this.logger.log('Task status set to:', taskStatus);
    
    const result = {
      success: true,
      message: `Task submitted to forwarder ${forwarderId}`,
      taskId: task.taskId,
      status: taskStatus,
      supertestTaskId,
      supertestResponse: supertestResponse.data
    };
    
    this.logger.log('Task submission completed successfully');
    this.logger.log('Result:', JSON.stringify(result, null, 2));
    this.logger.log('=== Task submission finished ===');
    
    return result;
  }

  // 读取CIDA配置文件
  async readCidaConfig(isRemote: boolean): Promise<any> {
    const configPath = isRemote ? './src/dispatcher/template/test_remote.yaml' : './src/dispatcher/template/test_local.yaml';
    this.logger.log(`Reading config file: ${configPath}`);
    let cidaConfig = {};
    try {
      if (fs.existsSync(configPath)) {
        this.logger.log('Config file found, parsing...');
        const yamlContent = fs.readFileSync(configPath, 'utf8');
        cidaConfig = yaml.parse(yamlContent);
        this.logger.log('Config parsed successfully:', JSON.stringify(cidaConfig, null, 2));
      } else {
        this.logger.log('Config file not found, using empty config');
      }
    } catch (error) {
      this.logger.error('Failed to read kernel-func config:', error);
    }
    return cidaConfig;
  }

  // 获取supertest端口
  private async getSupertestPort(forwarderId: string, isRemote: boolean): Promise<number> {
    let supertestPort = 48515; // 本地任务默认端口
    if (isRemote) {
      this.logger.log('Remote task, getting port from forwarder');
      const forwarder = await this.getForwarderById(forwarderId);
      if (forwarder && forwarder.supertest_port) {
        supertestPort = forwarder.supertest_port;
        this.logger.log('Got supertest port from forwarder:', supertestPort);
      } else {
        this.logger.log('Using default supertest port:', supertestPort);
      }
    } else {
      this.logger.log('Local task, using default supertest port:', supertestPort);
    }
    return supertestPort;
  }

  // 转换任务数据为supertest请求格式
  changeCidaConfig(cidaConfig: any, isRemote: boolean, device_sn: string, 
    device_ip: string, test_cases: string[], enable_flash: boolean, 
    image_url: string, hm_test_branch: string): any {
    try { 
      // 保留原始数据结构
      const transformedConfig= { ...cidaConfig };
      
      // 替换device_sn和device_ip到deploy里面第一个节点的localdevice
      if (transformedConfig.deploy && transformedConfig.deploy.length > 0) {
        const localDevice = transformedConfig.deploy[0].localdevice || {};
        localDevice.sn = device_sn;
        localDevice.ip = device_ip;
        transformedConfig.deploy[0].localdevice = localDevice;
      }

      if (transformedConfig.test && transformedConfig.test.testlist && transformedConfig.test.testlist.selector) {
        transformedConfig.test.testlist.selector.ulist = test_cases;
      }

      if (isRemote) {
        // 处理刷机选项
        if (transformedConfig.deploy && transformedConfig.deploy.length > 0) {
          transformedConfig.deploy[0].update_image = enable_flash ? 'y' : 'n';
        }
        
        // 处理镜像URL
        if (enable_flash && transformedConfig.build && transformedConfig.build.length > 0) {
          if (!transformedConfig.build[0].channel) {
            transformedConfig.build[0].channel = {};
          }
          transformedConfig.build[0].channel.shared_url = image_url;
        }
        
        // 处理分支选项
        if (hm_test_branch) {
          if (transformedConfig.test && !transformedConfig.test.coderepo) {
            transformedConfig.test.coderepo = {};
          }
          if (transformedConfig.test && transformedConfig.test.coderepo) {
            transformedConfig.test.coderepo.branch = hm_test_branch;
          }
        }
      }

      
      this.logger.log('Transformed task data:', JSON.stringify(transformedConfig, null, 2));
      
      return transformedConfig;
    } catch (error) {
      this.logger.error('Failed to transform task data:', error);
      throw error;
    }
  }

  // 发送请求给supertest
  async sendRequestToSupertest(url: string, data: any): Promise<any> {
    try {
      this.logger.log('Axios post to:', url);
      const sendData = {
        'config': data,
        'submitter': ''
      }
      this.logger.log('Request data:', JSON.stringify(sendData, null, 2));
      
      const response = await axios.post(url, sendData, {
        timeout: 30000,
        proxy: false
      });
      this.logger.log('Supertest response received:', JSON.stringify(response.data, null, 2));
      return response;
    } catch (error) {
      this.logger.error('Failed to send task to supertest:', error);
      this.logger.error('Error details:', error.message);
      return null;
    }
  }

  // 停止任务
  async stopTask(forwarderId: string, taskId: number) {
    this.logger.log('=== Stopping task ===');
    this.logger.log('Forwarder ID:', forwarderId);
    this.logger.log('Task ID:', taskId);
    
    try {
      // 获取转发器信息
      const forwarder = await this.getForwarderById(forwarderId);
      if (!forwarder) {
        this.logger.error('Forwarder not found');
        return { success: false, message: 'Forwarder not found' };
      }
      
      // 构建停止任务的请求
      const supertestPort = forwarder.supertest_port || 48515;
      const supertestHost = forwarder.host || 'localhost';
      const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/stop`;
      
      this.logger.log('Stopping task via supertest:', supertestUrl);
      
      const response = await axios.post(supertestUrl, { taskId }, {
        timeout: 10000
      });
      
      this.logger.log('Task stop response:', JSON.stringify(response.data, null, 2));
      
      return {
        success: true,
        message: `Task ${taskId} stopped`,
        taskId
      };
    } catch (error) {
      this.logger.error('Failed to stop task:', error);
      // 即使supertest调用失败，也要返回成功，因为我们已经更新了任务状态
      return {
        success: true,
        message: `Task ${taskId} marked as cancelled`,
        taskId
      };
    }
  }

  // 暂停任务
  async pauseTask(forwarderId: string, taskId: number) {
    this.logger.log('=== Pausing task ===');
    this.logger.log('Forwarder ID:', forwarderId);
    this.logger.log('Task ID:', taskId);
    
    try {
      // 获取转发器信息
      const forwarder = await this.getForwarderById(forwarderId);
      if (!forwarder) {
        this.logger.error('Forwarder not found');
        return { success: false, message: 'Forwarder not found' };
      }
      
      // 构建暂停任务的请求
      const supertestPort = forwarder.supertest_port || 48515;
      const supertestHost = forwarder.host || 'localhost';
      const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/pause`;
      
      this.logger.log('Pausing task via supertest:', supertestUrl);
      
      const response = await axios.post(supertestUrl, { taskId }, {
        timeout: 10000
      });
      
      this.logger.log('Task pause response:', JSON.stringify(response.data, null, 2));
      
      return {
        success: true,
        message: `Task ${taskId} paused`,
        taskId
      };
    } catch (error) {
      this.logger.error('Failed to pause task:', error);
      // 即使supertest调用失败，也要返回成功，因为我们已经更新了任务状态
      return {
        success: true,
        message: `Task ${taskId} marked as paused`,
        taskId
      };
    }
  }

  // 继续任务
  async resumeTask(forwarderId: string, taskId: number) {
    this.logger.log('=== Resuming task ===');
    this.logger.log('Forwarder ID:', forwarderId);
    this.logger.log('Task ID:', taskId);
    
    try {
      // 获取转发器信息
      const forwarder = await this.getForwarderById(forwarderId);
      if (!forwarder) {
        this.logger.error('Forwarder not found');
        return { success: false, message: 'Forwarder not found' };
      }
      
      // 构建继续任务的请求
      const supertestPort = forwarder.supertest_port || 48515;
      const supertestHost = forwarder.host || 'localhost';
      const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/resume`;
      
      this.logger.log('Resuming task via supertest:', supertestUrl);
      
      const response = await axios.post(supertestUrl, { taskId }, {
        timeout: 10000
      });
      
      this.logger.log('Task resume response:', JSON.stringify(response.data, null, 2));
      
      return {
        success: true,
        message: `Task ${taskId} resumed`,
        taskId
      };
    } catch (error) {
      this.logger.error('Failed to resume task:', error);
      // 即使supertest调用失败，也要返回成功，因为我们已经更新了任务状态
      return {
        success: true,
        message: `Task ${taskId} marked as running`,
        taskId
      };
    }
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

  // 执行刷机操作
  async executeFlash(options: {
    isRemote: boolean;
    imageUrl: string;
    taskId: string;
    forwarderId?: string;
  }): Promise<{ success: boolean; message: string }> {
    const { isRemote, imageUrl, taskId, forwarderId } = options;
    
    this.logger.log(`[${taskId}] === Starting flash operation ===`);
    this.logger.log(`[${taskId}] Is Remote: ${isRemote}`);
    this.logger.log(`[${taskId}] Image URL: ${imageUrl}`);
    
    const flashTimeout = parseInt(process.env.FLASH_TIMEOUT || '600', 10) * 1000;
    
    try {
      let result: { success: boolean; message: string };
      
      if (isRemote) {
        result = await this.flashRemoteDevice({
          imageUrl,
          taskId,
          forwarderId,
          timeout: flashTimeout,
        });
      } else {
        result = await this.flashLocalDevice({
          imageUrl,
          taskId,
          timeout: flashTimeout,
        });
      }
      
      if (result.success) {
        this.logger.log(`[${taskId}] Flash completed successfully`);
      } else {
        this.logger.error(`[${taskId}] Flash failed: ${result.message}`);
      }
      
      this.logger.log(`[${taskId}] === Flash operation finished ===`);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`[${taskId}] Flash operation error: ${errorMessage}`);
      return { success: false, message: `Flash error: ${errorMessage}` };
    }
  }

  // 本地设备刷机 - 调用本地刷机服务
  private async flashLocalDevice(options: {
    imageUrl: string;
    taskId: string;
    timeout: number;
  }): Promise<{ success: boolean; message: string }> {
    const { imageUrl, taskId, timeout } = options;
    
    this.logger.log(`[${taskId}] Flashing local device via local flash service`);
    
    const localFlashUrl = process.env.LOCAL_FLASH_SERVICE_URL || 'http://localhost:8081';
    const flashApiUrl = `${localFlashUrl}/api/flash`;
    
    this.logger.log(`[${taskId}] Local flash service URL: ${flashApiUrl}`);
    
    try {
      const response = await axios.post(flashApiUrl, {
        image_url: imageUrl,
        task_id: taskId,
      }, {
        timeout: timeout,
        proxy: false,
      });
      
      this.logger.log(`[${taskId}] Local flash response:`, JSON.stringify(response.data, null, 2));
      
      if (response.data && response.data.success) {
        return { success: true, message: 'Local device flash completed' };
      } else {
        return { 
          success: false, 
          message: response.data?.message || 'Local flash service returned failure' 
        };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`[${taskId}] Failed to call local flash service: ${errorMessage}`);
      return { success: false, message: `Local flash service error: ${errorMessage}` };
    }
  }

  // 远程设备刷机 - 通过Forwarder执行
  private async flashRemoteDevice(options: {
    imageUrl: string;
    taskId: string;
    forwarderId?: string;
    timeout: number;
  }): Promise<{ success: boolean; message: string }> {
    const { imageUrl, taskId, forwarderId, timeout } = options;
    
    this.logger.log(`[${taskId}] Flashing remote device via forwarder`);
    
    let targetForwarderId: string = forwarderId || '';
    if (!targetForwarderId) {
      const forwarders = await this.getForwarders();
      const onlineForwarder = forwarders.find(f => f.status === 'online');
      if (!onlineForwarder) {
        return { success: false, message: 'No online forwarder available for flash' };
      }
      targetForwarderId = onlineForwarder.forwarder_id;
    }
    
    const forwarder = await this.getForwarderById(targetForwarderId);
    if (!forwarder) {
      return { success: false, message: `Forwarder ${targetForwarderId} not found` };
    }
    
    const forwarderHost = forwarder.host;
    const forwarderPort = forwarder.port || 8080;
    const flashApiUrl = `http://${forwarderHost}:${forwarderPort}/api/v1/flash`;
    
    this.logger.log(`[${taskId}] Forwarder flash URL: ${flashApiUrl}`);
    
    try {
      const response = await axios.post(flashApiUrl, {
        image_url: imageUrl,
        task_id: taskId,
      }, {
        timeout: timeout,
        proxy: false,
      });
      
      this.logger.log(`[${taskId}] Forwarder flash response:`, JSON.stringify(response.data, null, 2));
      
      if (response.data && response.data.success) {
        return { success: true, message: 'Remote device flash completed' };
      } else {
        return { 
          success: false, 
          message: response.data?.message || 'Forwarder flash returned failure' 
        };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`[${taskId}] Failed to call forwarder flash API: ${errorMessage}`);
      return { success: false, message: `Forwarder flash error: ${errorMessage}` };
    }
  }
}
