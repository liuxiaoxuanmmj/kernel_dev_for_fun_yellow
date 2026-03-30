import api from './api'
import type { User, ApiResponse } from '../types'

export const usersService = {
  async getAll(keyword?: string) {
    const params = keyword ? { keyword } : {}
    const response = await api.get<User[]>('/users', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<User>(`/users/${id}`)
    return response.data
  },

  async create(data: {
    username: string
    email: string
    password: string
    role: string
  }) {
    const response = await api.post<User>('/users', data)
    return response.data
  },

  async update(id: string, data: Partial<User>) {
    const response = await api.patch<User>(`/users/${id}`, data)
    return response.data
  },

  async batchImport(data: FormData) {
    const response = await api.post<{ success: boolean; count: number }>('/users/batch-import', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  async assignRole(id: string, role: string) {
    const response = await api.put<User>(`/users/${id}/role`, { role })
    return response.data
  },
}
