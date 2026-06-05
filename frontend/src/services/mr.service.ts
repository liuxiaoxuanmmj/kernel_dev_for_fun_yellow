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
    projectIds?: string[]
    branchId?: string
    branchIds?: string[]
    reviewStatus?: string
    reviewStatuses?: string[]
    mrType?: string
    mrTypes?: string[]
    createdByIds?: string[]
    problemTagIds?: string[]
    problemTagKeyword?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
    commercialStartDate?: string
    commercialEndDate?: string
    mainStartDate?: string
    mainEndDate?: string
    plannedMainReviewDateStart?: string
    plannedMainReviewDateEnd?: string
    plannedCommercialReviewDateStart?: string
    plannedCommercialReviewDateEnd?: string
    createdAtStart?: string
    createdAtEnd?: string
    keyword?: string
    description?: string
    arOrDtsNumber?: string
    excludeWithCommercialReview?: boolean
    page?: number
    pageSize?: number
  }) {
    // 构建干净的参数对象，避免传递空数组或undefined字段
    const params: Record<string, any> = {}
    
    // 只传递有值的字段
    if (filters?.projectId) params.projectId = filters.projectId
    if (filters?.projectIds && filters.projectIds.length > 0) {
      params.projectIds = filters.projectIds.join(',')
    }
    if (filters?.branchId) params.branchId = filters.branchId
    if (filters?.branchIds && filters.branchIds.length > 0) {
      params.branchIds = filters.branchIds.join(',')
    }
    if (filters?.reviewStatus) params.reviewStatus = filters.reviewStatus
    if (filters?.reviewStatuses && filters.reviewStatuses.length > 0) {
      params.reviewStatuses = filters.reviewStatuses.join(',')
    }
    if (filters?.mrType) params.mrType = filters.mrType
    if (filters?.mrTypes && filters.mrTypes.length > 0) {
      params.mrTypes = filters.mrTypes.join(',')
    }
    if (filters?.impactFactor) params.impactFactor = filters.impactFactor
    if (filters?.startDate) params.startDate = filters.startDate
    if (filters?.endDate) params.endDate = filters.endDate
    if (filters?.commercialStartDate) params.commercialStartDate = filters.commercialStartDate
    if (filters?.commercialEndDate) params.commercialEndDate = filters.commercialEndDate
    if (filters?.mainStartDate) params.mainStartDate = filters.mainStartDate
    if (filters?.mainEndDate) params.mainEndDate = filters.mainEndDate
    if (filters?.plannedMainReviewDateStart) params.plannedMainReviewDateStart = filters.plannedMainReviewDateStart
    if (filters?.plannedMainReviewDateEnd) params.plannedMainReviewDateEnd = filters.plannedMainReviewDateEnd
    if (filters?.plannedCommercialReviewDateStart) params.plannedCommercialReviewDateStart = filters.plannedCommercialReviewDateStart
    if (filters?.plannedCommercialReviewDateEnd) params.plannedCommercialReviewDateEnd = filters.plannedCommercialReviewDateEnd
    if (filters?.createdAtStart) params.createdAtStart = filters.createdAtStart
    if (filters?.createdAtEnd) params.createdAtEnd = filters.createdAtEnd
    if (filters?.page) params.page = filters.page
    if (filters?.pageSize) params.pageSize = filters.pageSize
    
    // 将数组转换为逗号分隔的字符串，以匹配后端期望的格式
    if (filters?.createdByIds && filters.createdByIds.length > 0) {
      params.createdByIds = filters.createdByIds.join(',')
    }
    if (filters?.problemTagIds && filters.problemTagIds.length > 0) {
      params.problemTagIds = filters.problemTagIds.join(',')
    }
    // 如果有问题标签关键词，直接传递
    if (filters?.problemTagKeyword) {
      params.problemTagKeyword = filters.problemTagKeyword
    }
    if (filters?.keyword) params.keyword = filters.keyword
    if (filters?.description) params.description = filters.description
    if (filters?.arOrDtsNumber) params.arOrDtsNumber = filters.arOrDtsNumber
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

  /**
   * 获取可用于主干小白鼠构建的 MR 列表
   * 返回固定带入和可选两类 MR
   */
  async getBuildAvailable(params?: { keyword?: string }) {
    const queryParams: Record<string, any> = {}
    if (params?.keyword) queryParams.keyword = params.keyword
    const response = await api.get<{
      fixedMRs: MR[]
      optionalMRs: MR[]
    }>('/mr/build-available', { params: queryParams })
    return response.data
  },

  /**
   * 获取 MR URL 校验配置
   * 用于前端动态获取后端配置的 URL 校验规则
   */
  async getUrlConfig() {
    const response = await api.get<{
      externalPrefixes: string[]
      changeIdLength: number
      changeIdChars: string
    }>('/mr/url-config')
    return response.data
  },
}
