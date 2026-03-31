import api from './api'

// 任务状态枚举
export enum TaskStatusEnumEnum {
  SCHEDULED = 'SCHEDULED', // 已调度
  RUNNING = 'RUNNING', // 执行中
  TERMINATED = 'TERMINATED', // 终止
  COMPLETED = 'COMPLETED', // 完成
  FAILED = 'FAILED', // 失败
  CANCELLED = 'CANCELLED', // 取消
}

// 测试服务项状态枚举
export enum TestServiceStatus {
  NOT_EXECUTED = 'NOT_EXECUTED', // 未执行：灰色
  WAITING = 'WAITING', // 等待中：浅橙色
  EXECUTING = 'EXECUTING', // 执行中：蓝色
  FINISHED = 'FINISHED', // 执行结束：浅蓝色
  TERMINATED = 'TERMINATED', // 执行终止：橙色
  ERROR = 'ERROR', // 执行异常：红色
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

// 任务来源枚举
export enum TaskSource {
  PERSONAL = 'PERSONAL', // 个人手动创建
  VERSION = 'VERSION', // 版本自动生成
  PULLREQ = 'PULLREQ', // PR提交触发
}

export interface PersonalTask {
  id: bigint
  taskId: string
  taskName: string
  createdBy: string
  creatorName?: string
  taskSource: TaskSource
  createdAt: string
  currentDuration?: bigint
  testServices: Record<string, TestServiceStatus[]>
  status: TaskStatusEnumEnum
  completedAt?: string
  cancelledAt?: string
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
}

export interface CreatePersonalTaskRequest {
  taskName: string
  creatorId: string
  testServices: Record<string, TestServiceStatus[]>
}

export interface PersonalTaskStatistics {
  total: number
  running: number
  completed: number
  terminated: number
  cancelled: number
}

export interface PersonalTaskListResponse {
  tasks: PersonalTask[]
  total: number
  page: number
  pageSize: number
}

const personalTasksService = {
  /**
   * 获取个人任务列表
   */
  getTasks: async (params?: {
    page?: number
    pageSize?: number
    creatorId?: string
    status?: TaskStatusEnumEnum
    startDate?: string
    endDate?: string
    search?: string
  }): Promise<PersonalTaskListResponse> => {
    const response = await api.get('/personal-tasks', { params })
    return response.data
  },

  /**
   * 获取个人任务详情
   */
  getTaskDetail: async (taskId: string): Promise<PersonalTask> => {
    const response = await api.get(`/personal-tasks/${taskId}`)
    return response.data
  },

  /**
   * 创建个人任务
   */
  createTask: async (data: CreatePersonalTaskRequest): Promise<PersonalTask> => {
    const response = await api.post('/personal-tasks', data)
    return response.data
  },

  /**
   * 更新个人任务状态
   */
  updateTaskStatusEnum: async (
    taskId: string,
    status: TaskStatusEnumEnum,
  ): Promise<PersonalTask> => {
    const response = await api.patch(`/personal-tasks/${taskId}/status`, { status })
    return response.data
  },

  /**
   * 更新测试服务项状态
   */
  updateTestServices: async (
    taskId: string,
    testServices: Record<string, TestServiceStatus[]>,
  ): Promise<PersonalTask> => {
    const response = await api.patch(`/personal-tasks/${taskId}/test-services`, {
      testServices,
    })
    return response.data
  },

  /**
   * 更新执行时长
   */
  updateDuration: async (taskId: string, duration: number): Promise<PersonalTask> => {
    const response = await api.patch(`/personal-tasks/${taskId}/duration`, { duration })
    return response.data
  },

  /**
   * 更新日志和报告链接
   */
  updateLinks: async (
    taskId: string,
    data: {
      logLinks?: Record<string, string>
      reportLinks?: Record<string, string>
    },
  ): Promise<PersonalTask> => {
    const response = await api.patch(`/personal-tasks/${taskId}/links`, data)
    return response.data
  },

  /**
   * 获取统计信息
   */
  getStatistics: async (creatorId?: string): Promise<PersonalTaskStatistics> => {
    const response = await api.get('/personal-tasks/statistics/summary', {
      params: { creatorId },
    })
    return response.data
  },

  /**
   * 删除个人任务
   */
  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/personal-tasks/${taskId}`)
  },
}

export default personalTasksService
