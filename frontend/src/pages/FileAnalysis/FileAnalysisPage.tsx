import React, { useState, useEffect } from 'react'
import {
  Upload,
  Table,
  Card,
  Button,
  message,
  Modal,
  Descriptions,
  Tag,
  Tree,
  Tabs,
  Spin,
  Empty,
  Tooltip,
  Typography,
  Select,
  Space,
  Popconfirm,
  Progress,
  Input,
  App,
} from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'
import {
  UploadOutlined,
  EyeOutlined,
  DatabaseOutlined,
  TableOutlined,
  ReloadOutlined,
  DownloadOutlined,
  FilterOutlined,
  DeleteOutlined,
  ExportOutlined,
} from '@ant-design/icons'
import type { UploadProps } from 'antd'
import type { DataNode } from 'antd/es/tree'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
  type TableDataResponse,
  type TableStructure,
} from '../../services/file-analysis.service'
import DataAnalysisTab from './components/DataAnalysisTab'
import DataComparisonTab from './components/DataComparisonTab'
import { useAuth } from '../../contexts/AuthContext'
import { DatabaseListProvider, useDatabaseList } from '../../contexts/DatabaseListContext'
import { useConfig } from '../../contexts/ConfigContext'

const { Text } = Typography
const { TextArea } = Input

const FileAnalysisPageContent: React.FC = () => {
  const { message } = App.useApp()
  const { user: currentUser } = useAuth()
  const { triggerRefresh } = useDatabaseList()
  const { apiUrl } = useConfig()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filteredUploader, setFilteredUploader] = useState<string | null>(null)
  const [detailVisible, setDetailVisible] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<FileAnalysisRecord | null>(null)
  const [tableDataLoading, setTableDataLoading] = useState(false)
  const [currentTableData, setCurrentTableData] = useState<TableDataResponse | null>(null)
  const [selectedTableName, setSelectedTableName] = useState<string>('')
  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [description, setDescription] = useState('')

  useEffect(() => {
    fetchRecords()
  }, [page, pageSize])

  const fetchRecords = async () => {
    setLoading(true)
    try {
      const response = await fileAnalysisService.getList({ page, pageSize })
      setRecords(response.records)
      setTotal(response.total)
    } catch (error) {
      message.error('获取文件分析记录失败')
    } finally {
      setLoading(false)
    }
  }

  const getUniqueUploaders = () => {
    const uploaders = new Map<string, { text: string; value: string }>()
    records.forEach((record) => {
      const email = record.uploader?.email
      if (email && !uploaders.has(email)) {
        uploaders.set(email, {
          text: record.uploader?.displayName || record.uploader?.username || email,
          value: email,
        })
      }
    })
    return Array.from(uploaders.values())
  }

  const filteredRecords = filteredUploader
    ? records.filter((r) => r.uploader?.email === filteredUploader)
    : records

  const uploadProps: UploadProps = {
    accept: '.db,.sqlite,.sqlite3,.db3',
    showUploadList: false,
    beforeUpload: (file) => {
      const allowedExtensions = ['.db', '.sqlite', '.sqlite3', '.db3']
      const ext = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
      if (!allowedExtensions.includes(ext)) {
        message.error('只支持 SQLite 数据库文件（.db, .sqlite, .sqlite3, .db3）')
        return false
      }
      setSelectedFile(file)
      setDescription('')
      return false
    },
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      message.error('请先选择文件')
      return
    }
    if (!description.trim()) {
      message.error('请填写描述信息')
      return
    }

    setUploading(true)
    try {
      const result = await fileAnalysisService.uploadFile(selectedFile, description.trim())
      message.success(result.message)
      setSelectedFile(null)
      setDescription('')
      fetchRecords()
      triggerRefresh()
    } catch (error: any) {
      message.error(error.response?.data?.message || '文件上传失败')
    } finally {
      setUploading(false)
    }
  }

  const handleCancelUpload = () => {
    setSelectedFile(null)
    setDescription('')
  }

  const handleViewDetail = async (record: FileAnalysisRecord) => {
    setSelectedRecord(record)
    setDetailVisible(true)
    setSelectedTableName('')
    setCurrentTableData(null)
  }

  const handleTableSelect = async (tableName: string) => {
    if (!selectedRecord) return
    setSelectedTableName(tableName)
    setTableDataLoading(true)
    try {
      const data = await fileAnalysisService.getTableData(selectedRecord.id, tableName, 1, 50)
      setCurrentTableData(data)
    } catch (error) {
      message.error('获取表数据失败')
    } finally {
      setTableDataLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await fileAnalysisService.delete(id)
      message.success('删除成功')
      fetchRecords()
    } catch (error: any) {
      if (error.response?.status === 403) {
        message.error('权限不足：只有管理员可以删除')
      } else {
        message.error(error.response?.data?.message || '删除失败')
      }
    }
  }

  const formatFileSize = (bytes: string | number) => {
    const size = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`
    return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const buildTreeData = (tables: TableStructure[]): DataNode[] => {
    return tables.map((table) => ({
      title: (
        <span>
          <TableOutlined style={{ marginRight: 4 }} />
          {table.name} <Text type="secondary">({table.rowCount} 行)</Text>
        </span>
      ),
      key: table.name,
      icon: <TableOutlined />,
      children: table.columns.map((col) => ({
        title: (
          <span>
            {col.name} <Text type="secondary">({col.type})</Text>
            {col.pk === 1 && <Tag color="blue" style={{ marginLeft: 4 }}>PK</Tag>}
            {col.notnull === 1 && <Tag color="orange" style={{ marginLeft: 4 }}>NOT NULL</Tag>}
          </span>
        ),
        key: `${table.name}.${col.name}`,
        isLeaf: true,
      })),
    }))
  }

  const exportTableToExcel = async () => {
    if (!selectedRecord || !currentTableData || exporting) return
    
    const totalRecords = currentTableData.total
    const batchSize = 1000
    const totalBatches = Math.ceil(totalRecords / batchSize)
    const allRows: Record<string, unknown>[] = []
    
    setExporting(true)
    setExportProgress(0)
    
    try {
      for (let batch = 0; batch < totalBatches; batch++) {
        const page = batch + 1
        const progress = Math.round(((batch + 1) / totalBatches) * 100)
        setExportProgress(progress)
        
        const batchData = await fileAnalysisService.getTableData(
          selectedRecord.id,
          currentTableData.tableName,
          page,
          batchSize
        )
        
        batchData.rows.forEach((row, index) => {
          const rowData: Record<string, unknown> = { '序号': batch * batchSize + index + 1 }
          batchData.columns.forEach((col) => {
            const value = row[col]
            if (value === null) {
              rowData[col] = 'NULL'
            } else if (value === undefined) {
              rowData[col] = '-'
            } else if (typeof value === 'object') {
              rowData[col] = JSON.stringify(value)
            } else {
              rowData[col] = value
            }
          })
          allRows.push(rowData)
        })
      }
      
      setExportProgress(100)
      
      const worksheet = XLSX.utils.json_to_sheet(allRows)
      const colWidths = [{ wch: 8 }, ...currentTableData.columns.map(() => ({ wch: 20 }))]
      worksheet['!cols'] = colWidths
      
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, currentTableData.tableName.slice(0, 31))
      
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
      const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      
      const fileName = `${selectedRecord.fileName}_${currentTableData.tableName}_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`
      saveAs(data, fileName)
      
      message.success(`成功导出 ${allRows.length} 条记录`)
    } catch (error: any) {
      message.error(error.response?.data?.message || '导出失败')
    } finally {
      setExporting(false)
      setExportProgress(0)
    }
  }

  const getUploaderFilterDropdown = () => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8, width: 200 }} onKeyDown={(e) => e.stopPropagation()}>
        <Select
          placeholder="请选择上传人"
          allowClear
          showSearch
          optionFilterProp="label"
          value={selectedKeys[0]}
          onChange={(value) => setSelectedKeys(value ? [value] : [])}
          style={{ width: '100%', marginBottom: 8 }}
          options={getUniqueUploaders().map((item) => ({
            label: item.text,
            value: item.value,
          }))}
        />
        <Space>
          <Button
            type="primary"
            size="small"
            onClick={() => {
              setFilteredUploader(selectedKeys[0] as string || null)
              confirm()
            }}
          >
            确定
          </Button>
          <Button
            size="small"
            onClick={() => {
              setFilteredUploader(null)
              clearFilters?.()
              confirm()
            }}
          >
            重置
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered: boolean) => (
      <FilterOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
    ),
  })

  const columns = [
    {

      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      width: '12%',
      ellipsis: { showTitle: false },
      render: (text: string, record: FileAnalysisRecord) => (
        <Tooltip title="点击下载文件">
          <a
            href={`${apiUrl}${record.filePath}`}
            download={text}
            style={{ color: '#1890ff' }}
          >
            <DownloadOutlined style={{ marginRight: 4 }} />
            {text}
          </a>
        </Tooltip>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: '28%',
      ellipsis: { showTitle: false },
      render: (text: string | null) => (
        <Tooltip title={text || '-'}>
          <Text ellipsis style={{ maxWidth: 150 }}>{text || '-'}</Text>
        </Tooltip>
      ),
    },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: '8%',
      render: (size: string) => formatFileSize(size),
    },
    {
      title: '表数量',
      dataIndex: 'tableCount',
      key: 'tableCount',
      width: '6%',
      align: 'center' as const,
      render: (count: number) => <Tag color="blue" style={{ margin: 0 }}>{count}</Tag>,
    },
    {
      title: '记录数',
      dataIndex: 'recordCount',
      key: 'recordCount',
      width: '6%',
      align: 'right' as const,
      render: (count: string) => parseInt(count, 10).toLocaleString(),
    },
    {
      title: '上传人',
      dataIndex: 'uploader',
      key: 'uploader',
      width: '12%',
      filteredValue: filteredUploader ? [filteredUploader] : null,
      ...getUploaderFilterDropdown(),
      render: (uploader: FileAnalysisRecord['uploader']) => (
        <span>{uploader?.displayName || uploader?.username || uploader?.email}</span>
      ),
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '14%',
      sorter: (a: FileAnalysisRecord, b: FileAnalysisRecord) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      defaultSortOrder: 'descend' as const,
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: '14%',
      align: 'center' as const,
      render: (_: any, record: FileAnalysisRecord) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)} />
          {currentUser?.role === 'ADMINISTRATOR' && (
            <Popconfirm
              title="确定删除此记录吗？"
              description="删除后将同时删除归档的源文件，此操作不可恢复"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  const tableColumns = currentTableData?.columns.map((col) => ({
    title: col,
    dataIndex: col,
    key: col,
    ellipsis: true,
    width: 150,
    render: (value: unknown) => {
      if (value === null) return <Text type="secondary">NULL</Text>
      if (value === undefined) return <Text type="secondary">-</Text>
      if (typeof value === 'object') return JSON.stringify(value)
      return String(value)
    },
  })) || []

  return (
    <Card title="文件分析">
      <Tabs
        defaultActiveKey="upload"
        items={[
          {
            key: 'upload',
            label: '文件上传',
            children: (
              <>
                <Card style={{ marginBottom: 16 }}>
                  {!selectedFile ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Upload {...uploadProps}>
                        <Button icon={<UploadOutlined />}>
                          选择 SQLite 数据库文件
                        </Button>
                      </Upload>
                      <Text type="secondary">支持 .db, .sqlite, .sqlite3, .db3 格式，最大 1GB</Text>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                          <DatabaseOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                          <div style={{ flex: 1 }}>
                            <Text strong>{selectedFile.name}</Text>
                            <br />
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              大小: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                            </Text>
                          </div>
                        </div>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', gap: 12, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                          <span style={{ color: '#ff4d4f', lineHeight: '32px' }}>*</span>
                          <TextArea
                            placeholder="请输入上传数据的描述信息（必填）"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={2}
                            style={{ flex: 1 }}
                            disabled={uploading}
                            status={!description.trim() ? 'error' : undefined}
                            styles={{ textarea: { padding: '4px 8px' } }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <Button
                          type="primary"
                          onClick={handleUpload}
                          loading={uploading}
                          disabled={!description.trim()}
                        >
                          提交上传
                        </Button>
                        <Button onClick={handleCancelUpload} disabled={uploading}>
                          取消
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>

                <Card title="历史记录" extra={<Button icon={<ReloadOutlined />} onClick={fetchRecords}>刷新</Button>}>
                  <Table
                    columns={columns}
                    dataSource={filteredRecords}
                    rowKey="id"
                    loading={loading}
                    bordered
                    size="middle"
                    tableLayout="fixed"
                    sticky={{ offsetHeader: 0 }}
                    onChange={(_, filters) => {
                      const uploaderFilter = filters.uploader as string[] | null
                      setFilteredUploader(uploaderFilter?.[0] || null)
                    }}
                    pagination={{
                      current: page,
                      pageSize,
                      total,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total) => `共 ${total} 条记录`,
                      onChange: (p, ps) => {
                        setPage(p)
                        setPageSize(ps)
                      },
                    }}
                  />
                </Card>
              </>
            ),
          },
          {
            key: 'analysis',
            label: '数据分析',
            children: <DataAnalysisTab />,
          },
          {
            key: 'comparison',
            label: '数据对比',
            children: <DataComparisonTab />,
          },
        ]}
      />

      <Modal
        title={
          <span>
            <DatabaseOutlined style={{ marginRight: 8 }} />
            文件分析详情
          </span>
        }
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={1200}
        style={{ top: 20 }}
      >
        {selectedRecord && (
          <Tabs
            defaultActiveKey="info"
            items={[
              {
                key: 'info',
                label: '基本信息',
                children: (
                  <Descriptions bordered column={2}>
                    <Descriptions.Item label="文件名">{selectedRecord.fileName}</Descriptions.Item>
                    <Descriptions.Item label="文件大小">{formatFileSize(selectedRecord.fileSize)}</Descriptions.Item>
                    <Descriptions.Item label="表数量">{selectedRecord.tableCount}</Descriptions.Item>
                    <Descriptions.Item label="记录数">{parseInt(selectedRecord.recordCount, 10).toLocaleString()}</Descriptions.Item>
                    <Descriptions.Item label="上传人">
                      {selectedRecord.uploader?.displayName || selectedRecord.uploader?.username || selectedRecord.uploader?.email}
                    </Descriptions.Item>
                    <Descriptions.Item label="上传时间">
                      {dayjs(selectedRecord.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                    </Descriptions.Item>
                    <Descriptions.Item label="分析时间" span={2}>
                      {selectedRecord.analyzedAt ? dayjs(selectedRecord.analyzedAt).format('YYYY-MM-DD HH:mm:ss') : '-'}
                    </Descriptions.Item>
                  </Descriptions>
                ),
              },
              {
                key: 'structure',
                label: '表结构',
                children: (
                  <div style={{ display: 'flex', gap: 16, height: 500 }}>
                    <div style={{ width: 300, overflow: 'auto', border: '1px solid #d9d9d9', borderRadius: 4, padding: 8 }}>
                      <Text strong style={{ display: 'block', marginBottom: 8 }}>数据库表 ({selectedRecord.tables.length})</Text>
                      <Tree
                        showIcon
                        treeData={buildTreeData(selectedRecord.tables)}
                        onSelect={(keys) => {
                          if (keys.length > 0) {
                            const key = keys[0] as string
                            if (!key.includes('.')) {
                              handleTableSelect(key)
                            }
                          }
                        }}
                        defaultExpandAll
                      />
                    </div>
                    <div style={{ flex: 1, overflow: 'auto' }}>
                      {tableDataLoading ? (
                        <Spin />
                      ) : currentTableData ? (
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <Text strong>
                              {currentTableData.tableName} (共 {currentTableData.total} 条记录)
                            </Text>
                            <Button
                              type="primary"
                              icon={exporting ? <Spin size="small" /> : <ExportOutlined />}
                              onClick={exportTableToExcel}
                              disabled={exporting}
                            >
                              {exporting ? `导出中 ${exportProgress}%` : '导出Excel'}
                            </Button>
                          </div>
                          {exporting && (
                            <div style={{ marginBottom: 8 }}>
                              <Progress
                                percent={exportProgress}
                                status="active"
                                format={() => `正在导出... ${exportProgress}%`}
                              />
                            </div>
                          )}
                          <Table
                            columns={tableColumns}
                            dataSource={currentTableData.rows.map((row, idx) => ({ ...row, _key: idx }))}
                            rowKey="_key"
                            size="small"
                            bordered
                            tableLayout="fixed"
                            scroll={{ x: 'max-content', y: 400 }}
                            pagination={{
                              current: currentTableData.page,
                              pageSize: currentTableData.pageSize,
                              total: currentTableData.total,
                              showSizeChanger: true,
                              showTotal: (total) => `共 ${total} 条`,
                              onChange: async (p) => {
                                setTableDataLoading(true)
                                try {
                                  const data = await fileAnalysisService.getTableData(
                                    selectedRecord.id,
                                    currentTableData.tableName,
                                    p,
                                    currentTableData.pageSize,
                                  )
                                  setCurrentTableData(data)
                                } catch (error) {
                                  message.error('获取表数据失败')
                                } finally {
                                  setTableDataLoading(false)
                                }
                              },
                            }}
                          />
                        </div>
                      ) : (
                        <Empty description="请选择一个表查看数据" />
                      )}
                    </div>
                  </div>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </Card>
  )
}

const FileAnalysisPage: React.FC = () => {
  return (
    <DatabaseListProvider>
      <FileAnalysisPageContent />
    </DatabaseListProvider>
  )
}

export default FileAnalysisPage
