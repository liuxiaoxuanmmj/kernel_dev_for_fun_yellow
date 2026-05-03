import React, { useEffect, useRef, useState } from 'react'
import { Row, Col, Card, Statistic, Spin, Empty, message, Select, Table, Typography, Tag, Button } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import * as echarts from 'echarts'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import ChartCard from './ChartCard'
import { fileAnalysisService, type OwnerAnalysisResult, type OwnerFile } from '../../../services/file-analysis.service'

const { Text } = Typography

interface ApplicationDimensionTabProps {
  recordId: string
}

const ApplicationDimensionTab: React.FC<ApplicationDimensionTabProps> = ({ recordId }) => {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<OwnerAnalysisResult | null>(null)
  const [selectedOwner, setSelectedOwner] = useState<string | null>(null)
  const [ownerFilesLoading, setOwnerFilesLoading] = useState(false)
  const [ownerFiles, setOwnerFiles] = useState<OwnerFile[]>([])
  const [ownerFilesTotal, setOwnerFilesTotal] = useState(0)
  const [ownerFilesPage, setOwnerFilesPage] = useState(1)
  const [ownerFilesPageSize, setOwnerFilesPageSize] = useState(10)
  const [ownerTotalDiskUsage, setOwnerTotalDiskUsage] = useState(0)

  const countPieChartRef = useRef<HTMLDivElement>(null)
  const countBarChartRef = useRef<HTMLDivElement>(null)
  const capacityPieChartRef = useRef<HTMLDivElement>(null)
  const capacityBarChartRef = useRef<HTMLDivElement>(null)
  const countPieChart = useRef<echarts.ECharts | null>(null)
  const countBarChart = useRef<echarts.ECharts | null>(null)
  const capacityPieChart = useRef<echarts.ECharts | null>(null)
  const capacityBarChart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      if (!recordId) return
      setLoading(true)
      try {
        const result = await fileAnalysisService.analyzeByOwner(recordId)
        setData(result)
      } catch (error) {
        message.error('获取应用维度分析数据失败')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [recordId])

  const fetchOwnerFiles = async (owner: string, page: number = 1, pageSize: number = 10) => {
    if (!recordId || !owner) return
    setOwnerFilesLoading(true)
    try {
      const result = await fileAnalysisService.getOwnerFiles(recordId, owner, page, pageSize)
      setOwnerFiles(result.files)
      setOwnerFilesTotal(result.total)
      setOwnerTotalDiskUsage(result.totalDiskUsage)
      setOwnerFilesPage(page)
      setOwnerFilesPageSize(pageSize)
    } catch (error) {
      message.error('获取文件列表失败')
    } finally {
      setOwnerFilesLoading(false)
    }
  }

  useEffect(() => {
    if (selectedOwner) {
      fetchOwnerFiles(selectedOwner, 1, ownerFilesPageSize)
    }
  }, [selectedOwner])

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const colors = [
    '#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1',
    '#13c2c2', '#eb2f96', '#fa8c16', '#a0d911', '#2f54eb',
    '#fa541c', '#7cb305', '#13c2c2', '#faad14', '#52c41a',
  ]

  useEffect(() => {
    if (!data) return

    const total = data.ownerCountDistribution.reduce((sum, item) => sum + item.count, 0)
    const totalCapacity = data.ownerCapacityDistribution.reduce((sum, item) => sum + item.diskUsage, 0)

    if (countPieChartRef.current && data.ownerCountDistribution.length > 0) {
      countPieChart.current = echarts.init(countPieChartRef.current)
      countPieChart.current.setOption({
        title: {
          text: '文件数量占比',
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const percentage = ((params.value / total) * 100).toFixed(2)
            return `${params.name}<br/>文件数: ${params.value.toLocaleString()} (${percentage}%)`
          },
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
          type: 'scroll',
          formatter: (name: string) => {
            const item = data.ownerCountDistribution.find(d => d.owner === name)
            if (item) {
              const percentage = ((item.count / total) * 100).toFixed(2)
              return `${name}: ${item.count.toLocaleString()} (${percentage}%)`
            }
            return name
          },
        },
        series: [
          {
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            data: data.ownerCountDistribution.map((item, index) => ({
              value: item.count,
              name: item.owner,
              itemStyle: { color: colors[index % colors.length] },
            })),
            label: { show: false },
            emphasis: {
              label: { show: true, fontSize: 14, fontWeight: 'bold' },
            },
          },
        ],
      })
    }

    if (countBarChartRef.current && data.ownerCountDistribution.length > 0) {
      countBarChart.current = echarts.init(countBarChartRef.current)
      const sortedByCount = [...data.ownerCountDistribution].sort((a, b) => b.count - a.count)
      countBarChart.current.setOption({
        title: {
          text: '文件数量分布',
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const item = params[0]
            const dataItem = data.ownerCountDistribution.find(d => d.owner === item.name)
            if (dataItem) {
              const percentage = ((dataItem.count / total) * 100).toFixed(2)
              return `${item.name}<br/>文件数: ${dataItem.count.toLocaleString()}<br/>占比: ${percentage}%`
            }
            return `${item.name}: ${item.value}`
          },
        },
        grid: { left: '3%', right: '4%', bottom: sortedByCount.length > 15 ? '20%' : '10%', containLabel: true },
        dataZoom: sortedByCount.length > 15
          ? [
              {
                type: 'slider',
                show: true,
                xAxisIndex: [0],
                start: 0,
                end: 20,
                bottom: 5,
              },
            ]
          : undefined,
        xAxis: {
          type: 'category',
          data: sortedByCount.map(item => item.owner),
          axisLabel: { rotate: 45, interval: 0, fontSize: 10 },
        },
        yAxis: { type: 'value', name: '文件数' },
        series: [
          {
            name: '文件数',
            type: 'bar',
            data: sortedByCount.map((item, index) => ({
              value: item.count,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: colors[index % colors.length] },
                  { offset: 1, color: colors[(index + 5) % colors.length] },
                ]),
              },
            })),
          },
        ],
      })
    }

    if (capacityPieChartRef.current && data.ownerCapacityDistribution.length > 0) {
      capacityPieChart.current = echarts.init(capacityPieChartRef.current)
      capacityPieChart.current.setOption({
        title: {
          text: '磁盘占用占比',
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const percentage = ((params.value / totalCapacity) * 100).toFixed(2)
            return `${params.name}<br/>磁盘占用: ${formatSize(params.value)} (${percentage}%)`
          },
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
          type: 'scroll',
          formatter: (name: string) => {
            const item = data.ownerCapacityDistribution.find(d => d.owner === name)
            if (item) {
              const percentage = ((item.diskUsage / totalCapacity) * 100).toFixed(2)
              return `${name}: ${formatSize(item.diskUsage)} (${percentage}%)`
            }
            return name
          },
        },
        series: [
          {
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            data: data.ownerCapacityDistribution.map((item, index) => ({
              value: item.diskUsage,
              name: item.owner,
              itemStyle: { color: colors[index % colors.length] },
            })),
            label: { show: false },
            emphasis: {
              label: { show: true, fontSize: 14, fontWeight: 'bold' },
            },
          },
        ],
      })
    }

    if (capacityBarChartRef.current && data.ownerCapacityDistribution.length > 0) {
      capacityBarChart.current = echarts.init(capacityBarChartRef.current)
      const sortedByCapacity = [...data.ownerCapacityDistribution].sort((a, b) => b.diskUsage - a.diskUsage)
      capacityBarChart.current.setOption({
        title: {
          text: '磁盘占用分布',
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const item = params[0]
            const dataItem = data.ownerCapacityDistribution.find(d => d.owner === item.name)
            if (dataItem) {
              return `${item.name}<br/>磁盘占用: ${formatSize(dataItem.diskUsage)}<br/>文件数: ${dataItem.count.toLocaleString()}<br/>占比: ${dataItem.percentage}%`
            }
            return `${item.name}: ${formatSize(item.value)}`
          },
        },
        grid: { left: '3%', right: '4%', bottom: sortedByCapacity.length > 15 ? '20%' : '10%', containLabel: true },
        dataZoom: sortedByCapacity.length > 15
          ? [
              {
                type: 'slider',
                show: true,
                xAxisIndex: [0],
                start: 0,
                end: 20,
                bottom: 5,
              },
            ]
          : undefined,
        xAxis: {
          type: 'category',
          data: sortedByCapacity.map(item => item.owner),
          axisLabel: { rotate: 45, interval: 0, fontSize: 10 },
        },
        yAxis: {
          type: 'value',
          name: '磁盘占用',
          axisLabel: {
            formatter: (value: number) => {
              if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(0)}G`
              if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(0)}M`
              if (value >= 1024) return `${(value / 1024).toFixed(0)}K`
              return value
            },
          },
        },
        series: [
          {
            name: '磁盘占用',
            type: 'bar',
            data: sortedByCapacity.map((item, index) => ({
              value: item.diskUsage,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: colors[index % colors.length] },
                  { offset: 1, color: colors[(index + 5) % colors.length] },
                ]),
              },
            })),
          },
        ],
      })
    }

    const handleResize = () => {
      countPieChart.current?.resize()
      countBarChart.current?.resize()
      capacityPieChart.current?.resize()
      capacityBarChart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      countPieChart.current?.dispose()
      countBarChart.current?.dispose()
      capacityPieChart.current?.dispose()
      capacityBarChart.current?.dispose()
    }
  }, [data])

  const handleExport = () => {
    if (!ownerFiles.length) {
      message.warning('暂无数据可导出')
      return
    }
    const exportData = ownerFiles.map((file, index) => ({
      序号: index + 1,
      文件路径: file.filePath,
      应用名: file.owner,
      文件类型: file.fileCategoryEnum || '-',
      文件大小: formatSize(file.fileSize),
      磁盘占用: formatSize(file.diskUsage),
      UID: file.uid,
      GID: file.gid,
      修改时间: file.mtime ? new Date((typeof file.mtime === 'string' ? parseInt(file.mtime, 10) : file.mtime) * 1000).toLocaleDateString() : '-',
    }))
    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '文件列表')
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(blob, `${selectedOwner}_文件列表_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  const fileColumns: ColumnsType<OwnerFile> = [
    {
      title: '文件路径',
      dataIndex: 'filePath',
      key: 'filePath',
      width: '25%',
      ellipsis: true,
      render: (text: string) => <Text ellipsis title={text}>{text}</Text>,
    },
    {
      title: '应用名',
      dataIndex: 'owner',
      key: 'owner',
      width: '12%',
      ellipsis: true,
      render: (text: string) => <Text ellipsis title={text}>{text}</Text>,
    },
    {
      title: '文件类型',
      dataIndex: 'fileCategoryEnum',
      key: 'fileCategoryEnum',
      width: '10%',
      render: (type: string) => <Tag color="blue" style={{ margin: 0 }}>{type || '-'}</Tag>,
    },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: '10%',
      align: 'right',
      render: (size: number) => formatSize(size),
    },
    {
      title: '磁盘占用',
      dataIndex: 'diskUsage',
      key: 'diskUsage',
      width: '10%',
      align: 'right',
      render: (size: number) => formatSize(size),
    },
    {
      title: 'UID',
      dataIndex: 'uid',
      key: 'uid',
      width: '8%',
      align: 'center',
    },
    {
      title: 'GID',
      dataIndex: 'gid',
      key: 'gid',
      width: '8%',
      align: 'center',
    },
    {
      title: '修改时间',
      dataIndex: 'mtime',
      key: 'mtime',
      width: '10%',
      render: (time: string | number) => {
        if (!time) return '-'
        const timestamp = typeof time === 'string' ? parseInt(time, 10) : time
        return new Date(timestamp * 1000).toLocaleDateString()
      },
    },
  ]

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" tip="正在分析应用维度数据..." />
      </div>
    )
  }

  if (!data || data.ownerCountDistribution.length === 0) {
    return <Empty description="暂无应用维度数据" style={{ padding: 100 }} />
  }

  const ownerOptions = data.ownerCountDistribution
    .sort((a, b) => b.count - a.count)
    .map(item => ({
      label: `${item.owner} (${item.count.toLocaleString()} 个文件, ${formatSize(item.diskUsage)})`,
      value: item.owner,
    }))

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={32}>
          <Col span={8}>
            <Statistic title="应用数量" value={data.totalOwners} suffix="个" />
          </Col>
          <Col span={8}>
            <Statistic title="文件总数" value={data.totalFiles.toLocaleString()} suffix="个" />
          </Col>
          <Col span={8}>
            <Statistic title="磁盘占用总量" value={formatSize(data.totalDiskUsage)} />
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <ChartCard
            title="文件数量维度"
            chartRefs={[countPieChart, countBarChart]}
            filename="文件数量维度分析"
          >
            <Row gutter={16}>
              <Col span={10}>
                <div ref={countPieChartRef} style={{ height: 400 }} />
              </Col>
              <Col span={14}>
                <div ref={countBarChartRef} style={{ height: 400 }} />
              </Col>
            </Row>
          </ChartCard>
        </Col>

        <Col span={24}>
          <ChartCard
            title="磁盘占用维度"
            chartRefs={[capacityPieChart, capacityBarChart]}
            filename="磁盘占用维度分析"
          >
            <Row gutter={16}>
              <Col span={10}>
                <div ref={capacityPieChartRef} style={{ height: 400 }} />
              </Col>
              <Col span={14}>
                <div ref={capacityBarChartRef} style={{ height: 400 }} />
              </Col>
            </Row>
          </ChartCard>
        </Col>

        <Col span={24}>
          <Card 
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <span>用户文件列表</span>
                <Select
                  placeholder="选择用户查看文件列表"
                  style={{ minWidth: 300 }}
                  value={selectedOwner}
                  onChange={setSelectedOwner}
                  showSearch
                  optionFilterProp="label"
                  options={ownerOptions}
                  allowClear
                />
                {selectedOwner && ownerFiles.length > 0 && (
                  <Button type="primary" onClick={handleExport}>
                    导出Excel
                  </Button>
                )}
              </div>
            }
          >
            {selectedOwner ? (
              <>
                <div style={{ marginBottom: 16 }}>
                  <Row gutter={16}>
                    <Col>
                      <Text strong>用户:</Text> {selectedOwner}
                    </Col>
                    <Col>
                      <Text strong>文件数:</Text> {ownerFilesTotal.toLocaleString()} 个
                    </Col>
                    <Col>
                      <Text strong>磁盘占用:</Text> {formatSize(ownerTotalDiskUsage)}
                    </Col>
                  </Row>
                </div>
                <Table
                  columns={fileColumns}
                  dataSource={ownerFiles}
                  rowKey={(record, index) => `${record.filePath}-${index}`}
                  loading={ownerFilesLoading}
                  size="small"
                  scroll={{ x: '100%' }}
                  tableLayout="fixed"
                  pagination={{
                    current: ownerFilesPage,
                    pageSize: ownerFilesPageSize,
                    total: ownerFilesTotal,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total.toLocaleString()} 条`,
                    onChange: (page, pageSize) => fetchOwnerFiles(selectedOwner, page, pageSize),
                  }}
                />
              </>
            ) : (
              <Empty description="请选择用户查看文件列表" style={{ padding: 40 }} />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default ApplicationDimensionTab
