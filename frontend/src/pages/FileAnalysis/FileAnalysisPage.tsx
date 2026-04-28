import React, { useState, useEffect } from 'react'
import {
  Upload,
  Table,
  Card,
  Button,
  Input,
  Space,
  message,
  Modal,
  Descriptions,
  Tag,
  DatePicker,
  Tree,
  Tabs,
  Spin,
  Empty,
  Tooltip,
  Typography,
} from 'antd'
import {
  UploadOutlined,
  EyeOutlined,
  DatabaseOutlined,
  TableOutlined,
  SearchOutlined,
  ReloadOutlined,
  FileTextOutlined,
  DownloadOutlined,
} from '@ant-design/icons'
import type { UploadProps } from 'antd'
import type { DataNode } from 'antd/es/tree'
import dayjs from 'dayjs'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
  type TableDataResponse,
  type QueryParams,
  type TableStructure,
} from '../../services/file-analysis.service'
import { VisualizationSection } from './components/VisualizationSection'

const { RangePicker } = DatePicker
const { Text } = Typography

const FileAnalysisPage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchFileName, setSearchFileName] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [detailVisible, setDetailVisible] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<FileAnalysisRecord | null>(null)
  const [tableDataLoading, setTableDataLoading] = useState(false)
  const [currentTableData, setCurrentTableData] = useState<TableDataResponse | null>(null)
  const [selectedTableName, setSelectedTableName] = useState<string>('')

  useEffect(() => {
    fetchRecords()
  }, [page, pageSize])

  const fetchRecords = async (params?: QueryParams) => {
    setLoading(true)
    try {
      const queryParams: QueryParams = {
        page: params?.page ?? page,
        pageSize: params?.pageSize ?? pageSize,
        fileName: params?.fileName ?? (searchFileName || undefined),
        startDate: params?.startDate ?? (dateRange?.[0]?.format('YYYY-MM-DD')),
        endDate: params?.endDate ?? (dateRange?.[1]?.format('YYYY-MM-DD')),
      }
      const response = await fileAnalysisService.getList(queryParams)
      setRecords(response.records)
      setTotal(response.total)
    } catch (error) {
      message.error('获取文件分析记录失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    setPage(1)
    fetchRecords({ page: 1 })
  }

  const handleReset = () => {
    setSearchFileName('')
    setDateRange(null)
    setPage(1)
    fetchRecords({ page: 1, fileName: undefined, startDate: undefined, endDate: undefined })
  }

  const uploadProps: UploadProps = {
    accept: '.db,.sqlite,.sqlite3,.db3',
    showUploadList: false,
    beforeUpload: async (file) => {
      const allowedExtensions = ['.db', '.sqlite', '.sqlite3', '.db3']
      const ext = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
      if (!allowedExtensions.includes(ext)) {
        message.error('只支持 SQLite 数据库文件（.db, .sqlite, .sqlite3, .db3）')
        return false
      }

      setUploading(true)
      try {
        const result = await fileAnalysisService.uploadFile(file)
        message.success(result.message)
        fetchRecords()
      } catch (error: any) {
        message.error(error.response?.data?.message || '文件上传失败')
      } finally {
        setUploading(false)
      }
      return false
    },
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

  const buildVisualizationData = (tables: TableStructure[]) => {
    const sortedTables = [...tables].sort((a, b) => b.rowCount - a.rowCount).slice(0, 10)
    const columnTypeMap = new Map<string, number>()
    
    for (const table of tables) {
      for (const col of table.columns) {
        const count = columnTypeMap.get(col.type) || 0
        columnTypeMap.set(col.type, count + 1)
      }
    }

    const columnTypeDistribution = Array.from(columnTypeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)

    return {
      tables,
      totalTables: tables.length,
      totalRecords: tables.reduce((sum, t) => sum + t.rowCount, 0),
      tableSizeDistribution: sortedTables.map((t) => ({ name: t.name, count: t.rowCount })),
      columnTypeDistribution,
    }
  }

  const columns = [
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      render: (text: string, record: FileAnalysisRecord) => (
        <Tooltip title="点击下载文件">
          <a
            href={`http://localhost:3000${record.filePath}`}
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
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 120,
      render: (size: string) => formatFileSize(size),
    },
    {
      title: '表数量',
      dataIndex: 'tableCount',
      key: 'tableCount',
      width: 100,
      render: (count: number) => <Tag color="blue">{count}</Tag>,
    },
    {
      title: '记录数',
      dataIndex: 'recordCount',
      key: 'recordCount',
      width: 120,
      render: (count: string) => parseInt(count, 10).toLocaleString(),
    },
    {
      title: '上传人',
      dataIndex: 'uploader',
      key: 'uploader',
      width: 120,
      render: (uploader: FileAnalysisRecord['uploader']) => uploader?.displayName || uploader?.username || uploader?.email,
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: FileAnalysisRecord) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
          查看
        </Button>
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
    <div style={{ padding: 24 }}>
      <Card title="文件上传" style={{ marginBottom: 16 }}>
        <Space>
          <Upload {...uploadProps}>
            <Button icon={<UploadOutlined />} loading={uploading}>
              上传 SQLite 数据库文件
            </Button>
          </Upload>
          <Text type="secondary">支持 .db, .sqlite, .sqlite3, .db3 格式，最大 500MB</Text>
        </Space>
      </Card>

      <Card title="历史记录">
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="搜索文件名"
            value={searchFileName}
            onChange={(e) => setSearchFileName(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 200 }}
            prefix={<SearchOutlined />}
          />
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates)}
            placeholder={['开始日期', '结束日期']}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
            搜索
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>
        </Space>

        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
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
          <Tabs defaultActiveKey="info">
            <Tabs.TabPane tab="基本信息" key="info">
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
            </Tabs.TabPane>

            <Tabs.TabPane tab="表结构" key="structure">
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
                      <Text strong style={{ display: 'block', marginBottom: 8 }}>
                        {currentTableData.tableName} (共 {currentTableData.total} 条记录)
                      </Text>
                      <Table
                        columns={tableColumns}
                        dataSource={currentTableData.rows.map((row, idx) => ({ ...row, _key: idx }))}
                        rowKey="_key"
                        size="small"
                        scroll={{ x: 'max-content', y: 400 }}
                        pagination={{
                          current: currentTableData.page,
                          pageSize: currentTableData.pageSize,
                          total: currentTableData.total,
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
            </Tabs.TabPane>

            <Tabs.TabPane tab="可视化分析" key="visualization">
              {selectedRecord.tables && selectedRecord.tables.length > 0 ? (
                <VisualizationSection data={buildVisualizationData(selectedRecord.tables)} />
              ) : (
                <Empty description="暂无分析数据" />
              )}
            </Tabs.TabPane>
          </Tabs>
        )}
      </Modal>
    </div>
  )
}

export default FileAnalysisPage
