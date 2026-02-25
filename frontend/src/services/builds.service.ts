import api from './api'
import type { Build, ApiResponse } from '../types'

export const buildsService = {
  async getAll() {
    const response = await api.get<Build[]>('/builds')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Build>(`/builds/${id}`)
    return response.data
  },

  async create(data: {
    mrRecordId: string
    buildType: string
  }) {
    const response = await api.post<Build>('/builds', data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Build>>(`/builds/${id}`)
    return response.data
  },
}
