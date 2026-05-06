import React from 'react'
import { Card, Button, Tooltip } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import type { ECharts } from 'echarts'
import { downloadChartWithWatermark } from '../../../utils/chartDownload'

interface ChartCardProps {
  title: string
  chartRefs: React.MutableRefObject<ECharts | null>[]
  filename?: string
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
  size?: 'default' | 'small'
}

const ChartCard: React.FC<ChartCardProps> = ({
  title,
  chartRefs,
  filename,
  children,
  style,
  className,
  size,
}) => {
  const handleDownload = async () => {
    const chartInstances = chartRefs.map((ref) => ref.current)
    const downloadFilename = filename || title.replace(/\s+/g, '_')
    await downloadChartWithWatermark(chartInstances, downloadFilename)
  }

  const extra = (
    <Tooltip title="下载图表">
      <Button
        type="text"
        icon={<DownloadOutlined />}
        onClick={handleDownload}
        style={{ color: '#1890ff' }}
      />
    </Tooltip>
  )

  return (
    <Card title={title} extra={extra} style={style} className={className} size={size}>
      {children}
    </Card>
  )
}

export default ChartCard
