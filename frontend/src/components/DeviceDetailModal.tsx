import React, { useState, useEffect } from 'react'
import { Modal, Table, Tag, Button, Input, Space, message } from 'antd'
import { SearchOutlined, ReloadOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import type { DevicePoolDetail, Device } from '../services/devices.service'
import devicesService from '../services/devices.service'

interface DeviceDetailModalProps {
  visible: boolean
  deviceModel: string
  onClose: () => void
  onSelectDevice: (device: Device) => void
  selectedDeviceSn?: string
}

const DeviceDetailModal: React.FC<DeviceDetailModalProps> = ({
  visible,
  deviceModel,
  onClose,
  onSelectDevice,
  selectedDeviceSn,
}) => {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<DevicePoolDetail | null>(null)
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState<string | null>(null)

  const fetchDetail = async () => {
    if (!deviceModel) return
    
    setLoading(true)
    try {
      const result = await devicesService.getDevicePoolByModel(deviceModel)
      if (result.success && result.data) {
        setDetail(result.data)
      } else {
        message.warning(result.message || '获取设备详情失败')
      }
    } catch (error) {
      console.error('Failed to fetch device detail:', error)
      message.error('获取设备详情失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (visible && deviceModel) {
      fetchDetail()
      setSearchText('')
      setStatusFilter(null)
    }
  }, [visible, deviceModel])

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      online: { color: 'success', text: '在线' },
      offline: { color: 'error', text: '离线' },
      busy: { color: 'warning', text: '忙碌' },
      error: { color: 'error', text: '错误' },
      normal: { color: 'success', text: '空闲' },
    }
    const config = statusMap[status.toLowerCase()] || { color: 'default', text: status }
    return <Tag color={config.color}>{config.text}</Tag>
  }

  const filteredDevices = detail?.devices?.filter(device => {
    const matchSearch = !searchText || 
      device.device_sn?.toLowerCase().includes(searchText.toLowerCase()) ||
      device.device_id?.toLowerCase().includes(searchText.toLowerCase()) ||
      device.ip_address?.toLowerCase().includes(searchText.toLowerCase())
    
    const matchStatus = !statusFilter || device.status?.toLowerCase() === statusFilter.toLowerCase()
    
    return matchSearch && matchStatus
  }) || []

  const columns = [
    {
      title: '设备SN',
      dataIndex: 'device_sn',
      key: 'device_sn',
      width: 200,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>,
    },
    {
      title: 'IP地址',
      dataIndex: 'ip_address',
      key: 'ip_address',
      width: 160,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => getStatusTag(status),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: Device) => (
        <Button
          type="link"
          size="small"
          onClick={() => {
            onSelectDevice(record)
            onClose()
          }}
          disabled={record.status?.toLowerCase() !== 'normal' && record.status?.toLowerCase() !== 'online'}
        >
          选择
        </Button>
      ),
    },
  ]

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span>{deviceModel} - 设备详情</span>
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={fetchDetail}
            loading={loading}
            style={{ marginLeft: 8 }}
          />
        </div>
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={800}
    >
      {detail && (
        <>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
            <Space>
              <Input
                placeholder="搜索设备SN/IP"
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                style={{ width: 200 }}
                allowClear
              />
              <Space>
                <Button 
                  type={statusFilter === null ? 'primary' : 'default'}
                  size="small"
                  onClick={() => setStatusFilter(null)}
                >
                  全部
                </Button>
                <Button 
                  type={statusFilter === 'normal' ? 'primary' : 'default'}
                  size="small"
                  icon={<CheckCircleOutlined />}
                  onClick={() => setStatusFilter('normal')}
                >
                  空闲
                </Button>
                <Button 
                  type={statusFilter === 'busy' ? 'primary' : 'default'}
                  size="small"
                  icon={<LoadingOutlined />}
                  onClick={() => setStatusFilter('busy')}
                >
                  忙碌
                </Button>
                <Button 
                  type={statusFilter === 'offline' ? 'primary' : 'default'}
                  size="small"
                  icon={<CloseCircleOutlined />}
                  onClick={() => setStatusFilter('offline')}
                >
                  离线
                </Button>
              </Space>
            </Space>
            
            <Space>
              <Tag color="success">空闲: {detail.available_count}</Tag>
              <Tag color="warning">忙碌: {detail.busy_count}</Tag>
              <Tag color="error">离线: {detail.offline_count}</Tag>
              <Tag>总计: {detail.total_count}</Tag>
            </Space>
          </div>
          
          <Table
            columns={columns}
            dataSource={filteredDevices}
            rowKey="device_id"
            loading={loading}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 个设备`,
            }}
            rowClassName={(record) => 
              selectedDeviceSn === record.device_sn ? 'selected-row' : ''
            }
            scroll={{ y: 400 }}
          />
        </>
      )}
    </Modal>
  )
}

export default DeviceDetailModal
