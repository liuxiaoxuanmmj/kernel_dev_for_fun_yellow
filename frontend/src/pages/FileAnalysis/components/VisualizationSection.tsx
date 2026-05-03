import React, { useEffect, useRef } from 'react'
import { Row, Col, Empty } from 'antd'
import * as echarts from 'echarts'
import ChartCard from './ChartCard'

interface VisualizationData {
  tables: { name: string; rowCount: number }[]
  totalTables: number
  totalRecords: number
  tableSizeDistribution: { name: string; count: number }[]
  columnTypeDistribution: { type: string; count: number }[]
}

interface VisualizationSectionProps {
  data: VisualizationData
}

export const VisualizationSection: React.FC<VisualizationSectionProps> = ({ data }) => {
  const tableSizeChartRef = useRef<HTMLDivElement>(null)
  const columnTypeChartRef = useRef<HTMLDivElement>(null)
  const tableSizeChart = useRef<echarts.ECharts | null>(null)
  const columnTypeChart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (tableSizeChartRef.current && data.tableSizeDistribution.length > 0) {
      tableSizeChart.current = echarts.init(tableSizeChartRef.current)
      const hasDataZoom = data.tableSizeDistribution.length > 15
      tableSizeChart.current.setOption({
        title: {
          text: '表记录数分布 (Top 10)',
          left: 'center',
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
          },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: hasDataZoom ? '20%' : '10%',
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
          data: data.tableSizeDistribution.map((item) => item.name),
          axisLabel: {
            rotate: 45,
            interval: 0,
          },
        },
        yAxis: {
          type: 'value',
          name: '记录数',
        },
        series: [
          {
            name: '记录数',
            type: 'bar',
            data: data.tableSizeDistribution.map((item) => item.count),
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#1890ff' },
                { offset: 1, color: '#69c0ff' },
              ]),
            },
          },
        ],
      })
    }

    if (columnTypeChartRef.current && data.columnTypeDistribution.length > 0) {
      columnTypeChart.current = echarts.init(columnTypeChartRef.current)
      const total = data.columnTypeDistribution.reduce((sum, item) => sum + item.count, 0)
      columnTypeChart.current.setOption({
        title: {
          text: '字段类型分布',
          left: 'center',
        },
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c} ({d}%)',
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
          formatter: (name: string) => {
            const item = data.columnTypeDistribution.find(d => (d.type || 'UNKNOWN') === name)
            if (item) {
              const percentage = ((item.count / total) * 100).toFixed(1)
              return `${name}: ${item.count} (${percentage}%)`
            }
            return name
          },
        },
        series: [
          {
            name: '字段类型',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 10,
              borderColor: '#fff',
              borderWidth: 2,
            },
            label: {
              show: false,
              position: 'center',
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 16,
                fontWeight: 'bold',
              },
            },
            labelLine: {
              show: false,
            },
            data: data.columnTypeDistribution.map((item, index) => ({
              value: item.count,
              name: item.type || 'UNKNOWN',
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
          },
        ],
      })
    }

    const handleResize = () => {
      tableSizeChart.current?.resize()
      columnTypeChart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      tableSizeChart.current?.dispose()
      columnTypeChart.current?.dispose()
    }
  }, [data])

  if (!data || data.tables.length === 0) {
    return <Empty description="暂无数据" />
  }

  return (
    <ChartCard
      title="数据可视化分析"
      chartRefs={[tableSizeChart, columnTypeChart]}
      filename="数据可视化分析"
    >
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <div ref={tableSizeChartRef} style={{ height: 350 }} />
        </Col>
        <Col span={12}>
          <div ref={columnTypeChartRef} style={{ height: 350 }} />
        </Col>
      </Row>
    </ChartCard>
  )
}
