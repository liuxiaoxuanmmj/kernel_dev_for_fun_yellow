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

export enum FeedbackModule {
  DASHBOARD = 'DASHBOARD',
  MR_MANAGEMENT = 'MR_MANAGEMENT',
  REVIEW_MANAGEMENT = 'REVIEW_MANAGEMENT',
  DEVICE_MANAGEMENT = 'DEVICE_MANAGEMENT',
  TASK_MANAGEMENT = 'TASK_MANAGEMENT',
  USER_MANAGEMENT = 'USER_MANAGEMENT',
  SYSTEM_SETTINGS = 'SYSTEM_SETTINGS',
  AI_TESTING = 'AI_TESTING',
  COMPATIBILITY_TEST = 'COMPATIBILITY_TEST',
  OTHER = 'OTHER',
}

export enum FeedbackStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  REJECTED = 'REJECTED',
}

export interface Feedback {
  id: number;
  title: string;
  content: string;
  priority: FeedbackPriority;
  category: FeedbackCategory;
  module: FeedbackModule;
  status: FeedbackStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
  processedBy: string | null;
  processNote: string | null;
  attachments: string[];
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
    const response = await api.get<ApiResponse<FeedbackStatistics>>('/feedback/statistics');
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
    status?: FeedbackStatus;
    priority?: FeedbackPriority;
    category?: FeedbackCategory;
    module?: FeedbackModule;
    page?: number;
    limit?: number;
  }): Promise<{ items: Feedback[]; total: number; page: number; limit: number }> {
    const response = await api.get<ApiResponse<{ items: Feedback[]; total: number; page: number; limit: number }>>('/feedback', { params });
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
    title: string;
    content: string;
    priority?: FeedbackPriority;
    category: FeedbackCategory;
    module: FeedbackModule;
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
};
