import api from './api'
import type { Review, ApiResponse, PaginatedResponse } from '../types'

export const reviewsService = {
  async getAll(filters?: {
    mrRecordId?: string
    branchType?: string
    status?: string
    mrType?: string
    problemType?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
    page?: number
    pageSize?: number
  }) {
    const response = await api.get<PaginatedResponse<Review>>('/reviews', { params: filters })
    return response.data
  },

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

  async submitReview(id: string, data: { status: string; content: string }) {
    const response = await api.put<Review>(`/reviews/${id}/submit`, data)
    return response.data
  },
}
