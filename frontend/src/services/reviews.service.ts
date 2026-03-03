import api from './api'
import type { Review, ApiResponse } from '../types'

export const reviewsService = {
  async getAll(filters?: {
    mrRecordId?: string
    branchId?: string
    status?: string
    mrType?: string
    problemType?: string
    impactFactor?: string
    startDate?: string
    endDate?: string
  }) {
    const response = await api.get<Review[]>('/reviews', { params: filters })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Review>(`/reviews/${id}`)
    return response.data
  },

  async create(data: {
    mrRecordId: string
    branchId?: string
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
}
