import api from './api'
import type { MR, ApiResponse } from '../types'

export const mrService = {
  async getAll() {
    const response = await api.get<MR[]>('/mr')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<MR>(`/mr/${id}`)
    return response.data
  },

  async create(data: {
    arOrDtsNumbers: string[]
    projectId: string
    description: string
    mrUrl: string
    mrType: string[]
    selfTestResult: string
    problemType: string
    impactFactors: string[]
    plannedReviewDate?: string
    reviewType: string
  }) {
    const response = await api.post<MR>('/mr', data)
    return response.data
  },

  async update(id: string, data: Partial<MR>) {
    const response = await api.put<MR>(`/mr/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<MR>>(`/mr/${id}`)
    return response.data
  },

  async getMRsByProject(projectId: string) {
    const response = await api.get<MR[]>(`/mr/project/${projectId}`)
    return response.data
  },
}
