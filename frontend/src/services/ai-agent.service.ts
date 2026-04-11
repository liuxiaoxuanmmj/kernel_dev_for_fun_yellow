import api from './api';

function serializeParams(params: any): string {
  const parts: string[] = [];
  Object.keys(params || {}).forEach(key => {
    const value = params[key];
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach(item => parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(item)}`));
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  });
  return parts.join('&');
}

export enum AIAgentType {
  GENERATE = 'GENERATE',
  REVIEW = 'REVIEW',
  FIX = 'FIX',
}

export enum AITaskSource {
  AUTO = 'AUTO',
  MANUAL = 'MANUAL',
}

export enum AITaskStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum AITaskReviewResult {
  ADOPTED = 'ADOPTED',
  REJECTED = 'REJECTED',
  PENDING = 'PENDING',
}

export interface AIAgentTask {
  id: string;
  taskId: string;
  agentType: AIAgentType;
  source: AITaskSource;
  result: string | null;
  status: AITaskStatus;
  reviewResult?: AITaskReviewResult;
  reviewedAt?: string;
  reviewedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface AgentStatus {
  agentType: AIAgentType;
  status: 'running' | 'stopped';
  taskCount: number;
}

export interface AIStatistics {
  generateCount: number;
  reviewIssueCount: number;
  fixIssueCount: number;
  generateAdopted: number;
  reviewAdopted: number;
  fixAdopted: number;
  pendingTasks: number;
  processedTasks: number;
  generateRejected: number;
  reviewRejected: number;
  fixRejected: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export const aiAgentService = {
  async getAgentStatus(): Promise<AgentStatus[]> {
    const response = await api.get<ApiResponse<AgentStatus[]>>('/ai-agent/status');
    return response.data.data || [];
  },

  async getStatistics(): Promise<AIStatistics> {
    const response = await api.get<ApiResponse<AIStatistics>>('/ai-agent/statistics');
    return response.data.data || {
      generateCount: 0,
      reviewIssueCount: 0,
      fixIssueCount: 0,
      generateAdopted: 0,
      reviewAdopted: 0,
      fixAdopted: 0,
      pendingTasks: 0,
      processedTasks: 0,
      generateRejected: 0,
      reviewRejected: 0,
      fixRejected: 0,
    };
  },

  async getTaskList(params: {
    taskId?: string;
    agentType?: AIAgentType[];
    source?: AITaskSource[];
    status?: AITaskStatus;
    reviewResult?: AITaskReviewResult[];
    result?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: AIAgentTask[]; total: number; page: number; limit: number }> {
    const queryString = serializeParams(params);
    const url = queryString ? `/ai-agent/tasks?${queryString}` : '/ai-agent/tasks';
    const response = await api.get<ApiResponse<{ items: AIAgentTask[]; total: number; page: number; limit: number }>>(url);
    return response.data.data || { items: [], total: 0, page: 1, limit: 20 };
  },

  async createTask(data: {
    agentType: AIAgentType;
    source?: AITaskSource;
    result?: string;
  }): Promise<AIAgentTask> {
    const response = await api.post<ApiResponse<AIAgentTask>>('/ai-agent/tasks', data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '创建任务失败');
    }
    return response.data.data;
  },

  async startTask(id: string): Promise<AIAgentTask> {
    const response = await api.post<ApiResponse<AIAgentTask>>(`/ai-agent/tasks/${id}/start`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '启动任务失败');
    }
    return response.data.data;
  },

  async stopTask(id: string): Promise<AIAgentTask> {
    const response = await api.post<ApiResponse<AIAgentTask>>(`/ai-agent/tasks/${id}/stop`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '停止任务失败');
    }
    return response.data.data;
  },

  async getTaskById(id: string): Promise<AIAgentTask> {
    const response = await api.get<ApiResponse<AIAgentTask>>(`/ai-agent/tasks/${id}`);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '获取任务详情失败');
    }
    return response.data.data;
  },

  async updateTask(id: string, data: { status?: AITaskStatus; result?: string; reviewResult?: AITaskReviewResult }): Promise<AIAgentTask> {
    const response = await api.post<ApiResponse<AIAgentTask>>(`/ai-agent/tasks/${id}`, data);
    if (!response.data.data) {
      throw new Error(response.data.error?.message || '更新任务失败');
    }
    return response.data.data;
  },

  async deleteTask(id: string): Promise<void> {
    const response = await api.delete<ApiResponse<void>>(`/ai-agent/tasks/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || '删除任务失败');
    }
  },
};
