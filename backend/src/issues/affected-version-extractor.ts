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
   * @returns 影响版本字符串或null
   */
  extract(bizLog: BizLogContainer | null | undefined): string | null {
    if (!bizLog) { return null; }

    if (!this.validateBusinessLogFormat(bizLog)) { return null; }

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
   * @returns 影响版本字符串或null
   */
  private findAffectedProductField(businessLog: BusinessLogItem[]): string | null {
    for (const logItem of businessLog) {
      if (logItem.fieldNameCn === '影响产品') {
        const newVal = logItem.newVal;
        if (newVal && newVal.trim() !== '') {
          return newVal.trim();
        }
        return null;
      }
    }
    return null;
  }
}
