import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm } from 'antd'
import { CheckOutlined, CloseOutlined, EyeOutlined, FilterOutlined } from '@ant-design/icons'
import { approvalsService } from '../services/approvals.service'
import { mrService } from '../services/mr.service'
import { usersService } from '../services/users.service'
import type { Approval, MR, User } from '../types'
import { APPROVAL_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatApprovalStatus } from '../utils/formatters'
import './Approvals.css'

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
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)

  useEffect(() => {
    fetchApprovals()
    fetchMRs()
    fetchUsers()
  }, [])

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      const mode = savedMode === 'true'
      setDarkMode(mode)
      darkModeRef.current = mode
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        const newMode = mode === 'true'
        if (newMode !== darkModeRef.current) {
          darkModeRef.current = newMode
          setDarkMode(newMode)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const fetchApprovals = async () => {
    try {
      setLoading(true)
      const data = await approvalsService.getAll()
      setApprovals(data)
      setCurrentPage(1)
    } catch (error) {
      message.error('获取审批列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMRs = async () => {
    try {
      const result = await mrService.getAll({ pageSize: 1000 })
      setMRs(result.data)
    } catch (error) {
      message.error('获取MR列表失败')
    }
  }

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
      const map: Record<string, User> = {}
      result.data.forEach(user => {
        map[user.id] = user
      })
      setUserMap(map)
    } catch (error) {
      console.error('获取用户列表失败:', error)
    }
  }

  const handleView = (approval: Approval) => {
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

  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      setCurrentPage(1)
    } else {
      setCurrentPage(page)
    }
    setPageSize(size)
  }

  const getPaginatedData = () => {
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    return approvals.slice(startIndex, endIndex)
  }

  const columns = [
    {
      title: 'MR',
      dataIndex: 'mrRecord',
      key: 'mrRecord',
      width: '12%',
      render: (mr: MR) => mr ? `MR-${mr.id.slice(-6)}` : '-',
    },
    {
      title: '审批人',
      dataIndex: 'approver',
      key: 'approver',
      width: '15%',
      render: (user: any, record: Approval) => {
        const approverId = record?.approverId
        let displayUser = user
        
        if (!displayUser && approverId && userMap[approverId]) {
          displayUser = userMap[approverId]
        }
        
        if (displayUser) {
          const username = displayUser.username || '未知'
          const userId = displayUser.id || ''
          return userId ? `${username}(${userId})` : username
        }
        
        return approverId || '-'
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatApprovalStatus(status)}</Tag>,
    },
    {
      title: '审批意见',
      dataIndex: 'comments',
      key: 'comments',
      width: '25%',
      ellipsis: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '15%',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: '23%',
      render: (_: any, record: Approval) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {record.status === 'PENDING' && (
            <>
              <button className="approve-btn" onClick={() => handleApprove(record)}>
                <CheckOutlined />
                批准
              </button>
              <Popconfirm title="确认拒绝" description="确定要拒绝这个审批吗？" onConfirm={() => handleReject(record)} okText="确定" cancelText="取消">
                <button className="reject-btn">
                  <CloseOutlined />
                  拒绝
                </button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '25%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '23%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
      <h3 className="empty-state-title">暂无审批记录</h3>
      <p className="empty-state-description">系统中还没有审批记录，等待MR提交后将自动生成审批流程</p>
    </div>
  )

  return (
    <div className={`approvals-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="approvals-header">
        <div className="approvals-header-left">
          <svg className="approvals-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <h1 className="approvals-title">审批管理</h1>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <Select placeholder="筛选MR" style={{ width: '100%' }} allowClear onChange={setFilterMR}>
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="筛选状态" style={{ width: '100%' }} allowClear onChange={setFilterStatus}>
              {APPROVAL_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="approvals-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : approvals.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="approvals-table"
            columns={columns}
            dataSource={getPaginatedData()}
            rowKey="id"
            loading={false}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: approvals.length,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{
              x: '100%',
              y: 600,
            }}
          />
        )}
      </div>

      <Modal
        className="approvals-modal"
        title="审批意见"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="审批意见" name="comments">
            <Input.TextArea placeholder="请输入审批意见" rows={4} allowClear />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              提交
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="approvals-modal"
        title="审批详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {viewingApproval && (
          <div className="approval-detail">
            <div className="approval-detail-item">
              <div className="approval-detail-label">MR</div>
              <div className="approval-detail-value">{viewingApproval.mrRecord ? `MR-${viewingApproval.mrRecord.id.slice(-6)}` : '-'}</div>
            </div>
            <div className="approval-detail-item">
              <div className="approval-detail-label">审批人</div>
              <div className="approval-detail-value">
                {(() => {
                  const user = viewingApproval?.approver
                  const approverId = viewingApproval?.approverId
                  
                  if (user) {
                    return `${user.username}(${user.id})`
                  }
                  
                  if (approverId && userMap[approverId]) {
                    const mappedUser = userMap[approverId]
                    return `${mappedUser.username}(${mappedUser.id})`
                  }
                  
                  return approverId || '-'
                })()}
              </div>
            </div>
            <div className="approval-detail-item">
              <div className="approval-detail-label">状态</div>
              <div className="approval-detail-value">
                <Tag color={getStatusColor(viewingApproval.status)}>{formatApprovalStatus(viewingApproval.status)}</Tag>
              </div>
            </div>
            <div className="approval-detail-item">
              <div className="approval-detail-label">审批意见</div>
              <div className="approval-detail-value">{viewingApproval.comments || '-'}</div>
            </div>
            <div className="approval-detail-item">
              <div className="approval-detail-label">创建时间</div>
              <div className="approval-detail-value">{formatDate(viewingApproval.createdAt)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ApprovalsPage
