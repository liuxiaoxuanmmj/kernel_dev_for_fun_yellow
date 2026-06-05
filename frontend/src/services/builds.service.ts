import api from './api'
import type { Build, ApiResponse } from '../types'

export interface BuildListResponse {
  data: Build[]
  total: number
  page: number
  pageSize: number
}

export const buildsService = {
  async getAll(params?: {
    mrRecordId?: string
    branchId?: string
    status?: string
    createdBy?: string
    remark?: string
    buildUrl?: string
    createdAtStart?: string
    createdAtEnd?: string
    page?: number
    pageSize?: number
  }): Promise<BuildListResponse> {
    const response = await api.get<BuildListResponse>('/builds', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Build>(`/builds/${id}`)
    return response.data
  },

  async create(data: {
    mrRecordIds: string[]
  }) {
    const response = await api.post<Build>('/builds', data)
    return response.data
  },

  async update(id: string, data: {
    branchId?: string
    status?: string
    buildUrl?: string
    jenkinsTaskUrl?: string
    remark?: string
  }) {
    const response = await api.put<Build>(`/builds/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Build>>(`/builds/${id}`)
    return response.data
  },

  async addMRToBuild(buildTaskId: string, mrRecordId: string) {
    const response = await api.post<Build>(`/builds/${buildTaskId}/mrs/${mrRecordId}`)
    return response.data
  },

  async removeMRFromBuild(buildTaskId: string, mrRecordId: string) {
    const response = await api.delete<Build>(`/builds/${buildTaskId}/mrs/${mrRecordId}`)
    return response.data
  },
}
