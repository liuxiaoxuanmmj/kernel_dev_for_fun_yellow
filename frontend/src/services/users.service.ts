import api from './api'
import type { User, ApiResponse } from '../types'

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
  }) {
    const response = await api.post<User>('/users', data)
    return response.data
  },

  async update(id: string, data: Partial<User>) {
    const response = await api.patch<User>(`/users/${id}`, data)
    return response.data
  },

  async batchImport(data: FormData) {
    const response = await api.post<{ success: boolean; count: number }>('/users/batch-import', data, {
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
}
