import api from './api'

export interface TableStructure {
  name: string
  type: string
  columns: {
    cid: number
    name: string
    type: string
    notnull: number
    dflt_value: string | null
    pk: number
  }[]
  rowCount: number
  sql?: string
}

export interface Overview {
  totalFiles: number
  totalSize: number
  totalDiskUsage: number
  avgFileSize: number
  maxFileSize: number
  minFileSize: number
  fragmentationRate: number
}

export interface DistributionItem {
  name: string
  count: number
}

export interface LargeFile {
  filename: string
  fileSize: number
  filePath: string
}

export interface DiskAnalysis {
  actualSize: number
  diskUsage: number
  wastedSpace: number
}

export interface AnalysisResult {
  overview: Overview
  fileTypeDistribution: DistributionItem[]
  extensionDistribution: DistributionItem[]
  categoryDistribution: DistributionItem[]
  sizeDistribution: DistributionItem[]
  depthDistribution: DistributionItem[]
  diskAnalysis: DiskAnalysis
  largeFiles: LargeFile[]
  fragmentationDistribution: DistributionItem[]
  quantityDimension: {
    fileTypeCount: DistributionItem[]
    extensionCount: DistributionItem[]
    categoryCount: DistributionItem[]
    depthCount: DistributionItem[]
    sizeCount: DistributionItem[]
  }
  spaceDimension: {
    sizeRangeCount: { name: string; count: number; size: number }[]
    sizeRangeCapacity: { name: string; count: number; size: number }[]
    categoryCapacity: { name: string; count: number; size: number }[]
    extensionCapacity: { name: string; count: number; size: number }[]
    largeFilesTop20: { filename: string; fileSize: number; filePath: string; uid?: number; gid?: number }[]
  }
  fragmentationDimension: {
    extentsCountDistribution: DistributionItem[]
  }
}

export interface ApplicationAnalysisResult {
  matchedFiles: number
  matchedSize: number
  uidCountDistribution: { uid: number; count: number; size: number; percentage: number }[]
  uidCapacityDistribution: { uid: number; count: number; size: number; percentage: number }[]
  gidCountDistribution: { gid: number; count: number; size: number; percentage: number }[]
  gidCapacityDistribution: { gid: number; count: number; size: number; percentage: number }[]
  matchedFilesList: {
    filename: string
    filePath: string
    fileSize: number
    diskUsage: number
    uid?: number
    gid?: number
    file_type: string
    file_extension: string
  }[]
}

export interface OwnerAnalysisResult {
  totalOwners: number
  totalFiles: number
  totalDiskUsage: number
  ownerCountDistribution: { owner: string; count: number; diskUsage: number; percentage: number }[]
  ownerCapacityDistribution: { owner: string; count: number; diskUsage: number; percentage: number }[]
}

export interface OwnerFile {
  filename: string
  filePath: string
  fileSize: number
  diskUsage: number
  fileType: string
  owner: string
  fileCategoryEnum: string
  uid: number
  gid: number
  mode: string
  atime: string
  mtime: string
}

export interface OwnerFilesResult {
  owner: string
  total: number
  totalDiskUsage: number
  page: number
  pageSize: number
  files: OwnerFile[]
}

export interface FileAnalysisRecord {
  id: string
  fileName: string
  filePath: string
  fileSize: string
  fileHash: string
  description: string | null
  tables: TableStructure[]
  tableCount: number
  recordCount: string
  errorMessage: string | null
  uploadedBy: string
  analyzedAt: string | null
  createdAt: string
  uploader: {
    email: string
    username: string
    displayName: string | null
  }
}

export interface FileAnalysisListResponse {
  total: number
  page: number
  pageSize: number
  records: FileAnalysisRecord[]
}

export interface TableDataResponse {
  tableName: string
  columns: string[]
  rows: Record<string, unknown>[]
  total: number
  page: number
  pageSize: number
}

export interface QueryParams {
  page?: number
  pageSize?: number
  fileName?: string
  uploadedBy?: string
  startDate?: string
  endDate?: string
}

export interface FileContentAnalysisResult {
  totalGroups: number
  totalDuplicateFiles: number
  wastedSpace: number
  hashGroups: {
    fileHash: string
    count: number
    fileSize: number
    diskUsage: number
    meetsCondition1: boolean
    meetsCondition2: boolean
    representativeFile: {
      filename: string
      filePath: string
      fileSize: number
      diskUsage: number
      uid?: number
      gid?: number
      file_type: string
      file_extension: string
      owner?: string
      vendor?: string
    }
    files: {
      filename: string
      filePath: string
      fileSize: number
      diskUsage: number
      uid?: number
      gid?: number
      file_type: string
      file_extension: string
      owner?: string
      vendor?: string
    }[]
  }[]
}

export const fileAnalysisService = {
  async uploadFile(file: File, description?: string): Promise<{ id: string; fileName: string; message: string }> {
    const formData = new FormData()
    formData.append('file', file)
    if (description) {
      formData.append('description', description)
    }
    const response = await api.post<{ id: string; fileName: string; message: string }>(
      '/file-analysis/upload',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    )
    return response.data
  },

  async getList(params: QueryParams): Promise<FileAnalysisListResponse> {
    const response = await api.get<FileAnalysisListResponse>('/file-analysis', { params })
    return response.data
  },

  async getDetail(id: string): Promise<FileAnalysisRecord> {
    const response = await api.get<FileAnalysisRecord>(`/file-analysis/${id}`)
    return response.data
  },

  async getTableData(
    id: string,
    tableName: string,
    page: number = 1,
    pageSize: number = 50,
  ): Promise<TableDataResponse> {
    const response = await api.get<TableDataResponse>(`/file-analysis/${id}/table/${encodeURIComponent(tableName)}`, {
      params: { page, pageSize },
    })
    return response.data
  },

  async analyzeDatabase(id: string): Promise<AnalysisResult> {
    const response = await api.post<AnalysisResult>(`/file-analysis/${id}/analyze`, {}, {
      timeout: 900000,
    })
    return response.data
  },

  async startAnalyzeDatabase(id: string): Promise<{ taskId: string; message: string }> {
    const response = await api.post<{ taskId: string; message: string }>(
      `/file-analysis/${id}/analyze`,
    )
    return response.data
  },

  async getTaskStatus(taskId: string): Promise<{
    taskId: string
    type: string
    status: string
    progress: number
    result?: any
    error?: string
  }> {
    const response = await api.get(`/file-analysis/task/${taskId}`, {
      timeout: 100000
    })
    return response.data
  },

  async startAnalyzeByKeywords(
    id: string,
    keywords: string[],
    searchField?: string,
  ): Promise<{ taskId: string; message: string }> {
    const response = await api.post<{ taskId: string; message: string }>(
      `/file-analysis/${id}/analyze-by-keywords`,
      { keywords, searchField },
    )
    return response.data
  },

  async startAnalyzeFileContent(id: string): Promise<{ taskId: string; message: string }> {
    const response = await api.post<{ taskId: string; message: string }>(
      `/file-analysis/${id}/analyze-file-content`,
    )
    return response.data
  },

  async analyzeByKeywords(
    id: string,
    keywords: string[],
    signal?: AbortSignal,
    searchField?: string,
  ): Promise<ApplicationAnalysisResult> {
    const response = await api.post<ApplicationAnalysisResult>(
      `/file-analysis/${id}/analyze-by-keywords`,
      { keywords, searchField },
      { signal },
    )
    return response.data
  },

  async analyzeByOwner(id: string): Promise<OwnerAnalysisResult> {
    const response = await api.post<OwnerAnalysisResult>(
      `/file-analysis/${id}/analyze-by-owner`,
    )
    return response.data
  },

  async getOwnerFiles(
    id: string,
    owner: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<OwnerFilesResult> {
    const response = await api.get<OwnerFilesResult>(
      `/file-analysis/${id}/owner-files/${encodeURIComponent(owner)}`,
      { params: { page, pageSize } },
    )
    return response.data
  },

  async delete(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/file-analysis/${id}`)
    return response.data
  },

  async analyzeFileContent(id: string): Promise<FileContentAnalysisResult> {
    const response = await api.post<FileContentAnalysisResult>(
      `/file-analysis/${id}/analyze-file-content`,
      {},
      { timeout: 600000 },
    )
    return response.data
  },

  exportFileContentAnalysisUrl(id: string): string {
    return `/api/file-analysis/${id}/export-file-content`
  },
}
