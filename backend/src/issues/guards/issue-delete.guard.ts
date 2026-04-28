import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

/**
 * 问题单删除权限守卫
 * 只有PL、XM或管理员才能删除问题单
 */
@Injectable()
export class IssueDeleteGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const issueId = request.params.id;

    if (!user || !issueId) {
      throw new ForbiddenException('无权限删除');
    }

    // 系统管理员拥有所有权限
    if (user.role === 'ADMIN') {
      return true;
    }

    // 查询Issue
    const issue = await this.prisma.issue.findUnique({
      where: { id: BigInt(issueId) },
    });

    if (!issue) {
      throw new NotFoundException('问题单不存在');
    }

    // 检查是否为PL或XM（只有PL、XM或管理员可以删除）
    const hasPermission =
      user.email === issue.plId ||
      user.email === issue.xmId;

    if (!hasPermission) {
      throw new ForbiddenException('权限不足：只有PL、XM或管理员才能删除问题单');
    }

    return true;
  }
}
