import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOperationLogDto } from './dto/create-operation-log.dto';

@Injectable()
export class FeedbackOperationLogService {
  private readonly logger = new Logger(FeedbackOperationLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 记录操作日志
   */
  async recordLog(dto: CreateOperationLogDto) {
    const log = await this.prisma.feedbackOperationLog.create({
      data: {
        feedbackId: dto.feedbackId,
        operationType: dto.operationType,
        operator: dto.operator,
        operationNote: dto.operationNote,
        oldValue: dto.oldValue,
        newValue: dto.newValue,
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

    this.logger.debug(
      `Recorded operation log: ${dto.operationType} for feedback ${dto.feedbackId}`,
    );
    return log;
  }

  /**
   * 根据意见ID查询操作日志
   */
  async getLogsByFeedbackId(feedbackId: bigint) {
    const logs = await this.prisma.feedbackOperationLog.findMany({
      where: { feedbackId },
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
    });

    return logs;
  }
}
