import api from './api'
import type { MR, ApiResponse } from '../types'

export interface MRListResponse {
  data: MR[]
  total: number
  page: number
  pageSize: number
}

export const mrService = {
  async getAll(filters?: {
    projectId?: string
    branchId?: string
    reviewStatus?: string
    mrType?: string
    problemTagIds?: string[]
    problemTagKeyword?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
    commercialStartDate?: string
    commercialEndDate?: string
    mainStartDate?: string
    mainEndDate?: string
    keyword?: string
    excludeWithCommercialReview?: boolean
    page?: number
    pageSize?: number
  }) {
    // 构建干净的参数对象，避免传递空数组或undefined字段
    const params: Record<string, any> = {}
    
    // 只传递有值的字段
    if (filters?.projectId) params.projectId = filters.projectId
    if (filters?.branchId) params.branchId = filters.branchId
    if (filters?.reviewStatus) params.reviewStatus = filters.reviewStatus
    if (filters?.mrType) params.mrType = filters.mrType
    if (filters?.impactFactor) params.impactFactor = filters.impactFactor
    if (filters?.startDate) params.startDate = filters.startDate
    if (filters?.endDate) params.endDate = filters.endDate
    if (filters?.commercialStartDate) params.commercialStartDate = filters.commercialStartDate
    if (filters?.commercialEndDate) params.commercialEndDate = filters.commercialEndDate
    if (filters?.mainStartDate) params.mainStartDate = filters.mainStartDate
    if (filters?.mainEndDate) params.mainEndDate = filters.mainEndDate
    if (filters?.page) params.page = filters.page
    if (filters?.pageSize) params.pageSize = filters.pageSize
    
    // 将数组转换为逗号分隔的字符串，以匹配后端期望的格式
    if (filters?.problemTagIds && filters.problemTagIds.length > 0) {
      params.problemTagIds = filters.problemTagIds.join(',')
    }
    // 如果有问题标签关键词，直接传递
    if (filters?.problemTagKeyword) {
      params.problemTagKeyword = filters.problemTagKeyword
    }
    if (filters?.keyword) params.keyword = filters.keyword
    if (filters?.excludeWithCommercialReview) params.excludeWithCommercialReview = filters.excludeWithCommercialReview
    
    const response = await api.get<MRListResponse>('/mr', { params })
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
    problemTagIds?: string[]
    isPenetrationProblem: boolean
    performanceImpact?: string
    powerImpact?: string
    securityImpact?: string
    compatibilityImpact?: string
    consistencyImpact?: string
    plannedCommercialReviewDate?: string
    plannedMainReviewDate?: string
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
