import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Feedback, FeedbackStatus } from '../../generated/prisma/index.js';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createFeedback(dto: CreateFeedbackDto, userEmail: string): Promise<Feedback> {
    const feedback = await this.prisma.feedback.create({
      data: {
        title: dto.title,
        content: dto.content,
        priority: dto.priority,
        category: dto.category,
        module: dto.module,
        createdBy: userEmail,
        status: FeedbackStatus.PENDING,
      },
      include: {
        User: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    this.logger.log(`Created feedback: ${feedback.id}`);
    return feedback;
  }

  async getFeedbackList(query: QueryFeedbackDto, userEmail?: string): Promise<{
    items: Feedback[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { status, priority, category, module, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;
    if (module) where.module = module;

    // 如果不是管理员，只显示自己创建的意见
    // 这里可以根据实际需求调整权限逻辑
    // if (userEmail) {
    //   where.OR = [
    //     { createdBy: userEmail },
    //     // 其他可见条件
    //   ];
    // }

    const [items, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          User: {
            select: {
              email: true,
              username: true,
              displayName: true,
            },
          },
          Processor: {
            select: {
              email: true,
              username: true,
              displayName: true,
            },
          },
        },
      }),
      this.prisma.feedback.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async getFeedbackById(id: bigint): Promise<Feedback> {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
      include: {
        User: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        Processor: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback with ID ${id} not found`);
    }

    return feedback;
  }

  async updateFeedback(id: bigint, dto: UpdateFeedbackDto, userEmail: string): Promise<Feedback> {
    const feedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        ...dto,
        processedBy: dto.status ? userEmail : undefined,
        processedAt: dto.status ? new Date() : undefined,
      },
      include: {
        User: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
        Processor: {
          select: {
            email: true,
            username: true,
            displayName: true,
          },
        },
      },
    });

    this.logger.log(`Updated feedback: ${feedback.id}`);
    return feedback;
  }

  async deleteFeedback(id: bigint): Promise<Feedback> {
    const feedback = await this.prisma.feedback.delete({
      where: { id },
    });

    this.logger.log(`Deleted feedback: ${feedback.id}`);
    return feedback;
  }

  async getStatistics(): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
    closed: number;
    rejected: number;
  }> {
    const stats = await this.prisma.feedback.groupBy({
      by: ['status'],
      _count: true,
    });

    const result = {
      total: 0,
      pending: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      rejected: 0,
    };

    for (const stat of stats) {
      result.total += stat._count;
      switch (stat.status) {
        case FeedbackStatus.PENDING:
          result.pending = stat._count;
          break;
        case FeedbackStatus.IN_PROGRESS:
          result.inProgress = stat._count;
          break;
        case FeedbackStatus.RESOLVED:
          result.resolved = stat._count;
          break;
        case FeedbackStatus.CLOSED:
          result.closed = stat._count;
          break;
        case FeedbackStatus.REJECTED:
          result.rejected = stat._count;
          break;
      }
    }

    return result;
  }
}
