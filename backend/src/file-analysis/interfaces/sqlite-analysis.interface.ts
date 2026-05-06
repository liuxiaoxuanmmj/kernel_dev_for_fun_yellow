export interface TableInfo {
  name: string
  type: 'table' | 'view' | 'index' | 'trigger'
  sql?: string
}

export interface ColumnInfo {
  cid: number
  name: string
  type: string
  notnull: number
  dflt_value: string | null
  pk: number
}

export interface TableStructure {
  name: string
  type: string
  columns: ColumnInfo[]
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

export interface SqliteMetadata {
  filename: string
  fileSize: number
  tableCount: number
  recordCount: number
  analyzedAt: Date
}
