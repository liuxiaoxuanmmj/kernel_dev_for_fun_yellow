/**
 * @file features.service.ts
 * @description 功能点业务服务
 *
 * 提供功能点的查询、模块分配等管理操作。
 *
 * @design 依赖倒置原则(DIP)：Service 层只操作 Prisma 抽象，
 * 不直接依赖 HTTP 上下文或具体数据库连接。
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class FeaturesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取功能点列表（支持分页和筛选）
   * @param filters 筛选和分页参数
   * @returns 功能点列表（包含模块关联信息）
   */
  async findAll(filters?: {
    page?: number;
    pageSize?: number;
    featureKey?: string;
    label?: string;
    moduleId?: bigint;
    isActive?: boolean;
  }) {
    const where: any = {};

    if (filters?.featureKey) {
      where.featureKey = { contains: filters.featureKey, mode: 'insensitive' };
    }
    if (filters?.label) {
      where.label = { contains: filters.label, mode: 'insensitive' };
    }
    if (filters?.moduleId !== undefined) {
      where.moduleId = filters.moduleId;
    }
    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const [total, data] = await Promise.all([
      this.prisma.feature.count({ where }),
      this.prisma.feature.findMany({
        where,
        include: {
          module: {
            select: { id: true, name: true },
          },
        },
        orderBy: [{ moduleId: 'asc' }, { featureKey: 'asc' }],
        skip,
        take: pageSize,
      }),
    ]);

    return { data, total, page, pageSize };
  }

  /**
   * 设置功能点的所属模块
   *
   * @param featureKey 功能点标识
   * @param moduleId 模块ID（FeedbackModuleConfig.id），传 null 表示取消关联
   * @returns 更新后的功能点
   */
  async setModule(featureKey: string, moduleId: bigint | null) {
    const feature = await this.prisma.feature.findUnique({
      where: { featureKey },
    });

    if (!feature) {
      throw new NotFoundException(`功能点不存在: ${featureKey}`);
    }

    // 如果传入 moduleId，校验目标模块是否存在
    if (moduleId !== null) {
      const moduleConfig = await this.prisma.feedbackModuleConfig.findUnique({
        where: { id: moduleId },
      });
      if (!moduleConfig) {
        throw new NotFoundException(`模块不存在: ${moduleId}`);
      }
    }

    return this.prisma.feature.update({
      where: { featureKey },
      data: { moduleId },
      include: {
        module: {
          select: { id: true, name: true },
        },
      },
    });
  }

  /**
   * 获取功能点统计信息
   * @returns 总数、按模块分组数量
   */
  async getStatistics() {
    const total = await this.prisma.feature.count({
      where: { isActive: true },
    });

    const unassigned = await this.prisma.feature.count({
      where: { isActive: true, moduleId: null },
    });

    return { total, unassigned };
  }
}
