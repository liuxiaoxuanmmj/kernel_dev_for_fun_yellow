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

  /**
   * 重试构建任务
   * 从已有构建记录中提取 MR 列表重新触发构建
   */
  async retry(data: {
    mrRecordIds: string[]
  }) {
    const response = await api.post<Build>('/builds/retry', data)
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

  /**
   * 更新构建备注
   * 采用独立 PATCH 接口，职责单一，仅更新 remark 字段
   */
  async updateRemark(id: string, remark?: string) {
    const response = await api.patch<Build>(`/builds/${id}/remark`, { remark })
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

  /**
   * 构建任务准出
   * 基于构建任务创建准出版本，复用 version-release 的准出核心逻辑
   */
  async exportBuild(buildId: string, data: {
    branchType: string
    exportStatus: string
    versionTime: string
    versionLink: string
    remark?: string
    reviewComments?: string
    allowedMrUrls?: string[]
    rejectedMrUrls?: string[]
  }) {
    const response = await api.post<any>(`/builds/${buildId}/export`, data)
    return response.data
  },
}
