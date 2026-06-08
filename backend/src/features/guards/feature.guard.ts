/**
 * @file feature.guard.ts
 * @description 功能点权限守卫
 *
 * 通过 Reflector 读取目标方法上的 REQUIRE_FEATURE_KEY 元数据，
 * 查询 UserFeature 表判断当前用户是否被授予该功能点权限。
 *
 * @design
 * - 单一职责原则(SRP)：只负责"功能点权限校验"这一件事
 * - 依赖倒置原则(DIP)：依赖 PrismaService 抽象而非具体数据库实现
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  REQUIRE_FEATURE_KEY,
} from '../constants/feature-registry.js';
import { Role } from '../../../generated/prisma/index.js';

/**
 * JWT payload 中的用户信息结构
 */
interface JwtUser {
  userId: string;   // 实际为 email
  username: string;
  role: Role;
}

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * 判断当前请求是否具备目标方法所需的功能点权限
   *
   * 校验流程：
   * 1. 读取方法/类上的 featureKey 元数据
   * 2. 无标记 → 直接放行（该方法不需要功能点权限）
   * 3. 有标记 → 查 UserFeature 表判断用户是否被授予该权限
   * 4. ADMINISTRATOR 角色直接放行（保留超级管理员通道）
   *
   * @param context 执行上下文
   * @returns true = 有权限，false = 无权限（实际会抛 ForbiddenException）
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const featureKey = this.reflector.getAllAndOverride<string>(
      REQUIRE_FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 方法/类上未标记功能点 → 不需要功能权限，直接放行
    if (!featureKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtUser | undefined;

    if (!user) {
      throw new ForbiddenException('未登录，无法校验功能权限');
    }

    // 系统管理员直接放行
    if (user.role === Role.ADMINISTRATOR) {
      return true;
    }

    // 查询用户是否被授予该功能点权限（且未过期、未禁用）
    const userFeature = await this.prisma.userFeature.findFirst({
      where: {
        userEmail: user.userId,
        featureKey,
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } },
        ],
      },
    });

    if (!userFeature) {
      throw new ForbiddenException(
        `无权限执行此操作，需要功能点: ${featureKey}`,
      );
    }

    return true;
  }
}
