import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeedbackOperationLogService } from '../feedback-operation-log/feedback-operation-log.service';
import { FeedbackModuleConfigService } from '../feedback-module-config/feedback-module-config.service';
import {
  Feedback,
  FeedbackStatus,
  FeedbackOperationType,
} from '../../generated/prisma/index.js';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { MergeFeedbackDto } from './dto/merge-feedback.dto';
import { RejectFeedbackDto } from './dto/reject-feedback.dto';
import { CloseFeedbackDto } from './dto/close-feedback.dto';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly operationLogService: FeedbackOperationLogService,
    private readonly moduleConfigService: FeedbackModuleConfigService,
  ) {}

  async createFeedback(dto: CreateFeedbackDto, userEmail: string): Promise<Feedback> {
    const feedback = await this.prisma.feedback.create({
      data: {
        content: dto.content,
        priority: dto.priority || 'MEDIUM',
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

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: feedback.id,
      operationType: FeedbackOperationType.CREATE,
      operator: userEmail,
      operationNote: '创建意见',
    });

    // 更新模块的意见数量
    await this.moduleConfigService.incrementFeedbackCount(dto.module);

    this.logger.log(`Created feedback: ${feedback.id}`);
    return feedback;
  }

  async getFeedbackList(query: QueryFeedbackDto, userEmail?: string): Promise<{
    items: Feedback[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { status, priority, category, module, createdBy, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status && status.length > 0) where.status = { in: status };
    if (priority && priority.length > 0) where.priority = { in: priority };
    if (category && category.length > 0) where.category = { in: category };
    if (module && module.length > 0) where.module = { in: module };
    if (createdBy && createdBy.length > 0) where.createdBy = { in: createdBy };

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
          OperationLogs: {
            orderBy: { createdAt: 'asc' },
            include: {
              User: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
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
    // 先获取意见信息,用于更新模块数量
    const feedbackToDelete = await this.prisma.feedback.findUnique({
      where: { id },
    });

    if (!feedbackToDelete) {
      throw new NotFoundException(`意见 ID ${id} 不存在`);
    }

    const feedback = await this.prisma.feedback.delete({
      where: { id },
    });

    // 更新模块的意见数量
    await this.moduleConfigService.decrementFeedbackCount(feedbackToDelete.module);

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

  // ==================== 意见处理功能 ====================

  /**
   * 验证用户是否为模块责任人
   */
  private async validateModuleOwner(
    userEmail: string,
    module: string,
  ): Promise<boolean> {
    try {
      // 查找模块配置
      const moduleConfig = await this.prisma.feedbackModuleConfig.findFirst({
        where: { name: module },
        include: { Owners: true },
      });

      if (!moduleConfig) {
        return false;
      }

      // 检查用户是否为责任人
      return moduleConfig.Owners.some((owner) => owner.userEmail === userEmail);
    } catch (error) {
      this.logger.error(`Error validating module owner: ${error}`);
      return false;
    }
  }

  /**
   * 意见认领
   */
  async claimFeedback(id: bigint, userEmail: string): Promise<Feedback> {
    // 查询意见详情
    const feedback = await this.getFeedbackById(id);

    // 验证意见状态
    if (feedback.status !== FeedbackStatus.PENDING) {
      throw new BadRequestException('只有待处理状态的意见才能认领');
    }

    // 验证用户是否为模块责任人
    const isOwner = await this.validateModuleOwner(
      userEmail,
      feedback.module ,
    );
    if (!isOwner) {
      throw new ForbiddenException('您不是该模块的责任人,无法认领此意见');
    }

    // 更新意见状态
    const updatedFeedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: FeedbackStatus.IN_PROGRESS,
        claimedBy: userEmail,
        claimedAt: new Date(),
      },
      include: {
        User: {
          select: { email: true, username: true, displayName: true },
        },
        Claimer: {
          select: { email: true, username: true, displayName: true },
        },
      },
    });

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: id,
      operationType: FeedbackOperationType.CLAIM,
      operator: userEmail,
      operationNote: '认领意见',
    });

    this.logger.log(`Feedback ${id} claimed by ${userEmail}`);
    return updatedFeedback;
  }

  /**
   * 检测是否会形成循环归并
   */
  private async checkCircularMerge(
    sourceId: bigint,
    targetId: bigint,
  ): Promise<boolean> {
    const visited = new Set<bigint>();
    let currentId: bigint | null = targetId;

    while (currentId !== null) {
      if (visited.has(currentId)) {
        return true; // 检测到循环
      }

      if (currentId === sourceId) {
        return true; // 会形成循环
      }

      visited.add(currentId);

      const feedback = await this.prisma.feedback.findUnique({
        where: { id: currentId },
        select: { mergedToId: true },
      });

      currentId = feedback?.mergedToId;
    }

    return false;
  }

  /**
   * 意见归并
   */
  async mergeFeedback(
    id: bigint,
    dto: MergeFeedbackDto,
    userEmail: string,
  ): Promise<Feedback> {
    // 查询源意见详情
    const sourceFeedback = await this.getFeedbackById(id);

    // 验证源意见状态
    if (
      sourceFeedback.status !== FeedbackStatus.PENDING &&
      sourceFeedback.status !== FeedbackStatus.IN_PROGRESS
    ) {
      throw new BadRequestException('只有待处理或处理中的意见才能归并');
    }

    // 查询目标意见详情
    const targetFeedback = await this.getFeedbackById(dto.targetId);

    // 验证是否为同一模块
    if (sourceFeedback.module !== targetFeedback.module) {
      throw new BadRequestException('不能跨模块归并意见');
    }

    // 验证是否会形成循环归并
    const hasCircular = await this.checkCircularMerge(id, dto.targetId);
    if (hasCircular) {
      throw new BadRequestException('归并操作会形成循环,请检查归并关系');
    }

    // 验证用户是否为模块责任人
    const isOwner = await this.validateModuleOwner(
      userEmail,
      sourceFeedback.module ,
    );
    if (!isOwner) {
      throw new ForbiddenException('您不是该模块的责任人,无法归并此意见');
    }

    // 更新意见状态
    const updatedFeedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: FeedbackStatus.MERGED,
        mergedToId: dto.targetId,
        mergedBy: userEmail,
        mergedAt: new Date(),
        mergeNote: dto.note,
      },
      include: {
        User: {
          select: { email: true, username: true, displayName: true },
        },
        Merger: {
          select: { email: true, username: true, displayName: true },
        },
        MergedTo: {
          select: { id: true, content: true },
        },
      },
    });

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: id,
      operationType: FeedbackOperationType.MERGE,
      operator: userEmail,
      operationNote: `归并到意见 #${dto.targetId}: ${dto.note}`,
      newValue: JSON.stringify({ targetId: dto.targetId, note: dto.note }),
    });

    this.logger.log(`Feedback ${id} merged to ${dto.targetId} by ${userEmail}`);
    return updatedFeedback;
  }

  /**
   * 意见拒绝
   */
  async rejectFeedback(
    id: bigint,
    dto: RejectFeedbackDto,
    userEmail: string,
  ): Promise<Feedback> {
    // 查询意见详情
    const feedback = await this.getFeedbackById(id);

    // 验证意见状态
    if (
      feedback.status !== FeedbackStatus.PENDING &&
      feedback.status !== FeedbackStatus.IN_PROGRESS
    ) {
      throw new BadRequestException('只有待处理或处理中的意见才能拒绝');
    }

    // 验证用户是否为模块责任人
    const isOwner = await this.validateModuleOwner(
      userEmail,
      feedback.module ,
    );
    if (!isOwner) {
      throw new ForbiddenException('您不是该模块的责任人,无法拒绝此意见');
    }

    // 更新意见状态
    const updatedFeedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: FeedbackStatus.REJECTED,
        rejectedBy: userEmail,
        rejectedAt: new Date(),
        rejectReason: dto.reason,
      },
      include: {
        User: {
          select: { email: true, username: true, displayName: true },
        },
        Rejecter: {
          select: { email: true, username: true, displayName: true },
        },
      },
    });

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: id,
      operationType: FeedbackOperationType.REJECT,
      operator: userEmail,
      operationNote: `拒绝意见: ${dto.reason}`,
      newValue: JSON.stringify({ reason: dto.reason }),
    });

    this.logger.log(`Feedback ${id} rejected by ${userEmail}`);
    return updatedFeedback;
  }

  /**
   * 意见关闭
   */
  async closeFeedback(
    id: bigint,
    dto: CloseFeedbackDto,
    userEmail: string,
  ): Promise<Feedback> {
    // 查询意见详情
    const feedback = await this.getFeedbackById(id);

    // 验证意见状态
    if (feedback.status !== FeedbackStatus.IN_PROGRESS) {
      throw new BadRequestException('只有处理中的意见才能关闭');
    }

    // 验证用户是否为模块责任人
    const isOwner = await this.validateModuleOwner(
      userEmail,
      feedback.module ,
    );
    if (!isOwner) {
      throw new ForbiddenException('您不是该模块的责任人,无法关闭此意见');
    }

    // 更新意见状态
    const updatedFeedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: FeedbackStatus.CLOSED,
        closedBy: userEmail,
        closedAt: new Date(),
        closeMrLink: dto.mrLink,
        closeDescription: dto.description,
      },
      include: {
        User: {
          select: { email: true, username: true, displayName: true },
        },
        Closer: {
          select: { email: true, username: true, displayName: true },
        },
      },
    });

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: id,
      operationType: FeedbackOperationType.CLOSE,
      operator: userEmail,
      operationNote: `关闭意见: ${dto.description}`,
      newValue: JSON.stringify({ mrLink: dto.mrLink, description: dto.description }),
    });

    this.logger.log(`Feedback ${id} closed by ${userEmail}`);
    return updatedFeedback;
  }

  /**
   * 意见修改(提交人)
   */
  async updateFeedbackByOwner(
    id: bigint,
    dto: UpdateFeedbackDto,
    userEmail: string,
  ): Promise<Feedback> {
    // 查询意见详情
    const feedback = await this.getFeedbackById(id);

    // 验证是否为意见提交人
    if (feedback.createdBy !== userEmail) {
      throw new ForbiddenException('只有意见提交人才能修改意见');
    }

    // 验证意见状态
    if (feedback.status !== FeedbackStatus.PENDING) {
      throw new BadRequestException('只有待处理状态的意见才能修改');
    }

    // 不允许修改模块字段
    if (dto.module && dto.module !== feedback.module) {
      throw new BadRequestException('不允许修改意见所属模块');
    }

    // 记录旧值
    const oldValue = JSON.stringify({
      content: feedback.content,
      category: feedback.category,
      priority: feedback.priority,
    });

    // 更新意见
    const updatedFeedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        content: dto.content,
        category: dto.category,
        priority: dto.priority,
      },
      include: {
        User: {
          select: { email: true, username: true, displayName: true },
        },
      },
    });

    // 记录新值
    const newValue = JSON.stringify({
      content: updatedFeedback.content,
      category: updatedFeedback.category,
      priority: updatedFeedback.priority,
    });

    // 记录操作日志
    await this.operationLogService.recordLog({
      feedbackId: id,
      operationType: FeedbackOperationType.UPDATE,
      operator: userEmail,
      operationNote: '修改意见',
      oldValue,
      newValue,
    });

    this.logger.log(`Feedback ${id} updated by owner ${userEmail}`);
    return updatedFeedback;
  }

  /**
   * 获取意见操作日志
   */
  async getFeedbackLogs(id: bigint) {
    // 验证意见是否存在
    await this.getFeedbackById(id);

    return this.operationLogService.getLogsByFeedbackId(id);
  }
}
