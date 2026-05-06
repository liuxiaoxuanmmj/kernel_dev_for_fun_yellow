import React from 'react'
import { Row, Col } from 'antd'
import * as echarts from 'echarts'
import { useEffect, useRef } from 'react'
import LargeFileTable from './LargeFileTable'
import ChartCard from './ChartCard'

interface SizeRangeDistribution {
  name: string
  count: number
  size: number
}

interface LargeFileWithOwner {
  filename: string
  fileSize: number
  filePath: string
  uid?: number
  gid?: number
}

interface SpaceDimensionData {
  sizeRangeCount: SizeRangeDistribution[]
  sizeRangeCapacity: SizeRangeDistribution[]
  categoryCapacity: SizeRangeDistribution[]
  extensionCapacity: SizeRangeDistribution[]
  largeFilesTop20: LargeFileWithOwner[]
}

interface SpaceDimensionTabProps {
  data: SpaceDimensionData
}

const COLORS = [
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
  '#7cb305',
  '#c41d7f',
]

const SpaceDimensionTab: React.FC<SpaceDimensionTabProps> = ({ data }) => {
  const pieChartRef = useRef<HTMLDivElement>(null)
  const capacityChartRef = useRef<HTMLDivElement>(null)
  const categoryPieChartRef = useRef<HTMLDivElement>(null)
  const categoryBarChartRef = useRef<HTMLDivElement>(null)
  const extensionPieChartRef = useRef<HTMLDivElement>(null)
  const extensionBarChartRef = useRef<HTMLDivElement>(null)

  const pieChart = useRef<echarts.ECharts | null>(null)
  const capacityChart = useRef<echarts.ECharts | null>(null)
  const categoryPieChart = useRef<echarts.ECharts | null>(null)
  const categoryBarChart = useRef<echarts.ECharts | null>(null)
  const extensionPieChart = useRef<echarts.ECharts | null>(null)
  const extensionBarChart = useRef<echarts.ECharts | null>(null)

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const createPieChartOption = (
    chartData: SizeRangeDistribution[],
    title: string,
  ) => {
    const total = chartData.reduce((sum, item) => sum + item.size, 0)
    return {
      title: {
        text: title,
        left: 'center',
        textStyle: { fontSize: 14 },
      },
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const percentage = ((params.value / total) * 100).toFixed(2)
          return `${params.name}: ${formatSize(params.value)} (${percentage}%)`
        },
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'middle',
        type: 'scroll',
        formatter: (name: string) => {
          const item = chartData.find(d => d.name === name)
          if (item) {
            const percentage = ((item.size / total) * 100).toFixed(1)
            return `${name}: ${formatSize(item.size)} (${percentage}%)`
          }
          return name
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['60%', '50%'],
          data: chartData.map((item, index) => ({
            value: item.size,
            name: item.name,
            itemStyle: {
              color: COLORS[index % COLORS.length],
            },
          })),
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 14, fontWeight: 'bold' },
          },
        },
      ],
    }
  }

  const createBarChartOption = (
    chartData: SizeRangeDistribution[],
    title: string,
    showDataZoom: boolean = false,
  ) => {
    const total = chartData.reduce((sum, item) => sum + item.size, 0)
    let cumulative = 0
    const cumulativeData = chartData.map((item) => {
      cumulative += item.size
      return ((cumulative / total) * 100).toFixed(2)
    })

    const hasDataZoom = showDataZoom && chartData.length > 15

    return {
      title: {
        text: title,
        left: 'center',
        textStyle: { fontSize: 14 },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const barItem = params.find((p: any) => p.seriesName === '容量')
          const lineItem = params.find((p: any) => p.seriesName === '累计分布')
          const dataIndex = barItem?.dataIndex ?? 0
          const dataItem = chartData[dataIndex]
          let result = barItem ? `${barItem.name}<br/>` : ''
          if (dataItem) {
            result += `容量: ${formatSize(dataItem.size)}<br/>`
            result += `数量: ${dataItem.count}<br/>`
          }
          if (lineItem) {
            result += `累计百分比: ${lineItem.value}%`
          }
          return result
        },
      },
      legend: {
        data: ['容量', '累计分布'],
        top: 30,
        selected: { '容量': true, '累计分布': true },
      },
      grid: {
        left: '3%',
        right: '8%',
        bottom: hasDataZoom ? '20%' : '15%',
        containLabel: true,
      },
      dataZoom: hasDataZoom
        ? [
            {
              type: 'slider',
              show: true,
              xAxisIndex: [0],
              start: 0,
              end: 20,
              bottom: 5,
              height: 20,
            },
          ]
        : undefined,
      xAxis: {
        type: 'category',
        data: chartData.map((item) => item.name),
        axisLabel: {
          rotate: 45,
          interval: 0,
          fontSize: 10,
        },
      },
      yAxis: [
        {
          type: 'value',
          name: '容量',
          position: 'left',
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
        {
          type: 'value',
          name: '累计百分比(%)',
          position: 'right',
          max: 100,
        },
      ],
      series: [
        {
          name: '容量',
          type: 'bar',
          yAxisIndex: 0,
          data: chartData.map((item) => item.size),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#1890ff' },
              { offset: 1, color: '#69c0ff' },
            ]),
          },
        },
        {
          name: '累计分布',
          type: 'line',
          yAxisIndex: 1,
          data: cumulativeData,
          smooth: true,
          itemStyle: { color: '#f5222d' },
          lineStyle: { width: 2 },
          symbol: 'circle',
          symbolSize: 6,
        },
      ],
    }
  }

  useEffect(() => {
    if (pieChartRef.current && data.sizeRangeCapacity.length > 0) {
      pieChart.current = echarts.init(pieChartRef.current)
      pieChart.current.setOption(createPieChartOption(data.sizeRangeCapacity, '容量占比'))
    }

    if (capacityChartRef.current && data.sizeRangeCapacity.length > 0) {
      capacityChart.current = echarts.init(capacityChartRef.current)
      capacityChart.current.setOption(createBarChartOption(data.sizeRangeCapacity, '文件大小容量分布'))
    }

    if (categoryPieChartRef.current && data.categoryCapacity.length > 0) {
      categoryPieChart.current = echarts.init(categoryPieChartRef.current)
      categoryPieChart.current.setOption(createPieChartOption(data.categoryCapacity, '文件类别容量占比'))
    }

    if (categoryBarChartRef.current && data.categoryCapacity.length > 0) {
      categoryBarChart.current = echarts.init(categoryBarChartRef.current)
      categoryBarChart.current.setOption(createBarChartOption(data.categoryCapacity, '文件类别容量分布'))
    }

    if (extensionPieChartRef.current && data.extensionCapacity.length > 0) {
      extensionPieChart.current = echarts.init(extensionPieChartRef.current)
      extensionPieChart.current.setOption(createPieChartOption(data.extensionCapacity, '文件扩展名容量占比'))
    }

    if (extensionBarChartRef.current && data.extensionCapacity.length > 0) {
      extensionBarChart.current = echarts.init(extensionBarChartRef.current)
      extensionBarChart.current.setOption(createBarChartOption(data.extensionCapacity, '文件扩展名容量分布', true))
    }

    const handleResize = () => {
      pieChart.current?.resize()
      capacityChart.current?.resize()
      categoryPieChart.current?.resize()
      categoryBarChart.current?.resize()
      extensionPieChart.current?.resize()
      extensionBarChart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      pieChart.current?.dispose()
      capacityChart.current?.dispose()
      categoryPieChart.current?.dispose()
      categoryBarChart.current?.dispose()
      extensionPieChart.current?.dispose()
      extensionBarChart.current?.dispose()
    }
  }, [data])

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <ChartCard
            title="文件空间占用分布分析"
            chartRefs={[pieChart, capacityChart, categoryPieChart, categoryBarChart, extensionPieChart, extensionBarChart]}
            filename="文件空间占用分布分析"
          >
            <Row gutter={16}>
              <Col span={10}>
                <div ref={pieChartRef} style={{ height: 350 }} />
              </Col>
              <Col span={14}>
                <div ref={capacityChartRef} style={{ height: 350 }} />
              </Col>
            </Row>
          </ChartCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <ChartCard
            title="文件类别分析"
            chartRefs={[categoryPieChart, categoryBarChart]}
            filename="文件类别分析"
          >
            <Row gutter={16}>
              <Col span={10}>
                <div ref={categoryPieChartRef} style={{ height: 350 }} />
              </Col>
              <Col span={14}>
                <div ref={categoryBarChartRef} style={{ height: 350 }} />
              </Col>
            </Row>
          </ChartCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <ChartCard
            title="文件扩展名分析"
            chartRefs={[extensionPieChart, extensionBarChart]}
            filename="文件扩展名分析"
          >
            <Row gutter={16}>
              <Col span={10}>
                <div ref={extensionPieChartRef} style={{ height: 350 }} />
              </Col>
              <Col span={14}>
                <div ref={extensionBarChartRef} style={{ height: 350 }} />
              </Col>
            </Row>
          </ChartCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <LargeFileTable data={data.largeFilesTop20} title="大文件排行 Top20" />
        </Col>
      </Row>
    </div>
  )
}

export default SpaceDimensionTab
