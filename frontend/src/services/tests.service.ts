import api from './api'
import type { Test, ApiResponse } from '../types'

export const testsService = {
  async getAll() {
    const response = await api.get<Test[]>('/tests')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Test>(`/tests/${id}`)
    return response.data
  },

  async create(data: {
    mrRecordId: string
    versionType: string
    testType: string
    deviceType?: string
  }) {
    const response = await api.post<Test>('/tests', data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Test>>(`/tests/${id}`)
    return response.data
  },
}
