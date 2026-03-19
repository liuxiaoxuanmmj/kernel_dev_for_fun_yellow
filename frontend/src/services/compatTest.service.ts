import api from './api';
import type {
  CompatTestTask,
  CreateTaskDto,
  Device,
  Server,
  Version,
  ApiResponse,
} from '../types/compatTest';

export const compatTestService = {
  async createTask(dto: CreateTaskDto): Promise<CompatTestTask> {
    const response = await api.post<ApiResponse<CompatTestTask>>(
      '/compat-test/tasks',
      dto,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '创建任务失败');
  },

  async getTaskStatus(taskId: string): Promise<CompatTestTask> {
    const response = await api.get<ApiResponse<CompatTestTask>>(
      `/compat-test/tasks/${taskId}`,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取任务状态失败');
  },

  async getTaskList(params?: {
    agentType?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: CompatTestTask[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await api.get<
      ApiResponse<{
        items: CompatTestTask[];
        total: number;
        page: number;
        limit: number;
      }>
    >('/compat-test/tasks', { params });
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取任务列表失败');
  },

  async getDevices(): Promise<Device[]> {
    const response = await api.get<ApiResponse<Device[]>>(
      '/compat-test/devices',
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取设备列表失败');
  },

  async getServers(): Promise<Server[]> {
    const response = await api.get<ApiResponse<Server[]>>(
      '/compat-test/servers',
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取服务器列表失败');
  },

  async getVersions(): Promise<Version[]> {
    const response = await api.get<ApiResponse<Version[]>>(
      '/compat-test/versions',
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取版本列表失败');
  },

  async importSyscallCoverage(data: {
    data: Array<{
      syscallName: string;
      parameter: string;
      parameterOption?: string;
      isCovered: boolean;
    }>;
  }): Promise<any> {
    const response = await api.post<ApiResponse<any>>(
      '/compat-test/syscall-coverage/import',
      data,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '导入覆盖率数据失败');
  },

  async getLatestSyscallCoverage(): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      '/compat-test/syscall-coverage/latest',
    );
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取覆盖率数据失败');
  },

  async getSyscallCoverageHistory(days: number = 30): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>(
      '/compat-test/syscall-coverage/history',
      { params: { days } },
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取覆盖率历史数据失败');
  },

  async importProcSysCoverage(data: {
    data: Array<{
      path: string;
      isCovered: boolean;
    }>;
  }): Promise<any> {
    const response = await api.post<ApiResponse<any>>(
      '/compat-test/proc-sys-coverage/import',
      data,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '导入proc/sys节点覆盖率数据失败');
  },

  async getLatestProcSysCoverage(): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      '/compat-test/proc-sys-coverage/latest',
    );
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取proc/sys节点覆盖率数据失败');
  },

  async getProcSysCoverageHistory(days: number = 30): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>(
      '/compat-test/proc-sys-coverage/history',
      { params: { days } },
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取proc/sys节点覆盖率历史数据失败');
  },

  async importLdkCoverage(data: {
    data: Array<{
      kapi: string;
      isCovered: boolean;
    }>;
  }): Promise<any> {
    const response = await api.post<ApiResponse<any>>(
      '/compat-test/ldk-coverage/import',
      data,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '导入ldk覆盖率数据失败');
  },

  async getLatestLdkCoverage(): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      '/compat-test/ldk-coverage/latest',
    );
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取ldk覆盖率数据失败');
  },

  async getLdkCoverageHistory(days: number = 30): Promise<any[]> {
    const response = await api.get<ApiResponse<any[]>>(
      '/compat-test/ldk-coverage/history',
      { params: { days } },
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取ldk覆盖率历史数据失败');
  },

  // 兼容性测试报告相关 API
  async importCompatTestReports(data: {
    reports: Array<{
      taskId: string;
      version: string;
      deviceModel: string;
      deviceSn: string;
      testSuite: 'SYSCALL' | 'PROCFS' | 'SYSFS' | 'LDK';
      testCase: string;
      logLink?: string;
      testResult: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'NOT_EXECUTED';
      problemType?: string; // 改为string类型
    }>;
  }): Promise<any> {
    const response = await api.post<any>(
      '/compat-test-reports/import',
      data,
    );
    return response.data;
  },

  async getSyscallStatistics(): Promise<any> {
    const response = await api.get<any>(
      '/compat-test-reports/statistics/syscall',
    );
    return response.data;
  },

  async getProcSysStatistics(): Promise<any> {
    const response = await api.get<any>(
      '/compat-test-reports/statistics/proc-sys',
    );
    return response.data;
  },

  async getLdkStatistics(): Promise<any> {
    const response = await api.get<any>(
      '/compat-test-reports/statistics/ldk',
    );
    return response.data;
  },

  async getAllStatistics(): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      '/compat-test-reports/statistics/all',
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取所有统计失败');
  },

  async getReportsByBatchId(importBatchId: string): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      `/compat-test-reports/batch/${importBatchId}`,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取报告失败');
  },

  async deleteBatch(importBatchId: string): Promise<any> {
    const response = await api.delete<ApiResponse<any>>(
      `/compat-test-reports/batch/${importBatchId}`,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '删除批次失败');
  },

  async getImportBatches(): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      '/compat-test-reports/batches',
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取批次列表失败');
  },

  async getStatisticsByBatch(batchId: string): Promise<any> {
    const response = await api.get<ApiResponse<any>>(
      `/compat-test-reports/statistics/all/${batchId}`,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '获取统计数据失败');
  },

  async importTestResult(data: {
    moduleName: string;
    totalCases: number;
    passedCases: number;
    failedCases: number;
    skippedCases: number;
  }): Promise<any> {
    const response = await api.post<ApiResponse<any>>(
      '/compat-test/results/import',
      data,
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error?.message || '导入测试结果失败');
  },
};
