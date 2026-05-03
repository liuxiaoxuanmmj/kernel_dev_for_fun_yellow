export interface ComparisonResult {
  id: string
  status: string
  progress: number
  dimensions: DimensionResult[]
  structureDiff?: StructureDiff
  contentDiff?: ContentDiff
  qualityDiff?: QualityDiff
  statisticsDiff?: StatisticsDiff
  summary?: ComparisonSummary
  errorMessage?: string
  startedAt?: Date
  completedAt?: Date
}

export interface DimensionResult {
  name: string
  diffCount: number
  severity: 'low' | 'medium' | 'high'
}

export interface StructureDiff {
  tables: TableDiff[]
  summary: {
    missingTables: number
    newTables: number
    modifiedTables: number
    totalDiffFields: number
    totalDiffConstraints: number
  }
}

export interface TableDiff {
  name: string
  status: 'missing' | 'new' | 'modified' | 'identical'
  fields?: FieldDiff[]
}

export interface FieldDiff {
  name: string
  baselineType?: string
  targetType?: string
  status: 'missing' | 'new' | 'modified' | 'identical'
}

export interface ContentDiff {
  tables: TableContentDiff[]
  summary: {
    totalMissingRecords: number
    totalNewRecords: number
    totalModifiedRecords: number
    totalValueDiffs: number
  }
}

export interface TableContentDiff {
  name: string
  baselineCount: number
  targetCount: number
  missingRecords: number
  newRecords: number
  modifiedRecords: number
  valueDiffs: ValueDiff[]
}

export interface ValueDiff {
  primaryKey?: any
  field: string
  baselineValue: any
  targetValue: any
  diffType: 'value' | 'type' | 'missing' | 'new'
}

export interface QualityDiff {
  baseline: QualityMetrics
  target: QualityMetrics
  diff: QualityDiffMetrics
}

export interface QualityMetrics {
  completeness: number
  consistency: number
  accuracy: number
  score: number
}

export interface QualityDiffMetrics {
  completenessDiff: number
  consistencyDiff: number
  accuracyDiff: number
  scoreDiff: number
}

export interface StatisticsDiff {
  tables: TableStatsDiff[]
}

export interface TableStatsDiff {
  name: string
  numericStats: NumericStatsDiff[]
  categoryStats: CategoryStatsDiff[]
}

export interface NumericStatsDiff {
  field: string
  baseline: NumericStats
  target: NumericStats
}

export interface NumericStats {
  min: number
  max: number
  avg: number
  median: number
  stdDev: number
}

export interface CategoryStatsDiff {
  field: string
  baseline: CategoryStats
  target: CategoryStats
}

export interface CategoryStats {
  categories: { value: string; count: number; percentage: number }[]
}

export interface ComparisonSummary {
  totalDiffs: number
  criticalDiffs: number
  structureDiffCount: number
  contentDiffCount: number
  qualityDiffCount: number
  statisticsDiffCount: number
}

export interface ComparisonRequest {
  baselineDbId: string
  targetDbIds: string[]
  config: {
    dimensions: string[]
    contentConfig?: {
      diffThreshold?: number
      sampleRate?: number
      ignoreFields?: string[]
    }
    qualityConfig?: {
      completenessWeight?: number
      consistencyWeight?: number
      accuracyWeight?: number
    }
    statisticsConfig?: {
      fields?: string[]
      significanceTest?: boolean
    }
  }
}

const API_BASE = 'http://localhost:3000/api'

export const dataComparisonService = {
  async compare(request: ComparisonRequest): Promise<ComparisonResult> {
    const response = await fetch(`${API_BASE}/data-comparison/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(request),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || '对比失败')
    }
    return response.json()
  },

  async getHistory(params: { page?: number; pageSize?: number; status?: string } = {}) {
    const query = new URLSearchParams()
    if (params.page) query.set('page', params.page.toString())
    if (params.pageSize) query.set('pageSize', params.pageSize.toString())
    if (params.status) query.set('status', params.status)

    const response = await fetch(`${API_BASE}/data-comparison/history?${query}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    })
    if (!response.ok) throw new Error('获取历史记录失败')
    return response.json()
  },

  async getComparison(id: string): Promise<ComparisonResult> {
    const response = await fetch(`${API_BASE}/data-comparison/${id}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    })
    if (!response.ok) throw new Error('获取对比详情失败')
    return response.json()
  },

  async getProgress(taskId: string) {
    const response = await fetch(`${API_BASE}/data-comparison/progress/${taskId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    })
    if (!response.ok) throw new Error('获取进度失败')
    return response.json()
  },

  async exportResult(id: string, format: 'pdf' | 'excel' | 'json', dimensions?: string[]) {
    const response = await fetch(`${API_BASE}/data-comparison/${id}/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ format, dimensions }),
    })
    if (!response.ok) throw new Error('导出失败')
    return response.json()
  },
}
