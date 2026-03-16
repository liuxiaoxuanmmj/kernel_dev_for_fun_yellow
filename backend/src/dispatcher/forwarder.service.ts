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
