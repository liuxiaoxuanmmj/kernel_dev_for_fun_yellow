import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class IssuePermissionGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const issueId = request.params.id;

    if (!user || !issueId) {
      throw new ForbiddenException('无权限访问');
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

    // 检查是否为责任人、PL、XM
    const hasPermission =
      user.email === issue.assigneeId ||
      user.email === issue.plId ||
      user.email === issue.xmId;

    if (!hasPermission) {
      throw new ForbiddenException('无权限删除此问题单');
    }

    return true;
  }
}
