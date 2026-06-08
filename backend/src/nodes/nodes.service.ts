import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SshService, type NodeStats } from './ssh.service.js';
import { Cron } from '@nestjs/schedule';

export interface CreateNodeDto {
  hostname: string;
  ipAddress: string;
  description?: string;
  createdBy?: string | null;
  isWorkerEnabled?: boolean;
  maxConcurrentDevices?: number;
  isMasterNode?: boolean;
  masterIp?: string;
  sshUsername?: string;
  sshPassword?: string;
  sshPort?: number;
  osType?: string;
  isDocker?: boolean;
  dockerContainerName?: string;
  enabled?: boolean;
}

export interface UpdateNodeDto {
  name?: string;
  description?: string;
  isWorkerEnabled?: boolean;
  maxConcurrentDevices?: number;
  sshUsername?: string;
  sshPassword?: string;
  sshPort?: number;
  osType?: string;
  isDocker?: boolean;
  dockerContainerName?: string;
  enabled?: boolean;
}

export interface LoadReportDto {
  cpuUsagePercent: number;        // CPU使用率(0-100)
  memoryUsagePercent: number;     // 内存使用率(0-100)
  storageUsagePercent: number;    // 存储使用率(0-100)
  cpuCores: number;               // CPU核心数
  memoryUsedBytes: bigint;        // 已使用内存字节数
  memoryTotalBytes: bigint;       // 总内存字节数
  storageUsedBytes: bigint;       // 已使用存储字节数
  storageTotalBytes: bigint;      // 总存储字节数
}

@Injectable()
export class NodesService implements OnModuleInit {
  private readonly logger = new Logger(NodesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sshService: SshService,
  ) {}

  onModuleInit() {
    this.logger.log('[NodesService] 模块初始化完成，定时心跳任务已启用');
  }

  /**
   * 每15分钟执行一次自动心跳
   * 更新所有启用的节点的心跳时间和负载评分
   */
  @Cron('0 */15 * * * *')
  async automaticHeartbeat() {
    this.logger.log('[automaticHeartbeat] 执行15分钟自动心跳');
    
    try {
      // 获取所有启用的节点
      const nodes = await this.prisma.node.findMany({
        where: { enabled: true },
        select: { id: true },
      });
      
      if (nodes.length === 0) {
        this.logger.log('[automaticHeartbeat] 没有启用的节点');
        return;
      }
      
      this.logger.log(`[automaticHeartbeat] 发现 ${nodes.length} 个启用的节点，开始发送心跳`);
      
      // 并行执行所有节点的心跳
      const promises = nodes.map(async (node) => {
        try {
          await this.heartbeat(Number(node.id));
        } catch (error) {
          this.logger.warn(`[automaticHeartbeat] 节点 ${node.id} 心跳失败: ${error.message}`);
        }
      });
      
      await Promise.all(promises);
      
      this.logger.log(`[automaticHeartbeat] 完成 ${nodes.length} 个节点的心跳更新`);
    } catch (error) {
      this.logger.error(`[automaticHeartbeat] 自动心跳任务失败: ${error.message}`);
    }
  }

  async create(data: CreateNodeDto) {
    this.logger.log(`[create] 创建节点: ${data.hostname}`);
    const node = await this.prisma.node.create({
      data: {
        hostname: data.hostname,
        ipAddress: data.ipAddress,
        description: data.description,
        createdBy: data.createdBy,
        isWorkerEnabled: data.isWorkerEnabled ?? true,
        maxConcurrentDevices: data.maxConcurrentDevices ?? 4,
        isMasterNode: data.isMasterNode ?? false,
        masterIp: data.masterIp,
        sshUsername: data.sshUsername,
        sshPassword: data.sshPassword,
        sshPort: data.sshPort ?? 22,
        osType: data.osType,
        isDocker: data.isDocker ?? false,
        dockerContainerName: data.dockerContainerName,
        enabled: data.enabled ?? true,
      },
    });

    // 创建后异步发送一次心跳（不阻塞节点创建）
    setTimeout(async () => {
      try {
        this.logger.log(`[create] 新节点 ${data.hostname} 创建成功，发送初始心跳`);
        await this.heartbeat(Number(node.id));
      } catch (error) {
        this.logger.warn(`[create] 新节点 ${data.hostname} 初始心跳发送失败: ${error.message}`);
      }
    }, 2000);

    return node;
  }

  async findAll() {
    this.logger.log('[findAll] 查询所有节点');
    return this.prisma.node.findMany({
      orderBy: { createdAt: 'desc' },
      include: { creator: { select: { username: true, email: true } } },
    });
  }

  async findOne(id: number) {
    this.logger.log(`[findOne] 查询节点: ${id}`);
    return this.prisma.node.findUnique({
      where: { id: BigInt(id) },
      include: { creator: { select: { username: true, email: true } } },
    });
  }

  async update(id: number, data: UpdateNodeDto) {
    this.logger.log(`[update] 更新节点: ${id}`);
    return this.prisma.node.update({
      where: { id: BigInt(id) },
      data,
    });
  }

  async remove(id: number) {
    this.logger.log(`[remove] 删除节点: ${id}`);
    return this.prisma.node.delete({
      where: { id: BigInt(id) },
    });
  }

  async heartbeat(id: number) {
    this.logger.log(`[heartbeat] 节点心跳: ${id}`);
    
    const node = await this.findOne(id);
    if (!node) {
      this.logger.warn(`[heartbeat] 节点不存在: ${id}`);
      return null;
    }
    
    let loadScore = 95; // 默认高分95
    let updateData: Record<string, unknown> = { 
      lastHeartbeat: new Date(),
      loadScore,
    };
    
    if (node.sshUsername && node.ipAddress) {
      try {
        const stats = await this.sshService.getNodeStats(node);
        
        // 基础评分：基于系统资源使用率（CPU、内存、存储）
        const baseScore = Math.round(100 - (stats.cpuUsage * 0.4 + stats.memUsage * 0.4 + stats.storagePercent * 0.2));
        
        // 任务负载评分：基于当前任务数/最大并发数
        const maxDevices = node.maxConcurrentDevices || 4;
        const currentTasks = node.currentDeviceCount || 0;
        const taskLoadScore = Math.round(100 - (currentTasks / maxDevices) * 50);
        
        // 如果任务数已达最大，评分设为0
        const finalScore = currentTasks >= maxDevices ? 0 : Math.round((baseScore + taskLoadScore) / 2);
        
        loadScore = finalScore;
        
        // 保存详细统计信息
        updateData = {
          lastHeartbeat: new Date(),
          loadScore,
          totalMemoryBytes: BigInt(stats.totalMemory),
          usedMemoryBytes: BigInt(stats.usedMemory),
          totalStorageBytes: BigInt(stats.totalSpace),
          usedStorageBytes: BigInt(stats.usedSpace),
          cpuUsagePercent: stats.cpuUsage,
          totalCpuCores: stats.deviceCount > 0 ? stats.deviceCount * 2 : null,
        };
      } catch (error) {
        this.logger.warn(`[heartbeat] 获取节点 ${node.hostname} 统计信息失败，使用默认评分: ${error.message}`);
        // 使用任务负载计算评分
        const maxDevices = node.maxConcurrentDevices || 4;
        const currentTasks = node.currentDeviceCount || 0;
        loadScore = currentTasks >= maxDevices ? 0 : Math.round(100 - (currentTasks / maxDevices) * 50);
      }
    } else {
      // 没有SSH信息，使用任务负载计算评分
      const maxDevices = node.maxConcurrentDevices || 4;
      const currentTasks = node.currentDeviceCount || 0;
      loadScore = currentTasks >= maxDevices ? 0 : Math.round(100 - (currentTasks / maxDevices) * 50);
    }
    
    return this.prisma.node.update({
      where: { id: BigInt(id) },
      data: updateData,
    });
  }

  async getOnlineNodes() {
    this.logger.log('[getOnlineNodes] 获取在线节点');
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
    return this.prisma.node.findMany({
      where: {
        lastHeartbeat: { gte: fifteenMinutesAgo },
      },
      include: { creator: { select: { username: true, email: true } } },
    });
  }

  async getIdleNodes() {
    this.logger.log('[getIdleNodes] 获取空闲节点');
    const now = new Date();
    const heartbeatTimeout = new Date(now.getTime() - 15 * 60 * 1000); // 与定时心跳周期一致
    return this.prisma.node.findMany({
      where: {
        isWorkerEnabled: true,
        lastHeartbeat: { gte: heartbeatTimeout },
      },
      include: { creator: { select: { username: true, email: true } } },
    });
  }

  async reportLoad(id: number, data: LoadReportDto) {
    this.logger.log(`[reportLoad] 节点负载上报: ${id}`);
    
    await this.prisma.nodeLoadHistory.create({
      data: {
        nodeId: BigInt(id),
        cpuUsagePercent: data.cpuUsagePercent,
        memoryUsagePercent: data.memoryUsagePercent,
        storageUsagePercent: data.storageUsagePercent,
        cpuCores: data.cpuCores,
        memoryUsedBytes: data.memoryUsedBytes,
        memoryTotalBytes: data.memoryTotalBytes,
        storageUsedBytes: data.storageUsedBytes,
        storageTotalBytes: data.storageTotalBytes,
      },
    });

    return this.prisma.node.update({
      where: { id: BigInt(id) },
      data: {
        lastHeartbeat: new Date(),
        totalCpuCores: data.cpuCores,
        totalMemoryBytes: data.memoryTotalBytes,
        totalStorageBytes: data.storageTotalBytes,
      },
    });
  }

  async getLoadHistory(id: number, minutes: number = 30) {
    this.logger.log(`[getLoadHistory] 获取节点负载历史: ${id}, 最近${minutes}分钟`);
    const startTime = new Date(Date.now() - minutes * 60 * 1000);
    return this.prisma.nodeLoadHistory.findMany({
      where: {
        nodeId: BigInt(id),
        timestamp: { gte: startTime },
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  async calculateLoadScore(id: number, minutes: number = 5) {
    this.logger.log(`[calculateLoadScore] 计算节点负载评分: ${id}, 最近${minutes}分钟`);
    const startTime = new Date(Date.now() - minutes * 60 * 1000);
    const history = await this.prisma.nodeLoadHistory.findMany({
      where: {
        nodeId: BigInt(id),
        timestamp: { gte: startTime },
      },
    });

    if (history.length === 0) {
      this.logger.log(`[calculateLoadScore] 没有找到负载历史数据`);
      return { success: false, message: '没有找到负载历史数据' };
    }

    const avgCpu = history.reduce((sum, h) => sum + h.cpuUsagePercent, 0) / history.length;
    const avgMemory = history.reduce((sum, h) => sum + h.memoryUsagePercent, 0) / history.length;
    const avgStorage = history.reduce((sum, h) => sum + h.storageUsagePercent, 0) / history.length;

    // 评分规则：越大越好，满分100
    // 公式：100 - (CPU使用率 * 0.4 + 内存使用率 * 0.4 + 存储使用率 * 0.2)
    // 使用率越低，评分越高
    const loadScore = Math.round(100 - (avgCpu * 0.4 + avgMemory * 0.4 + avgStorage * 0.2));

    await this.prisma.node.update({
      where: { id: BigInt(id) },
      data: { loadScore },
    });

    return { success: true, message: `负载评分计算完成: ${loadScore}` };
  }

  async selectBestWorker(): Promise<any | null> {
    this.logger.log('[selectBestWorker] 选择最佳Worker节点');
    
    const now = new Date();
    const heartbeatTimeout = new Date(now.getTime() - 15 * 60 * 1000); // 与定时心跳周期一致
    
    const workers = await this.prisma.node.findMany({
      where: {
        isWorkerEnabled: true,
        lastHeartbeat: { gte: heartbeatTimeout },
        loadScore: { gt: 0 }, // 过滤掉负载已满的节点（评分为0）
      },
      orderBy: { loadScore: 'desc' },
      take: 1,
      include: { creator: { select: { username: true, email: true } } },
    });

    return workers.length > 0 ? workers[0] : null;
  }

  async getNodesLoadStats() {
    this.logger.log('[getNodesLoadStats] 获取所有节点负载统计');
    const nodes = await this.prisma.node.findMany({
      orderBy: { loadScore: 'desc' },
      include: { creator: { select: { username: true, email: true } } },
    });

    const nodesWithStats = await Promise.all(
      nodes.map(async (node) => {
        try {
          if (node.sshUsername && node.ipAddress) {
            const stats = await this.sshService.getNodeStats(node);
            return {
              ...node,
              totalCpuCores: stats.deviceCount > 0 ? stats.deviceCount * 2 : null,
              totalMemoryBytes: stats.totalMemory > 0 ? BigInt(stats.totalMemory) : null,
              totalStorageBytes: BigInt(stats.totalSpace),
              usedMemoryBytes: BigInt(stats.usedMemory),
              usedStorageBytes: BigInt(stats.usedSpace),
              cpuUsagePercent: Math.round(stats.cpuUsage),
              memoryUsagePercent: Math.round(stats.memUsage),
              storageUsagePercent: Math.round(stats.storagePercent),
              // 评分规则：越大越好，满分100
              loadScore: Math.round(100 - (stats.cpuUsage * 0.4 + stats.memUsage * 0.4 + stats.storagePercent * 0.2)),
            };
          }
        } catch (error) {
          this.logger.warn(`[getNodesLoadStats] 获取节点 ${node.hostname} 统计信息失败: ${error.message}`);
          // 如果无法获取统计信息，设置默认高分90分（假设节点健康）
          return {
            ...node,
            loadScore: 90,
          };
        }
        // 如果没有SSH信息，设置默认高分95分
        return {
          ...node,
          loadScore: 95,
        };
      })
    );

    return nodesWithStats;
  }

  async getNodeStatusViaSsh(id: number): Promise<NodeStats | null> {
    this.logger.log(`[getNodeStatusViaSsh] 通过SSH获取节点状态: ${id}`);
    const node = await this.findOne(id);
    if (!node) {
      this.logger.warn(`[getNodeStatusViaSsh] 节点不存在: ${id}`);
      return null;
    }
    
    if (!node.sshUsername || !node.ipAddress) {
      this.logger.warn(`[getNodeStatusViaSsh] 节点缺少SSH连接信息: ${id}`);
      return null;
    }

    try {
      const stats = await this.sshService.getNodeStats(node);
      
      await this.prisma.node.update({
        where: { id: BigInt(id) },
        data: {
          lastHeartbeat: new Date(),
        },
      });

      return stats;
    } catch (error) {
      this.logger.error(`[getNodeStatusViaSsh] 获取节点状态失败: ${id}, 错误: ${error.message}`);
      return null;
    }
  }

  async getAllNodesStatusViaSsh() {
    this.logger.log('[getAllNodesStatusViaSsh] 通过SSH获取所有节点状态');
    const nodes = await this.findAll();
    const results = await Promise.all(
      nodes.map(async (node) => {
        try {
          if (!node.sshUsername || !node.ipAddress) {
            return { nodeId: Number(node.id), stats: null, success: false, message: '缺少SSH连接信息' };
          }
          const stats = await this.sshService.getNodeStats(node);
          await this.prisma.node.update({
            where: { id: node.id },
            data: {
              lastHeartbeat: new Date(),
            },
          });
          return { nodeId: Number(node.id), stats, success: true };
        } catch (error) {
          this.logger.error(`[getAllNodesStatusViaSsh] 获取节点 ${node.id} 状态失败: ${error.message}`);
          return { nodeId: Number(node.id), stats: null, success: false, message: error.message };
        }
      })
    );
    return results;
  }

  async executeSshCommand(id: number, command: string): Promise<{ success: boolean; output?: string; error?: string }> {
    this.logger.log(`[executeSshCommand] 执行SSH命令: nodeId=${id}, command=${command}`);
    try {
      const node = await this.findOne(id);
      if (!node) {
        return { success: false, error: '节点不存在' };
      }
      if (!node.sshUsername || !node.ipAddress) {
        return { success: false, error: '节点未配置SSH连接信息' };
      }

      const output = await this.sshService.executeCommand(node, command, node.isDocker, node.dockerContainerName || 'robot');
      return { success: true, output };
    } catch (error) {
      this.logger.error(`[executeSshCommand] 执行SSH命令失败: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  async createSshSession(id: number): Promise<string> {
    this.logger.log(`[createSshSession] 创建SSH会话: ${id}`);
    const node = await this.findOne(id);
    if (!node) {
      throw new Error('节点不存在');
    }
    if (!node.sshUsername || !node.ipAddress) {
      throw new Error('节点未配置SSH连接信息');
    }

    await this.sshService.createSession(node);
    
    // 等待shell初始化并获取初始输出
    return new Promise((resolve) => {
      setTimeout(() => {
        const output = this.sshService.getSessionOutput(node.id);
        resolve(output);
      }, 1000);
    });
  }

  async executeInSshSession(id: number, command: string): Promise<void> {
    this.logger.log(`[executeInSshSession] 在会话中执行命令: ${id}, ${command}`);
    const node = await this.findOne(id);
    if (!node) {
      throw new Error('节点不存在');
    }

    return this.sshService.executeInSession(node.id, command);
  }

  async getSshSessionOutput(id: number): Promise<string> {
    this.logger.log(`[getSshSessionOutput] 获取SSH会话输出: ${id}`);
    const node = await this.findOne(id);
    if (!node) {
      throw new Error('节点不存在');
    }

    return this.sshService.getSessionOutputAndClear(node.id);
  }

  async closeSshSession(id: number): Promise<void> {
    this.logger.log(`[closeSshSession] 关闭SSH会话: ${id}`);
    const node = await this.findOne(id);
    if (!node) {
      throw new Error('节点不存在');
    }

    this.sshService.closeSession(node.id);
  }
}
