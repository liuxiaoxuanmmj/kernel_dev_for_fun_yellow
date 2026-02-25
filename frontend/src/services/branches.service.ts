import api from './api'
import type { Branch, ApiResponse } from '../types'

export const branchesService = {
  async getAll() {
    const response = await api.get<Branch[]>('/branches')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Branch>(`/branches/${id}`)
    return response.data
  },

  async create(data: {
    name: string
    type: string
    description?: string
    pmOwnerId?: string
    wikiUrl?: string
  }) {
    const response = await api.post<Branch>('/branches', data)
    return response.data
  },

  async update(id: string, data: Partial<Branch>) {
    const response = await api.put<Branch>(`/branches/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Branch>>(`/branches/${id}`)
    return response.data
  },
}
