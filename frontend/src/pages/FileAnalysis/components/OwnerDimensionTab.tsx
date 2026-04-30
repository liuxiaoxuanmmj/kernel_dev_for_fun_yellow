import React, { useEffect, useRef, useState } from 'react'
import { Row, Col, Card, Statistic, Spin, Empty, message } from 'antd'
import * as echarts from 'echarts'
import ChartCard from './ChartCard'
import { fileAnalysisService, type OwnerAnalysisResult } from '../../../services/file-analysis.service'

interface OwnerDimensionTabProps {
  recordId: string
}

const OwnerDimensionTab: React.FC<OwnerDimensionTabProps> = ({ recordId }) => {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<OwnerAnalysisResult | null>(null)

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
        grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
        dataZoom: sortedByCount.length > 20 ? [
          {
            type: 'slider',
            show: true,
            xAxisIndex: [0],
            start: 0,
            end: Math.min(100, (20 / sortedByCount.length) * 100),
            bottom: 5,
          },
        ] : [],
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
        grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
        dataZoom: sortedByCapacity.length > 20 ? [
          {
            type: 'slider',
            show: true,
            xAxisIndex: [0],
            start: 0,
            end: Math.min(100, (20 / sortedByCapacity.length) * 100),
            bottom: 5,
          },
        ] : [],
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
      </Row>
    </div>
  )
}

export default OwnerDimensionTab
