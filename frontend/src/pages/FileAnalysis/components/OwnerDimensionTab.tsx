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

  const pieChartRef = useRef<HTMLDivElement>(null)
  const barChartRef = useRef<HTMLDivElement>(null)
  const pieChart = useRef<echarts.ECharts | null>(null)
  const barChart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      if (!recordId) return
      setLoading(true)
      try {
        const result = await fileAnalysisService.analyzeByOwner(recordId)
        setData(result)
      } catch (error) {
        message.error('获取Owner分析数据失败')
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

  useEffect(() => {
    if (!data || !pieChartRef.current || !barChartRef.current) return

    if (data.ownerCountDistribution.length > 0) {
      pieChart.current = echarts.init(pieChartRef.current)
      const total = data.ownerCountDistribution.reduce((sum, item) => sum + item.count, 0)

      pieChart.current.setOption({
        title: {
          text: 'Owner文件数量分布',
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const percentage = ((params.value / total) * 100).toFixed(2)
            return `${params.name}<br/>文件数: ${params.value} (${percentage}%)`
          },
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
          type: 'scroll',
        },
        series: [
          {
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            data: data.ownerCountDistribution.slice(0, 10).map((item, index) => ({
              value: item.count,
              name: item.owner,
              itemStyle: {
                color: [
                  '#1890ff',
                  '#52c41a',
                  '#faad14',
                  '#f5222d',
                  '#722ed1',
                  '#13c2c2',
                  '#eb2f96',
                  '#fa8c16',
                  '#a0d911',
                  '#2f54eb',
                ][index % 10],
              },
            })),
            label: { show: false },
            emphasis: {
              label: { show: true, fontSize: 14, fontWeight: 'bold' },
            },
          },
        ],
      })
    }

    if (data.ownerCapacityDistribution.length > 0) {
      barChart.current = echarts.init(barChartRef.current)

      barChart.current.setOption({
        title: {
          text: 'Owner磁盘占用分布',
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
              return `${item.name}<br/>磁盘占用: ${formatSize(dataItem.diskUsage)}<br/>文件数: ${dataItem.count}<br/>占比: ${dataItem.percentage}%`
            }
            return `${item.name}: ${formatSize(item.value)}`
          },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '15%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: data.ownerCapacityDistribution.slice(0, 10).map(item => item.owner),
          axisLabel: {
            rotate: 45,
            interval: 0,
            fontSize: 10,
          },
        },
        yAxis: {
          type: 'value',
          name: '磁盘占用',
          axisLabel: {
            formatter: (value: number) => {
              if (value >= 1024 * 1024 * 1024) {
                return `${(value / (1024 * 1024 * 1024)).toFixed(0)}G`
              }
              if (value >= 1024 * 1024) {
                return `${(value / (1024 * 1024)).toFixed(0)}M`
              }
              if (value >= 1024) {
                return `${(value / 1024).toFixed(0)}K`
              }
              return value
            },
          },
        },
        series: [
          {
            name: '磁盘占用',
            type: 'bar',
            data: data.ownerCapacityDistribution.slice(0, 10).map((item, index) => ({
              value: item.diskUsage,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'][index % 5] },
                  { offset: 1, color: ['#69c0ff', '#95de64', '#ffd666', '#ff7875', '#b37feb'][index % 5] },
                ]),
              },
            })),
            label: {
              show: true,
              position: 'top',
              formatter: (params: any) => {
                const dataItem = data.ownerCapacityDistribution.find(d => d.owner === params.name)
                return dataItem ? `${dataItem.percentage}%` : ''
              },
              fontSize: 10,
              color: '#666',
            },
          },
        ],
      })
    }

    const handleResize = () => {
      pieChart.current?.resize()
      barChart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      pieChart.current?.dispose()
      barChart.current?.dispose()
    }
  }, [data])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" tip="正在分析Owner数据..." />
      </div>
    )
  }

  if (!data || data.ownerCountDistribution.length === 0) {
    return <Empty description="暂无Owner数据" style={{ padding: 100 }} />
  }

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={32}>
          <Col span={8}>
            <Statistic title="Owner数量" value={data.totalOwners} suffix="个" />
          </Col>
          <Col span={8}>
            <Statistic title="文件总数" value={data.totalFiles.toLocaleString()} suffix="个" />
          </Col>
          <Col span={8}>
            <Statistic title="磁盘占用总量" value={formatSize(data.totalDiskUsage)} />
          </Col>
        </Row>
      </Card>

      <ChartCard
        title="Owner维度分析"
        chartRefs={[pieChart, barChart]}
        filename="Owner维度分析"
      >
        <Row gutter={16}>
          <Col span={10}>
            <div ref={pieChartRef} style={{ height: 350 }} />
          </Col>
          <Col span={14}>
            <div ref={barChartRef} style={{ height: 350 }} />
          </Col>
        </Row>
      </ChartCard>
    </div>
  )
}

export default OwnerDimensionTab
