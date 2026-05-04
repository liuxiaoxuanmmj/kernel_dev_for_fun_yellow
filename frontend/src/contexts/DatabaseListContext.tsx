import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { fileAnalysisService, type FileAnalysisRecord } from '../services/file-analysis.service'

interface DatabaseListContextValue {
  records: FileAnalysisRecord[]
  loading: boolean
  error: string | null
  refreshVersion: number
  triggerRefresh: () => void
  refreshList: () => Promise<void>
}

const DatabaseListContext = createContext<DatabaseListContextValue | undefined>(undefined)

interface DatabaseListProviderProps {
  children: ReactNode
}

export const DatabaseListProvider: React.FC<DatabaseListProviderProps> = ({ children }) => {
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)

  const refreshList = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fileAnalysisService.getList({ pageSize: 100 })
      setRecords(response.records)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : '获取数据库列表失败'
      setError(errorMsg)
      console.error('[DatabaseListContext] 刷新列表失败:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const triggerRefresh = useCallback(() => {
    setRefreshVersion(prev => prev + 1)
  }, [])

  useEffect(() => {
    refreshList()
  }, [refreshList, refreshVersion])

  const value: DatabaseListContextValue = {
    records,
    loading,
    error,
    refreshVersion,
    triggerRefresh,
    refreshList,
  }

  return (
    <DatabaseListContext.Provider value={value}>
      {children}
    </DatabaseListContext.Provider>
  )
}

export const useDatabaseList = (): DatabaseListContextValue => {
  const context = useContext(DatabaseListContext)
  if (context === undefined) {
    throw new Error('useDatabaseList must be used within a DatabaseListProvider')
  }
  return context
}
