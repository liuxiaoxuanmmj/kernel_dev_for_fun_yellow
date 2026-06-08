import api from './api'

export interface Feature {
  id: number
  featureKey: string
  label: string
  description: string | null
  moduleId: number | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  module: {
    id: number
    name: string
  } | null
}

export interface UserFeaturePermission {
  id: number
  userEmail: string
  featureKey: string
  isActive: boolean
  grantedBy: string | null
  grantedAt: string
  expiresAt: string | null
  user: {
    email: string
    username: string
    displayName: string | null
  }
  feature: {
    featureKey: string
    label: string
    moduleId: number | null
  }
}

export interface UserPermissionDetail {
  user: {
    email: string
    username: string
    displayName: string | null
  }
  permissions: UserFeaturePermission[]
}

export interface FeatureStatistics {
  total: number
  unassigned: number
}

export interface PaginatedFeatures {
  data: Feature[]
  total: number
  page: number
  pageSize: number
}

export interface PaginatedUserFeatures {
  data: UserFeaturePermission[]
  total: number
  page: number
  pageSize: number
}

export const featurePermissionService = {
  /**
   * 获取功能点列表（支持分页和筛选）
   */
  async getFeatures(filters?: {
    page?: number
    pageSize?: number
    featureKey?: string
    label?: string
    moduleId?: number
    isActive?: boolean
  }): Promise<PaginatedFeatures> {
    const params: Record<string, any> = {}
    if (filters?.page) params.page = filters.page
    if (filters?.pageSize) params.pageSize = filters.pageSize
    if (filters?.featureKey) params.featureKey = filters.featureKey
    if (filters?.label) params.label = filters.label
    if (filters?.moduleId !== undefined) params.moduleId = filters.moduleId
    if (filters?.isActive !== undefined) params.isActive = String(filters.isActive)
    const response = await api.get<PaginatedFeatures>('/features', { params })
    return response.data
  },

  /**
   * 设置功能点所属模块
   */
  async setFeatureModule(featureKey: string, moduleId: number | null): Promise<Feature> {
    const response = await api.put<{ data: Feature }>(
      `/features/${encodeURIComponent(featureKey)}/module`,
      { moduleId }
    )
    return response.data.data
  },

  /**
   * 获取功能点统计
   */
  async getStatistics(): Promise<FeatureStatistics> {
    const response = await api.get<{ data: FeatureStatistics }>('/features/statistics')
    return response.data.data || { total: 0, unassigned: 0 }
  },

  /**
   * 获取当前用户已授权的功能点 key 列表
   */
  async getMyFeatures(): Promise<string[]> {
    const response = await api.get<{ data: string[] }>('/user-features/me')
    return response.data.data || []
  },

  /**
   * 获取用户授权列表（支持分页和筛选）
   */
  async getUserFeaturePermissions(filters?: {
    page?: number
    pageSize?: number
    userEmail?: string
    featureKey?: string
    isActive?: boolean
  }): Promise<PaginatedUserFeatures> {
    const params: Record<string, any> = {}
    if (filters?.page) params.page = filters.page
    if (filters?.pageSize) params.pageSize = filters.pageSize
    if (filters?.userEmail) params.userEmail = filters.userEmail
    if (filters?.featureKey) params.featureKey = filters.featureKey
    if (filters?.isActive !== undefined) params.isActive = String(filters.isActive)
    const response = await api.get<PaginatedUserFeatures>('/user-features', { params })
    return response.data
  },

  /**
   * 获取某用户的授权详情
   */
  async getUserPermissions(userEmail: string): Promise<UserPermissionDetail> {
    const response = await api.get<{ data: UserPermissionDetail }>(
      `/user-features/${encodeURIComponent(userEmail)}`
    )
    return response.data.data
  },

  /**
   * 批量更新用户授权
   */
  async updateUserPermissions(
    userEmail: string,
    permissions: { featureKey: string; isActive: boolean }[]
  ): Promise<void> {
    await api.put(`/user-features/${encodeURIComponent(userEmail)}`, { permissions })
  },

  /**
   * 授予单个功能
   */
  async grantFeature(userEmail: string, featureKey: string): Promise<void> {
    await api.post(`/user-features/${encodeURIComponent(userEmail)}/grant`, { featureKey })
  },

  /**
   * 撤销单个功能
   */
  async revokeFeature(userEmail: string, featureKey: string): Promise<void> {
    await api.post(`/user-features/${encodeURIComponent(userEmail)}/revoke`, { featureKey })
  },
}
