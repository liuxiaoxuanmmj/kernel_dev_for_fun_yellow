import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AIAgentTask, AIAgentType, AITaskSource, AITaskStatus } from '../../generated/prisma/index.js';
import { CreateAIAgentTaskDto } from './dto/create-task.dto';
import { QueryAIAgentTaskDto } from './dto/query-task.dto';
import { UpdateAIAgentTaskDto } from './dto/update-task.dto';

@Injectable()
export class AIAgentService {
  private readonly logger = new Logger(AIAgentService.name);

  constructor(private readonly prisma: PrismaService) {}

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

  async getTaskList(query: QueryAIAgentTaskDto): Promise<{
    items: AIAgentTask[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { agentType, status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (agentType) where.agentType = agentType;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      this.prisma.aIAgentTask.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.aIAgentTask.count({ where }),
    ]);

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

  async updateTask(id: bigint, dto: UpdateAIAgentTaskDto): Promise<AIAgentTask> {
    const task = await this.prisma.aIAgentTask.update({
      where: { id },
      data: {
        ...dto,
        completedAt: dto.status === AITaskStatus.COMPLETED || dto.status === AITaskStatus.FAILED 
          ? new Date() 
          : undefined,
      },
    });

    this.logger.log(`Updated AI agent task: ${task.taskId}`);
    return task;
  }

  async startTask(id: bigint): Promise<AIAgentTask> {
    return this.updateTask(id, { status: AITaskStatus.RUNNING });
  }

  async stopTask(id: bigint): Promise<AIAgentTask> {
    return this.updateTask(id, { status: AITaskStatus.COMPLETED });
  }

  async getAgentStatus(): Promise<{
    agentType: AIAgentType;
    status: 'running' | 'stopped';
    taskCount: number;
  }[]> {
    const agents = [AIAgentType.GENERATE, AIAgentType.REVIEW, AIAgentType.FIX];
    const result: {
      agentType: AIAgentType;
      status: 'running' | 'stopped';
      taskCount: number;
    }[] = [];

    for (const agentType of agents) {
      const runningCount = await this.prisma.aIAgentTask.count({
        where: {
          agentType,
          status: AITaskStatus.RUNNING,
        },
      });

      result.push({
        agentType,
        status: runningCount > 0 ? 'running' : 'stopped',
        taskCount: runningCount,
      });
    }

    return result;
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
