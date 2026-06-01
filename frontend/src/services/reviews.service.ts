import api from './api'
import type { Review, ApiResponse, PaginatedResponse } from '../types'

export const reviewsService = {
  async getById(id: string) {
    const response = await api.get<Review>(`/reviews/${id}`)
    return response.data
  },

  async create(data: {
    mrRecordId: string
    branchType: string
    reviewerIds?: string[]
    content?: string
  }) {
    const response = await api.post<Review>('/reviews', data)
    return response.data
  },

  async update(id: string, data: Partial<Review>) {
    const response = await api.put<Review>(`/reviews/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Review>>(`/reviews/${id}`)
    return response.data
  },

  async assignReviewers(id: string, reviewerIds: string[]) {
    const response = await api.put<Review>(`/reviews/${id}/reviewers`, { reviewerIds })
    return response.data
  },

  async addReviewer(id: string, reviewerId: string) {
    const response = await api.post<Review>(`/reviews/${id}/reviewers`, { reviewerId })
    return response.data
  },

  async removeReviewer(id: string, reviewerId: string) {
    const response = await api.delete<Review>(`/reviews/${id}/reviewers/${reviewerId}`)
    return response.data
  },

  /**
   * [2026-04-17] 首次评审：针对待评审（PENDING）记录提交评审结论
   * 前端点击"评审"按钮时调用
   */
  /**
   * [2026-04-17] 首次评审：针对待评审（PENDING）记录提交评审结论
   * 前端点击"评审"按钮时调用
   */
  async review(id: string, data: { status: string; content: string; mouseDays?: number }) {
    const response = await api.put<Review>(`/reviews/${id}/review`, data)
    return response.data
  },

  /**
   * [2026-04-17] 修改结论：针对已评审（非 PENDING）记录修改评审结论
   * 前端点击"修改结论"按钮时调用
   */
  /**
   * [2026-04-17] 修改结论：针对已评审（非 PENDING）记录修改评审结论
   * 前端点击"修改结论"按钮时调用
   */
  async modifyConclusion(id: string, data: { status: string; content: string; mouseDays?: number }) {
    const response = await api.put<Review>(`/reviews/${id}/modify-conclusion`, data)
    return response.data
  },

  /**
   * 撤回评审
   * 将评审记录状态重置为 PENDING，并清空评审时间和评审意见
   */
  async withdrawReview(id: string) {
    const response = await api.put<Review>(`/reviews/${id}/withdraw`, {})
    return response.data
  },

  /**
   * [2026-04-20] 转他人评审
   * 将当前评审人的评审权转移给另一个用户
   * 旧记录更新为转移标记，新建一条待评审记录给新评审人
   */
  async transferReview(id: string, data: { newReviewerId: string }) {
    const response = await api.put<Review>(`/reviews/${id}/transfer`, data)
    return response.data
  },

  // ========== 商分评审相关接口 ==========

  /**
   * 获取MR的所有商分评审
   */
  async getCommercialReviewsByMR(mrRecordId: string) {
    const response = await api.get<Review[]>(`/reviews/commercial/mr/${mrRecordId}`)
    return response.data
  },

  /**
   * 手动创建商分评审
   */
  async createCommercialReview(data: {
    mrRecordId: string
    reviewerIds: string[]
  }) {
    const response = await api.post<Review[]>('/reviews/commercial', data)
    return response.data
  },

  /**
   * 获取主干评审列表（mainbranch-reviews 页面专用）
   * 按 MR 维度聚合，返回每个 MR 在 HIONE_MAIN 分支下最新的评审记录
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  async getMainBranchReviews(filters?: {
    mrRecordId?: string
    mrRecordIds?: string[]
    status?: string
    mrType?: string
    impactFactors?: string[]
    startDate?: string
    endDate?: string
    mrTypes?: string[]
    reviewStatuses?: string[]
    createdByIds?: string[]
    branchIds?: string[]
    reviewerIds?: string[]
    reviewTimeStart?: string
    reviewTimeEnd?: string
    arOrDtsNumber?: string
    page?: number
    pageSize?: number
    // 新增：排序字段和排序方向
    sortField?: string
    sortOrder?: string
  }) {
    const params: Record<string, any> = { ...filters }
    if (params.mrRecordIds && Array.isArray(params.mrRecordIds)) {
      params.mrRecordIds = params.mrRecordIds.join(',')
    }
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数处理
    if (params.mrTypes && Array.isArray(params.mrTypes)) {
      params.mrTypes = params.mrTypes.join(',')
    }
    if (params.impactFactors && Array.isArray(params.impactFactors)) {
      params.impactFactors = params.impactFactors.join(',')
    }
    if (params.reviewStatuses && Array.isArray(params.reviewStatuses)) {
      params.reviewStatuses = params.reviewStatuses.join(',')
    }
    if (params.createdByIds && Array.isArray(params.createdByIds)) {
      params.createdByIds = params.createdByIds.join(',')
    }
    if (params.branchIds && Array.isArray(params.branchIds)) {
      params.branchIds = params.branchIds.join(',')
    }
    if (params.reviewerIds && Array.isArray(params.reviewerIds)) {
      params.reviewerIds = params.reviewerIds.join(',')
    }
    const response = await api.get<PaginatedResponse<Review & { historyCount?: number }>>(
      '/reviews/main-branch',
      { params },
    )
    return response.data
  },

  /**
   * 导出主干评审列表（mainbranch-reviews 页面专用）
   * 按 MR 维度聚合，返回每个 MR 在 HIONE_MAIN 分支下最新的评审记录
   * 携带当前页面所有过滤条件，后端不分页返回完整数组
   *
   * [2026-04-15] 新增导出接口
   */
  async exportMainBranchReviews(filters?: {
    mrRecordId?: string
    mrRecordIds?: string[]
    status?: string
    mrType?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
    mrTypes?: string[]
    reviewStatuses?: string[]
    createdByIds?: string[]
    branchIds?: string[]
    reviewerIds?: string[]
    reviewTimeStart?: string
    reviewTimeEnd?: string
    arOrDtsNumber?: string
    sortField?: string
    sortOrder?: string
  }) {
    const params: Record<string, any> = { ...filters }
    if (params.mrRecordIds && Array.isArray(params.mrRecordIds)) {
      params.mrRecordIds = params.mrRecordIds.join(',')
    }
    if (params.mrTypes && Array.isArray(params.mrTypes)) {
      params.mrTypes = params.mrTypes.join(',')
    }
    if (params.reviewStatuses && Array.isArray(params.reviewStatuses)) {
      params.reviewStatuses = params.reviewStatuses.join(',')
    }
    if (params.createdByIds && Array.isArray(params.createdByIds)) {
      params.createdByIds = params.createdByIds.join(',')
    }
    if (params.branchIds && Array.isArray(params.branchIds)) {
      params.branchIds = params.branchIds.join(',')
    }
    if (params.reviewerIds && Array.isArray(params.reviewerIds)) {
      params.reviewerIds = params.reviewerIds.join(',')
    }
    const response = await api.get<(Review & { historyCount?: number })[]>(
      '/reviews/main-branch/export',
      { params },
    )
    return response.data
  },

  /**
   * 获取指定 MR 在 HIONE_MAIN 分支下的历史评审记录
   */
  async getMainBranchReviewHistory(mrRecordId: string, includeLatest = false) {
    const response = await api.get<Review[]>(`/reviews/main-branch/history/${mrRecordId}`, {
      params: includeLatest ? { includeLatest: 'true' } : undefined,
    })
    return response.data
  },

  /**
   * 获取分支信息（用于显示分支名称）
   */
  async getBranchById(branchId: string) {
    const response = await api.get<any>(`/branches/${branchId}`)
    return response.data
  },

  /**
   * 获取商分评审列表（commercial-reviews 页面专用）
   * 按 (MR, 分支) 维度聚合，返回每个 (MR, 分支) 组合下最新的评审记录
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  async getCommercialReviews(filters?: {
    mrRecordId?: string
    mrRecordIds?: string[]
    status?: string
    mrType?: string
    impactFactors?: string[]
    startDate?: string
    endDate?: string
    mrTypes?: string[]
    reviewStatuses?: string[]
    createdByIds?: string[]
    branchIds?: string[]
    reviewerIds?: string[]
    reviewTimeStart?: string
    reviewTimeEnd?: string
    arOrDtsNumber?: string
    page?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
  }) {
    const params: Record<string, any> = { ...filters }
    if (params.mrRecordIds && Array.isArray(params.mrRecordIds)) {
      params.mrRecordIds = params.mrRecordIds.join(',')
    }
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数处理
    if (params.mrTypes && Array.isArray(params.mrTypes)) {
      params.mrTypes = params.mrTypes.join(',')
    }
    if (params.impactFactors && Array.isArray(params.impactFactors)) {
      params.impactFactors = params.impactFactors.join(',')
    }
    if (params.reviewStatuses && Array.isArray(params.reviewStatuses)) {
      params.reviewStatuses = params.reviewStatuses.join(',')
    }
    if (params.createdByIds && Array.isArray(params.createdByIds)) {
      params.createdByIds = params.createdByIds.join(',')
    }
    if (params.branchIds && Array.isArray(params.branchIds)) {
      params.branchIds = params.branchIds.join(',')
    }
    if (params.reviewerIds && Array.isArray(params.reviewerIds)) {
      params.reviewerIds = params.reviewerIds.join(',')
    }
    const response = await api.get<PaginatedResponse<Review & { historyCount?: number }>>(
      '/reviews/commercial-reviews',
      { params },
    )
    return response.data
  },

  /**
   * 导出商分评审列表（commercial-reviews 页面专用）
   * 携带当前页面所有过滤条件，后端不分页返回完整数组，前端用 xlsx 组装并触发下载
   *
   * [2026-05-15] 新增导出接口
   */
  async exportCommercialReviews(filters?: {
    mrRecordIds?: string[]
    mrTypes?: string[]
    impactFactors?: string[]
    reviewStatuses?: string[]
    createdByIds?: string[]
    startDate?: string
    endDate?: string
    branchIds?: string[]
    status?: string
    reviewerIds?: string[]
    reviewTimeStart?: string
    reviewTimeEnd?: string
    arOrDtsNumber?: string
    sortField?: string
    sortOrder?: string
  }) {
    const params: Record<string, any> = { ...filters }
    if (params.mrRecordIds && Array.isArray(params.mrRecordIds)) {
      params.mrRecordIds = params.mrRecordIds.join(',')
    }
    if (params.mrTypes && Array.isArray(params.mrTypes)) {
      params.mrTypes = params.mrTypes.join(',')
    }
    if (params.impactFactors && Array.isArray(params.impactFactors)) {
      params.impactFactors = params.impactFactors.join(',')
    }
    if (params.reviewStatuses && Array.isArray(params.reviewStatuses)) {
      params.reviewStatuses = params.reviewStatuses.join(',')
    }
    if (params.createdByIds && Array.isArray(params.createdByIds)) {
      params.createdByIds = params.createdByIds.join(',')
    }
    if (params.branchIds && Array.isArray(params.branchIds)) {
      params.branchIds = params.branchIds.join(',')
    }
    if (params.reviewerIds && Array.isArray(params.reviewerIds)) {
      params.reviewerIds = params.reviewerIds.join(',')
    }
    const response = await api.get<(Review & { historyCount?: number })[]>(
      '/reviews/commercial-reviews/export',
      { params },
    )
    return response.data
  },

  /**
   * 获取指定 MR + 分支的商分评审历史记录
   * @param mrRecordId MR ID
   * @param branchId 分支 ID
   */
  async getCommercialReviewHistory(mrRecordId: string, branchId: string) {
    const response = await api.get<Review[]>('/reviews/commercial-reviews/history', {
      params: { mrRecordId, branchId },
    })
    return response.data
  },
}
