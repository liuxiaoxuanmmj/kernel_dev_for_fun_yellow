/**
 * @file useUserFeatures.ts
 * @description 当前用户功能权限 Hook
 *
 * 封装用户功能点权限的获取与查询逻辑，供组件层按权限动态渲染 UI。
 *
 * @design 单一职责原则(SRP)：本 Hook 只负责"获取并缓存当前用户的功能权限列表"，
 * 不涉及具体的 UI 渲染决策。渲染决策交由 FeatureGuard 组件或调用方自行处理。
 */

import { useEffect, useState, useMemo, useCallback } from 'react';
import { featurePermissionService } from '../services/feature-permission.service';
import { useAuth } from '../contexts/AuthContext';

/**
 * useUserFeatures 返回值
 */
export interface UseUserFeaturesResult {
  /** 当前用户已授权的功能点 key 数组 */
  features: string[];
  /**
   * 检查当前用户是否有指定功能点权限
   * @param key 功能点标识，如 "mr:force-delete"
   * @returns true = 有权限
   */
  hasFeature: (key: string) => boolean;
  /** 是否正在加载权限数据 */
  loading: boolean;
  /** 加载失败时的错误对象 */
  error: Error | null;
  /** 手动刷新权限列表 */
  refresh: () => Promise<void>;
}

/**
 * 获取当前用户功能权限的 React Hook
 *
 * 组件挂载时自动调用 `/api/user-features/me` 拉取权限列表，
 * 并将结果缓存为 Set 结构以提升 hasFeature 查询性能。
 *
 * @returns 功能权限查询结果
 *
 * @example
 * ```tsx
 * const { hasFeature, loading } = useUserFeatures();
 *
 * if (loading) return <Spin />;
 *
 * return hasFeature('mr:force-delete') && <Button>强制删除</Button>;
 * ```
 */
export function useUserFeatures(): UseUserFeaturesResult {
  const { user } = useAuth();
  const [features, setFeatures] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * 拉取当前用户功能权限
   */
  const fetchFeatures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await featurePermissionService.getMyFeatures();
      setFeatures(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      // 权限拉取失败时，保守策略：清空权限，避免未授权操作暴露
      setFeatures([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  /**
   * 将功能点数组转换为 Set，提升查找性能
   *
   * 时间复杂度：O(n) 构建，O(1) 查询
   */
  const featureSet = useMemo(() => new Set(features), [features]);

  /**
   * 检查是否有指定功能点权限
   *
   * 系统管理员（ADMINISTRATOR）拥有所有功能点权限，
   * 与后端 FeatureGuard 逻辑保持一致。
   */
  const hasFeature = useCallback(
    (key: string) => {
      if (user?.role === 'ADMINISTRATOR') return true;
      return featureSet.has(key);
    },
    [featureSet, user],
  );

  return {
    features,
    hasFeature,
    loading,
    error,
    refresh: fetchFeatures,
  };
}
