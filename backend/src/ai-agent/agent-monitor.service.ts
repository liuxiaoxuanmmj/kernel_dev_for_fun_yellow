import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { AIAgentType, AITaskStatus } from '../../generated/prisma/index.js';
import { AgentStatus, AgentStatusData } from './interfaces/agent-monitor.interface';

/**
 * 智能体状态监控服务
 * 负责定时检查任务列表，根据任务的创建时间和类型动态更新智能体的运行状态
 */
@Injectable()
export class AgentMonitorService implements OnModuleInit {
  private readonly logger = new Logger(AgentMonitorService.name);

  // 常量配置
  private readonly CHECK_INTERVAL = 10000; // 检查间隔：10秒
  private readonly STOP_THRESHOLD = 1800000; // 停止阈值：1800000毫秒（30分钟）
  private readonly CACHE_KEY_PREFIX = 'agent:status:'; // 缓存键前缀
  private readonly CACHE_TTL = 300; // 缓存TTL：300秒（5分钟）
  private readonly LAST_ACTIVITY_KEY_PREFIX = 'agent:last_activity:'; // 最后活动时间键前缀

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  /**
   * 模块初始化时启动监控
   */
  async onModuleInit() {
    this.logger.log('AgentMonitorService initialized, starting monitoring...');
    await this.startMonitoring();
  }

  /**
   * 启动监控任务
   */
  private async startMonitoring() {
    // 初始化时立即执行一次
    await this.monitorAgentStatus();
    this.logger.log('Agent monitoring started successfully');
  }

  /**
   * 定时监控智能体状态
   * 每10秒执行一次
   */
  @Cron(CronExpression.EVERY_10_SECONDS)
  async monitorAgentStatus() {
    try {
      const agents = [AIAgentType.GENERATE, AIAgentType.REVIEW, AIAgentType.FIX];

      for (const agentType of agents) {
        await this.updateAgentStatus(agentType);
      }

      this.logger.debug('Agent status monitoring completed');
    } catch (error) {
      this.logger.error('Error monitoring agent status:', error);
    }
  }

  /**
   * 更新单个智能体的状态
   * @param agentType 智能体类型
   */
  private async updateAgentStatus(agentType: AIAgentType): Promise<void> {
    try {
      // 查询最近10分钟内的任务记录（限制返回1条，检查是否有新任务）
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      const latestTask = await this.prisma.aIAgentTask.findFirst({
        where: {
          agentType,
          createdAt: {
            gte: tenMinutesAgo,
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // 从Redis缓存中获取最后活动时间
      const lastActivityKey = `${this.LAST_ACTIVITY_KEY_PREFIX}${agentType}`;
      const client = this.redisService.getClient();
      const lastActivityTimeStr = await client.get(lastActivityKey);
      const lastActivityTime = lastActivityTimeStr ? new Date(lastActivityTimeStr).getTime() : 0;

      // 判断是否有新任务
      let hasNewTask = false;
      let currentLastActivityTime = lastActivityTime;

      if (latestTask) {
        const taskCreateTime = latestTask.createdAt.getTime();
        // 如果任务创建时间晚于最后活动时间，说明有新任务
        if (taskCreateTime > lastActivityTime) {
          hasNewTask = true;
          currentLastActivityTime = taskCreateTime;
          // 更新最后活动时间到Redis
          await client.set(lastActivityKey, latestTask.createdAt.toISOString());
        }
      }

      // 计算当前状态
      const now = Date.now();
      const timeSinceLastActivity = now - currentLastActivityTime;
      const status = timeSinceLastActivity < this.STOP_THRESHOLD ? 'running' : 'stopped';

      // 查询当前运行中的任务数量
      const taskCount = await this.prisma.aIAgentTask.count({
        where: {
          agentType,
          status: AITaskStatus.RUNNING,
        },
      });

      // 构建状态数据对象
      const statusData: AgentStatusData = {
        agentType,
        status,
        taskCount,
        lastActivityTime: currentLastActivityTime > 0 ? new Date(currentLastActivityTime).toISOString() : undefined,
        updatedAt: new Date().toISOString(),
      };

      // 缓存状态数据到Redis
      const cacheKey = `${this.CACHE_KEY_PREFIX}${agentType}`;
      await client.setex(cacheKey, this.CACHE_TTL, JSON.stringify(statusData));

      this.logger.debug(
        `Updated agent status: ${agentType} - status: ${status}, taskCount: ${taskCount}, lastActivityTime: ${statusData.lastActivityTime}`,
      );
    } catch (error) {
      this.logger.error(`Error updating agent status for ${agentType}:`, error);
    }
  }

  /**
   * 查询单个智能体状态
   * @param agentType 智能体类型
   * @returns 智能体状态
   */
  async getAgentStatus(agentType: AIAgentType): Promise<AgentStatus> {
    try {
      const cacheKey = `${this.CACHE_KEY_PREFIX}${agentType}`;
      const client = this.redisService.getClient();
      const cachedData = await client.get(cacheKey);

      if (cachedData) {
        const statusData: AgentStatusData = JSON.parse(cachedData);
        return {
          agentType: statusData.agentType,
          status: statusData.status,
          taskCount: statusData.taskCount,
        };
      }

      // 缓存未命中时返回默认状态
      return {
        agentType,
        status: 'stopped',
        taskCount: 0,
      };
    } catch (error) {
      this.logger.error(`Error getting agent status for ${agentType}:`, error);
      // 出错时返回默认状态
      return {
        agentType,
        status: 'stopped',
        taskCount: 0,
      };
    }
  }

  /**
   * 查询所有智能体状态
   * @returns 所有智能体状态数组
   */
  async getAllAgentStatuses(): Promise<AgentStatus[]> {
    const agents = [AIAgentType.GENERATE, AIAgentType.REVIEW, AIAgentType.FIX];

    try {
      const statuses = await Promise.all(
        agents.map(agentType => this.getAgentStatus(agentType)),
      );
      return statuses;
    } catch (error) {
      this.logger.error('Error getting all agent statuses:', error);
      // 出错时返回所有智能体的默认状态
      return agents.map(agentType => ({
        agentType,
        status: 'stopped' as const,
        taskCount: 0,
      }));
    }
  }
}
