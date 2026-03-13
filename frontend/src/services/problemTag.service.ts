import api from './api';

export interface ProblemTag {
  id: string;
  name: string;
  description?: string;
}

export interface CreateProblemTagData {
  name: string;
  description?: string;
}

export interface UpdateProblemTagData {
  name: string;
  description?: string;
}

export interface QueryProblemTagParams {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

class ProblemTagService {
  async getProblemTags(params?: QueryProblemTagParams): Promise<PaginatedResult<ProblemTag>> {
    const response = await api.get('/problem-tags', { params });
    return response.data;
  }

  async getProblemTagById(id: string): Promise<ProblemTag> {
    const response = await api.get(`/problem-tags/${id}`);
    return response.data;
  }

  async createProblemTag(data: CreateProblemTagData): Promise<ProblemTag> {
    const response = await api.post('/problem-tags', data);
    return response.data;
  }

  async updateProblemTag(id: string, data: UpdateProblemTagData): Promise<ProblemTag> {
    const response = await api.put(`/problem-tags/${id}`, data);
    return response.data;
  }

  async deleteProblemTag(id: string): Promise<{ success: boolean }> {
    const response = await api.delete(`/problem-tags/${id}`);
    return response.data;
  }
}

export const problemTagService = new ProblemTagService();
