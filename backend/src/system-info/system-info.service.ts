// -*- coding: utf-8 -*-
/**
 * 系统信息服务 - 提供系统版本、启动时间和运行时间信息
 */

import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import { GitService } from './git.service';

// 启用dayjs的duration插件
dayjs.extend(duration);

/**
 * 系统信息接口
 */
export interface SystemInfo {
  /** 系统版本,格式: vX.Y.Z-hash 或 vX.Y.Z */
  version: string;
  /** 启动时间,格式: YYYY-MM-DD HH:mm:ss */
  startTime: string;
  /** 运行时间,格式: X天 Y小时 Z分钟 */
  uptime: string;
  /** 启动时间戳(Unix毫秒时间戳) */
  startTimeTimestamp: number;
}

/**
 * 系统信息服务类
 * 提供系统版本、启动时间和运行时间的获取逻辑
 */
@Injectable()
export class SystemInfoService {
  private readonly logger = new Logger(SystemInfoService.name);
  private readonly startTime: number;
  private readonly baseVersion: string;

  constructor(private readonly gitService: GitService) {
    // 记录启动时间
    this.startTime = Date.now();
    // 读取基础版本号
    this.baseVersion = this.readBaseVersion();
    this.logger.log(`系统信息服务初始化完成,版本: ${this.baseVersion}`);
  }

  /**
   * 从package.json读取基础版本号
   * @returns 版本号字符串
   */
  private readBaseVersion(): string {
    try {
      // 查找package.json文件
      const packageJsonPath = this.findPackageJson();
      if (packageJsonPath) {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
        if (packageJson.version) {
          return packageJson.version;
        }
      }
    } catch (error) {
      this.logger.warn(`读取package.json失败: ${error.message}`);
    }

    // 默认版本号
    return '1.0.0';
  }

  /**
   * 查找package.json文件路径
   * @returns package.json文件路径或null
   */
  private findPackageJson(): string | null {
    try {
      let currentDir = __dirname;

      // 向上查找,最多查找10层
      for (let i = 0; i < 10; i++) {
        const packageJsonPath = path.join(currentDir, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
          return packageJsonPath;
        }

        const parentDir = path.dirname(currentDir);
        if (parentDir === currentDir) {
          break;
        }
        currentDir = parentDir;
      }
    } catch (error) {
      this.logger.warn(`查找package.json失败: ${error.message}`);
    }

    return null;
  }

  /**
   * 获取完整系统信息
   * @returns 系统信息对象
   */
  getSystemInfo(): SystemInfo {
    return {
      version: this.getSystemVersion(),
      startTime: this.getStartTime(),
      uptime: this.getUptime(),
      startTimeTimestamp: this.startTime,
    };
  }

  /**
   * 获取系统版本(含Git哈希)
   * @returns 版本字符串
   */
  private getSystemVersion(): string {
    const shortHash = this.gitService.getShortHash();

    if (shortHash) {
      return `v${this.baseVersion}-${shortHash}`;
    }

    return `v${this.baseVersion}`;
  }

  /**
   * 获取启动时间
   * @returns 格式化的启动时间字符串
   */
  private getStartTime(): string {
    return dayjs(this.startTime).format('YYYY-MM-DD HH:mm:ss');
  }

  /**
   * 获取运行时间
   * @returns 格式化的运行时间字符串
   */
  private getUptime(): string {
    const uptimeInfo = this.calculateUptime();
    return `${uptimeInfo.days}天 ${uptimeInfo.hours}小时 ${uptimeInfo.minutes}分钟`;
  }

  /**
   * 计算运行时长
   * @returns 运行时长对象(天、小时、分钟)
   */
  private calculateUptime(): { days: number; hours: number; minutes: number } {
    const now = dayjs();
    const start = dayjs(this.startTime);
    const diff = dayjs.duration(now.diff(start));

    const days = Math.floor(diff.asDays());
    const hours = diff.hours();
    const minutes = diff.minutes();

    return { days, hours, minutes };
  }
}
