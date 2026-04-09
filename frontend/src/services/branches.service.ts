import api from './api'
import type { Branch, ApiResponse } from '../types'

/**
 * 分支管理服务
 * 提供分支的增删改查接口，支持分页和过滤
 */
export const branchesService = {
  /**
   * 获取分支列表（支持分页、过滤和排序）
   * @param params 查询参数
   * @param params.page 页码，默认1
   * @param params.pageSize 每页数量，默认10
   * @param params.status 按单个状态过滤
   * @param params.statuses 按多个状态过滤
   * @param params.type 按单个类型过滤
   * @param params.types 按多个类型过滤
   * @param params.keyword 关键词搜索
   * @param params.sortField 排序字段，默认 'createdAt'
   * @param params.sortOrder 排序方向，默认 'desc'
   * @returns 分页后的分支列表数据 { data, total, page, pageSize }
   */
  async getAll(params?: {
    page?: number
    pageSize?: number
    status?: string
    statuses?: string[]
    type?: string
    types?: string[]
    keyword?: string
    sortField?: string
    sortOrder?: 'asc' | 'desc'
  }) {
    // 将数组参数转换为逗号分隔的字符串，适配后端接口格式
    const transformedParams: Record<string, any> = { ...params }
    if (params?.types && params.types.length > 0) {
      transformedParams.types = params.types.join(',')
    }
    if (params?.statuses && params.statuses.length > 0) {
      transformedParams.statuses = params.statuses.join(',')
    }
    
    const response = await api.get<{ data: Branch[]; total: number; page: number; pageSize: number }>('/branches', { params: transformedParams })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get<Branch>(`/branches/${id}`)
    return response.data
  },

  /**
   * 创建分支
   * @param data 分支创建参数
   * @param data.name 分支俗称（如 HIONE_MAIN）
   * @param data.type 分支类型（HIONE_DEV/HIONE_MAIN/COMMERCIAL/INTERNAL）
   * @param data.description 分支描述（可选）
   * @param data.branchName Git代码仓中的分支名（可选）
   * @param data.repoUrl 代码仓克隆地址（SSH或HTTPS）（可选）
   * @param data.pmOwnerIds PM Owner用户邮箱列表（多选）（可选）
   * @param data.wikiUrl Wiki地址（可选）
   * @returns 创建成功的分支对象
   */
  async create(data: {
    name: string
    type: string
    description?: string
    branchName?: string
    repoUrl?: string
    pmOwnerIds?: string[]
    wikiUrl?: string
  }) {
    const response = await api.post<Branch>('/branches', data)
    return response.data
  },

  async update(id: string, data: Partial<Branch>) {
    const response = await api.put<Branch>(`/branches/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse<Branch>>(`/branches/${id}`)
    return response.data
  },

  /**
   * 获取分支统计信息
   * @returns 分支统计信息 { total, active, inactive }
   */
  async getStats() {
    const response = await api.get<{ total: number; active: number; inactive: number }>('/branches/stats/summary')
    return response.data
  },

  /**
   * 批量导入分支
   * @param file 上传的CSV或Excel文件
   * @returns 导入结果
   */
  async import(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<{
      success: boolean
      successCount: number
      skippedCount: number
      errorCount: number
      errorMessages: string[]
    }>('/branches/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
}
