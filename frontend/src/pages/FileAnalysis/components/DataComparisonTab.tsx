import React, { useState, useEffect } from 'react'
import {
  Card,
  Select,
  Button,
  Spin,
  Empty,
  App,
  Row,
  Col,
  Statistic,
  Tabs,
  Tag,
  Table,
  Alert,
  Progress,
  Divider,
} from 'antd'
import {
  DatabaseOutlined,
  PlayCircleOutlined,
  SwapOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
} from '../../../services/file-analysis.service'
import type { ComparisonResult } from '../../../services/data-comparison.service'
import { dataComparisonService } from '../../../services/data-comparison.service'

const DataComparisonTab: React.FC = () => {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [baselineId, setBaselineId] = useState<string | null>(null)
  const [targetIds, setTargetIds] = useState<string[]>([])
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  const fetchRecords = async () => {
    try {
      const response = await fileAnalysisService.getList({ pageSize: 100 })
      setRecords(response.records)
    } catch (error) {
      message.error('获取数据库列表失败')
    }
  }

  const handleCompare = async () => {
    if (!baselineId) {
      message.warning('请选择基准数据库')
      return
    }
    if (targetIds.length === 0 || targetIds.length > 2) {
      message.warning('请选择1-2个目标数据库')
      return
    }

    setLoading(true)
    try {
      const result = await dataComparisonService.compare({
        baselineDbId: baselineId,
        targetDbIds: targetIds,
        config: {
          dimensions: ['structure', 'content', 'quality', 'statistics'],
          contentConfig: {
            diffThreshold: 0,
            sampleRate: 1,
            ignoreFields: [],
          },
          qualityConfig: {
            completenessWeight: 0.4,
            consistencyWeight: 0.3,
            accuracyWeight: 0.3,
          },
          statisticsConfig: {
            significanceTest: false,
          },
        },
      })
      setComparisonResult(result)
      message.success('对比完成')
    } catch (error: any) {
      message.error(error.response?.data?.message || '对比失败')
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

  const buildSelectLabel = (record: FileAnalysisRecord) => {
    const uploader = record.uploader?.displayName || record.uploader?.username || record.uploader?.email || '未知'
    const size = formatSize(parseInt(record.fileSize, 10))
    return `${record.fileName} - ${uploader} - ${size}`
  }

  const handleExport = async () => {
    if (!comparisonResult) return
    try {
      const result = await dataComparisonService.exportResult(comparisonResult.id, 'json')
      const blob = new Blob([result.data], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = result.filename
      a.click()
      URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
      case 'medium':
        return <WarningOutlined style={{ color: '#faad14' }} />
      case 'low':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      default:
        return null
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'red'
      case 'medium':
        return 'orange'
      case 'low':
        return 'green'
      default:
        return 'default'
    }
  }

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col flex="auto">
            <div style={{ marginBottom: 8 }}>
              <Tag color="blue">基准数据库</Tag>
            </div>
            <Select
              placeholder="选择基准数据库"
              style={{ width: '100%' }}
              value={baselineId}
              onChange={setBaselineId}
              showSearch
              optionFilterProp="label"
              options={records.map((r) => ({
                label: buildSelectLabel(r),
                value: r.id,
              }))}
            />
          </Col>
          <Col flex="auto">
            <div style={{ marginBottom: 8 }}>
              <Tag color="green">目标数据库</Tag>
              <span style={{ marginLeft: 8, color: '#999' }}>（最多2个）</span>
            </div>
            <Select
              mode="multiple"
              placeholder="选择目标数据库"
              style={{ width: '100%' }}
              value={targetIds}
              onChange={(values) => {
                if (values.length <= 2) {
                  setTargetIds(values)
                }
              }}
              showSearch
              optionFilterProp="label"
              options={records
                .filter((r) => r.id !== baselineId)
                .map((r) => ({
                  label: buildSelectLabel(r),
                  value: r.id,
                }))}
            />
          </Col>
          <Col flex="120px">
            <div style={{ marginBottom: 8 }}>&nbsp;</div>
            <Button
              type="primary"
              icon={<SwapOutlined />}
              onClick={handleCompare}
              loading={loading}
              block
            >
              开始对比
            </Button>
          </Col>
        </Row>
      </Card>

      {loading && (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" description="正在对比数据库..." />
        </div>
      )}

      {!loading && !comparisonResult && (
        <Empty description="请选择基准数据库和目标数据库进行对比" style={{ padding: 100 }} />
      )}

      {!loading && comparisonResult && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={4}>
                <Statistic
                  title="总差异数"
                  value={comparisonResult.summary?.totalDiffs || 0}
                  prefix={<SwapOutlined />}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="结构差异"
                  value={comparisonResult.summary?.structureDiffCount || 0}
                  styles={{ content: { color: comparisonResult.summary?.structureDiffCount ? '#ff4d4f' : '#52c41a' } }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="内容差异"
                  value={comparisonResult.summary?.contentDiffCount || 0}
                  styles={{ content: { color: comparisonResult.summary?.contentDiffCount ? '#faad14' : '#52c41a' } }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="质量差异"
                  value={comparisonResult.summary?.qualityDiffCount || 0}
                  styles={{ content: { color: comparisonResult.summary?.qualityDiffCount ? '#faad14' : '#52c41a' } }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="统计差异"
                  value={comparisonResult.summary?.statisticsDiffCount || 0}
                />
              </Col>
              <Col span={4}>
                <Button
                  type="primary"
                  icon={<DownloadOutlined />}
                  onClick={handleExport}
                  block
                >
                  导出结果
                </Button>
              </Col>
            </Row>
          </Card>

          <Card>
            <Tabs
              defaultActiveKey="structure"
              items={[
                {
                  key: 'structure',
                  label: (
                    <span>
                      结构对比
                      {comparisonResult.structureDiff && (
                        <Tag color={comparisonResult.structureDiff.summary.modifiedTables > 0 ? 'red' : 'green'} style={{ marginLeft: 8 }}>
                          {comparisonResult.structureDiff.summary.modifiedTables + comparisonResult.structureDiff.summary.missingTables + comparisonResult.structureDiff.summary.newTables} 个差异
                        </Tag>
                      )}
                    </span>
                  ),
                  children: comparisonResult.structureDiff ? (
                    <div>
                      <Alert
                        title={`缺失表: ${comparisonResult.structureDiff.summary.missingTables} | 新增表: ${comparisonResult.structureDiff.summary.newTables} | 修改表: ${comparisonResult.structureDiff.summary.modifiedTables}`}
                        type="info"
                        style={{ marginBottom: 16 }}
                      />
                      <Table
                        dataSource={comparisonResult.structureDiff.tables}
                        rowKey="name"
                        size="small"
                        pagination={false}
                        columns={[
                          {
                            title: '表名',
                            dataIndex: 'name',
                            key: 'name',
                            width: 200,
                          },
                          {
                            title: '状态',
                            dataIndex: 'status',
                            key: 'status',
                            width: 100,
                            render: (status: string) => {
                              const colorMap: any = {
                                missing: 'red',
                                new: 'green',
                                modified: 'orange',
                                identical: 'default',
                              }
                              const textMap: any = {
                                missing: '缺失',
                                new: '新增',
                                modified: '修改',
                                identical: '相同',
                              }
                              return <Tag color={colorMap[status]}>{textMap[status]}</Tag>
                            },
                          },
                          {
                            title: '字段差异',
                            dataIndex: 'fields',
                            key: 'fields',
                            render: (fields: any[]) =>
                              fields ? (
                                <div>
                                  {fields.map((f, idx) => (
                                    <Tag key={idx} color={f.status === 'modified' ? 'orange' : 'default'}>
                                      {f.name}: {f.status}
                                    </Tag>
                                  ))}
                                </div>
                              ) : (
                                '-'
                              ),
                          },
                        ]}
                      />
                    </div>
                  ) : (
                    <Empty description="无结构对比数据" />
                  ),
                },
                {
                  key: 'content',
                  label: (
                    <span>
                      内容对比
                      {comparisonResult.contentDiff && (
                        <Tag color={comparisonResult.contentDiff.summary.totalValueDiffs > 0 ? 'orange' : 'green'} style={{ marginLeft: 8 }}>
                          {comparisonResult.contentDiff.summary.totalValueDiffs} 个差异
                        </Tag>
                      )}
                    </span>
                  ),
                  children: comparisonResult.contentDiff ? (
                    <div>
                      <Row gutter={16} style={{ marginBottom: 16 }}>
                        <Col span={6}>
                          <Statistic title="缺失记录" value={comparisonResult.contentDiff.summary.totalMissingRecords} />
                        </Col>
                        <Col span={6}>
                          <Statistic title="新增记录" value={comparisonResult.contentDiff.summary.totalNewRecords} />
                        </Col>
                        <Col span={6}>
                          <Statistic title="修改记录" value={comparisonResult.contentDiff.summary.totalModifiedRecords} />
                        </Col>
                        <Col span={6}>
                          <Statistic title="值差异" value={comparisonResult.contentDiff.summary.totalValueDiffs} />
                        </Col>
                      </Row>
                      <Table
                        dataSource={comparisonResult.contentDiff.tables}
                        rowKey="name"
                        size="small"
                        pagination={false}
                        columns={[
                          {
                            title: '表名',
                            dataIndex: 'name',
                            key: 'name',
                            width: 150,
                          },
                          {
                            title: '基准记录数',
                            dataIndex: 'baselineCount',
                            key: 'baselineCount',
                            width: 120,
                          },
                          {
                            title: '目标记录数',
                            dataIndex: 'targetCount',
                            key: 'targetCount',
                            width: 120,
                          },
                          {
                            title: '缺失',
                            dataIndex: 'missingRecords',
                            key: 'missingRecords',
                            width: 80,
                            render: (v: number) => (v > 0 ? <Tag color="red">{v}</Tag> : v),
                          },
                          {
                            title: '新增',
                            dataIndex: 'newRecords',
                            key: 'newRecords',
                            width: 80,
                            render: (v: number) => (v > 0 ? <Tag color="green">{v}</Tag> : v),
                          },
                          {
                            title: '修改',
                            dataIndex: 'modifiedRecords',
                            key: 'modifiedRecords',
                            width: 80,
                            render: (v: number) => (v > 0 ? <Tag color="orange">{v}</Tag> : v),
                          },
                        ]}
                      />
                    </div>
                  ) : (
                    <Empty description="无内容对比数据" />
                  ),
                },
                {
                  key: 'quality',
                  label: '质量对比',
                  children: comparisonResult.qualityDiff ? (
                    <div>
                      <Row gutter={16}>
                        <Col span={8}>
                          <Card title="基准数据库质量">
                            <Statistic title="完整性" value={comparisonResult.qualityDiff.baseline.completeness.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="一致性" value={comparisonResult.qualityDiff.baseline.consistency.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="准确性" value={comparisonResult.qualityDiff.baseline.accuracy.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="综合评分" value={comparisonResult.qualityDiff.baseline.score.toFixed(2)} />
                          </Card>
                        </Col>
                        <Col span={8}>
                          <Card title="目标数据库质量">
                            <Statistic title="完整性" value={comparisonResult.qualityDiff.target.completeness.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="一致性" value={comparisonResult.qualityDiff.target.consistency.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="准确性" value={comparisonResult.qualityDiff.target.accuracy.toFixed(2)} suffix="%" />
                            <Divider />
                            <Statistic title="综合评分" value={comparisonResult.qualityDiff.target.score.toFixed(2)} />
                          </Card>
                        </Col>
                        <Col span={8}>
                          <Card title="质量差异">
                            <Statistic
                              title="完整性差异"
                              value={comparisonResult.qualityDiff.diff.completenessDiff.toFixed(2)}
                              suffix="%"
                              styles={{
                                content: {
                                  color: comparisonResult.qualityDiff.diff.completenessDiff > 0 ? '#52c41a' : '#ff4d4f',
                                },
                              }}
                            />
                            <Divider />
                            <Statistic
                              title="一致性差异"
                              value={comparisonResult.qualityDiff.diff.consistencyDiff.toFixed(2)}
                              suffix="%"
                              styles={{
                                content: {
                                  color: comparisonResult.qualityDiff.diff.consistencyDiff > 0 ? '#52c41a' : '#ff4d4f',
                                },
                              }}
                            />
                            <Divider />
                            <Statistic
                              title="准确性差异"
                              value={comparisonResult.qualityDiff.diff.accuracyDiff.toFixed(2)}
                              suffix="%"
                              styles={{
                                content: {
                                  color: comparisonResult.qualityDiff.diff.accuracyDiff > 0 ? '#52c41a' : '#ff4d4f',
                                },
                              }}
                            />
                            <Divider />
                            <Statistic
                              title="综合评分差异"
                              value={comparisonResult.qualityDiff.diff.scoreDiff.toFixed(2)}
                              styles={{
                                content: {
                                  color: comparisonResult.qualityDiff.diff.scoreDiff > 0 ? '#52c41a' : '#ff4d4f',
                                },
                              }}
                            />
                          </Card>
                        </Col>
                      </Row>
                    </div>
                  ) : (
                    <Empty description="无质量对比数据" />
                  ),
                },
                {
                  key: 'statistics',
                  label: '统计对比',
                  children: comparisonResult.statisticsDiff ? (
                    <div>
                      {comparisonResult.statisticsDiff.tables.map((table: any) => (
                        <Card key={table.name} title={table.name} style={{ marginBottom: 16 }}>
                          <Row gutter={16}>
                            <Col span={12}>
                              <h4>数值字段统计</h4>
                              <Table
                                dataSource={table.numericStats}
                                rowKey="field"
                                size="small"
                                pagination={false}
                                columns={[
                                  { title: '字段', dataIndex: 'field', key: 'field' },
                                  {
                                    title: '基准平均值',
                                    dataIndex: ['baseline', 'avg'],
                                    key: 'baselineAvg',
                                    render: (v: number) => v?.toFixed(2),
                                  },
                                  {
                                    title: '目标平均值',
                                    dataIndex: ['target', 'avg'],
                                    key: 'targetAvg',
                                    render: (v: number) => v?.toFixed(2),
                                  },
                                  {
                                    title: '基准标准差',
                                    dataIndex: ['baseline', 'stdDev'],
                                    key: 'baselineStdDev',
                                    render: (v: number) => v?.toFixed(2),
                                  },
                                  {
                                    title: '目标标准差',
                                    dataIndex: ['target', 'stdDev'],
                                    key: 'targetStdDev',
                                    render: (v: number) => v?.toFixed(2),
                                  },
                                ]}
                              />
                            </Col>
                            <Col span={12}>
                              <h4>分类字段统计</h4>
                              <Table
                                dataSource={table.categoryStats}
                                rowKey="field"
                                size="small"
                                pagination={false}
                                columns={[
                                  { title: '字段', dataIndex: 'field', key: 'field' },
                                  {
                                    title: '基准类别数',
                                    dataIndex: ['baseline', 'categories'],
                                    key: 'baselineCats',
                                    render: (cats: any[]) => cats?.length || 0,
                                  },
                                  {
                                    title: '目标类别数',
                                    dataIndex: ['target', 'categories'],
                                    key: 'targetCats',
                                    render: (cats: any[]) => cats?.length || 0,
                                  },
                                ]}
                              />
                            </Col>
                          </Row>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Empty description="无统计对比数据" />
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default DataComparisonTab
