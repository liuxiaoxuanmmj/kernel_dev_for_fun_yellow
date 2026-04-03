// -*- coding: utf-8 -*-
/**
 * 系统信息控制器 - 提供系统信息API接口
 */

import { Controller, Get } from '@nestjs/common';
import { SystemInfoService } from './system-info.service';
import type { SystemInfo } from './system-info.service';

/**
 * 系统信息控制器
 * 提供系统版本、启动时间和运行时间的API接口
 */
@Controller('system')
export class SystemInfoController {
  constructor(private readonly systemInfoService: SystemInfoService) {}

  /**
   * 获取系统信息
   * GET /api/system/info
   * @returns 系统信息对象
   */
  @Get('info')
  getInfo(): SystemInfo {
    return this.systemInfoService.getSystemInfo();
  }
}
