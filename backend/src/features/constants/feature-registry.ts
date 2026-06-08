/**
 * @file feature-registry.ts
 * @description 功能点全局注册表
 *
 * 采用内存单例模式，在 NestJS 模块加载阶段收集所有被 @RequireFeature 装饰器
 * 标记的功能点元数据。应用启动时由 FeatureSyncService 将注册表数据同步到数据库。
 *
 * @design 单一职责原则(SRP)：本类只负责功能点元数据的收集与提供，
 * 不涉及数据库操作或权限校验逻辑。
 */

/**
 * 功能点元数据结构
 */
export interface FeatureMetadata {
  /** 功能点唯一标识，如 "mr:force-delete" */
  key: string;
  /** 功能点可读名称，用于管理后台展示 */
  label: string;
  /** 功能点详细描述 */
  description?: string;
}

/**
 * Reflector 元数据键，用于 Guard 识别功能点标记
 */
export const REQUIRE_FEATURE_KEY = 'REQUIRE_FEATURE';

/**
 * 功能点全局注册表（内存单例）
 *
 * TypeScript 装饰器在类定义时即执行，NestJS 加载 Controller 模块过程中，
 * 所有 @RequireFeature 装饰器会自动调用 register() 将元数据写入此注册表。
 */
class FeatureRegistry {
  /** 内部存储：featureKey -> FeatureMetadata */
  private readonly features = new Map<string, FeatureMetadata>();

  /**
   * 注册功能点元数据
   * @param meta 功能点元数据
   *
   * 相同 key 重复注册时会覆盖（后注册优先），
   * 支持热重载场景下的装饰器重新执行。
   */
  register(meta: FeatureMetadata): void {
    this.features.set(meta.key, meta);
  }

  /**
   * 获取所有已注册的功能点列表
   * @returns 功能点元数据数组
   */
  getAll(): FeatureMetadata[] {
    return Array.from(this.features.values());
  }

  /**
   * 根据 key 获取单个功能点元数据
   * @param key 功能点标识
   * @returns 功能点元数据或 undefined
   */
  get(key: string): FeatureMetadata | undefined {
    return this.features.get(key);
  }

  /**
   * 检查某个功能点是否已注册
   * @param key 功能点标识
   */
  has(key: string): boolean {
    return this.features.has(key);
  }

  /**
   * 清空注册表（主要用于测试）
   */
  clear(): void {
    this.features.clear();
  }
}

/**
 * 全局功能点注册表实例
 *
 * 模块级导出，确保整个应用生命周期内只有一个注册表实例。
 */
export const featureRegistry = new FeatureRegistry();
