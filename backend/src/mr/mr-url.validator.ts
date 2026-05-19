import { BadRequestException } from '@nestjs/common';

/**
 * MR URL 校验配置接口
 * 从环境变量读取，支持多域名配置化
 */
export interface MRUrlValidationConfig {
  /** 外部 URL 允许的前缀列表（用于 COMMERCIAL/HIONE_DEV/HIONE_MAIN 类型分支） */
  externalPrefixes: string[];
  /** change_id 长度 */
  changeIdLength: number;
  /** change_id 允许的字符集（正则字符类） */
  changeIdChars: string;
}

/**
 * MR URL 校验器
 *
 * 单一职责：负责所有 MR URL 的格式校验逻辑
 *
 * 设计遵循开闭原则（OCP）：
 * - 新增/修改 URL 前缀时，只需调整 .env 配置，无需修改本类源码
 * - 校验规则通过环境变量外部化，避免硬编码
 */
export class MRUrlValidator {
  private readonly config: MRUrlValidationConfig;
  private readonly externalPatterns: RegExp[];

  constructor() {
    this.config = this.loadConfigFromEnv();
    this.externalPatterns = this.buildExternalPatterns();
  }

  /**
   * 从环境变量加载校验配置
   *
   * 若环境变量缺失，使用向后兼容的默认值：
   * - 默认外部前缀：kirin-ci 单域名
   * - 默认 change_id：41 位数字字母混合
   * - 默认内部前缀：codehub-y
   */
  private loadConfigFromEnv(): MRUrlValidationConfig {
    const prefixes =
      process.env.MR_URL_PREFIXES?.split(',').map((p) => p.trim()).filter(Boolean) ?? [
        'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=',
      ];

    const length = parseInt(process.env.MR_CHANGE_ID_LENGTH || '41', 10);
    const chars = process.env.MR_CHANGE_ID_CHARS || 'a-zA-Z0-9';
    return {
      externalPrefixes: prefixes,
      changeIdLength: length,
      changeIdChars: chars,
    };
  }

  /**
   * 将字符串中的正则特殊字符转义为字面量
   * 用于把 URL 前缀安全地嵌入正则表达式
   */
  private escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 构建外部 URL 校验正则数组
   *
   * 每个前缀生成一个独立的正则，URL 只要匹配其中任意一个即视为合法
   * 这种设计便于后续单独调试某个前缀的匹配问题
   */
  private buildExternalPatterns(): RegExp[] {
    const { externalPrefixes, changeIdLength, changeIdChars } = this.config;

    return externalPrefixes.map((prefix) => {
      const escapedPrefix = this.escapeRegExp(prefix);
      return new RegExp(`^${escapedPrefix}[${changeIdChars}]{${changeIdLength}}$`);
    });
  }

  /**
   * 校验外部 MR URL 格式
   *
   * 适用场景：COMMERCIAL、HIONE_DEV、HIONE_MAIN 类型的分支 MR
   *
   * 校验分两步，提供细粒度的错误提示：
   * 1. 检查域名/路由前缀是否正确
   * 2. 检查 change_id 长度和字符集是否合法
   *
   * @param url MR URL
   * @param fieldName 字段名称（用于错误提示）
   * @throws BadRequestException URL 格式不合法时抛出
   */
  validateExternalUrl(url: string, fieldName: string = 'MR URL'): void {
    // 步骤1：检查前缀（域名+路由）是否正确
    const hasValidPrefix = this.config.externalPrefixes.some((prefix) =>
      url.startsWith(prefix),
    );
    if (!hasValidPrefix) {
      const prefixExamples = this.config.externalPrefixes.join(' 或 ');
      throw new BadRequestException(
        `${fieldName}域名或路由不正确，必须以 ${prefixExamples} 开头`,
      );
    }

    // 步骤2：检查完整格式（前缀 + change_id）
    const isValid = this.externalPatterns.some((pattern) => pattern.test(url));
    if (!isValid) {
      throw new BadRequestException(
        `${fieldName}的change_id部分格式不正确，必须为${this.config.changeIdLength}位数字字母混合，且URL结尾不能有额外字符`,
      );
    }
  }

  /**
   * 校验内部 MR URL 格式
   *
   * 适用场景：INTERNAL 类型分支、名称为 hmcc 的分支
   * 注意：内部 URL 前缀固定为 codehub-y，不通过 .env 配置
   *
   * @param url MR URL
   * @param fieldName 字段名称（用于错误提示）
   * @throws BadRequestException URL 格式不合法时抛出
   */
  validateInternalUrl(url: string, fieldName: string = 'MR URL'): void {
    const internalUrlPattern = /^https:\/\/codehub-y\.huawei\.com\/HongMengOS/;
    if (!internalUrlPattern.test(url)) {
      throw new BadRequestException(
        `${fieldName}必须以 https://codehub-y.huawei.com/HongMengOS 开头`
      );
    }
  }

  /**
   * 根据分支类型路由到对应的校验方法
   *
   * @param url MR URL
   * @param branchType 分支类型（INTERNAL 走内部校验，其余走外部校验）
   * @param fieldName 字段名称（用于错误提示）
   */
  validateByBranchType(
    url: string,
    branchType: string,
    fieldName: string = 'MR URL',
  ): void {
    if (branchType === 'INTERNAL') {
      this.validateInternalUrl(url, fieldName);
    } else {
      this.validateExternalUrl(url, fieldName);
    }
  }

  /**
   * 获取当前校验配置的只读副本
   *
   * 可用于：
   * - 生成动态错误提示
   * - 通过 API 暴露给前端做同步校验
   *
   * @returns 当前生效的校验配置
   */
  getConfig(): Readonly<MRUrlValidationConfig> {
    return { ...this.config };
  }
}
