import api from './api'

// 任务状态枚举
export enum TaskStatusEnumEnum {
  CREATED = 'CREATED', // 创建
  PENDING = 'PENDING', // 待处理
  QUEUED = 'QUEUED', // 排队中
  SCHEDULED = 'SCHEDULED', // 已计划
  RUNNING = 'RUNNING', // 执行中
  TERMINATED = 'TERMINATED', // 已终止
  COMPLETED = 'COMPLETED', // 已完成
  FAILED = 'FAILED', // 失败
  CANCELLED = 'CANCELLED', // 已取消
  ERROR = 'ERROR', // 错误
}

// 测试服务项状态枚举
export enum TestServiceStatus {
  NOT_EXECUTED = 'NOT_EXECUTED', // 未执行：灰色
  WAITING = 'WAITING', // 等待中：浅橙色
  EXECUTING = 'EXECUTING', // 执行中：蓝色
  COMPLETED = 'COMPLETED', // 执行结束：绿色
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

export interface TestServiceItem {
  status: TestServiceStatus
  passed: number
  failed: number
  total: number
  level1: string
  level2: string
}

export interface PersonalTask {
  id: bigint
  taskId: string
  taskName: string
  createdBy: string
  creatorName?: string
  taskSource: TaskSource
  testType?: string
  createdAt: string
  currentDuration?: bigint
  testServices: Record<string, TestServiceItem> | null
  status: TaskStatusEnumEnum
  completedAt?: string
  cancelledAt?: string
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
  deviceSn?: string
  deviceId?: string
  deviceIp?: string
  deviceName?: string
  deviceModel?: string
  ohosVersion?: string
  submittedAt?: string
  testCaseCount?: number
  testCases?: any[]
  testCase?: {
    name: string
    suiteName: string
    startTime?: string
  }
  result?: {
    passed: number
    failed: number
    skipped?: number
    total: number
    duration?: number
  }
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
    console.log('[personalTasksService.getTaskDetail] 请求任务详情, taskId:', taskId)
    const response = await api.get(`/personal-tasks/${taskId}`)
    console.log('[personalTasksService.getTaskDetail] API响应状态:', response.status)
    console.log('[personalTasksService.getTaskDetail] API响应数据:', JSON.stringify(response.data, null, 2))
    
    const data = response.data
    console.log('[personalTasksService.getTaskDetail] 解析后的数据:')
    console.log('  - taskId:', data.taskId)
    console.log('  - taskName:', data.taskName)
    console.log('  - status:', data.status)
    console.log('  - deviceSn:', data.deviceSn)
    console.log('  - deviceId:', data.deviceId)
    console.log('  - deviceIp:', data.deviceIp)
    console.log('  - submittedAt:', data.submittedAt)
    console.log('  - testCaseCount:', data.testCaseCount)
    console.log('  - result:', data.result)
    
    return data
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
   * 停止/终止任务
   */
  stopTask: async (taskId: string): Promise<{ success: boolean; message?: string }> => {
    console.log('[personalTasksService.stopTask] 停止任务, taskId:', taskId)
    const response = await api.post(`/dispatcher/tasks/${taskId}/cancel`)
    console.log('[personalTasksService.stopTask] 停止任务响应:', response.data)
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

  /**
   * 读取任务日志
   */
  readTaskLog: async (taskId: string, serviceName?: string, lines?: number): Promise<{
    success: boolean
    content?: string
    lines?: string[]
    totalLines?: number
    error?: string
  }> => {
    const params: any = {}
    if (serviceName) params.serviceName = serviceName
    if (lines) params.lines = lines
    const response = await api.get(`/personal-tasks/${taskId}/logs`, { params })
    return response.data
  },

  /**
   * 读取指定日志文件
   */
  readLogFile: async (logPath: string, lines?: number): Promise<{
    success: boolean
    content?: string
    lines?: string[]
    totalLines?: number
    error?: string
  }> => {
    console.log('[readLogFile] 请求读取日志, path:', logPath, 'lines:', lines)
    const params: any = { path: logPath }
    if (lines) params.lines = lines
    console.log('[readLogFile] 请求参数:', JSON.stringify(params))
    try {
      const response = await api.get('/personal-tasks/logs/read', { params })
      console.log('[readLogFile] API响应状态:', response.status)
      console.log('[readLogFile] API响应数据(前200字符):', JSON.stringify(response.data).substring(0, 200))
      return response.data
    } catch (error: any) {
      console.error('[readLogFile] API请求失败:', error.message)
      console.error('[readLogFile] 错误详情:', error.response?.data)
      throw error
    }
  },
}

export default personalTasksService
