import React, { useEffect, useRef } from 'react'
import { Row, Col } from 'antd'
import * as echarts from 'echarts'
import ChartCard from './ChartCard'

interface PieWithBarChartProps {
  pieData: { name: string; count: number }[]
  barData: { name: string; count: number }[]
  title: string
  height?: number
}

const PieWithBarChart: React.FC<PieWithBarChartProps> = ({
  pieData,
  barData,
  title,
  height = 300,
}) => {
  const pieChartRef = useRef<HTMLDivElement>(null)
  const barChartRef = useRef<HTMLDivElement>(null)
  const pieChart = useRef<echarts.ECharts | null>(null)
  const barChart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (pieChartRef.current && pieData.length > 0) {
      pieChart.current = echarts.init(pieChartRef.current)
      
      const total = pieData.reduce((sum, item) => sum + item.count, 0)
      
      pieChart.current.setOption({
        title: {
          text: `${title}占比`,
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const percentage = ((params.value / total) * 100).toFixed(2)
            return `${params.name}: ${params.value} (${percentage}%)`
          },
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
          type: 'scroll',
          formatter: (name: string) => {
            const item = pieData.find(d => d.name === name)
            if (item) {
              const percentage = ((item.count / total) * 100).toFixed(1)
              return `${name}: ${item.count} (${percentage}%)`
            }
            return name
          },
        },
        series: [
          {
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            data: pieData.map((item, index) => ({
              value: item.count,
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

    if (barChartRef.current && barData.length > 0) {
      barChart.current = echarts.init(barChartRef.current)
      
      const total = barData.reduce((sum, item) => sum + item.count, 0)
      let cumulative = 0
      const cumulativeData = barData.map((item) => {
        cumulative += item.count
        return ((cumulative / total) * 100).toFixed(2)
      })

      const hasDataZoom = barData.length > 15

      barChart.current.setOption({
        title: {
          text: `${title}分布`,
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const barItem = params.find((p: any) => p.seriesName === '数量')
            const lineItem = params.find((p: any) => p.seriesName === '累计分布')
            let result = barItem ? `${barItem.name}<br/>` : ''
            if (barItem) {
              result += `数量: ${barItem.value}<br/>`
            }
            if (lineItem) {
              result += `累计百分比: ${lineItem.value}%`
            }
            return result
          },
        },
        legend: {
          data: ['数量', '累计分布'],
          top: 30,
          selected: { '数量': true, '累计分布': true },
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
          data: barData.map((item) => item.name),
          axisLabel: {
            rotate: 45,
            interval: 0,
            fontSize: 10,
          },
        },
        yAxis: [
          {
            type: 'value',
            name: '数量',
            position: 'left',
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
            name: '数量',
            type: 'bar',
            yAxisIndex: 0,
            data: barData.map((item) => item.count),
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
  }, [pieData, barData, title])

  return (
    <ChartCard
      title={title}
      chartRefs={[pieChart, barChart]}
      filename={title}
    >
      <Row gutter={16}>
        <Col span={10}>
          <div ref={pieChartRef} style={{ height }} />
        </Col>
        <Col span={14}>
          <div ref={barChartRef} style={{ height }} />
        </Col>
      </Row>
    </ChartCard>
  )
}

export default PieWithBarChart
