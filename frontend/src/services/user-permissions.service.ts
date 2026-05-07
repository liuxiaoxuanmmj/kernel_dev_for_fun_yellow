import api from './api'

export interface MenuItem {
  key: string
  label: string
  children?: MenuItem[]
}

export interface UserPermissionItem {
  menuKey: string
  hasAccess: boolean
}

export const userPermissionsService = {
  /**
   * 获取所有菜单项（树状结构）
   */
  async getMenuItems(): Promise<MenuItem[]> {
    const response = await api.get<MenuItem[]>('/user-permissions/menus')
    return response.data
  },

  /**
   * 获取用户权限列表
   */
  async getUserPermissions(userEmail: string): Promise<UserPermissionItem[]> {
    const response = await api.get<UserPermissionItem[]>(`/user-permissions/${encodeURIComponent(userEmail)}`)
    return response.data
  },

  /**
   * 批量更新用户权限
   */
  async updateUserPermissions(userEmail: string, permissions: UserPermissionItem[]): Promise<void> {
    await api.put(`/user-permissions/${encodeURIComponent(userEmail)}`, { permissions })
  },

  /**
   * 检查用户是否有某个菜单的访问权限
   */
  async checkPermission(userEmail: string, menuKey: string): Promise<boolean> {
    const response = await api.get<{ hasAccess: boolean }>(
      `/user-permissions/${encodeURIComponent(userEmail)}/check/${encodeURIComponent(menuKey)}`
    )
    return response.data.hasAccess
  },

  /**
   * 批量检查用户权限
   */
  async checkPermissions(userEmail: string, menuKeys: string[]): Promise<Record<string, boolean>> {
    const response = await api.put<Record<string, boolean>>(
      `/user-permissions/${encodeURIComponent(userEmail)}/check-batch`,
      { menuKeys }
    )
    return response.data
  },
}
