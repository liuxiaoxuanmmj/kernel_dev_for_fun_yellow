import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateModuleConfigDto } from './dto/create-module-config.dto';
import { UpdateModuleConfigDto } from './dto/update-module-config.dto';
import { AddOwnerDto } from './dto/add-owner.dto';
import { FeedbackStatus } from '../../generated/prisma/index.js';

@Injectable()
export class FeedbackModuleConfigService {
  private readonly logger = new Logger(FeedbackModuleConfigService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ==================== 模块配置管理 ====================

  /**
   * 创建意见模块配置
   */
  async createModule(dto: CreateModuleConfigDto) {
    // 检查模块名称是否已存在
    const existing = await this.prisma.feedbackModuleConfig.findUnique({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException(`模块名称 "${dto.name}" 已存在`);
    }

    const module = await this.prisma.feedbackModuleConfig.create({
      data: {
        name: dto.name,
        description: dto.description,
        feedbackCount: 0,
        isEnabled: dto.isEnabled,
      },
      include: {
        Owners: {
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
    });

    this.logger.log(`Created feedback module config: ${module.id}`);
    return module;
  }

  /**
   * 获取模块配置列表
   */
  async getModuleList() {
    const modules = await this.prisma.feedbackModuleConfig.findMany({
      orderBy: { id: 'asc' },
      include: {
        Owners: {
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
    });

    return modules;
  }

  /**
   * 根据ID获取模块配置
   */
  async getModuleById(id: bigint) {
    const module = await this.prisma.feedbackModuleConfig.findUnique({
      where: { id },
      include: {
        Owners: {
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
    });

    if (!module) {
      throw new NotFoundException(`模块配置 ID ${id} 不存在`);
    }

    return module;
  }

  /**
   * 更新模块配置
   */
  async updateModule(id: bigint, dto: UpdateModuleConfigDto) {
    // 检查模块是否存在
    await this.getModuleById(id);

    // 如果更新名称,检查是否重复
    if (dto.name) {
      const existing = await this.prisma.feedbackModuleConfig.findFirst({
        where: {
          name: dto.name,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException(`模块名称 "${dto.name}" 已存在`);
      }
    }

    const module = await this.prisma.feedbackModuleConfig.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        isEnabled: dto.isEnabled,
      },
      include: {
        Owners: {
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
    });

    this.logger.log(`Updated feedback module config: ${module.id}`);
    return module;
  }

  /**
   * 删除模块配置
   */
  async deleteModule(id: bigint) {
    // 检查模块是否存在
    const module = await this.getModuleById(id);

    // 检查该模块下是否存在意见
    const feedbackCount = await this.prisma.feedback.count({
      where: { module: module.name },
    });

    if (feedbackCount > 0) {
      throw new BadRequestException(
        `该模块下存在 ${feedbackCount} 条意见,无法删除`,
      );
    }

    // 删除模块配置(关联的责任人会级联删除)
    await this.prisma.feedbackModuleConfig.delete({
      where: { id },
    });

    this.logger.log(`Deleted feedback module config: ${id}`);
  }

  // ==================== 责任人管理 ====================

  /**
   * 添加模块责任人
   */
  async addOwner(moduleId: bigint, dto: AddOwnerDto) {
    // 检查模块是否存在
    await this.getModuleById(moduleId);

    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { email: dto.userEmail },
    });

    if (!user) {
      throw new NotFoundException(`用户 ${dto.userEmail} 不存在`);
    }

    // 检查是否已存在
    const existing = await this.prisma.feedbackModuleOwner.findUnique({
      where: {
        moduleId_userEmail: {
          moduleId,
          userEmail: dto.userEmail,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`用户 ${dto.userEmail} 已是该模块的责任人`);
    }

    const owner = await this.prisma.feedbackModuleOwner.create({
      data: {
        moduleId,
        userEmail: dto.userEmail,
        isPrimary: dto.isPrimary || false,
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

    this.logger.log(`Added owner ${dto.userEmail} to module ${moduleId}`);
    return owner;
  }

  /**
   * 移除模块责任人
   */
  async removeOwner(moduleId: bigint, userEmail: string) {
    // 检查责任人是否存在
    const owner = await this.prisma.feedbackModuleOwner.findUnique({
      where: {
        moduleId_userEmail: {
          moduleId,
          userEmail,
        },
      },
    });

    if (!owner) {
      throw new NotFoundException(`用户 ${userEmail} 不是该模块的责任人`);
    }

    await this.prisma.feedbackModuleOwner.delete({
      where: {
        moduleId_userEmail: {
          moduleId,
          userEmail,
        },
      },
    });

    this.logger.log(`Removed owner ${userEmail} from module ${moduleId}`);
  }

  /**
   * 设置主责任人
   */
  async setPrimaryOwner(moduleId: bigint, userEmail: string) {
    // 检查责任人是否存在
    const owner = await this.prisma.feedbackModuleOwner.findUnique({
      where: {
        moduleId_userEmail: {
          moduleId,
          userEmail,
        },
      },
    });

    if (!owner) {
      throw new NotFoundException(`用户 ${userEmail} 不是该模块的责任人`);
    }

    // 先取消其他主责任人
    await this.prisma.feedbackModuleOwner.updateMany({
      where: {
        moduleId,
        isPrimary: true,
      },
      data: {
        isPrimary: false,
      },
    });

    // 设置新的主责任人
    const updatedOwner = await this.prisma.feedbackModuleOwner.update({
      where: {
        moduleId_userEmail: {
          moduleId,
          userEmail,
        },
      },
      data: {
        isPrimary: true,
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

    this.logger.log(`Set primary owner ${userEmail} for module ${moduleId}`);
    return updatedOwner;
  }

  /**
   * 获取模块责任人列表
   */
  async getModuleOwners(moduleId: bigint) {
    // 检查模块是否存在
    await this.getModuleById(moduleId);

    const owners = await this.prisma.feedbackModuleOwner.findMany({
      where: { moduleId },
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

    return owners;
  }

  // ==================== 统计报表 ====================

  /**
   * 获取模块统计报表
   */
  async getModuleStatistics(timeRange?: string) {
    const modules = await this.prisma.feedbackModuleConfig.findMany({
      where: { isEnabled: true },
      orderBy: { id: 'asc' },
    });

    const statistics: any[] = [];

    for (const module of modules) {
      const whereClause: any = {
        module: module.name,
      };

      // 根据时间范围筛选
      if (timeRange) {
        const now = new Date();
        let startDate: Date;

        switch (timeRange) {
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case 'quarter':
            startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
          default:
            startDate = new Date(0); // 所有时间
        }

        if (startDate.getTime() > 0) {
          whereClause.createdAt = {
            gte: startDate,
          };
        }
      }

      // 统计各状态数量
      const [total, pending, inProgress, resolved, closed, rejected, merged] =
        await Promise.all([
          this.prisma.feedback.count({ where: whereClause }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.PENDING },
          }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.IN_PROGRESS },
          }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.RESOLVED },
          }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.CLOSED },
          }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.REJECTED },
          }),
          this.prisma.feedback.count({
            where: { ...whereClause, status: FeedbackStatus.MERGED },
          }),
        ]);

      // 计算平均处理时长
      const closedFeedbacks = await this.prisma.feedback.findMany({
        where: {
          ...whereClause,
          status: FeedbackStatus.CLOSED,
          closedAt: { not: null },
        },
        select: { createdAt: true, closedAt: true },
      });

      let avgProcessTime = 0;
      if (closedFeedbacks.length > 0) {
        const totalProcessTime = closedFeedbacks.reduce((sum, feedback) => {
          if (feedback.closedAt) {
            const processTime =
              (feedback.closedAt.getTime() - feedback.createdAt.getTime()) /
              (1000 * 60 * 60); // 转换为小时
            return sum + processTime;
          }
          return sum;
        }, 0);
        avgProcessTime = totalProcessTime / closedFeedbacks.length;
      }

      statistics.push({
        moduleId: module.id,
        moduleName: module.name,
        total,
        pending,
        inProgress,
        resolved,
        closed,
        rejected,
        merged,
        avgProcessTime: Math.round(avgProcessTime * 100) / 100, // 保留两位小数
      });
    }

    return statistics;
  }

  // ==================== 意见数量管理 ====================

  /**
   * 更新模块的意见数量
   */
  async updateFeedbackCount(moduleName: string) {
    // 统计该模块的意见数量
    const count = await this.prisma.feedback.count({
      where: { module: moduleName },
    });

    // 更新模块配置中的意见数量
    await this.prisma.feedbackModuleConfig.updateMany({
      where: { name: moduleName },
      data: { feedbackCount: count },
    });

    this.logger.log(`Updated feedback count for module "${moduleName}": ${count}`);
  }

  /**
   * 增加模块的意见数量
   */
  async incrementFeedbackCount(moduleName: string) {
    await this.prisma.feedbackModuleConfig.updateMany({
      where: { name: moduleName },
      data: {
        feedbackCount: {
          increment: 1,
        },
      },
    });

    this.logger.log(`Incremented feedback count for module "${moduleName}"`);
  }

  /**
   * 减少模块的意见数量
   */
  async decrementFeedbackCount(moduleName: string) {
    await this.prisma.feedbackModuleConfig.updateMany({
      where: { name: moduleName },
      data: {
        feedbackCount: {
          decrement: 1,
        },
      },
    });

    this.logger.log(`Decremented feedback count for module "${moduleName}"`);
  }
}
