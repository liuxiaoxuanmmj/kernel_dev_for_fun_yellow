import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

/**
 * AppController - 应用根控制器
 *
 * 负责暴露系统级别的公共端点，如健康检查、统计数据、公共配置等。
 * 遵循依赖倒置原则(DIP)：依赖抽象的 AppService，而非具体实现。
 */
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('dashboard/stats')
  getDashboardStats() {
    return this.appService.getDashboardStats();
  }

  /**
   * 获取公共运行时配置
   *
   * 端点：GET /api/config/public
   * 说明：供前端获取无需认证即可访问的系统公共配置，
   *       如外部链接地址、功能开关等。
   *       当前返回主干TAG链接（MAINBRANCH_TAG）。
   *
   * @returns { data: Record<string, string | undefined> }
   */
  @Get('config/public')
  getPublicConfig() {
    const config = this.appService.getPublicConfig();
    return { data: config };
  }
}
