/**
 * 准出版本服务
 * 
 * 提供准出版本的API接口调用
 */
import api from './api';

/**
 * 准出版本-MR关联记录
 */
export interface ExportVersionMRRecord {
  id: string;
  exportVersionId: string;
  mrRecordId: string;
  allowExport: boolean;
  mrRecord: {
    id: string;
    mrUrl: string;
    description: string;
    reviewStatus: string;
    User?: {
      email: string;
      username: string;
    };
    Project?: {
      id: string;
      name: string;
    };
  };
}

/**
 * 准出版本
 */
export interface ExportVersion {
  id: string;
  branchType: string;
  exportStatus: 'ALL_ALLOWED' | 'PARTIAL_ALLOWED' | 'ALL_REJECTED';
  versionTime?: string; // 版本日期（用户填写的真正版本日期）
  versionLink: string;
  remark?: string;
  reviewComments?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string; // 创建时间
  reviewer?: {
    email: string;
    username: string;
  };
  mrRecords: ExportVersionMRRecord[];
}

/**
 * 准出版本列表响应
 */
export interface ExportVersionListResponse {
  data: ExportVersion[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * 创建准出版本参数
 */
export interface CreateExportVersionParams {
  branchType: string;
  exportStatus: string;
  versionTime: string; // 版本日期（必填）
  versionLink: string;
  remark: string;
  reviewComments?: string;
  allowedMrUrls?: string[];
  rejectedMrUrls?: string[];
}

/**
 * 准出版本服务
 */
export const exportVersionService = {
  /**
   * 创建准出版本
   * 
   * @param data 创建参数
   * @returns 创建的准出版本
   */
  async create(data: CreateExportVersionParams) {
    const response = await api.post<ExportVersion>('/export-versions', data);
    return response.data;
  },

  /**
   * 查询准出版本列表
   * 
   * @param filters 筛选条件
   * @returns 准出版本列表（分页）
   */
  async getAll(filters?: {
    branchTypes?: string[];
    exportStatuses?: string[];
    reviewedBy?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const params: Record<string, any> = {};
    
    if (filters?.branchTypes && filters.branchTypes.length > 0) {
      params.branchTypes = filters.branchTypes.join(',');
    }
    if (filters?.exportStatuses && filters.exportStatuses.length > 0) {
      params.exportStatuses = filters.exportStatuses.join(',');
    }
    if (filters?.reviewedBy) params.reviewedBy = filters.reviewedBy;
    if (filters?.page) params.page = filters.page;
    if (filters?.pageSize) params.pageSize = filters.pageSize;
    if (filters?.sortField) params.sortField = filters.sortField;
    if (filters?.sortOrder) params.sortOrder = filters.sortOrder;

    const response = await api.get<ExportVersionListResponse>('/export-versions', { params });
    return response.data;
  },

  /**
   * 查询准出版本详情
   * 
   * @param id 准出版本ID
   * @returns 准出版本详情
   */
  async getById(id: string) {
    const response = await api.get<ExportVersion>(`/export-versions/${id}`);
    return response.data;
  },

  /**
   * 更新准出版本
   * 
   * @param id 准出版本ID
   * @param data 更新参数
   * @returns 更新后的准出版本
   */
  async update(id: string, data: Partial<ExportVersion>) {
    const response = await api.put<ExportVersion>(`/export-versions/${id}`, data);
    return response.data;
  },

  /**
   * 获取准出版本的测试情况
   * 
   * @param id 准出版本ID
   * @returns 测试情况数据（按TestType分组）
   */
  async getTestStatus(id: string) {
    const response = await api.get<Record<string, any[]>>(`/export-versions/${id}/test-status`);
    return response.data;
  },

  /**
   * 获取任务的测试结果数据
   * 
   * @param taskId 任务ID
   * @returns BaseTestResult数据列表
   */
  async getTaskTestResults(taskId: string) {
    const response = await api.get<any[]>(`/export-versions/task/${taskId}/test-results`);
    return response.data;
  },
};

/**
 * 分支类型选项
 * 仅支持HIONE主线分支和商业版分支两种类型
 */
export const branchTypeOptions = [
  { value: 'HIONE_MAIN', label: 'HIONE主线分支' },
  { value: 'COMMERCIAL', label: '商业版分支' },
];

/**
 * 准出结果选项
 */
export const exportStatusOptions = [
  { value: 'ALL_ALLOWED', label: '允许准出' },
  { value: 'PARTIAL_ALLOWED', label: '部分准出' },
  { value: 'ALL_REJECTED', label: '拒绝准出' },
];

/**
 * 获取分支类型标签
 */
export const getBranchTypeLabel = (branchType: string): string => {
  const option = branchTypeOptions.find((opt) => opt.value === branchType);
  return option?.label || branchType;
};

/**
 * 获取分支类型颜色
 */
export const getBranchTypeColor = (branchType: string): string => {
  const colorMap: Record<string, string> = {
    HIONE_DEV: 'blue',
    HIONE_MAIN: 'green',
    COMMERCIAL: 'orange',
    INTERNAL: 'purple',
  };
  return colorMap[branchType] || 'default';
};

/**
 * 获取准出结果标签
 */
export const getExportStatusLabel = (exportStatus: string): string => {
  const option = exportStatusOptions.find((opt) => opt.value === exportStatus);
  return option?.label || exportStatus;
};

/**
 * 获取准出结果颜色
 */
export const getExportStatusColor = (exportStatus: string): string => {
  const colorMap: Record<string, string> = {
    ALL_ALLOWED: 'success',
    PARTIAL_ALLOWED: 'warning',
    ALL_REJECTED: 'error',
  };
  return colorMap[exportStatus] || 'default';
};
