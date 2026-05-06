import React, { useEffect, useRef } from 'react'
import ChartCard from './ChartCard'
import * as echarts from 'echarts'

interface BarChartWithPercentageProps {
  data: { name: string; count: number; percentage: number }[]
  title: string
  height?: number
  showPercentage?: boolean
}

const BarChartWithPercentage: React.FC<BarChartWithPercentageProps> = ({
  data,
  title,
  height = 300,
  showPercentage = true,
}) => {
  const chartRef = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (chartRef.current && data.length > 0) {
      chart.current = echarts.init(chartRef.current)

      const hasDataZoom = data.length > 15

      chart.current.setOption({
        title: {
          text: title,
          left: 'center',
          textStyle: { fontSize: 14 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const item = params[0]
            const dataItem = data[item.dataIndex]
            return `${item.name}<br/>数量: ${dataItem.count}<br/>占比: ${dataItem.percentage}%`
          },
        },
        grid: {
          left: '3%',
          right: '4%',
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
              },
            ]
          : undefined,
        xAxis: {
          type: 'category',
          data: data.map((item) => item.name),
          axisLabel: {
            rotate: 45,
            interval: 0,
            fontSize: 10,
          },
        },
        yAxis: {
          type: 'value',
          name: '数量',
        },
        series: [
          {
            name: '数量',
            type: 'bar',
            data: data.map((item) => ({
              value: item.count,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: '#1890ff' },
                  { offset: 1, color: '#69c0ff' },
                ]),
              },
            })),
            label: showPercentage
              ? {
                  show: true,
                  position: 'top',
                  formatter: (params: any) => {
                    const dataItem = data[params.dataIndex]
                    return `${dataItem.percentage}%`
                  },
                  fontSize: 10,
                  color: '#666',
                }
              : undefined,
          },
        ],
      })
    }

    const handleResize = () => {
      chart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.current?.dispose()
    }
  }, [data, title, showPercentage])

  return (
    <ChartCard
      title={title}
      chartRefs={[chart]}
      filename={title}
    >
      <div ref={chartRef} style={{ height }} />
    </ChartCard>
  )
}

export default BarChartWithPercentage
