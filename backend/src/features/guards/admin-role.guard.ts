/**
 * @file admin-role.guard.ts
 * @description 管理员角色守卫
 *
 * 用于保护管理类接口（如功能点配置、用户授权等），
 * 只允许 ADMINISTRATOR 角色访问。
 *
 * @design 单一职责原则(SRP)：与 FeatureGuard 分离，
 * 分别处理"角色权限"和"功能点权限"两个不同的权限维度。
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Role } from '../../../generated/prisma/index.js';

/**
 * JWT payload 中的用户信息结构
 */
interface JwtUser {
  userId: string;
  username: string;
  role: Role;
}

@Injectable()
export class AdminRoleGuard implements CanActivate {
  /**
   * 校验当前用户是否为系统管理员
   *
   * @param context 执行上下文
   * @returns true = 是管理员，false = 非管理员（实际会抛 ForbiddenException）
   */
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtUser | undefined;

    if (!user) {
      throw new ForbiddenException('未登录');
    }

    if (user.role !== Role.ADMINISTRATOR) {
      throw new ForbiddenException('仅系统管理员可操作');
    }

    return true;
  }
}
