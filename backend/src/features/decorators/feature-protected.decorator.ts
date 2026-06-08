/**
 * @file feature-protected.decorator.ts
 * @description 功能点保护组合装饰器
 *
 * 将 @RequireFeature 和 @UseGuards(FeatureGuard) 合二为一，
 * 防止开发者出现"写了装饰器但忘了挂 Guard"的配置遗漏问题。
 *
 * @usage
 * ```typescript
 * @FeatureProtected({ key: 'mr:force-delete', label: '强制删除MR' })
 * @Delete(':id/force')
 * forceDelete(...) {}
 * ```
 *
 * @design 单一职责原则(SRP)：本装饰器只负责"组合安全声明"，
 * 具体的元数据注册和权限校验分别委托给 RequireFeature 和 FeatureGuard。
 */

import { UseGuards, applyDecorators } from '@nestjs/common';
import { RequireFeature } from './require-feature.decorator.js';
import { FeatureGuard } from '../guards/feature.guard.js';
import { FeatureMetadata } from '../constants/feature-registry.js';

/**
 * 功能点保护装饰器（组合版）
 *
 * 同时完成两项工作：
 * 1. 注册功能点元数据到全局注册表
 * 2. 为方法挂载 FeatureGuard 进行权限校验
 *
 * @param metadata 功能点元数据
 * @returns 组合装饰器
 */
export function FeatureProtected(
  metadata: FeatureMetadata,
): MethodDecorator & ClassDecorator {
  return applyDecorators(
    RequireFeature(metadata),
    UseGuards(FeatureGuard),
  );
}
