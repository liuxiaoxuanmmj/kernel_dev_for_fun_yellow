import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AIAgentTask, AIAgentType, AITaskSource, AITaskStatus } from '../../generated/prisma/index.js';
import { CreateAIAgentTaskDto } from './dto/create-task.dto';
import { QueryAIAgentTaskDto } from './dto/query-task.dto';
import { UpdateAIAgentTaskDto } from './dto/update-task.dto';
import { AgentMonitorService } from './agent-monitor.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AIAgentService {
  private readonly logger = new Logger(AIAgentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly agentMonitorService: AgentMonitorService,
  ) {}

  async createTask(dto: CreateAIAgentTaskDto, userEmail: string): Promise<AIAgentTask> {
    const taskId = await this.generateTaskId();
    
    const task = await this.prisma.aIAgentTask.create({
      data: {
        taskId,
        agentType: dto.agentType,
        source: dto.source || AITaskSource.AUTO,
        result: dto.result,
        status: AITaskStatus.PENDING,
        createdBy: userEmail,
      },
    });

    this.logger.log(`Created AI agent task: ${task.taskId}`);
    return task;
  }

  async createTaskWithAuth(dto: CreateAIAgentTaskDto, username: string, password: string): Promise<AIAgentTask> {
    // 根据username查找用户（支持username或email）
    let user;
    if (username.includes('@')) {
      // 如果是email格式，直接用email查找
      user = await this.prisma.user.findUnique({
        where: { email: username },
      });
    } else {
      // 如果是username格式，用username查找
      user = await this.prisma.user.findFirst({
        where: { username: username },
      });
    }

    if (!user) {
      this.logger.warn(`User not found: ${username}`);
      throw new UnauthorizedException('用户不存在');
    }

    // 验证密码
    if (!user.password) {
      this.logger.warn(`User has no password: ${username}`);
      throw new UnauthorizedException('该账号未设置密码，请使用企业账号登录');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      this.logger.warn(`Invalid password for user: ${username}`);
      throw new UnauthorizedException('密码错误');
    }

    // 用户认证成功，使用用户的email创建任务
    const taskId = await this.generateTaskId();
    
    const task = await this.prisma.aIAgentTask.create({
      data: {
        taskId,
        agentType: dto.agentType,
        source: dto.source || AITaskSource.AUTO,
        result: dto.result,
        status: AITaskStatus.PENDING,
        createdBy: user.email,
      },
    });

    this.logger.log(`Created AI agent task for user ${user.email}: ${task.taskId}`);
    return task;
  }

  async getTaskList(query: QueryAIAgentTaskDto): Promise<{
    items: AIAgentTask[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { 
      taskId, 
      agentType, 
      source, 
      status, 
      reviewResult, 
      result, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 20 
    } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (taskId) {
      where.taskId = { contains: taskId };
    }
    if (agentType && agentType.length > 0) {
      where.agentType = { in: agentType };
    }
    if (source && source.length > 0) {
      where.source = { in: source };
    }
    if (status) where.status = status;
    if (reviewResult && reviewResult.length > 0) {
      where.reviewResult = { in: reviewResult };
    }
    if (result) {
      where.result = { contains: result };
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    this.logger.log('Filter conditions: ' + JSON.stringify(where));
    this.logger.log('Query params: ' + JSON.stringify({ taskId, agentType, source, status, reviewResult, result, startDate, endDate, page, limit }));

    const [items, total] = await Promise.all([
      this.prisma.aIAgentTask.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.aIAgentTask.count({ where }),
    ]);

    this.logger.log(`Found ${total} tasks matching filter conditions`);

    return { items, total, page, limit };
  }

  async getTaskById(id: bigint): Promise<AIAgentTask> {
    const task = await this.prisma.aIAgentTask.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    return task;
  }

  async updateTask(id: bigint, dto: UpdateAIAgentTaskDto, userEmail?: string): Promise<AIAgentTask> {
    const task = await this.prisma.aIAgentTask.update({
      where: { id },
      data: {
        ...dto,
        completedAt: dto.status === AITaskStatus.COMPLETED || dto.status === AITaskStatus.FAILED
          ? new Date()
          : undefined,
        reviewedAt: dto.reviewResult ? new Date() : undefined,
        reviewedBy: dto.reviewResult ? userEmail : undefined,
      },
    });

    this.logger.log(`Updated AI agent task: ${task.taskId}`);
    return task;
  }

  async deleteTask(id: bigint): Promise<AIAgentTask> {
    const task = await this.prisma.aIAgentTask.delete({
      where: { id },
    });

    this.logger.log(`Deleted AI agent task: ${task.taskId}`);
    return task;
  }

  async startTask(id: bigint): Promise<AIAgentTask> {
    return this.updateTask(id, { status: AITaskStatus.RUNNING });
  }

  async stopTask(id: bigint): Promise<AIAgentTask> {
    return this.updateTask(id, { status: AITaskStatus.COMPLETED });
  }

  /**
   * 获取所有智能体状态
   * 改造说明：从AgentMonitorService获取状态，而不是直接查询数据库
   * AgentMonitorService会定时检查任务列表，根据任务的创建时间和类型动态更新智能体的运行状态
   */
  async getAgentStatus(): Promise<{
    agentType: AIAgentType;
    status: 'running' | 'stopped';
    taskCount: number;
  }[]> {
    // 原有逻辑（已注释）：
    // const agents = [AIAgentType.GENERATE, AIAgentType.REVIEW, AIAgentType.FIX];
    // const result: {
    //   agentType: AIAgentType;
    //   status: 'running' | 'stopped';
    //   taskCount: number;
    // }[] = [];
    //
    // for (const agentType of agents) {
    //   const runningCount = await this.prisma.aIAgentTask.count({
    //     where: {
    //       agentType,
    //       status: AITaskStatus.RUNNING,
    //     },
    //   });
    //
    //   result.push({
    //     agentType,
    //     status: runningCount > 0 ? 'running' : 'stopped',
    //     taskCount: runningCount,
    //   });
    // }
    //
    // return result;

    // 新逻辑：从AgentMonitorService获取状态
    return this.agentMonitorService.getAllAgentStatuses();
  }

  async getStatistics(): Promise<{
    generateCount: number;
    reviewIssueCount: number;
    fixIssueCount: number;
    generateAdopted: number;
    reviewAdopted: number;
    fixAdopted: number;
  }> {
    const generateCount = await this.prisma.aIAgentTask.count({
      where: { agentType: AIAgentType.GENERATE, status: AITaskStatus.COMPLETED },
    });

    const reviewIssueCount = await this.prisma.aIAgentTask.count({
      where: { agentType: AIAgentType.REVIEW, status: AITaskStatus.COMPLETED },
    });

    const fixIssueCount = await this.prisma.aIAgentTask.count({
      where: { agentType: AIAgentType.FIX, status: AITaskStatus.COMPLETED },
    });

    return {
      generateCount,
      reviewIssueCount,
      fixIssueCount,
      generateAdopted: Math.floor(generateCount * 0.8),
      reviewAdopted: Math.floor(reviewIssueCount * 0.7),
      fixAdopted: Math.floor(fixIssueCount * 0.9),
    };
  }

  private async generateTaskId(): Promise<string> {
    const maxTask = await this.prisma.aIAgentTask.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    
    if (!maxTask) {
      return '1';
    }
    
    return (Number(maxTask.id) + 1).toString();
  }
}
