import api from './api'
import type { Project, ApiResponse } from '../types'

export const projectsService = {
  async getAll() {
    const response = await api.get<Project[]>('/api/projects')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Project>(`/api/projects/${id}`)
    return response.data
  },

  async create(data: {
    name: string
    description?: string
  }) {
    const response = await api.post<Project>('/api/projects', data)
    return response.data
  },

  async update(id: string, data: Partial<Project>) {
    const response = await api.put<Project>(`/api/projects/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Project>>(`/api/projects/${id}`)
    return response.data
  },

  async addMember(projectId: string, userId: string) {
    const response = await api.post<Project>(`/api/projects/${projectId}/members`, { userId })
    return response.data
  },

  async removeMember(projectId: string, userId: string) {
    const response = await api.delete<ApiResponse<Project>>(`/api/projects/${projectId}/members/${userId}`)
    return response.data
  },
}
