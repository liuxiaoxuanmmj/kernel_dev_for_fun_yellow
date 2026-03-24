import api from './api'
import type { Group, PlUser, SeUser, PaginatedResponse, User, GroupImportResult } from '../types'

export interface GroupQueryParams {
  page?: number
  pageSize?: number
  active?: boolean
  xmteamId?: number
}

export const groupService = {
  async getAll(params?: GroupQueryParams): Promise<PaginatedResponse<Group>> {
    const response = await api.get<PaginatedResponse<Group>>('/groups', { params })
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
    xmteamId: number
    description: string
    active: boolean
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
