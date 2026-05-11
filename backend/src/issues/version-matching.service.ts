import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * 版本匹配服务
 * 负责根据Version表的versionType字段动态匹配DTS API响应数据中的版本字段
 */
@Injectable()
export class VersionMatchingService {
  private readonly logger = new Logger(VersionMatchingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 根据Issue的rVersion字段动态获取DTS API响应中的版本字段值
   * 
   * @param issueRVersion Issue表的rVersion字段值（版本名称）
   * @param apiResponse DTS API响应数据
   * @returns 匹配到的版本字段值，如果匹配失败返回null
   */
  async getDynamicVersionField(
    issueRVersion: string,
    apiResponse: any,
  ): Promise<string | null> {
    try {
      // 参数校验
      if (!issueRVersion || issueRVersion.trim() === '') {
        this.logger.warn('issueRVersion is empty, skip version matching');
        return null;
      }

      // 查询Version表获取versionType
      const versionType = await this.resolveVersionType(issueRVersion);
      
      if (!versionType) {
        this.logger.warn(`Version not found for rVersion: ${issueRVersion}`);
        return null;
      }

      // 根据versionType提取API响应中的对应字段
      const versionValue = this.extractVersionValue(versionType, apiResponse);
      
      if (versionValue) {
        this.logger.log(
          `Version matched successfully: rVersion=${issueRVersion}, versionType=${versionType}, value=${versionValue}`,
        );
      } else {
        this.logger.warn(
          `Failed to extract version value for versionType: ${versionType}`,
        );
      }

      return versionValue;
    } catch (error) {
      this.logger.error(
        `Error in getDynamicVersionField: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * 根据版本名称查询Version表获取versionType
   * 
   * @param versionName 版本名称（对应Issue.rVersion）
   * @returns versionType枚举值，如果不存在返回null
   */
  private async resolveVersionType(
    versionName: string,
  ): Promise<string | null> {
    try {
      const version = await this.prisma.version.findFirst({
        where: { version: versionName },
        select: { versionType: true },
      });

      if (!version || !version.versionType) {
        return null;
      }

      return version.versionType;
    } catch (error) {
      this.logger.error(
        `Error querying Version table for ${versionName}: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * 根据versionType从API响应中提取对应的版本字段值
   * 
   * @param versionType 版本类型枚举值
   * @param apiResponse DTS API响应数据
   * @returns 版本字段值，如果字段不存在或值为空返回null
   */
  private extractVersionValue(
    versionType: string,
    apiResponse: any,
  ): string | null {
    // 根据versionType决定提取哪个API字段
    let fieldName: string;
    
    switch (versionType) {
      case 'sProdRNoName':
        fieldName = 'sProdRNoName';
        break;
      case 'sProdCNoName':
        fieldName = 'sProdCNoName';
        break;
      case 'sProdBNoName':
        fieldName = 'sProdBNoName';
        break;
      default:
        this.logger.warn(`Unknown versionType: ${versionType}`);
        return null;
    }

    // 检查API响应中是否存在该字段
    if (!apiResponse || !apiResponse.hasOwnProperty(fieldName)) {
      this.logger.warn(`API field ${fieldName} not found in response`);
      return null;
    }

    const value = apiResponse[fieldName];

    // 校验字段值有效性
    if (value === null || value === undefined || value === '') {
      this.logger.warn(`API field ${fieldName} has invalid value: ${value}`);
      return null;
    }

    return String(value);
  }
}
