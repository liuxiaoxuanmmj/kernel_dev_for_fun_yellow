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

export interface AnalysisResult {
  tables: TableStructure[]
  totalTables: number
  totalRecords: number
  tableSizeDistribution: { name: string; count: number }[]
  columnTypeDistribution: { type: string; count: number }[]
}

export interface FileAnalysisRecord {
  id: string
  fileName: string
  filePath: string
  fileSize: string
  fileHash: string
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

export const fileAnalysisService = {
  async uploadFile(file: File): Promise<{ id: string; fileName: string; message: string }> {
    const formData = new FormData()
    formData.append('file', file)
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
}
