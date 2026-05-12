import api from './api'
import type { Version, ApiResponse } from '../types'

export const versionsService = {
  async getAll(params?: {
    page?: number
    pageSize?: number
    isActive?: boolean
    keyword?: string
    sortField?: string
    sortOrder?: 'asc' | 'desc'
  }) {
    const response = await api.get<{ data: Version[]; total: number; page: number; pageSize: number }>('/versions', { params })
    return response.data
  },

  async getById(id: number) {
    const response = await api.get<Version>(`/versions/${id}`)
    return response.data
  },

  async create(data: {
    id: number
    version: string
    versionType?: string
    coverageScope?: string
    isActive?: boolean
    remark?: string
  }) {
    const response = await api.post<Version>('/versions', data)
    return response.data
  },

  async update(id: number, data: Partial<Version>) {
    const response = await api.put<Version>(`/versions/${id}`, data)
    return response.data
  },

  async delete(id: number) {
    const response = await api.delete<ApiResponse<Version>>(`/versions/${id}`)
    return response.data
  },

  async getStats() {
    const response = await api.get<{ total: number; active: number; inactive: number }>('/versions/stats/summary')
    return response.data
  },
}
