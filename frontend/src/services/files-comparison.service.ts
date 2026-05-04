export interface GlobalMetric {
  name: string
  baselineValue: number
  targetValue: number
  diffValue: number
  diffPercentage: number | 'N/A'
  severity: 'low' | 'medium' | 'high'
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
}

export interface FragmentationResult {
  baselineScore: number
  targetScore: number
  diff: number
  baselineLevel: string
  targetLevel: string
}

export interface TypeDistributionItem {
  type: string
  baselineCount?: number
  targetCount?: number
  diffCount?: number
  baselineSpace?: number
  targetSpace?: number
  diffSpace?: number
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
}

export interface ApplicationDimensionResult {
  ownerSpaceComparison: OwnerSpaceItem[]
  totalMatched: number
  totalMissing: number
  totalNew: number
}

export interface DatabaseInfo {
  id: string
  fileName: string
  filePath: string
  fileSize: string
  recordCount: string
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

export interface FilesComparisonConfig {
  baselineDbId: string
  targetDbIds: string[]
  dimensions?: string[]
}

const API_BASE = 'http://localhost:3000/api'

export const filesComparisonService = {
  async compare(config: FilesComparisonConfig): Promise<FilesComparisonResult> {
    const response = await fetch(`${API_BASE}/files-comparison/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(config),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || '对比失败')
    }
    return response.json()
  },

  async exportResult(result: FilesComparisonResult): Promise<void> {
    const response = await fetch(`${API_BASE}/files-comparison/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(result),
    })
    if (!response.ok) throw new Error('导出失败')

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'files_comparison.xlsx'
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="(.+)"/)
      if (match) filename = match[1]
    }

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  },
}

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
