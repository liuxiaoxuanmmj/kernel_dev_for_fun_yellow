import api from './api'

export interface TestCase {
  test_case_id: string
  test_case_name: string
  description: string
  priority: string
  status: string
  category: string
  name: string
  suite_name: string
}

export interface CustomTestCase {
  id: number
  name: string
  suite_name: string
  test_type: string
  command: string
  description?: string
  created_by?: string
  created_at: string
}

export interface CreateCustomTestCaseRequest {
  name: string
  suiteName: string
  testType: string
  command: string
  description?: string
}

export interface CustomTestCaseResponse {
  test_cases: CustomTestCase[]
  total: number
}

export interface TestCaseResponse {
  test_cases: TestCase[]
  total: number
  page: number
  page_size: number
}

export interface Prefix {
  name: string
  suite_count: number
  case_count: number
}

export interface PrefixResponse {
  prefixes: Prefix[]
  total: number
}

export interface Suite {
  name: string
  case_count: number
}

export interface SuiteResponse {
  prefix: string
  suites: Suite[]
  total: number
}

export interface CaseItem {
  id: number
  name: string
  level: string
  owner: string
}

export interface CasesResponse {
  suite: string
  cases: CaseItem[]
  total: number
}

export interface SelectionScope {
  type: 'prefix' | 'suite' | 'case'
  prefix?: string
  suite?: string
  caseId?: string
  caseCount: number
}

export interface BatchCasesResponse {
  cases: {
    id: number
    name: string
    suiteName: string
    prefix: string
  }[]
  total: number
}

const testCasesService = {
  /**
   * 获取测试用例前缀列表
   * 
   * @param filter - 可选的前缀筛选参数
   * 
   * @returns Promise<PrefixResponse>
   * 后端需要返回的数据结构:
   * {
   *   prefixes: [              // 前缀列表数组
   *     {
   *       name: string,            // 前缀名称
   *       suite_count: number,     // 该前缀下的套件数量
   *       case_count: number       // 该前缀下的用例总数
   *     }
   *   ],
   *   total: number           // 前缀总数
   * }
   */
  getTestcasePrefixes: async (filter?: string): Promise<PrefixResponse> => {
    const params = filter ? { filter } : {};
    const response = await api.get('/dispatcher/prefixes-list/', { params })
    return response.data
  },

  /**
   * 获取指定前缀下的套件列表
   * 
   * @param prefix - 测试用例前缀名称
   * 
   * @returns Promise<SuiteResponse>
   * 后端需要返回的数据结构:
   * {
   *   prefix: string,         // 当前查询的前缀名称
   *   suites: [               // 套件列表数组
   *     {
   *       name: string,           // 套件名称
   *       case_count: number      // 该套件下的用例数量
   *     }
   *   ],
   *   total: number           // 套件总数
   * }
   */
  getTestcaseSuites: async (prefix: string): Promise<SuiteResponse> => {
    const response = await api.get('/dispatcher/testcases/suites/', { params: { prefix } })
    return response.data
  },

  /**
   * 获取指定套件下的测试用例列表
   * 
   * @param suite - 测试套件名称
   * 
   * @returns Promise<CasesResponse>
   * 后端需要返回的数据结构:
   * {
   *   suite: string,          // 当前查询的套件名称
   *   cases: [                // 用例列表数组
   *     {
   *       id: number,             // 用例ID
   *       name: string,           // 用例名称
   *       level: string,          // 用例级别 (P0/P1/P2/P3等)
   *       owner: string           // 用例负责人
   *     }
   *   ],
   *   total: number           // 用例总数
   * }
   */
  getCasesBySuite: async (suite: string): Promise<CasesResponse> => {
    const response = await api.get('/dispatcher/testcases/cases/', { params: { suite } })
    return response.data
  },

  /**
   * 批量获取选中范围的测试用例
   * 
   * @param scopes - 选中范围数组
   * 
   * @returns Promise<BatchCasesResponse>
   */
  getCasesByScopes: async (scopes: SelectionScope[]): Promise<BatchCasesResponse> => {
    const response = await api.post('/dispatcher/testcases/batch-ids/', { scopes })
    return response.data
  },

  /**
   * 获取测试用例列表（分页）
   * 
   * @param params - 查询参数（可选）
   *   - page: 页码（默认为1）
   *   - page_size: 每页数量（默认为10）
   *   - category: 按分类筛选
   *   - priority: 按优先级筛选
   * 
   * @returns Promise<TestCaseResponse>
   * 后端需要返回的数据结构:
   * {
   *   test_cases: [           // 测试用例列表数组
   *     {
   *       test_case_id: string,      // 用例唯一标识符
   *       test_case_name: string,    // 用例名称
   *       description: string,       // 用例描述
   *       priority: string,          // 优先级 (P0/P1/P2/P3等)
   *       status: string,            // 用例状态
   *       category: string,          // 用例分类
   *       name: string,              // 用例简称
   *       suite_name: string         // 所属套件名称
   *     }
   *   ],
   *   total: number,         // 总记录数
   *   page: number,          // 当前页码
   *   page_size: number      // 每页数量
   * }
   */
  getTestCases: async (params?: {
    page?: number
    page_size?: number
    category?: string
    priority?: string
  }): Promise<TestCaseResponse> => {
    const response = await api.get('/dispatcher/test-cases/', { params })
    return response.data
  },

  /**
   * 获取测试用例详情
   * 
   * @param testCaseId - 测试用例ID
   * 
   * @returns Promise<TestCase>
   * 后端需要返回的数据结构:
   * {
   *   test_case_id: string,      // 用例唯一标识符
   *   test_case_name: string,    // 用例名称
   *   description: string,       // 用例描述
   *   priority: string,          // 优先级 (P0/P1/P2/P3等)
   *   status: string,            // 用例状态
   *   category: string,          // 用例分类
   *   name: string,              // 用例简称
   *   suite_name: string         // 所属套件名称
   * }
   */
  getTestCaseDetail: async (testCaseId: string): Promise<TestCase> => {
    const response = await api.get(`/dispatcher/test-cases/${testCaseId}/`)
    return response.data
  },

  getCustomTestCases: async (testType?: string): Promise<CustomTestCaseResponse> => {
    const params = testType ? { test_type: testType } : {}
    const response = await api.get('/dispatcher/testcases/', { params })
    return response.data
  },

  createCustomTestCase: async (data: CreateCustomTestCaseRequest): Promise<CustomTestCase> => {
    const response = await api.post('/dispatcher/testcases/', data)
    return response.data
  },

  updateCustomTestCase: async (id: number, data: { name: string; suiteName: string; command: string; description?: string }): Promise<CustomTestCase> => {
    const response = await api.put(`/dispatcher/testcases/update/${id}`, data)
    return response.data
  },

  deleteCustomTestCase: async (id: number): Promise<void> => {
    await api.delete(`/dispatcher/testcases/${id}/`)
  },

  /**
   * 从CIDA同步测试用例
   * 
   * @returns Promise<{ success: boolean; message: string; synced_count: number; created_count: number; updated_count: number }>
   */
  syncFromCIDA: async (): Promise<{ success: boolean; message: string; synced_count: number; created_count: number; updated_count: number }> => {
    const response = await api.post('/dispatcher/cida/sync/', {}, {
      timeout: 30000 // 设置30秒超时
    })
    return response.data
  },

  /**
   * 根据 name/suiteName/prefix 查询用例 ID
   * 
   * @param name - 用例名称
   * @param suiteName - 套件名称
   * @param prefix - 前缀
   * 
   * @returns Promise<{ id: number | null }>
   */
  getTestcaseIdByName: async (name: string, suiteName: string, prefix: string): Promise<{ id: number | null }> => {
    const response = await api.get('/dispatcher/testcases/id-by-name/', {
      params: { name, suiteName, prefix }
    })
    return response.data
  }
}

export default testCasesService
