import api from './api'
import type { User, ApiResponse } from '../types'

export const usersService = {
  async getAll() {
    const response = await api.get<User[]>('/api/users')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<User>(`/api/users/${id}`)
    return response.data
  },

  async create(data: {
    username: string
    email: string
    password: string
    role: string
  }) {
    const response = await api.post<User>('/api/users', data)
    return response.data
  },

  async update(id: string, data: Partial<User>) {
    const response = await api.put<User>(`/api/users/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<User>>(`/api/users/${id}`)
    return response.data
  },

  async assignRole(id: string, role: string) {
    const response = await api.put.put<User>(`/api/users/${id}/role`, { role })
    return response.data
  },
}
