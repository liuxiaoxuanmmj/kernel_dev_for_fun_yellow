/**
 * 准出版本模块
 * 
 * 提供准出版本相关的服务
 */
import { Module } from '@nestjs/common';
import { ExportVersionController } from './export-version.controller.js';
import { ExportVersionService } from './export-version.service.js';
import { NotificationService } from '../notification/notification.service.js';

@Module({
  controllers: [ExportVersionController],
  providers: [ExportVersionService, NotificationService],
  exports: [ExportVersionService],
})
export class ExportVersionModule {}
