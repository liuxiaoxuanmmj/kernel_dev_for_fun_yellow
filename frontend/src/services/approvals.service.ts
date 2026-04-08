import api from './api'
import type { Approval } from '../types'
import type { Dayjs } from 'dayjs'

/**
 * 审批服务
 * 
 * 处理商分评审通过后的多级审批流程：
 * - 获取审批记录列表
 * - 执行审批操作（批准/拒绝）
 */
export interface ApprovalsResponse {
  list: Approval[]
  total: number
  page: number
  pageSize: number
}

/**
 * 【新增】审批记录筛选参数接口
 * 
 * [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
 * 
 * 支持多条件组合筛选，所有字段均为可选。
 * 数组类型字段支持多选，通过后端 IN 查询实现。
 */
export interface ApprovalFilters {
  status?: string[]           // 审批状态筛选（PENDING/APPROVED/REJECTED）
  mrRecordIds?: string[]      // MR记录ID筛选
  createdByIds?: string[]     // 创建人筛选
  branchIds?: string[]        // 分支筛选
  reviewerIds?: string[]      // 商分评审人筛选
  architectIds?: string[]     // 首席架构师筛选
  ownerIds?: string[]         // 分支Owner筛选
  startDate?: string          // 开始日期（YYYY-MM-DD格式）
  endDate?: string            // 结束日期（YYYY-MM-DD格式）
  dateRange?: [Dayjs, Dayjs]  // 日期范围（dayjs对象）
}

// 【新增】排序参数接口
export interface ApprovalSortParams {
  sortField?: string
  sortOrder?: 'asc' | 'desc'
}

export const approvalsService = {
  /**
   * 获取审批记录列表（支持分页、筛选和排序）
   * 
   * 返回数据包含：
   * - MR信息（描述、创建人）
   * - 商分评审信息（评审人、评审意见、分支）
   * - 架构师审批信息
   * - Owner审批信息
   * - 当前用户的审批权限
   * 
   * @param page - 页码（从1开始）
   * @param pageSize - 每页条数
   * @param filters - 【新增】表头筛选条件
   * @param sortParams - 【新增】排序参数
   * @returns 审批记录列表和总数
   */
  async getAll(
    page: number = 1, 
    pageSize: number = 10, 
    filters?: ApprovalFilters,
    sortParams?: ApprovalSortParams
  ) {
    /**
     * 【新增】构建查询参数
     * 
     * 将筛选条件转换为 URLSearchParams 格式：
     * - 数组字段：使用逗号分隔拼接为字符串（后端使用 split(',') 解析）
     * - 日期字段：直接传递 YYYY-MM-DD 格式字符串
     * 
     * 示例：/approvals?status=PENDING,APPROVED&projectIds=1,2&startDate=2024-01-01
     */
    const params = new URLSearchParams()
    params.append('page', String(page))
    params.append('pageSize', String(pageSize))
    
    // 基础筛选条件
    if (filters?.status?.length) {
      params.append('status', filters.status.join(','))
    }
    if (filters?.mrRecordIds?.length) {
      params.append('mrRecordIds', filters.mrRecordIds.join(','))
    }
    
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    
    // 人员相关筛选
    if (filters?.createdByIds?.length) {
      params.append('createdByIds', filters.createdByIds.join(','))
    }
    if (filters?.branchIds?.length) {
      params.append('branchIds', filters.branchIds.join(','))
    }
    if (filters?.reviewerIds?.length) {
      params.append('reviewerIds', filters.reviewerIds.join(','))
    }
    
    // 【新增】审批人筛选
    if (filters?.architectIds?.length) {
      params.append('architectIds', filters.architectIds.join(','))
    }
    if (filters?.ownerIds?.length) {
      params.append('ownerIds', filters.ownerIds.join(','))
    }
    
    // 【新增】日期范围筛选（支持 dateRange 或 startDate/endDate）
    if (filters?.dateRange && filters.dateRange.length === 2) {
      // 使用 dateRange（dayjs对象），格式化为 ISO 字符串
      params.append('startDate', filters.dateRange[0].toISOString())
      params.append('endDate', filters.dateRange[1].toISOString())
    } else {
      // 兼容旧的 startDate/endDate 格式
      if (filters?.startDate) {
        params.append('startDate', filters.startDate)
      }
      if (filters?.endDate) {
        params.append('endDate', filters.endDate)
      }
    }
    // 【新增】排序参数
    if (sortParams?.sortField) {
      params.append('sortField', sortParams.sortField)
    }
    if (sortParams?.sortOrder) {
      params.append('sortOrder', sortParams.sortOrder)
    }
    
    const response = await api.get<ApprovalsResponse>(`/approvals?${params.toString()}`)
    return response.data
  },

  /**
   * 根据ID获取审批记录详情
   * 
   * @param id - 审批记录ID
   * @returns 审批记录详情
   */
  async getById(id: string) {
    const response = await api.get<Approval>(`/approvals/${id}`)
    return response.data
  },

  /**
   * 执行审批操作（批准或拒绝）
   * 
   * 权限要求：
   * - 首席架构师（CHIEF_ARCHITECT）可以作为架构师审批
   * - 分支Owner可以作为Owner审批
   * 
   * 状态流转规则：
   * - 拒绝：任一方拒绝，整体状态立即变为 REJECTED
   * - 通过：单方通过后状态仍为 PENDING，双方都通过后才变为 APPROVED
   * 
   * @param id - 审批记录ID
   * @param data - 审批数据 { approve: boolean, comments?: string }
   * @returns 更新后的审批记录
   */
  async review(id: string, data: { approve: boolean; comments?: string }) {
    const response = await api.put<Approval>(`/approvals/${id}/review`, data)
    return response.data
  },

  /**
   * 获取指定 ReviewRecord 的历史审批记录
   * 用于展开显示同一商分评审记录的多条审批历史
   * 
   * @param reviewRecordId - 商分评审记录ID
   * @returns 该评审记录关联的所有审批记录（按时间倒序）
   */
  async getHistoryByReviewRecordId(reviewRecordId: string) {
    const response = await api.get<Approval[]>(`/approvals/history/${reviewRecordId}`)
    return response.data
  },
}
