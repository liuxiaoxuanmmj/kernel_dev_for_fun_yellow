import api from './api'
import type { PatchsetCheckRecord, PaginatedResponse } from '../types'

/**
 * 补丁集校验记录服务
 *
 * 提供补丁集校验记录的查询接口，支持分页、筛选、排序。
 * 所有筛选条件通过 URL query 传给后端，前端只做展示（后端筛选过滤）。
 */
export const patchsetChecksService = {
  /**
   * 查询补丁集校验记录列表（分页）
   *
   * @param params - 查询参数
   * @returns 分页结果 { data, total, page, pageSize }
   */
  async getAll(params?: {
    page?: number
    pageSize?: number
    mrRecordId?: string
    mrRecordIds?: string[]
    success?: string // 'true' | 'false'
    startDate?: string
    endDate?: string
    keyword?: string
    projectIds?: string[]
    reviewStatuses?: string[]
    createdByIds?: string[]
    sortField?: string
    sortOrder?: string // 'asc' | 'desc'
  }): Promise<PaginatedResponse<PatchsetCheckRecord>> {
    const query: Record<string, unknown> = { ...params }

    // 将数组参数序列化为逗号分隔字符串，便于后端解析
    if (Array.isArray(query.mrRecordIds) && query.mrRecordIds.length > 0) {
      query.mrRecordIds = query.mrRecordIds.join(',')
    } else {
      delete query.mrRecordIds
    }

    if (Array.isArray(query.projectIds) && query.projectIds.length > 0) {
      query.projectIds = query.projectIds.join(',')
    } else {
      delete query.projectIds
    }

    if (Array.isArray(query.reviewStatuses) && query.reviewStatuses.length > 0) {
      query.reviewStatuses = query.reviewStatuses.join(',')
    } else {
      delete query.reviewStatuses
    }

    if (Array.isArray(query.createdByIds) && query.createdByIds.length > 0) {
      query.createdByIds = query.createdByIds.join(',')
    } else {
      delete query.createdByIds
    }

    const response = await api.get<PaginatedResponse<PatchsetCheckRecord>>('/jenkins/patchset-checks', { params: query })
    return response.data
  },

  /**
   * 查询指定 MR 的所有补丁集校验记录（不分页）
   *
   * @param mrId - MR 记录 ID
   * @returns 补丁集校验记录列表（按 createdAt 倒序）
   */
  async getByMR(mrId: string): Promise<PatchsetCheckRecord[]> {
    const response = await api.get<PatchsetCheckRecord[]>(`/jenkins/patchset-checks/mr/${mrId}`)
    return response.data
  },

  /**
   * 手动重试触发指定 MR 的补丁集校验
   *
   * 权限控制：ADMINISTRATOR 可重试任意 MR，其他用户只能重试自己创建的 MR。
   * 触发参数与主干评审通过时的自动触发完全一致。
   *
   * @param mrId - MR 记录 ID
   * @returns { success: true }
   */
  async retry(mrId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(`/jenkins/patchset-checks/${mrId}/retry`)
    return response.data
  },
}
