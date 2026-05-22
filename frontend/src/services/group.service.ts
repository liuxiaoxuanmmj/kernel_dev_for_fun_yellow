import api from './api'
import type { Group, PlUser, SeUser, PaginatedResponse, User, GroupImportResult, UserCandidate } from '../types'

/**
 * 查询责任组参数
 */
export interface GroupQueryParams {
  page?: number
  pageSize?: number
  /**
   * 是否有效筛选
   * 支持单值：true 或 false
   * 支持多值：[true, false] 表示全部
   */
  active?: boolean | boolean[]
  xmteamId?: number[]
  plId?: string[]
  seId?: string
  localChiefSeId?: string[]
}

export const groupService = {
  async getAll(params?: GroupQueryParams): Promise<PaginatedResponse<Group>> {
    const response = await api.get<PaginatedResponse<Group>>('/groups', {
      params,
      paramsSerializer: {
        indexes: null // 使用 xmteamId=1&xmteamId=2 格式而不是 xmteamId[]=1&xmteamId[]=2
      }
    })
    return response.data
  },

  async getById(id: string): Promise<Group> {
    const response = await api.get<Group>(`/groups/${id}`)
    return response.data
  },

  async create(data: {
    name: string
    plId?: string
    seId?: string
    localChiefSeId?: string
    xmteamId?: number
    description?: string
    memberIds?: string[]
  }): Promise<Group> {
    const response = await api.post<Group>('/groups', data)
    return response.data
  },

  async update(id: string, data: Partial<{
    name: string
    plId: string | null
    seId: string | null
    localChiefSeId: string | null
    xmteamId: number
    description: string
    active: boolean
    memberIds?: string[]
  }>): Promise<Group> {
    const response = await api.patch<Group>(`/groups/${id}`, data)
    return response.data
  },

  async delete(id: string): Promise<Group> {
    const response = await api.delete<Group>(`/groups/${id}`)
    return response.data
  },

  async getPlUsers(): Promise<PlUser[]> {
    const response = await api.get<PlUser[]>('/groups/pl-users')
    return response.data
  },

  async getSeUsers(): Promise<SeUser[]> {
    const response = await api.get<SeUser[]>('/groups/se-users')
    return response.data
  },

  /**
   * 搜索候选用户（用于PL/SE/属地SE字段选择）
   * 支持按工号、用户名、邮箱搜索
   */
  async searchCandidates(keyword: string, page: number = 1, pageSize: number = 20): Promise<PaginatedResponse<UserCandidate>> {
    const response = await api.get<PaginatedResponse<UserCandidate>>('/groups/search-candidates', {
      params: { keyword, page, pageSize }
    })
    return response.data
  },

  async searchUsers(keyword: string, page: number = 1, pageSize: number = 10, excludeGroupId?: string): Promise<PaginatedResponse<User>> {
    const params: any = { keyword, page, pageSize }
    if (excludeGroupId) {
      params.excludeGroupId = excludeGroupId
    }
    const response = await api.get<PaginatedResponse<User>>('/groups/search-users', { params })
    return response.data
  },

  async getMembers(id: string): Promise<User[]> {
    const response = await api.get<User[]>(`/groups/${id}/members`)
    return response.data
  },

  async addMembers(id: string, memberIds: string[]): Promise<Group> {
    const response = await api.post<Group>(`/groups/${id}/members`, { memberIds })
    return response.data
  },

  async removeMember(id: string, userId: string): Promise<Group> {
    const response = await api.delete<Group>(`/groups/${id}/members/${userId}`)
    return response.data
  },

  async exportExcel(params?: GroupQueryParams): Promise<Blob> {
    const response = await api.get('/groups/export', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  async downloadTemplate(): Promise<Blob> {
    const response = await api.get('/groups/template', {
      responseType: 'blob',
    })
    return response.data
  },

  async importExcel(file: File): Promise<GroupImportResult> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<GroupImportResult>('/groups/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    })
    return response.data
  },
}
