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
}

const LargeFileTable: React.FC<LargeFileTableProps> = ({
  data,
  loading = false,
  title = '大文件排行',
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
      width: 70,
      fixed: 'left',
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: '文件名',
      dataIndex: 'filename',
      key: 'filename',
      width: 250,
      ellipsis: {
        showTitle: false,
      },
      render: (text: string) => (
        <Tooltip placement="topLeft" title={text}>
          {text}
        </Tooltip>
      ),
    },
    {
      title: '大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 120,
      align: 'right',
      render: (size: number) => formatSize(size),
      sorter: (a, b) => a.fileSize - b.fileSize,
    },
    {
      title: '路径',
      dataIndex: 'filePath',
      key: 'filePath',
      ellipsis: {
        showTitle: false,
      },
      render: (text: string) => (
        <Tooltip placement="topLeft" title={text}>
          {text}
        </Tooltip>
      ),
    },
    {
      title: 'UID',
      dataIndex: 'uid',
      key: 'uid',
      width: 100,
      align: 'center',
      render: (uid?: number) => (uid !== undefined ? uid : '-'),
    },
    {
      title: 'GID',
      dataIndex: 'gid',
      key: 'gid',
      width: 100,
      align: 'center',
      render: (gid?: number) => (gid !== undefined ? gid : '-'),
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
        pagination={false}
        scroll={{ x: 'max-content', y: 500 }}
        bordered
      />
    </Card>
  )
}

export default LargeFileTable
