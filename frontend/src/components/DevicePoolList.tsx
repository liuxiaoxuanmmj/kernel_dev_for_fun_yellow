import React from 'react'
import { Card, Progress, Tag, Button, Empty } from 'antd'
import { DesktopOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import type { DevicePoolInfo } from '../services/devices.service'

interface DevicePoolCardProps {
  pool: DevicePoolInfo
  onSelect: () => void
  onViewDetail: () => void
  selected?: boolean
}

const DevicePoolCard: React.FC<DevicePoolCardProps> = ({ pool, onSelect, onViewDetail, selected }) => {
  const availablePercent = pool.total_count > 0 
    ? Math.round((pool.available_count / pool.total_count) * 100) 
    : 0

  const getStatusColor = () => {
    if (pool.available_count > 0) return 'success'
    if (pool.busy_count > 0) return 'warning'
    return 'error'
  }

  const getStatusText = () => {
    if (pool.available_count > 0) return '可用'
    if (pool.busy_count > 0) return '忙碌'
    return '不可用'
  }

  return (
    <Card
      hoverable
      className={`device-pool-card ${selected ? 'selected' : ''}`}
      style={{
        marginBottom: 16,
        border: selected ? '2px solid #1890ff' : '1px solid #d9d9d9',
        borderRadius: 8,
        cursor: 'pointer',
      }}
      onClick={onSelect}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
            <DesktopOutlined style={{ fontSize: 20, marginRight: 8, color: '#1890ff' }} />
            <span style={{ fontSize: 16, fontWeight: 500 }}>{pool.device_model}</span>
            <Tag color={getStatusColor()} style={{ marginLeft: 8 }}>
              {getStatusText()}
            </Tag>
          </div>
          
          <div style={{ marginBottom: 8 }}>
            <Progress 
              percent={availablePercent} 
              size="small" 
              status={pool.available_count > 0 ? 'active' : 'exception'}
              format={() => `${pool.available_count}/${pool.total_count} 可用`}
            />
          </div>
          
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#666' }}>
            <span>
              <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 4 }} />
              空闲: {pool.available_count}
            </span>
            <span>
              <LoadingOutlined style={{ color: '#faad14', marginRight: 4 }} />
              忙碌: {pool.busy_count}
            </span>
            <span>
              <CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 4 }} />
              离线: {pool.offline_count}
            </span>
          </div>
        </div>
        
        <Button type="link" onClick={(e) => { e.stopPropagation(); onViewDetail(); }}>
          查看详情
        </Button>
      </div>
    </Card>
  )
}

interface DevicePoolListProps {
  pools: DevicePoolInfo[]
  onSelectPool: (pool: DevicePoolInfo) => void
  onViewPoolDetail: (pool: DevicePoolInfo) => void
  selectedModel?: string
  loading?: boolean
}

const DevicePoolList: React.FC<DevicePoolListProps> = ({ 
  pools, 
  onSelectPool,
  onViewPoolDetail,
  selectedModel,
  loading 
}) => {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <LoadingOutlined style={{ fontSize: 32, color: '#1890ff' }} />
        <p style={{ marginTop: 16, color: '#666' }}>加载设备池中...</p>
      </div>
    )
  }

  if (!pools || pools.length === 0) {
    return (
      <Empty 
        description="暂无远程设备池数据" 
        style={{ padding: 40 }}
      />
    )
  }

  return (
    <div className="device-pool-list">
      {pools.map(pool => (
        <DevicePoolCard
          key={pool.device_model}
          pool={pool}
          onSelect={() => onSelectPool(pool)}
          onViewDetail={() => onViewPoolDetail(pool)}
          selected={selectedModel === pool.device_model}
        />
      ))}
    </div>
  )
}

export default DevicePoolList
export { DevicePoolCard }
