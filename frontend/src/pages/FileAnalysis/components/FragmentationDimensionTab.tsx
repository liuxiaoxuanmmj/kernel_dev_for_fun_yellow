import React from 'react'
import PieWithBarChart from './PieWithBarChart'

interface FragmentationDimensionData {
  extentsCountDistribution: { name: string; count: number }[]
}

interface FragmentationDimensionTabProps {
  data: FragmentationDimensionData
}

const FragmentationDimensionTab: React.FC<FragmentationDimensionTabProps> = ({ data }) => {
  if (!data.extentsCountDistribution || data.extentsCountDistribution.length === 0) {
    return (
      <div style={{ padding: 100, textAlign: 'center', color: '#999' }}>
        暂无碎片化数据（数据库中可能不包含extents字段）
      </div>
    )
  }

  return (
    <div>
      <PieWithBarChart
        pieData={data.extentsCountDistribution}
        barData={data.extentsCountDistribution}
        title="碎片化extents数量分布"
      />
    </div>
  )
}

export default FragmentationDimensionTab
