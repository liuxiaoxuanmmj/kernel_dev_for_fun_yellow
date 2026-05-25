import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service.js';

/**
 * AppService - 应用核心服务
 *
 * 遵循单一职责原则(SRP)：
 * - 负责应用级别的核心业务逻辑（如统计、公共配置等）
 * - 不直接处理 HTTP 请求，由 AppController 负责接口暴露
 */
@Injectable()
export class AppService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getDashboardStats() {
    const [
      userCount,
      projectCount,
      branchCount,
      mrCount,
      reviewCount,
      buildCount,
      testCount,
      approvalCount,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.project.count(),
      this.prisma.reviewBranch.count(),
      this.prisma.mRRecord.count(),
      this.prisma.reviewRecord.count(),
      this.prisma.buildTask.count(),
      this.prisma.testResult.count(),
      this.prisma.approvalRecord.count(),
    ]);

    return {
      userCount,
      projectCount,
      branchCount,
      mrCount,
      reviewCount,
      buildCount,
      testCount,
      approvalCount,
    };
  }

  /**
   * 获取前端可用的公共运行时配置
   *
   * 遵循开闭原则(OCP)：
   * - 以键值对形式返回，后续新增配置项只需在对象中添加字段，
   *   无需修改接口签名或前端消费方式。
   * - 仅返回无敏感信息的公共配置，敏感配置（如密钥、密码）不暴露。
   *
   * @returns 公共配置对象，目前包含主干TAG链接
   */
  getPublicConfig(): Record<string, string | undefined> {
    return {
      /**
       * 主干TAG链接
       * 配置来源：backend/.env -> MAINBRANCH_TAG
       * 用途：主干评审页面头部展示，点击后在新标签页打开
       */
      mainbranchTag: this.configService.get<string>('MAINBRANCH_TAG'),
    };
  }
}
