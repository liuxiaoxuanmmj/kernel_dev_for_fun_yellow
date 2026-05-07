import api from './api';

export enum FeedbackPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum FeedbackCategory {
  BUG_REPORT = 'BUG_REPORT',
  FEATURE_REQUEST = 'FEATURE_REQUEST',
  IMPROVEMENT = 'IMPROVEMENT',
  UI_UX = 'UI_UX',
  PERFORMANCE = 'PERFORMANCE',
  DOCUMENTATION = 'DOCUMENTATION',
  OTHER = 'OTHER',
}

export enum FeedbackStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  REJECTED = 'REJECTED',
  MERGED = 'MERGED',
}

export interface Feedback {
  id: number;
  content: string;
  priority: FeedbackPriority;
  category: FeedbackCategory;
  module: string;
  status: FeedbackStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
  processedBy: string | null;
  processNote: string | null;
  // 新增字段
  claimedAt: string | null;
  claimedBy: string | null;
  mergedToId: number | null;
  mergedAt: string | null;
  mergedBy: string | null;
  mergeNote: string | null;
  closedAt: string | null;
  closedBy: string | null;
  closeMrLink: string | null;
  closeDescription: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  rejectReason: string | null;
  // 关联用户
  User: {
    email: string;
    username: string;
    displayName: string | null;
  };
  Processor: {
    email: string;
    username: string;
    displayName: string | null;
  } | null;
  Claimer: {
    email: string;
    username: string;
    displayName: string | null;
  } | null;
  Merger: {
    email: string;
    username: string;
    displayName: string | null;
  } | null;
  Closer: {
    email: string;
    username: string;
    displayName: string | null;
  } | null;
  Rejecter: {
    email: string;
    username: string;
    displayName: string | null;
  } | null;
  // 操作日志
  operationLogs?: any[];
}

export interface FeedbackStatistics {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  closed: number;
  rejected: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export const feedbackService = {
  async getStatistics(): Promise<FeedbackStatistics> {
    const response = await api.get<ApiResponse<FeedbackStatistics>>('/feedback/statistics', {
      timeout: 10000000
    });
    return response.data.data || {
      total: 0,
      pending: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      rejected: 0,
    };
  },

  async getFeedbackList(params: {
    status?: FeedbackStatus | FeedbackStatus[];
    priority?: FeedbackPriority | FeedbackPriority[];
    category?: FeedbackCategory | FeedbackCategory[];
    module?: string | string[];
    createdBy?: string | string[];
    page?: number;
    limit?: number;
  }): Promise<{ items: Feedback[]; total: number; page: number; limit: number }> {
    const response = await api.get<ApiResponse<{ items: Feedback[]; total: number; page: number; limit: number }>>('/feedback', {
      params,
      paramsSerializer: {
        indexes: null  // 使用 fieldName=value1&fieldName=value2 格式
      }
    });
    return response.data.data || { items: [], total: 0, page: 1, limit: 20 };
  },

  async getFeedbackById(id: number): Promise<Feedback> {
    const response = await api.get<ApiResponse<Feedback>>(`/feedback/${id}`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '获取意见详情失败');
    }
    return response.data.data;
  },

  async createFeedback(data: {
    content: string;
    priority?: FeedbackPriority;
    category: FeedbackCategory;
    module: string;
  }): Promise<Feedback> {
    const response = await api.post<ApiResponse<Feedback>>('/feedback', data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '创建意见失败');
    }
    return response.data.data;
  },

  async updateFeedback(id: number, data: {
    status?: FeedbackStatus;
    processNote?: string;
  }): Promise<Feedback> {
    const response = await api.put<ApiResponse<Feedback>>(`/feedback/${id}`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '更新意见失败');
    }
    return response.data.data;
  },

  async deleteFeedback(id: number): Promise<void> {
    const response = await api.delete<ApiResponse<void>>(`/feedback/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || '删除意见失败');
    }
  },

  // 意见处理操作
  async claimFeedback(id: number): Promise<Feedback> {
    const response = await api.post<ApiResponse<Feedback>>(`/feedback/${id}/claim`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '认领意见失败');
    }
    return response.data.data;
  },

  async mergeFeedback(id: number, data: { targetId: number; note: string }): Promise<Feedback> {
    const response = await api.post<ApiResponse<Feedback>>(`/feedback/${id}/merge`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '归并意见失败');
    }
    return response.data.data;
  },

  async rejectFeedback(id: number, data: { reason: string }): Promise<Feedback> {
    const response = await api.post<ApiResponse<Feedback>>(`/feedback/${id}/reject`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '拒绝意见失败');
    }
    return response.data.data;
  },

  async closeFeedback(id: number, data: { mrLink: string; description: string }): Promise<Feedback> {
    const response = await api.post<ApiResponse<Feedback>>(`/feedback/${id}/close`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '关闭意见失败');
    }
    return response.data.data;
  },

  async getFeedbackLogs(id: number): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>(`/feedback/${id}/logs`);
    return response.data.data || [];
  },

  // 模块配置管理
  async getModuleConfigs(): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>('/feedback-module/config');
    return response.data.data || [];
  },

  async createModuleConfig(data: { name: string; description?: string; sortOrder?: number }): Promise<any> {
    const response = await api.post<ApiResponse<any>>('/feedback-module/config', data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '创建模块配置失败');
    }
    return response.data.data;
  },

  async updateModuleConfig(id: number, data: { name?: string; description?: string; sortOrder?: number; isEnabled?: boolean }): Promise<any> {
    const response = await api.put<ApiResponse<any>>(`/feedback-module/config/${id}`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '更新模块配置失败');
    }
    return response.data.data;
  },

  async deleteModuleConfig(id: number): Promise<void> {
    const response = await api.delete<ApiResponse<void>>(`/feedback-module/config/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || '删除模块配置失败');
    }
  },

  // 责任人管理
  async addModuleOwner(moduleId: number, userEmail: string, isPrimary?: boolean): Promise<any> {
    const response = await api.post<ApiResponse<any>>(`/feedback-module/config/${moduleId}/owners`, { userEmail, isPrimary });
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '添加责任人失败');
    }
    return response.data.data;
  },

  async removeModuleOwner(moduleId: number, userEmail: string): Promise<void> {
    const response = await api.delete<ApiResponse<void>>(`/feedback-module/config/${moduleId}/owners/${userEmail}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || '移除责任人失败');
    }
  },

  async setPrimaryOwner(moduleId: number, userEmail: string): Promise<any> {
    const response = await api.put<ApiResponse<any>>(`/feedback-module/config/${moduleId}/owners/${userEmail}/primary`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '设置主责任人失败');
    }
    return response.data.data;
  },

  // 统计报表
  async getModuleStatistics(timeRange?: string): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>('/feedback-module/config/statistics', { params: { timeRange } });
    return response.data.data || [];
  },
};
