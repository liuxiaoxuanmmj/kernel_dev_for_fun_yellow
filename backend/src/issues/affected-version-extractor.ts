import { Injectable, Logger } from '@nestjs/common';

/**
 * 业务日志项接口
 */
export interface BusinessLogItem {
  /** 字段中文名称，如"影响产品"、"状态"等 */
  fieldNameCn: string;
  
  /** 字段新值 */
  newVal: string | null;
  
  /** 字段旧值（可选） */
  oldVal?: string | null;
}

/**
 * 业务日志容器接口
 */
export interface BizLogContainer {
  /** 业务日志数组 */
  businessLog: BusinessLogItem[];
}

/**
 * 影响版本提取器
 * 负责从业务日志中提取"影响产品"字段值
 */
@Injectable()
export class AffectedVersionExtractor {
  private readonly logger = new Logger(AffectedVersionExtractor.name);

  /**
   * 从业务日志中提取影响版本
   * @param bizLog 业务日志容器对象
   * @returns 影响版本数组，空数组表示未找到或无效
   */
  extract(bizLog: BizLogContainer | null | undefined): string[] {
    if (!bizLog) {
      return [];
    }

    if (!this.validateBusinessLogFormat(bizLog)) {
      return [];
    }

    return this.findAffectedProductField(bizLog.businessLog);
  }

  /**
   * 校验业务日志格式是否为数组
   * @param bizLog 业务日志容器
   * @returns 格式是否正确
   */
  private validateBusinessLogFormat(bizLog: BizLogContainer): boolean {
    return bizLog.businessLog && Array.isArray(bizLog.businessLog);
  }

  /**
   * 遍历业务日志查找"影响产品"字段
   * @param businessLog 业务日志数组
   * @returns 影响版本数组
   */
  private findAffectedProductField(businessLog: BusinessLogItem[]): string[] {
    for (const logItem of businessLog) {
      if (logItem.fieldNameCn === '影响产品') {
        const newVal = logItem.newVal;
        // NA表示无效值，返回空数组
        if (newVal && newVal.trim() !== '' && newVal.trim().toUpperCase() !== 'NA') {
          const versions = this.splitVersions(newVal);
          if (versions.length > 0) {
            return versions;
          }
        }
        return [];
      }
    }
    this.logger.debug('未找到"影响产品"字段');
    return [];
  }

  /**
   * 分割版本字符串
   * 支持多种分隔符：逗号（中英文）、分号（中英文）、空格、制表符、换行符
   * @param versionStr 版本字符串
   * @returns 分割后的版本数组
   */
  private splitVersions(versionStr: string): string[] {
    const trimmed = versionStr.trim();
    if (!trimmed) {
      return [];
    }

    // 使用正则表达式分割：匹配中文逗号、英文逗号、中文分号、英文分号、空格、制表符、换行符
    // 分割后过滤空字符串和NA值，并trim每个元素
    const parts = trimmed
      .split(/[,，;；\s\t\n\r]+/)
      .map(part => part.trim())
      .filter(part => part !== '' && part.toUpperCase() !== 'NA');

    return parts;
  }
}
