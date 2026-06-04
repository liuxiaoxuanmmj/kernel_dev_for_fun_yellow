import api from './api'

export interface Task {
  task_id: string | number
  taskId?: string
  taskName?: string
  device_id?: string
  device_sn?: string
  device_ip?: string
  test_type?: string
  testType?: string
  is_remote?: boolean
  flash_options?: FlashOptions
  test_cases: string[]
  status: string
  created_at: string
  started_at?: string
  completed_at?: string
  result?: string
  progress?: number
  current_test?: string
  success?: boolean
  message?: string
  forwarder?: {
    deviceSn?: string
    deviceId?: string
    deviceIp?: string
    deviceName?: string
    deviceModel?: string
    ohosVersion?: string
  }
  testResults?: {
    passed?: number
    failed?: number
    skipped?: number
    total?: number
    duration?: number
    testCases?: string[]
  }
  log_links?: Record<string, string>
  logLinks?: Record<string, string>
}

export interface FlashOptions {
  enable_flash: boolean
  image_url: string
}

export interface TaskSubmitRequest {
  worker_ip?: string
  device_id: string
  device_sn: string
  device_model?: string
  device_ip: string
  test_cases: string[]
  test_type: string
  is_remote: boolean
  device_type?: 'local' | 'remote'
  flash_options?: FlashOptions
  run_duration?: number
  created_by?: string
}

export interface TaskResult {
  test_cases: string[]
  log_link: string | null
  result?: string
}

export interface TestCaseStatus {
  name: string
  status: string
  message: string
}

export interface ConsistStatistics {
  panicCount: number
  anomalyCount: number
  fsckCount: number
  consistencyCount: number
  powerOffCount: number
  totalFailures: number
  dataConsistencyStatus: string
  fsckMaxTime: number
  runningTime: number
  lastUpdated: string
}

export interface TaskTestCases {
  test_cases: TestCaseStatus[]
}

const tasksService = {
  /**
   * 提交测试任务
   * 
   * @param taskData - 任务提交请求数据
   *   - device_id: 设备唯一标识符
   *   - device_sn: 设备序列号
   *   - device_ip: 设备IP地址
   *   - test_cases: 测试用例数组，格式为 "suite_name+case_name"
   *   - test_type: 测试类型（如 CIDA, hulk 等）
   *   - is_remote: 是否为远程设备
   *   - flash_options: 刷机选项（可选）
   *     - enable_flash: 是否启用刷机
   *     - image_url: 刷机镜像链接
   * 
   * @returns Promise<Task>
   * 后端需要返回的数据结构:
   * {
   *   task_id: string,        // 任务唯一标识符
   *   device_id: string,      // 设备ID
   *   test_cases: string[],   // 测试用例列表
   *   status: string,         // 任务状态 (pending/running/completed/failed)
   *   created_at: string,     // 创建时间 (ISO 8601格式)
   *   started_at?: string,    // 开始时间 (可选)
   *   completed_at?: string,  // 完成时间 (可选)
   *   result?: string         // 任务结果 (可选)
   * }
   */
  submitTask: async (taskData: TaskSubmitRequest): Promise<Task> => {
    console.log('Submitting task with data:', taskData);
    try {
      const response = await api.post('/dispatcher/run/task/', taskData);
      console.log('Task submission response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Task submission error:', error);
      if (error.response) {
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
      }
      throw error;
    }
  },

  /**
   * 获取任务详情
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<Task>
   * 后端需要返回的数据结构:
   * {
   *   task_id: string,        // 任务唯一标识符
   *   device_id: string,      // 设备ID
   *   test_cases: string[],   // 测试用例列表
   *   status: string,         // 任务状态 (pending/running/completed/failed)
   *   created_at: string,     // 创建时间 (ISO 8601格式)
   *   started_at?: string,    // 开始时间 (可选)
   *   completed_at?: string,  // 完成时间 (可选)
   *   result?: string         // 任务结果 (可选)
   * }
   */
  getTaskDetail: async (taskId: string): Promise<Task> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/`)
    return response.data
  },

  /**
   * 获取任务状态
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ status: string }>
   * 后端需要返回的数据结构:
   * {
   *   status: string  // 任务状态 (pending/running/completed/failed)
   * }
   */
  getTaskStatus: async (taskId: string): Promise<{ status: string }> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/status`)
    return response.data
  },

  /**
   * 获取任务列表（分页）
   * 
   * @param params - 查询参数（可选）
   *   - page: 页码（默认为1）
   *   - page_size: 每页数量（默认为10）
   *   - status: 按状态筛选
   *   - device_id: 按设备ID筛选
   * 
   * @returns Promise<{ tasks: Task[], total: number, page: number, page_size: number }>
   * 后端需要返回的数据结构:
   * {
   *   tasks: [                // 任务列表数组
   *     {
   *       task_id: string,        // 任务唯一标识符
   *       device_id: string,      // 设备ID
   *       test_cases: string[],   // 测试用例列表
   *       status: string,         // 任务状态
   *       created_at: string,     // 创建时间
   *       started_at?: string,    // 开始时间 (可选)
   *       completed_at?: string,  // 完成时间 (可选)
   *       result?: string         // 任务结果 (可选)
   *     }
   *   ],
   *   total: number,         // 总记录数
   *   page: number,          // 当前页码
   *   page_size: number      // 每页数量
   * }
   */
  getTasks: async (params?: {
    page?: number
    page_size?: number
    status?: string
    device_id?: string
  }): Promise<{
    tasks: Task[]
    total: number
    page: number
    page_size: number
  }> => {
    const response = await api.get('/dispatcher/tasks/', { params })
    return response.data
  },

  /**
   * 获取任务结果
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<TaskResult>
   * 后端需要返回的数据结构:
   * {
   *   test_cases: string[],    // 测试用例列表
   *   log_link: string | null, // 日志链接
   *   result?: string          // 任务结果 (可选)
   * }
   */
  getTaskResult: async (taskId: string): Promise<TaskResult> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/result/`)
    return response.data
  },

  /**
   * 获取任务测试用例状态
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<TaskTestCases>
   * 后端需要返回的数据结构:
   * {
   *   test_cases: [            // 测试用例状态列表
   *     {
   *       name: string,            // 用例名称
   *       status: string,          // 用例状态 (pending/running/passed/failed)
   *       message: string          // 执行信息
   *     }
   *   ]
   * }
   */
  getTaskTestCases: async (taskId: string): Promise<TaskTestCases> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/testcases/`)
    return response.data
  },

  /**
   * 取消任务
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ success: boolean, message: string }>
   * 后端需要返回的数据结构:
   * {
   *   success: boolean,    // 操作是否成功
   *   message: string      // 操作结果消息
   * }
   */
  cancelTask: async (taskId: string): Promise<{ success: boolean, message: string }> => {
    const response = await api.post(`/dispatcher/tasks/${taskId}/cancel/`)
    return response.data
  },

  /**
   * 暂停任务
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ success: boolean, message: string }>
   * 后端需要返回的数据结构:
   * {
   *   success: boolean,    // 操作是否成功
   *   message: string      // 操作结果消息
   * }
   */
  pauseTask: async (taskId: string): Promise<{ success: boolean, message: string }> => {
    const response = await api.post(`/dispatcher/tasks/${taskId}/pause/`)
    return response.data
  },

  /**
   * 继续任务
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ success: boolean, message: string }>
   * 后端需要返回的数据结构:
   * {
   *   success: boolean,    // 操作是否成功
   *   message: string      // 操作结果消息
   * }
   */
  resumeTask: async (taskId: string): Promise<{ success: boolean, message: string }> => {
    const response = await api.post(`/dispatcher/tasks/${taskId}/resume/`)
    return response.data
  },

  /**
   * 获取内核压测测试统计信息
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ success: boolean, data?: ConsistStatistics, message?: string }>
   * 后端需要返回的数据结构:
   * {
   *   success: boolean,
   *   data?: {
   *     panicCount: number,        // panic错误次数
   *     anomalyCount: number,      // anomaly异常次数
   *     fsckCount: number,         // fsck执行次数
   *     kernelStabilityStatus: string, // 内核压测状态
   *     fsckMaxTime: number,       // fsck最长执行时间（秒）
   *     runningTime: number,       // 运行时长（秒）
   *     lastUpdated: string        // 最后更新时间
   *   },
   *   message?: string
   * }
   */
  getKernelStabilityStatistics: async (taskId: string): Promise<{ success: boolean, data?: ConsistStatistics, message?: string }> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/statistics/`)
    return response.data
  },

  /**
   * 清除内核压测统计缓存
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ success: boolean, message: string }>
   */
  clearStatisticsCache: async (taskId: string): Promise<{ success: boolean, message: string }> => {
    const response = await api.delete(`/dispatcher/tasks/${taskId}/statistics/cache/`)
    return response.data
  },

  /**
   * 获取任务日志内容
   * 
   * @param taskId - 任务ID
   * 
   * @returns Promise<{ log_content: string }>
   * 后端需要返回的数据结构:
   * {
   *   log_content: string    // 日志内容
   * }
   */
  getTaskLog: async (taskId: string): Promise<{ log_content: string }> => {
    const response = await api.get(`/dispatcher/tasks/${taskId}/log/`)
    return response.data
  }
}

export default tasksService
