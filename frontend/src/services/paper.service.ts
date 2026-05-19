import api from './api'

export interface Paper {
  id: string
  paperName: string
  conference: string | null
  year: number | null
  paperUrl: string | null
  aiAnalysisUrl: string | null
  abstract: string | null
  attachments: Array<{ path: string; name: string }> | null
  remark: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
  analyst: string | null
  tags: Array<{ id: string; name: string; color: string }>
}

export interface PaperTag {
  id: string
  name: string
  color: string
}

export interface CreatePaperDto {
  paperName: string
  conference?: string
  year?: number
  paperUrl?: string
  analyst?: string
  remark?: string
  aiAnalysisUrl?: string
  abstract?: string
}

export interface UpdatePaperDto {
  paperName?: string
  conference?: string
  year?: number
  paperUrl?: string
  remark?: string
  analyst?: string
  aiAnalysisUrl?: string
  abstract?: string
}

export interface QueryPaperDto {
  page?: number
  pageSize?: number
  paperName?: string
  conference?: string
  year?: number
  startDate?: string
  endDate?: string
  tagId?: string
}

export interface PaperListResponse {
  total: number
  page: number
  pageSize: number
  papers: Paper[]
}

export interface PaperStatistics {
  totalPapers: number
  papersByConference: { conference: string; count: number }[]
  papersByYear: { year: number; count: number }[]
  papersByTag: { tagId: string; tagName: string; tagColor: string; count: number }[]
  papersByAnalyst: { analyst: string; count: number }[]
}

export const paperService = {
  async create(dto: CreatePaperDto): Promise<Paper> {
    const response = await api.post<Paper>('/papers', dto)
    return response.data
  },

  async getList(params: QueryPaperDto): Promise<PaperListResponse> {
    const response = await api.get<PaperListResponse>('/papers', { params })
    return response.data
  },

  async getDetail(id: string): Promise<Paper> {
    const response = await api.get<Paper>(`/papers/${id}`)
    return response.data
  },

  async update(id: string, dto: UpdatePaperDto): Promise<Paper> {
    const response = await api.put<Paper>(`/papers/${id}`, dto)
    return response.data
  },

  async delete(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/papers/${id}`)
    return response.data
  },

  async uploadAttachment(id: string, file: File): Promise<Paper> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<Paper>(`/papers/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async getStatistics(): Promise<PaperStatistics> {
    const response = await api.get<PaperStatistics>('/papers/statistics')
    return response.data
  },

  async getTags(): Promise<PaperTag[]> {
    const response = await api.get<PaperTag[]>('/paper-tags')
    return response.data
  },

  async createTag(name: string, color: string): Promise<PaperTag> {
    const response = await api.post<PaperTag>('/paper-tags', { name, color })
    return response.data
  },

  async updateTag(id: string, name: string, color: string): Promise<PaperTag> {
    const response = await api.put<PaperTag>(`/paper-tags/${id}`, { name, color })
    return response.data
  },

  async deleteTag(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/paper-tags/${id}`)
    return response.data
  },

  async setPaperTag(paperId: string, tagIds: string[]): Promise<Paper> {
    const response = await api.put<Paper>(`/papers/${paperId}/tags`, { tagIds })
    return response.data
  },

  async updatePaperAnalyst(paperId: string, analyst: string): Promise<Paper> {
    const response = await api.put<Paper>(`/papers/${paperId}/analyst`, { analyst })
    return response.data
  },

  async exportPapers(params: QueryPaperDto): Promise<Blob> {
    const response = await api.get('/papers/export', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  async importPapers(file: File): Promise<{ success: number; failed: number; errors: string[] }> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/papers/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}
