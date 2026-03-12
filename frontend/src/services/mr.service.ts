import api from './api'
import type { MR, ApiResponse } from '../types'

export const mrService = {
  async getAll(filters?: {
    projectId?: string
    branchId?: string
    reviewStatus?: string
    mrType?: string
    problemType?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
  }) {
    const response = await api.get<MR[]>('/mr', { params: filters })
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
    branchIds: string[]
    mrTypes: string[]
    selfTestResult: string
    problemType?: string
    isPenetrationProblem: boolean
    performanceImpact?: string
    powerImpact?: string
    securityImpact?: string
    compatibilityImpact?: string
    consistencyImpact?: string
    plannedReviewDate?: string
    createdBy: string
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
