import api from './api'
import { TaskStatusEnumEnum } from './personal-tasks.service'

// 版本类型枚举
export enum VersionType {
  HMDEV = 'HMDEV', // hmdev
  HMCC = 'HMCC', // hmcc
  TRUNKXBS = 'TRUNKXBS', // trunkxbs
  XBS0830 = 'XBS0830', // 0830xbs
  XBS0212 = 'XBS0212', // 0212xbs
  COMMERCIAL_6_0 = 'COMMERCIAL_6_0', // 6.0商分
  COMMERCIAL_6_1 = 'COMMERCIAL_6_1', // 6.1商分
}



// 版本测试结果枚举
export enum VersionTestResult {
  SUCCESS = 'SUCCESS', // 成功：绿色
  FAILED = 'FAILED', // 失败：红色
  RUNNING = 'RUNNING', // 执行中：黄色
  NOT_EXECUTED = 'NOT_EXECUTED', // 未执行：灰色
}

// 测试分类枚举
export enum TestCategory {
  FUNCTIONAL = 'FUNCTIONAL', // 功能
  PERFORMANCE = 'PERFORMANCE', // 性能
  STABILITY = 'STABILITY', // 稳定性
  COMPATIBILITY = 'COMPATIBILITY', // 兼容性
  RELIABILITY = 'RELIABILITY', // 可靠性
  SECURITY = 'SECURITY', // 安全
}

export interface TestService {
  category: TestCategory
  services: string[]
}

export interface VersionTestStrategy {
  versionType: VersionType
  scheduleRule: string
  testServices: TestService[]
}

export interface VersionTask {
  id: bigint
  taskId: string
  versionAlias: string
  versionType: VersionType
  createdBy: string
  taskSource: string
  scheduleDate: string
  createdAt: string
  testStrategy: VersionTestStrategy
  status: TaskStatusEnumEnum
  startedAt?: string
  completedAt?: string
  testResults?: Record<string, VersionTestResult>
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
}

export interface CreateVersionTaskRequest {
  versionAlias: string
  versionType: VersionType
  scheduleDate: string
  createdBy: string
}

export interface VersionTaskStatistics {
  total: number
  scheduled: number
  running: number
  completed: number
  failed: number
  cancelled: number
}

export interface VersionTaskListResponse {
  tasks: VersionTask[]
  total: number
  page: number
  pageSize: number
}

export interface CalendarViewData {
  date: string
  tasks: VersionTask[]
}

const versionTasksService = {
  /**
   * 获取版本任务列表
   */
  getTasks: async (params?: {
    page?: number
    pageSize?: number
    versionType?: VersionType
    status?: TaskStatusEnumEnum
    startDate?: string
    endDate?: string
    search?: string
  }): Promise<VersionTaskListResponse> => {
    const response = await api.get('/version-tasks', { params })
    return response.data
  },

  /**
   * 获取日历视图
   */
  getCalendarView: async (params: {
    year: number
    month: number
    versionType?: VersionType
  }): Promise<CalendarViewData[]> => {
    const response = await api.get('/version-tasks/calendar', { params })
    return response.data
  },

  /**
   * 获取版本任务详情
   */
  getTaskDetail: async (taskId: string): Promise<VersionTask> => {
    const response = await api.get(`/version-tasks/${taskId}`)
    return response.data
  },

  /**
   * 创建版本任务
   */
  createTask: async (data: CreateVersionTaskRequest): Promise<VersionTask> => {
    const response = await api.post('/version-tasks', data)
    return response.data
  },

  /**
   * 更新版本任务状态
   */
  updateTaskStatusEnum: async (
    taskId: string,
    status: TaskStatusEnumEnum,
  ): Promise<VersionTask> => {
    const response = await api.patch(`/version-tasks/${taskId}/status`, { status })
    return response.data
  },

  /**
   * 更新测试结果
   */
  updateTestResults: async (
    taskId: string,
    testResults: Record<string, VersionTestResult>,
  ): Promise<VersionTask> => {
    const response = await api.patch(`/version-tasks/${taskId}/test-results`, {
      testResults,
    })
    return response.data
  },

  /**
   * 获取统计信息
   */
  getStatistics: async (versionType?: VersionType): Promise<VersionTaskStatistics> => {
    const response = await api.get('/version-tasks/statistics/summary', {
      params: { versionType },
    })
    return response.data
  },

  /**
   * 获取测试策略
   */
  getTestStrategy: async (versionType: VersionType): Promise<VersionTestStrategy> => {
    const response = await api.get(`/version-tasks/strategies/${versionType}`)
    return response.data
  },

  /**
   * 获取所有版本类型
   */
  getAllVersionTypes: async (): Promise<VersionType[]> => {
    const response = await api.get('/version-tasks/version-types/all')
    return response.data
  },

  /**
   * 删除版本任务
   */
  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/version-tasks/${taskId}`)
  },
}

export default versionTasksService
