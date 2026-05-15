import { Module } from '@nestjs/common';
import { JenkinsController } from './jenkins.controller.js';
import { JenkinsService } from './jenkins.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { NotificationService } from '../notification/notification.service.js';

/**
 * Jenkins 模块
 *
 * 提供：
 * 1. 接收 Jenkins 补丁集校验结果回调的接口
 * 2. 调用 Jenkins 触发补丁集校验的服务方法
 *
 * 当前接口暂不鉴权，后续如需可补充 Token/IP 白名单。
 */
@Module({
  imports: [PrismaModule],
  controllers: [JenkinsController],
  providers: [JenkinsService, NotificationService],
  exports: [JenkinsService],
})
export class JenkinsModule {}
