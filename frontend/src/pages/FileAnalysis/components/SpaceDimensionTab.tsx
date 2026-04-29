import React from 'react'
import { Row, Col, Card } from 'antd'
import * as echarts from 'echarts'
import { useEffect, useRef } from 'react'
import LargeFileTable from './LargeFileTable'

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
  largeFilesTop20: LargeFileWithOwner[]
}

interface SpaceDimensionTabProps {
  data: SpaceDimensionData
}

const SpaceDimensionTab: React.FC<SpaceDimensionTabProps> = ({ data }) => {
  const countChartRef = useRef<HTMLDivElement>(null)
  const capacityChartRef = useRef<HTMLDivElement>(null)
  const countChart = useRef<echarts.ECharts | null>(null)
  const capacityChart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (countChartRef.current && data.sizeRangeCount.length > 0) {
      countChart.current = echarts.init(countChartRef.current)

      const total = data.sizeRangeCount.reduce((sum, item) => sum + item.count, 0)
      let cumulative = 0
      const cumulativeData = data.sizeRangeCount.map((item) => {
        cumulative += item.count
        return ((cumulative / total) * 100).toFixed(2)
      })

      countChart.current.setOption({
        title: {
          text: '文件大小数量分布',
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
        },
        grid: {
          left: '3%',
          right: '8%',
          bottom: '15%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: data.sizeRangeCount.map((item) => item.name),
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
            data: data.sizeRangeCount.map((item) => item.count),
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

    if (capacityChartRef.current && data.sizeRangeCapacity.length > 0) {
      capacityChart.current = echarts.init(capacityChartRef.current)

      const total = data.sizeRangeCapacity.reduce((sum, item) => sum + item.size, 0)
      let cumulative = 0
      const cumulativeData = data.sizeRangeCapacity.map((item) => {
        cumulative += item.size
        return ((cumulative / total) * 100).toFixed(2)
      })

      const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
      }

      capacityChart.current.setOption({
        title: {
          text: '文件大小容量分布',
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
            const dataItem = data.sizeRangeCapacity[dataIndex]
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
        },
        grid: {
          left: '3%',
          right: '8%',
          bottom: '15%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: data.sizeRangeCapacity.map((item) => item.name),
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
            data: data.sizeRangeCapacity.map((item) => item.size),
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#52c41a' },
                { offset: 1, color: '#95de64' },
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
      countChart.current?.resize()
      capacityChart.current?.resize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      countChart.current?.dispose()
      capacityChart.current?.dispose()
    }
  }, [data])

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card>
            <div ref={countChartRef} style={{ height: 350 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card>
            <div ref={capacityChartRef} style={{ height: 350 }} />
          </Card>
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
