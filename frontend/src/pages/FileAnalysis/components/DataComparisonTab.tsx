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
  Collapse,
  Table,
  Tag,
  Tabs,
  Progress,
  Divider,
} from 'antd'
import {
  SwapOutlined,
  DownloadOutlined,
  DatabaseOutlined,
} from '@ant-design/icons'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
} from '../../../services/file-analysis.service'
import {
  filesComparisonService,
  formatBytes,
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

    return (
      <Row gutter={[16, 16]}>
        {metrics.map((m, idx) => (
          <Col span={4} key={idx}>
            <Card size="small" title={m.name}>
              <Statistic title="基准值" value={m.name.includes('空间') || m.name.includes('大小') ? formatBytes(m.baselineValue) : m.baselineValue} />
              <Statistic title="目标值" value={m.name.includes('空间') || m.name.includes('大小') ? formatBytes(m.targetValue) : m.targetValue} />
              <Statistic 
                title="差异" 
                value={m.name.includes('空间') || m.name.includes('大小') ? formatBytes(m.diffValue) : m.diffValue}
                valueStyle={{ color: getDiffColor(m.diffValue), fontSize: 16 }}
              />
              <Statistic 
                title="差异百分比" 
                value={m.diffPercentage === 'N/A' ? 'N/A' : `${m.diffPercentage.toFixed(2)}%`}
                valueStyle={{ color: getSeverityColor(m.severity), fontSize: 16 }}
              />
            </Card>
          </Col>
        ))}
      </Row>
    )
  }

  const renderSizeDistribution = () => {
    if (!result) return null
    const data: SizeDistributionItem[] = result.fileDistribution.sizeDistribution

    return (
      <Table
        dataSource={data}
        rowKey="range"
        size="small"
        pagination={false}
        scroll={{ y: 300 }}
        columns={[
          { title: '区间', dataIndex: 'range', key: 'range', width: 80 },
          { title: '基准数量', dataIndex: 'baselineCount', key: 'baselineCount', width: 100 },
          { title: '目标数量', dataIndex: 'targetCount', key: 'targetCount', width: 100 },
          {
            title: '数量差异',
            dataIndex: 'diffCount',
            key: 'diffCount',
            width: 100,
            render: (v: number) => <span style={{ color: getDiffColor(v) }}>{v}</span>,
          },
          {
            title: '百分比差异',
            dataIndex: 'diffPercentage',
            key: 'diffPercentage',
            render: (v: number | 'N/A') => v === 'N/A' ? 'N/A' : `${v.toFixed(2)}%`,
          },
        ]}
      />
    )
  }

  const renderFragmentation = () => {
    if (!result) return null
    const frag = result.fileDistribution.fragmentation

    return (
      <Card size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Statistic title="基准碎片化评分" value={frag.baselineScore.toFixed(4)} />
            <Tag color="blue">{frag.baselineLevel}</Tag>
          </Col>
          <Col span={8}>
            <Statistic title="目标碎片化评分" value={frag.targetScore.toFixed(4)} />
            <Tag color="blue">{frag.targetLevel}</Tag>
          </Col>
          <Col span={8}>
            <Statistic 
              title="差异" 
              value={frag.diff.toFixed(4)}
              valueStyle={{ color: getDiffColor(frag.diff) }}
            />
          </Col>
        </Row>
      </Card>
    )
  }

  const renderOwnerSpace = () => {
    if (!result) return null
    const data: OwnerSpaceItem[] = result.applicationDimension.ownerSpaceComparison

    return (
      <>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Statistic title="匹配owner数" value={result.applicationDimension.totalMatched} />
          </Col>
          <Col span={8}>
            <Statistic title="缺失owner数" value={result.applicationDimension.totalMissing} valueStyle={{ color: '#ff4d4f' }} />
          </Col>
          <Col span={8}>
            <Statistic title="新增owner数" value={result.applicationDimension.totalNew} valueStyle={{ color: '#52c41a' }} />
          </Col>
        </Row>
        <Table
          dataSource={data}
          rowKey="owner"
          size="small"
          pagination={false}
          scroll={{ y: 300 }}
          columns={[
            { title: 'Owner', dataIndex: 'owner', key: 'owner', width: 150 },
            {
              title: '基准空间',
              dataIndex: 'baselineSpace',
              key: 'baselineSpace',
              width: 120,
              render: (v: number) => formatBytes(v),
            },
            {
              title: '目标空间',
              dataIndex: 'targetSpace',
              key: 'targetSpace',
              width: 120,
              render: (v: number) => formatBytes(v),
            },
            {
              title: '差异值',
              dataIndex: 'diffValue',
              key: 'diffValue',
              width: 120,
              render: (v: number) => <span style={{ color: getDiffColor(v) }}>{formatBytes(v)}</span>,
            },
            {
              title: '状态',
              dataIndex: 'status',
              key: 'status',
              render: (v: string) => {
                const colorMap: any = { matched: 'green', missing: 'red', new: 'blue' }
                const textMap: any = { matched: '匹配', missing: '缺失', new: '新增' }
                return <Tag color={colorMap[v]}>{textMap[v]}</Tag>
              },
            },
          ]}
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
          <Spin size="large" tip="正在对比数据库..." />
        </div>
      )}

      {!loading && !result && (
        <Empty description="请选择基准数据库和目标数据库进行files表对比" style={{ padding: 100 }} />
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
                  valueStyle={{ fontSize: 14 }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="目标数据库"
                  value={result.targetDbs[0].fileName}
                  valueStyle={{ fontSize: 14 }}
                />
              </Col>
              <Col span={4}>
                <Statistic
                  title="对比时间"
                  value={new Date(result.createdAt).toLocaleString()}
                  valueStyle={{ fontSize: 12 }}
                />
              </Col>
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

          <Collapse
            defaultActiveKey={['global', 'distribution', 'application']}
            items={[
              {
                key: 'global',
                label: <span style={{ fontSize: 16, fontWeight: 'bold' }}>全局维度分析</span>,
                children: renderGlobalDimension(),
              },
              {
                key: 'distribution',
                label: <span style={{ fontSize: 16, fontWeight: 'bold' }}>文件分布对比</span>,
                children: (
                  <Tabs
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
                              { title: '基准数量', dataIndex: 'baselineCount', key: 'baselineCount' },
                              { title: '目标数量', dataIndex: 'targetCount', key: 'targetCount' },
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
                              { title: '基准空间', dataIndex: 'baselineSpace', key: 'baselineSpace', render: (v: number) => formatBytes(v || 0) },
                              { title: '目标空间', dataIndex: 'targetSpace', key: 'targetSpace', render: (v: number) => formatBytes(v || 0) },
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
                label: <span style={{ fontSize: 16, fontWeight: 'bold' }}>应用维度对比</span>,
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
