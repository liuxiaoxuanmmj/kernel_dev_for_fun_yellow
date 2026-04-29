import React, { useEffect, useRef } from 'react'
import { Row, Col } from 'antd'
import * as echarts from 'echarts'
import ChartCard from './ChartCard'

interface SizeCountData {
  name: string
  count: number
  size: number
}

interface SizeCountChartProps {
  data: SizeCountData[]
  title?: string
}

const SizeCountChart: React.FC<SizeCountChartProps> = ({
  data,
  title = '文件大小数量分布',
}) => {
  const pieChartRef = useRef<HTMLDivElement>(null)
  const barChartRef = useRef<HTMLDivElement>(null)
  const pieChart = useRef<echarts.ECharts | null>(null)
  const barChart = useRef<echarts.ECharts | null>(null)

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  useEffect(() => {
    if (pieChartRef.current && data.length > 0) {
      pieChart.current = echarts.init(pieChartRef.current)

      const totalSize = data.reduce((sum, item) => sum + item.size, 0)

      pieChart.current.setOption({
        title: {
          text: `${title}容量占比`,
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const percentage = ((params.value / totalSize) * 100).toFixed(2)
            return `${params.name}<br/>容量: ${formatSize(params.value)} (${percentage}%)`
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
            data: data.map((item, index) => ({
              value: item.size,
              name: item.name,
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
                  '#eb2f96',
                  '#fa541c',
                  '#2f54eb',
                  '#52c41a',
                  '#1890ff',
                  '#722ed1',
                  '#faad14',
                  '#f5222d',
                  '#13c2c2',
                  '#fa8c16',
                  '#a0d911',
                  '#eb2f96',
                ][index % 22],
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

    if (barChartRef.current && data.length > 0) {
      barChart.current = echarts.init(barChartRef.current)

      const total = data.reduce((sum, item) => sum + item.size, 0)
      let cumulative = 0
      const cumulativeData = data.map((item) => {
        cumulative += item.size
        return ((cumulative / total) * 100).toFixed(2)
      })

      barChart.current.setOption({
        title: {
          text: `${title}磁盘占用分布`,
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const barItem = params.find((p: any) => p.seriesName === '磁盘占用')
            const lineItem = params.find((p: any) => p.seriesName === '累计分布')
            const dataIndex = barItem?.dataIndex ?? 0
            const dataItem = data[dataIndex]
            let result = barItem ? `${barItem.name}<br/>` : ''
            if (dataItem) {
              result += `磁盘占用: ${formatSize(dataItem.size)}<br/>`
              result += `文件数量: ${dataItem.count}<br/>`
            }
            if (lineItem) {
              result += `累计百分比: ${lineItem.value}%`
            }
            return result
          },
        },
        legend: {
          data: ['磁盘占用', '累计分布'],
          top: 30,
        },
        grid: {
          left: '3%',
          right: '8%',
          bottom: '15%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: data.map((item) => item.name),
          axisLabel: {
            rotate: 45,
            interval: 0,
            fontSize: 10,
          },
        },
        yAxis: [
          {
            type: 'value',
            name: '磁盘占用',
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
            name: '磁盘占用',
            type: 'bar',
            yAxisIndex: 0,
            data: data.map((item) => item.size),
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
  }, [data, title])

  return (
    <ChartCard
      title={title}
      chartRefs={[pieChart, barChart]}
      filename={title}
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
  )
}

export default SizeCountChart
