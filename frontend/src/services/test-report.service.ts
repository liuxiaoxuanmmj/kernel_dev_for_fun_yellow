import api from './api'

export interface TestQuality {
  functionalPassRate: number | null
  performancePassRate: number | null
  stabilityIssues: number
  compatibilityPassRate: number | null
  securityPassRate: number | null
  reliabilityPassRate: number | null
}

export interface QualityScore {
  overall: number
  dimensions: {
    functional: number
    performance: number
    stability: number
    compatibility: number
    security: number
    reliability: number
  }
  activeDimensions: string[]
}

export interface TestDataOverview {
  executionDuration: number
  totalFailures: number
  functionalFailures: number
  panicCount: number
  fsckFailures: number
  consistencyCount: number
  powerOffCount: number
  perfPassed?: number
  perfTotal?: number
  perfFailed?: number
}

export interface TestCaseItem {
  id: string
  name: string
  status: 'PASS' | 'FAIL' | 'SKIP' | 'TIMEOUT'
  duration: number
  module: string
  timestamp: string
  testsuite?: string
  log?: string
  issueType?: string
  dts?: string
  unit?: string
}

export interface Issue {
  id: string
  deviceSN: string
  issueType: string
  description: string
  logLink: string
  module: string
  dts: string
  confirmed: boolean
  responsibleDomain: string
  owner: string
  remark: string
}

export interface TestServiceItem {
  itemName: string
  name?: string
  status: string
  passed: number
  failed: number
  level1?: string
  level2?: string
  total?: number
  passRate?: number
}

export interface TestReport {
  taskId: string
  taskName: string
  testType: string
  testTypeName: string
  category: string
  reportFormat: string
  activeDimensions: string[]
  createdAt: string
  creatorName?: string
  taskSource?: string
  deviceSN?: string
  deviceName?: string
  deviceVersion?: string
  completedAt?: string
  currentDuration?: number
  logLinks?: Record<string, string> | null
  reportLinks?: Record<string, string>
  testQuality: TestQuality
  qualityScore: QualityScore
  testDataOverview: TestDataOverview
  testCases: TestCaseItem[]
  issues: Issue[]
  testItems: string[]
  testServicesByItem: Record<string, TestServiceItem>
  baseResults: any[]
  perfResults: any[]
}

export interface StabilityStatistics {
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

export interface TestTypeFormat {
  code: string
  name: string
  reportFormat: string
  subCategories: {
    testType: string
    code: string
    name: string
    items: any[]
    reportFormat: string
  }[]
}

const testReportService = {
  getReport: async (taskId: string): Promise<TestReport> => {
    const response = await api.get(`/test-reports/${taskId}`)
    return response.data
  },

  getTestTypeFormats: async (): Promise<TestTypeFormat[]> => {
    const response = await api.get('/test-reports/test-types/formats')
    return response.data
  },

  getTestCaseHistory: async (testcase: string, limit: number = 20): Promise<any[]> => {
    const response = await api.get(`/test-reports/history/${encodeURIComponent(testcase)}?limit=${limit}`)
    return response.data
  },

  updateIssueType: async (taskId: string, issueId: string, issueType: string, remark?: string): Promise<any> => {
    const response = await api.put(`/test-report/${taskId}/issue/${issueId}`, { issueType, remark })
    return response.data
  },

  getStabilityStatistics: async (taskId: string): Promise<{ success: boolean; data?: StabilityStatistics; message?: string }> => {
    const response = await api.get(`/test-reports/${taskId}/statistics`)
    return response.data
  },
}

export default testReportService
