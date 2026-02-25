import api from './api'
import type { Approval, ApiResponse } from '../types'

export const approvalsService = {
  async getAll() {
    const response = await api.get<Approval[]>('/approvals')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Approval>(`/approvals/${id}`)
    return response.data
  },

  async approve(id: string, comments?: string) {
    const response = await api.put<Approval>(`/approvals/${id}/approve`, { comments })
    return response.data
  },

  async reject(id: string, comments?: string) {
    const response = await api.put<Approval>(`/approvals/${id}/reject`, { comments })
    return response.data
  },
}
