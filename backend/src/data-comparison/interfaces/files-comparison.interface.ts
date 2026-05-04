export interface FilesComparisonConfig {
  baselineDbId: string
  targetDbIds: string[]
  dimensions?: string[]
}

export interface GlobalMetric {
  name: string
  baselineValue: number
  targetValue: number
  diffValue: number
  diffPercentage: number | 'N/A'
  severity: 'low' | 'medium' | 'high'
  targetValues?: number[]
  diffValues?: number[]
  diffPercentages?: (number | 'N/A')[]
  severities?: ('low' | 'medium' | 'high')[]
  baselineLabel?: string
  targetLabels?: string[]
}

export interface GlobalDimensionResult {
  totalFiles: GlobalMetric
  totalSpace: GlobalMetric
  uidCount: GlobalMetric
  gidCount: GlobalMetric
  avgFileSize: GlobalMetric
}

export interface SizeDistributionItem {
  range: string
  baselineCount: number
  targetCount: number
  diffCount: number
  diffPercentage: number | 'N/A'
  targetCounts?: number[]
  diffCounts?: number[]
  diffPercentagesArr?: (number | 'N/A')[]
}

export interface FragmentationResult {
  baselineScore: number
  targetScore: number
  diff: number
  baselineLevel: string
  targetLevel: string
  targetScores?: number[]
  targetLevels?: string[]
  diffs?: number[]
}

export interface TypeDistributionItem {
  type: string
  baselineCount?: number
  targetCount?: number
  diffCount?: number
  baselineSpace?: number
  targetSpace?: number
  diffSpace?: number
  targetCounts?: number[]
  targetSpaces?: number[]
  diffCounts?: number[]
  diffSpaces?: number[]
}

export interface FileDistributionResult {
  sizeDistribution: SizeDistributionItem[]
  fragmentation: FragmentationResult
  typeCountDistribution: TypeDistributionItem[]
  typeSpaceDistribution: TypeDistributionItem[]
}

export interface OwnerSpaceItem {
  owner: string
  baselineSpace: number
  targetSpace: number
  diffValue: number
  diffAbsValue: number
  status: 'matched' | 'missing' | 'new'
  targetSpaces?: number[]
  diffValues?: number[]
  diffAbsValues?: number[]
  statuses?: ('matched' | 'missing' | 'new')[]
}

export interface ApplicationDimensionResult {
  ownerSpaceComparison: OwnerSpaceItem[]
  totalMatched: number
  totalMissing: number
  totalNew: number
  totalMatchedArr?: number[]
  totalMissingArr?: number[]
  totalNewArr?: number[]
}

export interface DatabaseInfo {
  id: string
  fileName: string
  filePath: string
  fileSize: string
  recordCount: string
  displayName?: string
  label?: string
}

export interface FilesComparisonResult {
  id: string
  createdAt: string
  baselineDb: DatabaseInfo
  targetDbs: DatabaseInfo[]
  globalDimension: GlobalDimensionResult
  fileDistribution: FileDistributionResult
  applicationDimension: ApplicationDimensionResult
  summary: {
    totalDiffs: number
    highSeverityCount: number
  }
}

export const SIZE_RANGES = [
  { name: '1K',   min: 0,          max: 1024 },
  { name: '2K',   min: 1024,       max: 2048 },
  { name: '3K',   min: 2048,       max: 3072 },
  { name: '4K',   min: 3072,       max: 4096 },
  { name: '8K',   min: 4096,       max: 8192 },
  { name: '16K',  min: 8192,       max: 16384 },
  { name: '32K',  min: 16384,      max: 32768 },
  { name: '64K',  min: 32768,      max: 65536 },
  { name: '128K', min: 65536,      max: 131072 },
  { name: '256K', min: 131072,     max: 262144 },
  { name: '512K', min: 262144,     max: 524288 },
  { name: '1M',   min: 524288,     max: 1048576 },
  { name: '2M',   min: 1048576,    max: 2097152 },
  { name: '4M',   min: 2097152,    max: 4194304 },
  { name: '8M',   min: 4194304,    max: 8388608 },
  { name: '11M',  min: 8388608,    max: 11534336 },
  { name: '128M', min: 11534336,   max: 134217728 },
  { name: '256M', min: 134217728,  max: 268435456 },
  { name: '512M', min: 268435456,  max: 536870912 },
  { name: '1G',   min: 536870912,  max: 1073741824 },
  { name: '8G',   min: 1073741824, max: 8589934592 },
  { name: '8G+',  min: 8589934592, max: Number.MAX_SAFE_INTEGER },
]
