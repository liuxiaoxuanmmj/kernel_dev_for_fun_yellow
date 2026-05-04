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
  Table,
  Tag,
  Tabs,
} from 'antd'
import {
  SwapOutlined,
  DownloadOutlined,
} from '@ant-design/icons'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
} from '../../../services/file-analysis.service'
import {
  filesComparisonService,
  formatBytes,
  DB_COLORS,
  type FilesComparisonResult,
  type GlobalMetric,
  type SizeDistributionItem,
  type OwnerSpaceItem,
} from '../../../services/files-comparison.service'

const DataComparisonTab: React.FC = () => {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [baselineId, setBaselineId] = useState<string | null>(null)
  const [targetIds, setTargetIds] = useState<string[]>([])
  const [result, setResult] = useState<FilesComparisonResult | null>(null)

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
      const res = await filesComparisonService.compare({
        baselineDbId: baselineId,
        targetDbIds: targetIds,
        dimensions: ['global', 'distribution', 'application'],
      })
      setResult(res)
      message.success('对比完成')
    } catch (error: any) {
      message.error(error.message || '对比失败')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    if (!result) return
    try {
      await filesComparisonService.exportResult(result)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const buildSelectLabel = (record: FileAnalysisRecord) => {
    const uploader = record.uploader?.displayName || record.uploader?.username || record.uploader?.email || '未知'
    const size = formatBytes(parseInt(record.fileSize, 10))
    return `${record.fileName} - ${uploader} - ${size}`
  }

  const getDiffColor = (diffValue: number) => 
    diffValue >= 0 ? '#52c41a' : '#ff4d4f'

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return '#ff4d4f'
      case 'medium': return '#faad14'
      case 'low': return '#52c41a'
      default: return '#999'
    }
  }

  const renderGlobalDimension = () => {
    if (!result) return null
    const metrics: GlobalMetric[] = [
      result.globalDimension.totalFiles,
      result.globalDimension.totalSpace,
      result.globalDimension.uidCount,
      result.globalDimension.gidCount,
      result.globalDimension.avgFileSize,
    ]
    const hasSecondTarget = result.targetDbs.length > 1

    const formatValue = (name: string, value: number) => {
      if (name.includes('空间') || name.includes('大小')) {
        return formatBytes(value)
      }
      return value.toLocaleString()
    }

    const columns: any[] = [
      { 
        title: '指标', 
        dataIndex: 'name', 
        key: 'name', 
        width: 120, 
        fixed: 'left',
        render: (v: string) => <span style={{ fontWeight: 'bold' }}>{v}</span>,
      },
      { 
        title: result.baselineDb.displayName || '基准数据库',
        dataIndex: 'baselineValue',
        key: 'baselineValue',
        width: 120,
        render: (_: any, record: GlobalMetric) => (
          <span style={{ color: DB_COLORS.baseline, fontWeight: 'bold' }}>
            {formatValue(record.name, record.baselineValue)}
          </span>
        ),
      },
    ]

    for (let i = 0; i < result.targetDbs.length; i++) {
      const color = i === 0 ? DB_COLORS.target1 : DB_COLORS.target2
      columns.push({
        title: result.targetDbs[i].displayName || `目标数据库${i + 1}`,
        dataIndex: 'targetValue',
        key: `targetValue${i}`,
        width: 120,
        render: (_: any, record: GlobalMetric) => (
          <span style={{ color, fontWeight: 'bold' }}>
            {formatValue(record.name, record.targetValues?.[i] || 0)}
          </span>
        ),
      })
      columns.push({
        title: '差异',
        dataIndex: 'diffValue',
        key: `diffValue${i}`,
        width: 100,
        render: (_: any, record: GlobalMetric) => {
          const diff = record.diffValues?.[i] || 0
          return (
            <span style={{ color: getDiffColor(diff) }}>
              {formatValue(record.name, Math.abs(diff))}
              {diff >= 0 ? '+' : '-'}
            </span>
          )
        },
      })
      columns.push({
        title: '百分比',
        dataIndex: 'diffPercentage',
        key: `diffPercentage${i}`,
        width: 90,
        render: (_: any, record: GlobalMetric) => {
          const pct = record.diffPercentages?.[i]
          const sev = record.severities?.[i] || 'low'
          if (pct === 'N/A') return <Tag>N/A</Tag>
          return (
            <Tag color={sev === 'high' ? 'red' : sev === 'medium' ? 'orange' : 'green'}>
              {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
            </Tag>
          )
        },
      })
    }

    return (
      <Table
        dataSource={metrics}
        rowKey="name"
        size="small"
        pagination={false}
        scroll={{ x: hasSecondTarget ? 850 : 550 }}
        columns={columns}
      />
    )
  }

  const renderSizeDistribution = () => {
    if (!result) return null
    const data: SizeDistributionItem[] = result.fileDistribution.sizeDistribution
    const hasSecondTarget = result.targetDbs.length > 1

    const columns: any[] = [
      { title: '区间', dataIndex: 'range', key: 'range', width: 80, fixed: 'left' },
      { 
        title: result.baselineDb.displayName || '基准数据库',
        dataIndex: 'baselineCount',
        key: 'baselineCount',
        width: 100,
        render: (v: number) => <span style={{ color: DB_COLORS.baseline, fontWeight: 'bold' }}>{v}</span>,
      },
    ]

    for (let i = 0; i < result.targetDbs.length; i++) {
      const color = i === 0 ? DB_COLORS.target1 : DB_COLORS.target2
      columns.push({
        title: result.targetDbs[i].displayName || `目标数据库${i + 1}`,
        dataIndex: 'targetCount',
        key: `targetCount${i}`,
        width: 100,
        render: (_: any, record: SizeDistributionItem) => (
          <span style={{ color, fontWeight: 'bold' }}>{record.targetCounts?.[i] || 0}</span>
        ),
      })
      columns.push({
        title: '差异',
        dataIndex: 'diffCount',
        key: `diffCount${i}`,
        width: 80,
        render: (_: any, record: SizeDistributionItem) => (
          <span style={{ color: getDiffColor(record.diffCounts?.[i] || 0) }}>
            {record.diffCounts?.[i] || 0}
          </span>
        ),
      })
    }

    return (
      <Table
        dataSource={data}
        rowKey="range"
        size="small"
        pagination={false}
        scroll={{ x: hasSecondTarget ? 600 : 400, y: 300 }}
        columns={columns}
      />
    )
  }

  const renderFragmentation = () => {
    if (!result) return null
    const frag = result.fileDistribution.fragmentation
    const hasSecondTarget = result.targetDbs.length > 1

    const data = [
      { key: 'score', label: '碎片化评分', baseline: frag.baselineScore, targets: frag.targetScores || [], diffs: frag.diffs || [] },
      { key: 'level', label: '碎片化等级', baseline: frag.baselineLevel, targets: frag.targetLevels || [], diffs: [] },
    ]

    const columns: any[] = [
      { title: '指标', dataIndex: 'label', key: 'label', width: 120, fixed: 'left' },
      { 
        title: result.baselineDb.displayName || '基准库',
        dataIndex: 'baseline',
        key: 'baseline',
        width: 120,
        render: (v: any, record: any) => {
          if (record.key === 'score') {
            return <span style={{ color: DB_COLORS.baseline, fontWeight: 'bold' }}>{(v as number).toFixed(4)}</span>
          }
          return <Tag color="blue">{v}</Tag>
        },
      },
    ]

    for (let i = 0; i < result.targetDbs.length; i++) {
      const color = i === 0 ? DB_COLORS.target1 : DB_COLORS.target2
      columns.push({
        title: result.targetDbs[i].displayName || `目标库${i + 1}`,
        dataIndex: 'target',
        key: `target${i}`,
        width: 120,
        render: (_: any, record: any) => {
          const val = record.targets[i]
          if (record.key === 'score') {
            return <span style={{ color, fontWeight: 'bold' }}>{(val as number)?.toFixed(4) || '0.0000'}</span>
          }
          return <Tag color="blue">{val || '无碎片'}</Tag>
        },
      })
      columns.push({
        title: '差异',
        dataIndex: 'diff',
        key: `diff${i}`,
        width: 100,
        render: (_: any, record: any) => {
          if (record.key === 'level') return '-'
          const diff = record.diffs[i] || 0
          return (
            <span style={{ color: getDiffColor(diff), fontSize: 12 }}>
              {diff >= 0 ? '+' : ''}{diff.toFixed(4)}
            </span>
          )
        },
      })
    }

    return (
      <Table
        dataSource={data}
        rowKey="key"
        size="small"
        pagination={false}
        columns={columns}
      />
    )
  }

  const renderOwnerSpace = () => {
    if (!result) return null
    const data: OwnerSpaceItem[] = result.applicationDimension.ownerSpaceComparison
    const hasSecondTarget = result.targetDbs.length > 1

    const columns: any[] = [
      { title: 'Owner', dataIndex: 'owner', key: 'owner', width: 150, fixed: 'left' },
      {
        title: result.baselineDb.displayName || '基准数据库',
        dataIndex: 'baselineSpace',
        key: 'baselineSpace',
        width: 120,
        render: (v: number) => <span style={{ color: DB_COLORS.baseline, fontWeight: 'bold' }}>{formatBytes(v)}</span>,
      },
    ]

    for (let i = 0; i < result.targetDbs.length; i++) {
      const color = i === 0 ? DB_COLORS.target1 : DB_COLORS.target2
      columns.push({
        title: result.targetDbs[i].displayName || `目标数据库${i + 1}`,
        dataIndex: 'targetSpace',
        key: `targetSpace${i}`,
        width: 120,
        render: (_: any, record: OwnerSpaceItem) => (
          <span style={{ color, fontWeight: 'bold' }}>{formatBytes(record.targetSpaces?.[i] || 0)}</span>
        ),
      })
      columns.push({
        title: '差异',
        dataIndex: 'diffValue',
        key: `diffValue${i}`,
        width: 100,
        render: (_: any, record: OwnerSpaceItem) => (
          <span style={{ color: getDiffColor(record.diffValues?.[i] || 0) }}>
            {formatBytes(record.diffValues?.[i] || 0)}
          </span>
        ),
      })
    }

    columns.push({
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (v: string) => {
        const colorMap: any = { matched: 'green', missing: 'red', new: 'blue' }
        const textMap: any = { matched: '匹配', missing: '缺失', new: '新增' }
        return <Tag color={colorMap[v]}>{textMap[v]}</Tag>
      },
    })

    return (
      <>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Statistic 
              title={`${result.baselineDb.displayName} 匹配数`} 
              value={result.applicationDimension.totalMatchedArr?.[0] || result.applicationDimension.totalMatched} 
            />
          </Col>
          {result.targetDbs.map((_, i) => (
            <Col span={8} key={i}>
              <Statistic 
                title={`${result.targetDbs[i].displayName} 匹配数`}
                value={result.applicationDimension.totalMatchedArr?.[i] || 0}
              />
            </Col>
          ))}
        </Row>
        <Table
          dataSource={data}
          rowKey="owner"
          size="small"
          pagination={false}
          scroll={{ x: hasSecondTarget ? 900 : 600, y: 300 }}
          columns={columns}
        />
      </>
    )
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
              <Tag color="orange">目标数据库</Tag>
              <span style={{ marginLeft: 8, color: '#999' }}>（最多2个，支持横向对比）</span>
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
          <Spin size="large" tip="正在对比数据库..." />
        </div>
      )}

      {!loading && !result && (
        <Empty description="请选择基准数据库和目标数据库进行files表横向对比" style={{ padding: 100 }} />
      )}

      {!loading && result && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={4}>
                <Statistic
                  title="总差异数"
                  value={result.summary.totalDiffs}
                  prefix={<SwapOutlined />}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="高严重度数"
                  value={result.summary.highSeverityCount}
                  valueStyle={{ color: result.summary.highSeverityCount ? '#ff4d4f' : '#52c41a' }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="基准数据库"
                  value={result.baselineDb.fileName}
                  valueStyle={{ fontSize: 14, color: DB_COLORS.baseline }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="目标数据库1"
                  value={result.targetDbs[0].fileName}
                  valueStyle={{ fontSize: 14, color: DB_COLORS.target1 }}
                />
              </Col>
              {result.targetDbs[1] && (
                <Col span={4}>
                  <Statistic
                    title="目标数据库2"
                    value={result.targetDbs[1].fileName}
                    valueStyle={{ fontSize: 14, color: DB_COLORS.target2 }}
                  />
                </Col>
              )}
              <Col span={4}>
                <Button
                  type="primary"
                  icon={<DownloadOutlined />}
                  onClick={handleExport}
                  block
                >
                  导出xlsx
                </Button>
              </Col>
            </Row>
          </Card>

          <Tabs
            defaultActiveKey="global"
            size="large"
            items={[
              {
                key: 'global',
                label: <span style={{ fontSize: 15, fontWeight: 'bold' }}>全局维度分析</span>,
                children: renderGlobalDimension(),
              },
              {
                key: 'distribution',
                label: <span style={{ fontSize: 15, fontWeight: 'bold' }}>文件分布对比</span>,
                children: (
                  <Tabs
                    defaultActiveKey="size"
                    items={[
                      {
                        key: 'size',
                        label: '大小容量分布',
                        children: renderSizeDistribution(),
                      },
                      {
                        key: 'fragmentation',
                        label: '碎片化程度',
                        children: renderFragmentation(),
                      },
                      {
                        key: 'typeCount',
                        label: '类型数量分布',
                        children: (
                          <Table
                            dataSource={result.fileDistribution.typeCountDistribution}
                            rowKey="type"
                            size="small"
                            pagination={false}
                            columns={[
                              { title: '类型', dataIndex: 'type', key: 'type' },
                              { title: '基准数量', dataIndex: 'baselineCount', key: 'baselineCount', render: (v: number) => <span style={{ color: DB_COLORS.baseline }}>{v}</span> },
                              { title: '目标1数量', dataIndex: 'targetCount', key: 'targetCount', render: (v: number) => <span style={{ color: DB_COLORS.target1 }}>{v}</span> },
                              { title: '数量差异', dataIndex: 'diffCount', key: 'diffCount', render: (v: number) => <span style={{ color: getDiffColor(v) }}>{v}</span> },
                            ]}
                          />
                        ),
                      },
                      {
                        key: 'typeSpace',
                        label: '类型空间分布',
                        children: (
                          <Table
                            dataSource={result.fileDistribution.typeSpaceDistribution}
                            rowKey="type"
                            size="small"
                            pagination={false}
                            columns={[
                              { title: '类型', dataIndex: 'type', key: 'type' },
                              { title: '基准空间', dataIndex: 'baselineSpace', key: 'baselineSpace', render: (v: number) => <span style={{ color: DB_COLORS.baseline }}>{formatBytes(v || 0)}</span> },
                              { title: '目标1空间', dataIndex: 'targetSpace', key: 'targetSpace', render: (v: number) => <span style={{ color: DB_COLORS.target1 }}>{formatBytes(v || 0)}</span> },
                              { title: '空间差异', dataIndex: 'diffSpace', key: 'diffSpace', render: (v: number) => <span style={{ color: getDiffColor(v || 0) }}>{formatBytes(v || 0)}</span> },
                            ]}
                          />
                        ),
                      },
                    ]}
                  />
                ),
              },
              {
                key: 'application',
                label: <span style={{ fontSize: 15, fontWeight: 'bold' }}>应用维度对比</span>,
                children: renderOwnerSpace(),
              },
            ]}
          />
        </>
      )}
    </div>
  )
}

export default DataComparisonTab
