import React, { useState, useEffect, useRef } from 'react'
import { Card, Table, Button, Statistic, Row, Col, Tag, Empty, Spin, App, Progress, type TableColumnsType } from 'antd'
import { DownloadOutlined, LoadingOutlined } from '@ant-design/icons'
import { fileAnalysisService, type FileContentAnalysisResult } from '../../../services/file-analysis.service'
import api from '../../../services/api'

interface FileContentAnalysisTabProps {
  recordId: string
}

const FileContentAnalysisTab: React.FC<FileContentAnalysisTabProps> = ({ recordId }) => {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<FileContentAnalysisResult | null>(null)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const analyze = async () => {
      setLoading(true)
      setProgress(0)
      
      try {
        const { taskId } = await fileAnalysisService.startAnalyzeFileContent(recordId)
        
        progressTimerRef.current = setInterval(async () => {
          try {
            const task = await fileAnalysisService.getTaskStatus(taskId)
            setProgress(task.progress)
            
            if (task.status === 'completed') {
              if (progressTimerRef.current) {
                clearInterval(progressTimerRef.current)
                progressTimerRef.current = null
              }
              setResult(task.result)
              setLoading(false)
            } else if (task.status === 'failed') {
              if (progressTimerRef.current) {
                clearInterval(progressTimerRef.current)
                progressTimerRef.current = null
              }
              setLoading(false)
              message.error(task.error || '分析失败')
            }
          } catch (error) {
            if (progressTimerRef.current) {
              clearInterval(progressTimerRef.current)
              progressTimerRef.current = null
            }
            setLoading(false)
            message.error('查询任务状态失败')
          }
        }, 2000)
        
      } catch (error: any) {
        setLoading(false)
        message.error('启动分析任务失败')
      }
    }
    analyze()
  }, [recordId, message])

  const handleExport = async () => {
    setExporting(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(fileAnalysisService.exportFileContentAnalysisUrl(recordId), {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('导出失败')
      }

      const blob = await response.blob()
      const contentDisposition = response.headers.get('Content-Disposition')
      let fileName = '文件内容分析.xlsx'
      if (contentDisposition) {
        const match = contentDisposition.match(/filename\*?=['"]?(?:UTF-\d['"]?)?([^;'" ]+)/i)
        if (match && match[1]) {
          fileName = decodeURIComponent(match[1])
        }
      }

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败，请稍后重试')
    } finally {
      setExporting(false)
    }
  }

  const renderExpandedRow = (record: FileContentAnalysisResult['hashGroups'][0]) => {
    const columns: TableColumnsType<typeof record.files[0]> = [
      {
        title: '序号',
        width: 60,
        render: (_, __, index) => index + 1,
      },
      {
        title: '文件路径',
        dataIndex: 'filePath',
        key: 'filePath',
        ellipsis: true,
      },
      {
        title: '磁盘占用',
        dataIndex: 'diskUsage',
        key: 'diskUsage',
        width: 120,
        render: (size: number) => formatSize(size),
      },
      {
        title: 'UID',
        dataIndex: 'uid',
        key: 'uid',
        width: 80,
      },
      {
        title: 'GID',
        dataIndex: 'gid',
        key: 'gid',
        width: 80,
      },
      {
        title: 'Owner',
        dataIndex: 'owner',
        key: 'owner',
        width: 120,
      },
      {
        title: 'Vendor',
        dataIndex: 'vendor',
        key: 'vendor',
        width: 120,
      },
    ]

    return (
      <div style={{ padding: '12px 24px', background: '#f5f5f5' }}>
        <div style={{ marginBottom: '8px', fontWeight: 600, color: '#666' }}>
          相同文件内容的文件列表 ({record.files.length}个)
        </div>
        <Table
          columns={columns}
          dataSource={record.files}
          rowKey={(r) => r.filePath}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 个`,
          }}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </div>
    )
  }

  const mainColumns: TableColumnsType<FileContentAnalysisResult['hashGroups'][0]> = [
    {
      title: '文件哈希',
      dataIndex: 'fileHash',
      key: 'fileHash',
      width: 320,
      ellipsis: true,
    },
    {
      title: '重复次数',
      dataIndex: 'count',
      key: 'count',
      width: 100,
      sorter: (a, b) => a.count - b.count,
    },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 120,
      render: (size: number) => formatSize(size),
      sorter: (a, b) => a.fileSize - b.fileSize,
    },
    {
      title: '总磁盘占用',
      dataIndex: 'diskUsage',
      key: 'diskUsage',
      width: 140,
      render: (size: number) => formatSize(size),
      sorter: (a, b) => a.diskUsage - b.diskUsage,
    },
    {
      title: '满足条件',
      key: 'conditions',
      width: 200,
      render: (_, record) => (
        <>
          {record.meetsCondition1 && <Tag color="blue">频次&gt;10</Tag>}
          {record.meetsCondition2 && <Tag color="green">频次&gt;2且大小&gt;2M</Tag>}
        </>
      ),
    },
    {
      title: '代表文件',
      key: 'representative',
      ellipsis: true,
      render: (_, record) => record.representativeFile.filePath,
    },
  ]

  return (
    <div>
      {loading && (
        <Card style={{ marginTop: 16 }}>
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Spin indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} />
            <div style={{ marginTop: 24, fontSize: 16, color: '#666' }}>
              正在分析文件内容...
            </div>
            <div style={{ marginTop: 16, maxWidth: 400, margin: '16px auto' }}>
              <Progress 
                percent={Math.round(progress)} 
                status="active"
                strokeColor={{
                  '0%': '#108ee9',
                  '100%': '#87d068',
                }}
              />
            </div>
            <div style={{ fontSize: 14, color: '#999' }}>
              分析可能需要较长时间，请耐心等待
            </div>
          </div>
        </Card>
      )}

      {!result && !loading && (
        <Empty description="加载中..." style={{ padding: 100 }} />
      )}

      {result && !loading && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={32}>
              <Col span={6}>
                <Statistic
                  title="重复文件组数"
                  value={result.totalGroups}
                  suffix="组"
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="重复文件总数"
                  value={result.totalDuplicateFiles}
                  suffix="个"
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="浪费空间"
                  value={formatSize(result.wastedSpace)}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="平均重复次数"
                  value={result.totalGroups > 0 ? (result.totalDuplicateFiles / result.totalGroups).toFixed(2) : 0}
                  suffix="次"
                />
              </Col>
            </Row>
          </Card>

          <Card 
            title="重复文件列表"
            extra={
              <Button
                icon={<DownloadOutlined />}
                onClick={handleExport}
                loading={exporting}
                disabled={exporting}
              >
                导出Excel
              </Button>
            }
          >
            <Table
              columns={mainColumns}
              dataSource={result.hashGroups}
              rowKey="fileHash"
              expandable={{
                expandedRowRender: renderExpandedRow,
                rowExpandable: () => true,
              }}
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                showTotal: (total) => `共 ${total} 组`,
              }}
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default FileContentAnalysisTab
