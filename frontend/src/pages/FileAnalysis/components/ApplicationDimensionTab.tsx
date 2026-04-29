import React, { useState } from 'react'
import { Row, Col, Card, Input, Button, Table, Statistic, message, Empty } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import BarChartWithPercentage from './BarChartWithPercentage'
import { fileAnalysisService } from '../../../services/file-analysis.service'

interface UIDDistribution {
  uid: number
  count: number
  size: number
  percentage: number
}

interface GIDDistribution {
  gid: number
  count: number
  size: number
  percentage: number
}

interface MatchedFile {
  filename: string
  filePath: string
  fileSize: number
  uid?: number
  gid?: number
  file_type: string
  file_extension: string
}

interface ApplicationAnalysisResult {
  matchedFiles: number
  matchedSize: number
  uidCountDistribution: UIDDistribution[]
  uidCapacityDistribution: UIDDistribution[]
  gidCountDistribution: GIDDistribution[]
  gidCapacityDistribution: GIDDistribution[]
  matchedFilesList: MatchedFile[]
}

interface ApplicationDimensionTabProps {
  recordId: string
}

const ApplicationDimensionTab: React.FC<ApplicationDimensionTabProps> = ({ recordId }) => {
  const [keywords, setKeywords] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ApplicationAnalysisResult | null>(null)

  const handleSearch = async () => {
    if (!keywords.trim()) {
      message.warning('请输入关键词')
      return
    }

    const keywordList = keywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    if (keywordList.length === 0) {
      message.warning('请输入有效的关键词')
      return
    }

    setLoading(true)
    try {
      const data = await fileAnalysisService.analyzeByKeywords(recordId, keywordList)
      setResult(data)
    } catch (error) {
      message.error('分析失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const matchedFilesColumns = [
    {
      title: '文件名',
      dataIndex: 'filename',
      key: 'filename',
      ellipsis: true,
      width: 200,
    },
    {
      title: '大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 120,
      align: 'right' as const,
      render: (size: number) => formatSize(size),
    },
    {
      title: '路径',
      dataIndex: 'filePath',
      key: 'filePath',
      ellipsis: true,
    },
    {
      title: 'UID',
      dataIndex: 'uid',
      key: 'uid',
      width: 80,
      align: 'center' as const,
      render: (uid?: number) => (uid !== undefined ? uid : '-'),
    },
    {
      title: 'GID',
      dataIndex: 'gid',
      key: 'gid',
      width: 80,
      align: 'center' as const,
      render: (gid?: number) => (gid !== undefined ? gid : '-'),
    },
    {
      title: '类型',
      dataIndex: 'file_type',
      key: 'file_type',
      width: 100,
    },
    {
      title: '扩展名',
      dataIndex: 'file_extension',
      key: 'file_extension',
      width: 100,
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Input
              placeholder="输入关键词（多个关键词用逗号分隔，如：nginx, mysql）"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              onPressEnter={handleSearch}
              size="large"
            />
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={handleSearch}
              loading={loading}
              size="large"
            >
              搜索分析
            </Button>
          </Col>
        </Row>
        <div style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
          提示：系统将匹配文件路径中包含关键词的文件，支持多个关键词（OR关系）
        </div>
      </Card>

      {!result && !loading && (
        <Empty description="请输入关键词并点击搜索分析" style={{ padding: 100 }} />
      )}

      {result && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={32}>
              <Col span={8}>
                <Statistic
                  title="匹配文件数"
                  value={result.matchedFiles}
                  suffix="个"
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="匹配文件总大小"
                  value={formatSize(result.matchedSize)}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="关键词"
                  value={keywords.split(',').filter((k) => k.trim()).length}
                  suffix="个"
                />
              </Col>
            </Row>
          </Card>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.uidCountDistribution.map((item) => ({
                  name: `UID ${item.uid}`,
                  count: item.count,
                  percentage: item.percentage,
                }))}
                title="UID维度数量分布"
              />
            </Col>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.uidCapacityDistribution.map((item) => ({
                  name: `UID ${item.uid}`,
                  count: item.size,
                  percentage: item.percentage,
                }))}
                title="UID维度容量分布"
              />
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.gidCountDistribution.map((item) => ({
                  name: `GID ${item.gid}`,
                  count: item.count,
                  percentage: item.percentage,
                }))}
                title="GID维度数量分布"
              />
            </Col>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.gidCapacityDistribution.map((item) => ({
                  name: `GID ${item.gid}`,
                  count: item.size,
                  percentage: item.percentage,
                }))}
                title="GID维度容量分布"
              />
            </Col>
          </Row>

          <Card title="匹配文件列表（Top 100）" style={{ marginTop: 16 }}>
            <Table
              columns={matchedFilesColumns}
              dataSource={result.matchedFilesList}
              rowKey="filePath"
              size="small"
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                showTotal: (total) => `共 ${total} 条`,
              }}
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default ApplicationDimensionTab
