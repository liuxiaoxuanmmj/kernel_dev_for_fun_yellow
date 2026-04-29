import React, { useState, useEffect } from 'react'
import { Card, Select, Button, Spin, Empty, Row, Col, Statistic, Table, message } from 'antd'
import { DatabaseOutlined, PlayCircleOutlined } from '@ant-design/icons'
import * as echarts from 'echarts'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
  type AnalysisResult,
} from '../../../services/file-analysis.service'

const DataAnalysisTab: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [records, setRecords] = useState<FileAnalysisRecord[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  useEffect(() => {
    if (analysisResult) {
      renderCharts()
    }
  }, [analysisResult])

  const fetchRecords = async () => {
    try {
      const response = await fileAnalysisService.getList({ pageSize: 100 })
      setRecords(response.records)
    } catch (error) {
      message.error('获取数据库列表失败')
    }
  }

  const handleAnalyze = async () => {
    if (!selectedId) {
      message.warning('请选择要分析的数据库')
      return
    }

    setLoading(true)
    try {
      const result = await fileAnalysisService.analyzeDatabase(selectedId)
      setAnalysisResult(result)
    } catch (error) {
      message.error('分析失败，请确保数据库包含 files 表')
    } finally {
      setLoading(false)
    }
  }

  const renderCharts = () => {
    if (!analysisResult) return

    renderPieChart('fileTypeChart', '文件类型分布', analysisResult.fileTypeDistribution)
    renderBarChart('extensionChart', '文件扩展名分布 (Top 15)', analysisResult.extensionDistribution)
    renderPieChart('categoryChart', '文件分类分布', analysisResult.categoryDistribution)
    renderBarChart('sizeChart', '文件大小分布', analysisResult.sizeDistribution)
    renderBarChart('depthChart', '目录深度分布', analysisResult.depthDistribution)
    renderDiskChart('diskChart', '磁盘使用分析', analysisResult.diskAnalysis)
    renderPieChart('fragmentationChart', '碎片化分布', analysisResult.fragmentationDistribution)
  }

  const renderPieChart = (id: string, title: string, data: { name: string; count: number }[]) => {
    const container = document.getElementById(id)
    if (!container) return

    const chart = echarts.init(container)
    chart.setOption({
      title: { text: title, left: 'center', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { orient: 'vertical', left: 'left', top: 'middle' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['60%', '50%'],
        data: data.map((item, index) => ({
          value: item.count,
          name: item.name,
          itemStyle: {
            color: ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'][index % 8],
          },
        })),
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      }],
    })
  }

  const renderBarChart = (id: string, title: string, data: { name: string; count: number }[]) => {
    const container = document.getElementById(id)
    if (!container) return

    const chart = echarts.init(container)
    chart.setOption({
      title: { text: title, left: 'center', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.name),
        axisLabel: { rotate: 45, interval: 0, fontSize: 10 },
      },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar',
        data: data.map((item) => item.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#1890ff' },
            { offset: 1, color: '#69c0ff' },
          ]),
        },
      }],
    })
  }

  const renderDiskChart = (id: string, title: string, data: { actualSize: number; diskUsage: number; wastedSpace: number }) => {
    const container = document.getElementById(id)
    if (!container) return

    const chart = echarts.init(container)
    chart.setOption({
      title: { text: title, left: 'center', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: ['实际大小', '磁盘占用', '浪费空间'] },
      yAxis: { type: 'value', name: '字节' },
      series: [{
        type: 'bar',
        data: [
          { value: data.actualSize, itemStyle: { color: '#52c41a' } },
          { value: data.diskUsage, itemStyle: { color: '#1890ff' } },
          { value: data.wastedSpace, itemStyle: { color: '#f5222d' } },
        ],
      }],
    })
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const formatFileSize = (bytes: string | number) => {
    const size = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes
    return formatSize(size)
  }

  const buildSelectLabel = (record: FileAnalysisRecord) => {
    const uploader = record.uploader?.displayName || record.uploader?.username || record.uploader?.email || '未知'
    const size = formatFileSize(record.fileSize)
    return `${record.fileName} - ${uploader} - ${size}`
  }

  const largeFileColumns = [
    { title: '排名', key: 'rank', width: 60, render: (_: any, __: any, index: number) => index + 1 },
    { title: '文件名', dataIndex: 'filename', key: 'filename', ellipsis: true },
    { title: '大小', dataIndex: 'fileSize', key: 'fileSize', width: 120, render: (size: number) => formatSize(size) },
    { title: '路径', dataIndex: 'filePath', key: 'filePath', ellipsis: true },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <DatabaseOutlined style={{ fontSize: 20 }} />
          <Select
            placeholder="选择要分析的数据库"
            style={{ width: 400 }}
            value={selectedId}
            onChange={setSelectedId}
            showSearch
            optionFilterProp="label"
            options={records.map((r) => ({
              label: buildSelectLabel(r),
              value: r.id,
            }))}
          />
          <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleAnalyze} loading={loading}>
            开始分析
          </Button>
        </div>
      </Card>

      {loading && (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" tip="正在分析数据库..." />
        </div>
      )}

      {!loading && !analysisResult && (
        <Empty description="请选择数据库并点击开始分析" style={{ padding: 100 }} />
      )}

      {!loading && analysisResult && (
        <>
          <Card title="概览统计" style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={4}>
                <Statistic title="总文件数" value={analysisResult.overview.totalFiles.toLocaleString()} />
              </Col>
              <Col span={4}>
                <Statistic title="总大小" value={formatSize(analysisResult.overview.totalSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="磁盘占用" value={formatSize(analysisResult.overview.totalDiskUsage)} />
              </Col>
              <Col span={4}>
                <Statistic title="平均大小" value={formatSize(analysisResult.overview.avgFileSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="最大文件" value={formatSize(analysisResult.overview.maxFileSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="碎片化率" value={`${analysisResult.overview.fragmentationRate}%`} />
              </Col>
            </Row>
          </Card>

          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={12}>
              <Card>
                <div id="fileTypeChart" style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <div id="extensionChart" style={{ height: 300 }} />
              </Card>
            </Col>
          </Row>

          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={12}>
              <Card>
                <div id="categoryChart" style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <div id="sizeChart" style={{ height: 300 }} />
              </Card>
            </Col>
          </Row>

          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={12}>
              <Card>
                <div id="depthChart" style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <div id="diskChart" style={{ height: 300 }} />
              </Card>
            </Col>
          </Row>

          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={12}>
              <Card>
                <div id="fragmentationChart" style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card title="大文件排行 (Top 10)">
                <Table
                  columns={largeFileColumns}
                  dataSource={analysisResult.largeFiles}
                  rowKey="filePath"
                  size="small"
                  pagination={false}
                />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  )
}

export default DataAnalysisTab
