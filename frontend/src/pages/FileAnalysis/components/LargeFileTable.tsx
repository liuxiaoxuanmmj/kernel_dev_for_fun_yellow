import React from 'react'
import { Table, Card, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'

interface LargeFileItem {
  filename: string
  fileSize: number
  filePath: string
  uid?: number
  gid?: number
}

interface LargeFileTableProps {
  data: LargeFileItem[]
  loading?: boolean
  title?: string
  showPagination?: boolean
}

const LargeFileTable: React.FC<LargeFileTableProps> = ({
  data,
  loading = false,
  title = '大文件排行',
  showPagination = false,
}) => {
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const columns: ColumnsType<LargeFileItem> = [
    {
      title: '排名',
      key: 'rank',
      width: '6%',
      align: 'center',
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: '文件名',
      dataIndex: 'filename',
      key: 'filename',
      width: '18%',
      ellipsis: true,
      render: (text: string) => (
        <Tooltip placement="topLeft" title={text}>
          <span style={{ wordBreak: 'break-all' }}>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: '12%',
      align: 'right',
      ellipsis: true,
      render: (size: number) => (
        <Tooltip placement="top" title={formatSize(size)}>
          {formatSize(size)}
        </Tooltip>
      ),
      sorter: (a, b) => a.fileSize - b.fileSize,
    },
    {
      title: '路径',
      dataIndex: 'filePath',
      key: 'filePath',
      width: '46%',
      ellipsis: true,
      render: (text: string) => (
        <Tooltip placement="topLeft" title={text}>
          <span style={{ wordBreak: 'break-all' }}>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: 'UID',
      dataIndex: 'uid',
      key: 'uid',
      width: '9%',
      align: 'center',
      ellipsis: true,
      render: (uid?: number) => (
        <Tooltip placement="top" title={uid !== undefined ? `UID: ${uid}` : '无UID信息'}>
          {uid !== undefined ? uid : '-'}
        </Tooltip>
      ),
    },
    {
      title: 'GID',
      dataIndex: 'gid',
      key: 'gid',
      width: '9%',
      align: 'center',
      ellipsis: true,
      render: (gid?: number) => (
        <Tooltip placement="top" title={gid !== undefined ? `GID: ${gid}` : '无GID信息'}>
          {gid !== undefined ? gid : '-'}
        </Tooltip>
      ),
    },
  ]

  return (
    <Card title={title}>
      <Table
        columns={columns}
        dataSource={data}
        rowKey="filePath"
        loading={loading}
        size="small"
        bordered
        tableLayout="fixed"
        scroll={{ y: showPagination ? 500 : undefined }}
        pagination={
          showPagination
            ? {
                pageSize: 50,
                showSizeChanger: true,
                showQuickJumper: true,
                pageSizeOptions: ['20', '50', '100', '200'],
                showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                defaultCurrent: 1,
              }
            : false
        }
      />
    </Card>
  )
}

export default LargeFileTable
