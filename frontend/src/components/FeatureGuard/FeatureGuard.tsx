/**
 * @file FeatureGuard.tsx
 * @description 功能点权限守卫组件
 *
 * 根据当前用户是否拥有指定功能点权限，决定是否渲染子组件。
 * 用于按钮、菜单项、表格列等 UI 元素的按权限动态显隐。
 *
 * @important 安全声明
 * 本组件仅用于提升用户体验（隐藏无权限的操作入口），
 * 不能替代后端接口的权限校验。真正的安全校验在后端 FeatureGuard 中完成。
 *
 * @design 单一职责原则(SRP)：本组件只负责"根据权限决定渲染与否"，
 * 具体的权限数据获取委托给 useUserFeatures Hook。
 */

import React from 'react';
import { useUserFeatures } from '../../hooks/useUserFeatures';
import { Spin } from 'antd';

export interface FeatureGuardProps {
  /**
   * 功能点标识，如 "mr:force-delete"
   * 该值应与后端 @RequireFeature / @FeatureProtected 装饰器中声明的 key 一致
   */
  featureKey: string;
  /**
   * 有权限时渲染的内容
   */
  children: React.ReactNode;
  /**
   * 无权限时渲染的内容，默认为 null（即完全隐藏）
   */
  fallback?: React.ReactNode;
  /**
   * 权限加载期间是否显示占位内容
   * - true：显示 Spin 占位
   * - false：默认返回 null，避免布局闪烁
   * @default false
   */
  showLoading?: boolean;
}

/**
 * 功能点权限守卫组件
 *
 * @example
 * ```tsx
 * // 基本用法：有权限才显示按钮
 * <FeatureGuard featureKey="mr:force-delete">
 *   <Button danger>强制删除</Button>
 * </FeatureGuard>
 *
 * // 自定义无权限回显
 * <FeatureGuard
 *   featureKey="mr:batch-approve"
 *   fallback={<Button disabled>批量审批（无权限）</Button>}
 * >
 *   <Button type="primary">批量审批</Button>
 * </FeatureGuard>
 * ```
 */
export const FeatureGuard: React.FC<FeatureGuardProps> = ({
  featureKey,
  children,
  fallback = null,
  showLoading = false,
}) => {
  const { hasFeature, loading } = useUserFeatures();

  // 加载中：根据配置决定是否显示占位，避免按钮闪烁
  if (loading) {
    if (showLoading) {
      return <Spin size="small" />;
    }
    return null;
  }

  // 有权限：渲染子元素
  if (hasFeature(featureKey)) {
    return <>{children}</>;
  }

  // 无权限：渲染 fallback（默认不显示任何内容）
  return <>{fallback}</>;
};
