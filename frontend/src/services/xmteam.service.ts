import api from './api'
import type { XMTeam, XMUser, PaginatedResponse, XMTeamImportResult } from '../types'

export interface XMTeamQueryParams {
  page?: number
  pageSize?: number
  active?: boolean
}

export const xmteamService = {
  async getAll(params?: XMTeamQueryParams): Promise<PaginatedResponse<XMTeam>> {
    const response = await api.get<PaginatedResponse<XMTeam>>('/xmteams', { params })
    return response.data
  },

  async getById(id: string): Promise<XMTeam> {
    const response = await api.get<XMTeam>(`/xmteams/${id}`)
    return response.data
  },

  async create(data: {
    name: string
    xmId?: string
    description?: string
    active?: boolean
  }): Promise<XMTeam> {
    const response = await api.post<XMTeam>('/xmteams', data)
    return response.data
  },

  async update(id: string, data: Partial<{
    name: string
    xmId: string | null
    description: string
    active: boolean
  }>): Promise<XMTeam> {
    const response = await api.patch<XMTeam>(`/xmteams/${id}`, data)
    return response.data
  },

  async delete(id: string): Promise<XMTeam> {
    const response = await api.delete<XMTeam>(`/xmteams/${id}`)
    return response.data
  },

  async getXmUsers(): Promise<XMUser[]> {
    const response = await api.get<XMUser[]>('/xmteams/xm-users')
    return response.data
  },

  async exportExcel(params?: XMTeamQueryParams): Promise<Blob> {
    const response = await api.get('/xmteams/export', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  async downloadTemplate(): Promise<Blob> {
    const response = await api.get('/xmteams/template', {
      responseType: 'blob',
    })
    return response.data
  },

  async importExcel(file: File): Promise<XMTeamImportResult> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<XMTeamImportResult>('/xmteams/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    })
    return response.data
  },
}
