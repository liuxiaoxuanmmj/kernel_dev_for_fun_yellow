import api from './api'
import type {
  ReviewSchedule,
  CreateReviewScheduleDto,
  UpdateReviewScheduleDto,
  ReviewScheduleQueryParams,
  ReviewScheduleListResponse,
  ImportResult,
  ApiResponse,
} from '../types'

export const reviewScheduleService = {
  async getAll(params?: ReviewScheduleQueryParams): Promise<ReviewScheduleListResponse> {
    const queryParams: Record<string, any> = {}

    if (params?.startDate) queryParams.startDate = params.startDate
    if (params?.endDate) queryParams.endDate = params.endDate
    if (params?.isRoutineReview && params.isRoutineReview.length > 0) queryParams.isRoutineReview = params.isRoutineReview.join(',')
    if (params?.branchId && params.branchId.length > 0) queryParams.branchId = params.branchId.join(',')
    if (params?.projectManager && params.projectManager.length > 0) queryParams.projectManager = params.projectManager.join(',')
    if (params?.platformPm && params.platformPm.length > 0) queryParams.platformPm = params.platformPm.join(',')
    if (params?.se && params.se.length > 0) queryParams.se = params.se.join(',')
    if (params?.securitySe && params.securitySe.length > 0) queryParams.securitySe = params.securitySe.join(',')
    if (params?.tes && params.tes.length > 0) queryParams.tes = params.tes.join(',')
    if (params?.page) queryParams.page = params.page
    if (params?.pageSize) queryParams.pageSize = params.pageSize
    if (params?.sortBy) queryParams.sortBy = params.sortBy
    if (params?.sortOrder) queryParams.sortOrder = params.sortOrder

    const response = await api.get<ReviewScheduleListResponse>('/review-schedules', { params: queryParams })
    return response.data
  },

  async getById(id: string): Promise<ReviewSchedule> {
    const response = await api.get<ReviewSchedule>(`/review-schedules/${id}`)
    return response.data
  },

  async create(data: CreateReviewScheduleDto): Promise<ReviewSchedule> {
    const response = await api.post<ReviewSchedule>('/review-schedules', data)
    return response.data
  },

  async update(id: string, data: UpdateReviewScheduleDto): Promise<ReviewSchedule> {
    const response = await api.patch<ReviewSchedule>(`/review-schedules/${id}`, data)
    return response.data
  },

  async delete(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete<ApiResponse<void>>(`/review-schedules/${id}`)
    return response.data
  },

  async batchDelete(ids: string[]): Promise<ApiResponse<{ count: number }>> {
    const response = await api.delete<ApiResponse<{ count: number }>>('/review-schedules/batch', { data: { ids } })
    return response.data
  },

  async importExcel(file: File): Promise<ImportResult> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<ImportResult>('/review-schedules/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    })
    return response.data
  },

  async exportExcel(params?: ReviewScheduleQueryParams): Promise<Blob> {
    const queryParams: Record<string, any> = {}

    if (params?.startDate) queryParams.startDate = params.startDate
    if (params?.endDate) queryParams.endDate = params.endDate
    if (params?.isRoutineReview && params.isRoutineReview.length > 0) queryParams.isRoutineReview = params.isRoutineReview.join(',')
    if (params?.branchId && params.branchId.length > 0) queryParams.branchId = params.branchId.join(',')
    if (params?.projectManager && params.projectManager.length > 0) queryParams.projectManager = params.projectManager.join(',')
    if (params?.platformPm && params.platformPm.length > 0) queryParams.platformPm = params.platformPm.join(',')
    if (params?.se && params.se.length > 0) queryParams.se = params.se.join(',')
    if (params?.securitySe && params.securitySe.length > 0) queryParams.securitySe = params.securitySe.join(',')
    if (params?.tes && params.tes.length > 0) queryParams.tes = params.tes.join(',')

    const response = await api.get('/review-schedules/export', {
      params: queryParams,
      responseType: 'blob',
    })
    return response.data
  },

  async downloadTemplate(): Promise<Blob> {
    const response = await api.get('/review-schedules/template', {
      responseType: 'blob',
    })
    return response.data
  },
}
