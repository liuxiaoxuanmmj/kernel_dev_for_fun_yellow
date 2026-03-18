import api from './api'
import type { Project, ApiResponse, User } from '../types'

export const projectsService = {
  async getAll() {
    const response = await api.get<Project[]>('/projects')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Project>(`/projects/${id}`)
    return response.data
  },

  async create(data: {
    name: string
    description?: string
  }) {
    const response = await api.post<Project>('/projects', data)
    return response.data
  },

  async update(id: string, data: Partial<Project>) {
    const response = await api.put<Project>(`/projects/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Project>>(`/projects/${id}`)
    return response.data
  },

  async addMember(projectId: string, userId: string) {
    const response = await api.post<Project>(`/projects/${projectId}/members`, { userId })
    return response.data
  },

  async removeMember(projectId: string, userId: string) {
    const response = await api.delete<ApiResponse<Project>>(`/projects/${projectId}/members/${userId}`)
    return response.data
  },

  async getMembers(projectId: string) {
    const response = await api.get<User[]>(`/projects/${projectId}/members`)
    return response.data
  },
}
