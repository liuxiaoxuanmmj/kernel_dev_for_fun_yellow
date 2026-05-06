import React from 'react'
import { Row, Col } from 'antd'
import PieWithBarChart from './PieWithBarChart'
import SizeCountChart from './SizeCountChart'

interface QuantityDimensionData {
  fileTypeCount: { name: string; count: number }[]
  extensionCount: { name: string; count: number }[]
  categoryCount: { name: string; count: number }[]
  depthCount: { name: string; count: number }[]
  sizeCount: { name: string; count: number }[]
}

interface SizeRangeDistribution {
  name: string
  count: number
  size: number
}

interface QuantityDimensionTabProps {
  data: QuantityDimensionData
  sizeRangeCount: SizeRangeDistribution[]
}

const QuantityDimensionTab: React.FC<QuantityDimensionTabProps> = ({ data, sizeRangeCount }) => {
  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <PieWithBarChart
            pieData={data.fileTypeCount}
            barData={data.fileTypeCount}
            title="文件类型数量分布"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <SizeCountChart data={sizeRangeCount} title="文件大小数量分布" />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <PieWithBarChart
            pieData={data.extensionCount}
            barData={data.extensionCount}
            title="扩展名数量分布"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <PieWithBarChart
            pieData={data.categoryCount}
            barData={data.categoryCount}
            title="文件分类数量分布"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <PieWithBarChart
            pieData={data.depthCount}
            barData={data.depthCount}
            title="目录深度数量分布"
          />
        </Col>
      </Row>
    </div>
  )
}

export default QuantityDimensionTab
