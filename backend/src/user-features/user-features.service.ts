/**
 * @file user-features.service.ts
 * @description 用户功能授权业务服务
 *
 * 提供用户功能权限的查询、授予、撤销等操作。
 *
 * @design 单一职责原则(SRP)：只处理"用户与功能点的授权关系"，
 * 不涉及功能点定义或模块配置。
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * 用户权限项（用于批量更新）
 */
export interface UserPermissionItem {
  featureKey: string;
  isActive: boolean;
}

@Injectable()
export class UserFeaturesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取当前用户所有已授权的功能点 key 列表
   *
   * 只返回未过期且已激活的授权记录对应的功能点 key，
   * 供前端快速判断按钮显隐。
   *
   * @param userEmail 用户邮箱
   * @returns 功能点 key 数组
   */
  async findUserFeatureKeys(userEmail: string): Promise<string[]> {
    const records = await this.prisma.userFeature.findMany({
      where: {
        userEmail,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { featureKey: true },
    });
    return records.map((r) => r.featureKey);
  }

  /**
   * 获取用户授权列表（支持分页和筛选）
   * @param filters 筛选和分页参数
   * @returns 授权列表
   */
  async findAll(filters?: {
    page?: number;
    pageSize?: number;
    userEmail?: string;
    featureKey?: string;
    isActive?: boolean;
  }) {
    const where: any = {};

    if (filters?.userEmail) {
      where.userEmail = { contains: filters.userEmail, mode: 'insensitive' };
    }
    if (filters?.featureKey) {
      where.featureKey = { contains: filters.featureKey, mode: 'insensitive' };
    }
    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const [total, data] = await Promise.all([
      this.prisma.userFeature.count({ where }),
      this.prisma.userFeature.findMany({
        where,
        include: {
          user: {
            select: { email: true, username: true, displayName: true },
          },
          feature: {
            select: { featureKey: true, label: true, moduleId: true },
          },
        },
        orderBy: { grantedAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return { data, total, page, pageSize };
  }

  /**
   * 获取某用户的完整授权详情（含功能点信息）
   *
   * @param userEmail 用户邮箱
   * @returns 用户授权列表
   */
  async findUserPermissions(userEmail: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: userEmail },
      select: { email: true, username: true, displayName: true },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const permissions = await this.prisma.userFeature.findMany({
      where: { userEmail },
      include: {
        feature: {
          select: { featureKey: true, label: true, moduleId: true },
        },
      },
      orderBy: { grantedAt: 'desc' },
    });

    return { user, permissions };
  }

  /**
   * 批量更新用户功能授权
   *
   * @param userEmail 目标用户邮箱
   * @param permissions 权限列表
   * @param grantedBy 授权人邮箱
   */
  async updateUserPermissions(
    userEmail: string,
    permissions: UserPermissionItem[],
    grantedBy?: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: userEmail },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    for (const perm of permissions) {
      if (perm.isActive) {
        // 授权：upsert 记录
        await this.prisma.userFeature.upsert({
          where: {
            userEmail_featureKey: {
              userEmail,
              featureKey: perm.featureKey,
            },
          },
          update: {
            isActive: true,
            grantedAt: new Date(),
            grantedBy,
          },
          create: {
            userEmail,
            featureKey: perm.featureKey,
            grantedBy,
          },
        });
      } else {
        // 撤销：软删除（标记 isActive = false）
        await this.prisma.userFeature.updateMany({
          where: {
            userEmail,
            featureKey: perm.featureKey,
          },
          data: { isActive: false },
        });
      }
    }
  }

  /**
   * 授予单个功能权限
   *
   * @param userEmail 目标用户邮箱
   * @param featureKey 功能点标识
   * @param grantedBy 授权人邮箱
   */
  async grantFeature(
    userEmail: string,
    featureKey: string,
    grantedBy?: string,
  ): Promise<void> {
    await this.prisma.userFeature.upsert({
      where: {
        userEmail_featureKey: { userEmail, featureKey },
      },
      update: {
        isActive: true,
        grantedAt: new Date(),
        grantedBy,
        expiresAt: null,
      },
      create: {
        userEmail,
        featureKey,
        grantedBy,
      },
    });
  }

  /**
   * 撤销单个功能权限
   *
   * @param userEmail 目标用户邮箱
   * @param featureKey 功能点标识
   */
  async revokeFeature(userEmail: string, featureKey: string): Promise<void> {
    await this.prisma.userFeature.updateMany({
      where: { userEmail, featureKey },
      data: { isActive: false },
    });
  }

  /**
   * 检查用户是否有某个功能权限
   *
   * @param userEmail 用户邮箱
   * @param featureKey 功能点标识
   * @returns true = 有权限
   */
  async hasPermission(
    userEmail: string,
    featureKey: string,
  ): Promise<boolean> {
    const record = await this.prisma.userFeature.findFirst({
      where: {
        userEmail,
        featureKey,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
    return !!record;
  }
}
