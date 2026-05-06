import api from './api'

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

export const dataComparisonService = {
  async compare(request: ComparisonRequest): Promise<ComparisonResult> {
    const response = await api.post<ComparisonResult>('/data-comparison/compare', request)
    return response.data
  },

  async exportResult(id: string, format: 'pdf' | 'excel' | 'json', dimensions?: string[]) {
    const response = await api.post(`/data-comparison/${id}/export`, { format, dimensions })
    return response.data
  },
}
