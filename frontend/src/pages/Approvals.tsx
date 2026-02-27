import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm } from 'antd'
import { CheckOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons'
import { approvalsService } from '../services/approvals.service'
import { mrService } from '../services/mr.service'
import { usersService } from '../services/users.service'
import type { Approval, MR, User } from '../types'
import { APPROVAL_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatApprovalStatus } from '../utils/formatters'

function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [userMap, setUserMap] = useState<Record<string, User>>({})
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [viewingApproval, setViewingApproval] = useState<Approval | null>(null)
  const [currentApproval, setCurrentApproval] = useState<Approval | null>(null)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [form] = Form.useForm()

  useEffect(() => {
    fetchApprovals()
    fetchMRs()
    fetchUsers() // 添加获取用户数据
  }, [])

  const fetchApprovals = async () => {
    try {
      setLoading(true)
      const data = await approvalsService.getAll()
      console.log('审批数据:', data) // 调试：查看完整的审批数据结构
      setApprovals(data)
    } catch (error) {
      message.error('获取审批列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMRs = async () => {
    try {
      const data = await mrService.getAll()
      setMRs(data)
    } catch (error) {
      message.error('获取MR列表失败')
    }
  }

  const fetchUsers = async () => {
    try {
      const data = await usersService.getAll()
      console.log('用户数据:', data) // 调试：查看用户数据
      setUsers(data)
      // 建立用户映射表
      const map: Record<string, User> = {}
      data.forEach(user => {
        map[user.id] = user
      })
      setUserMap(map)
      console.log('用户映射表:', map) // 调试：查看映射表
    } catch (error) {
      console.error('获取用户列表失败:', error)
    }
  }

  const handleView = (approval: Approval) => {
    console.log('查看审批详情:', approval) // 调试：查看单个审批数据
    setViewingApproval(approval)
    setDetailVisible(true)
  }

  const handleApprove = (approval: Approval) => {
    setCurrentApproval(approval)
    form.resetFields()
    setModalVisible(true)
  }

  const handleReject = (approval: Approval) => {
    setCurrentApproval(approval)
    form.resetFields()
    setModalVisible(true)
  }

  const handleSubmit = async (values: any) => {
    try {
      if (currentApproval) {
        if (currentApproval.status === 'PENDING') {
          await approvalsService.approve(currentApproval.id, values.comments)
          message.success('审批通过')
        } else {
          await approvalsService.reject(currentApproval.id, values.comments)
          message.success('已拒绝')
        }
        setModalVisible(false)
        fetchApprovals()
      }
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    {
      title: 'MR',
      dataIndex: 'MRRecord',
      key: 'MRRecord',
      render: (mr: MR) => {
        console.log('MR数据:', mr) // 调试：查看MR数据
        return mr ? `MR-${mr.id.slice(-6)}` : '-'
      },
    },
    {
      title: '审批人',
      dataIndex: 'User',
      key: 'User',
      render: (user: any, record: Approval) => {
        const approverId = record?.approverId
        let displayUser = user
        
        // 如果User为null，尝试从用户映射中获取
        if (!displayUser && approverId && userMap[approverId]) {
          displayUser = userMap[approverId]
          console.log(`从用户映射获取审批人: ${approverId} ->`, displayUser)
        }
        
        if (displayUser) {
          const username = displayUser.username || '未知'
          const userId = displayUser.id || ''
          const displayText = userId ? `${username}(${userId})` : username
          console.log('显示文本:', displayText)
          return displayText
        }
        
        // 如果都没有，显示approverId
        console.log('显示approverId:', approverId || '-')
        return approverId || '-'
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatApprovalStatus(status)}</Tag>,
    },
    {
      title: '审批意见',
      dataIndex: 'comments',
      key: 'comments',
      ellipsis: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Approval) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {record.status === 'PENDING' && (
            <>
              <Button type="link" icon={<CheckOutlined />} onClick={() => handleApprove(record)}>
                批准
              </Button>
              <Popconfirm title="确认拒绝" description="确定要拒绝这个审批吗？" onConfirm={() => handleReject(record)} okText="确定" cancelText="取消">
                <Button type="link" danger icon={<CloseOutlined />}>
                  拒绝
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>审批管理</h1>
        <Space>
          <Select placeholder="筛选MR" style={{ width: 200 }} allowClear onChange={setFilterMR}>
            {mrs.map(m => (
              <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选状态" style={{ width: 150 }} allowClear onChange={setFilterStatus}>
            {APPROVAL_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={approvals}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal title="审批意见" open={modalVisible} onCancel={() => setModalVisible(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="审批意见" name="comments">
            <Input.TextArea placeholder="请输入审批意见" rows={4} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              提交
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="审批详情" open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={600}>
        {viewingApproval && (
          <div>
            <p><strong>MR：</strong>{viewingApproval.MRRecord ? `MR-${viewingApproval.MRRecord.id.slice(-6)}` : '-'}</p>
            <p><strong>审批人：</strong>{(() => {
              const user = viewingApproval?.User
              const approverId = viewingApproval?.approverId
              
              if (user) {
                return `${user.username}(${user.id})`
              }
              
              // 如果User为null，尝试从用户映射中获取
              if (approverId && userMap[approverId]) {
                const mappedUser = userMap[approverId]
                return `${mappedUser.username}(${mappedUser.id})`
              }
              
              // 如果都没有，显示approverId
              return approverId || '-'
            })()}</p>
            <p><strong>状态：</strong><Tag color={getStatusColor(viewingApproval.status)}>{formatApprovalStatus(viewingApproval.status)}</Tag></p>
            <p><strong>审批意见：</strong>{viewingApproval.comments || '-'}</p>
            <p><strong>创建时间：</strong>{formatDate(viewingApproval.createdAt)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ApprovalsPage