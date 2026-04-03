// -*- coding: utf-8 -*-
/**
 * 系统信息模块 - 封装系统信息相关功能
 */

import { Module } from '@nestjs/common';
import { SystemInfoController } from './system-info.controller';
import { SystemInfoService } from './system-info.service';
import { GitService } from './git.service';

/**
 * 系统信息模块
 * 提供系统版本、启动时间和运行时间的查询功能
 */
@Module({
  controllers: [SystemInfoController],
  providers: [GitService, SystemInfoService],
  exports: [SystemInfoService],
})
export class SystemInfoModule {}
