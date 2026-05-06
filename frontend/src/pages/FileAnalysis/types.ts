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
  analysisResult: AnalysisResult | null
  errorMessage: string | null
  uploadedBy: string
  analyzedAt: string | null
  createdAt: string
  updatedAt: string
  uploader: {
    email: string
    username: string
    displayName: string | null
  }
}
