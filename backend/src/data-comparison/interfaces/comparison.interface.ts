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
  constraints?: ConstraintDiff[]
}

export interface FieldDiff {
  name: string
  baselineType?: string
  targetType?: string
  baselineNullable?: boolean
  targetNullable?: boolean
  baselineDefault?: any
  targetDefault?: any
  status: 'missing' | 'new' | 'modified' | 'identical'
}

export interface ConstraintDiff {
  name: string
  type: 'primary' | 'foreign' | 'index' | 'unique'
  baselineDef?: string
  targetDef?: string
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
  significanceTest?: SignificanceTestResult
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

export interface SignificanceTestResult {
  testType: 't-test' | 'chi-square'
  statistic: number
  pValue: number
  significant: boolean
}

export interface ComparisonSummary {
  totalDiffs: number
  criticalDiffs: number
  structureDiffCount: number
  contentDiffCount: number
  qualityDiffCount: number
  statisticsDiffCount: number
}
