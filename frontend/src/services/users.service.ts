import api from './api'
import type { User, UserCandidate } from '../types'

export interface UserListResponse {
  data: User[]
  total: number
  page: number
  pageSize: number
}

export const usersService = {
  async getAll(filters?: {
    keyword?: string
    id?: string
    username?: string
    roles?: string[]
    page?: number
    pageSize?: number
    noGroupOnly?: boolean
  }) {
    const params: Record<string, any> = {}
    
    if (filters?.keyword) params.keyword = filters.keyword
    if (filters?.id) params.id = filters.id
    if (filters?.username) params.username = filters.username
    if (filters?.roles && filters.roles.length > 0) {
      params.roles = filters.roles.join(',')
    }
    if (filters?.page) params.page = filters.page
    if (filters?.pageSize) params.pageSize = filters.pageSize
    if (filters?.noGroupOnly) params.noGroupOnly = 'true'
    
    const response = await api.get<UserListResponse>('/users', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<User>(`/users/${id}`)
    return response.data
  },

  async create(data: {
    username: string
    email: string
    password: string
    role: string
    domainAccount?: string // 域账号：手动创建用户时必填
  }) {
    const response = await api.post<User>('/users', data)
    return response.data
  },

  async update(id: string, data: Partial<User>) {
    const response = await api.patch<User>(`/users/${id}`, data)
    return response.data
  },

  async batchImport(data: FormData) {
    const response = await api.post<{
      success: boolean;
      importedCount: number;
      skippedCount: number;
      skippedIds: string[];
      skippedEmails: string[];
    }>('/users/batch-import', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  async assignRole(id: string, role: string) {
    const response = await api.put<User>(`/users/${id}/role`, { role })
    return response.data
  },

  async batchUpdateRole(userEmails: string[], role: string) {
    const response = await api.put<{ success: boolean; updatedCount: number }>(
      '/users/batch-update-role', 
      { userEmails, role }
    )
    return response.data
  },

  async resetPassword(email: string) {
    const response = await api.put<{ success: boolean; message: string; user: any }>(
      `/users/${email}/reset-password`
    )
    return response.data
  },

  /**
   * 获取用户简要信息（用于编辑回填）
   * 传入邮箱，返回用户基本信息及其在各组中的角色
   */
  async getMiniProfile(email: string): Promise<UserCandidate> {
    const response = await api.get<UserCandidate>(`/users/${email}/mini-profile`)
    return response.data
  },

  /**
   * 删除用户
   * @param id 用户ID
   * @returns 删除结果
   */
  async remove(id: string) {
    const response = await api.delete<{ success: boolean; message: string }>(`/users/${id}`)
    return response.data
  },
}
