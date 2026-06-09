/**
 * @file require-feature.decorator.ts
 * @description 功能点声明装饰器
 *
 * 用于标记 Controller 方法所需的功能点权限。
 * 装饰器执行时会将功能点元数据注册到全局 FeatureRegistry，
 * 并通过 SetMetadata 将 featureKey 绑定到方法上供 Guard 读取。
 *
 * @usage
 * ```typescript
 * @RequireFeature({ key: 'mr:force-delete', label: '强制删除MR' })
 * @Delete(':id/force')
 * forceDelete(...) {}
 * ```
 */

import { SetMetadata } from '@nestjs/common';
import {
  featureRegistry,
  FeatureMetadata,
  REQUIRE_FEATURE_KEY,
} from '../constants/feature-registry.js';

/**
 * 声明方法需要特定功能点权限
 *
 * @param metadata 功能点元数据
 * @returns MethodDecorator
 *
 * @design 开闭原则(OCP)：新增功能点只需添加装饰器，无需修改现有权限框架代码。
 */
export function RequireFeature(metadata: FeatureMetadata): MethodDecorator {
  // 将功能点注册到全局注册表，供启动同步使用
  featureRegistry.register(metadata);
  // 将 featureKey 绑定到方法的元数据上，供 FeatureGuard 反射读取
  return SetMetadata(REQUIRE_FEATURE_KEY, metadata.key);
}
