import { useState, useEffect, useMemo, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Badge } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, BranchesOutlined, LinkOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, FilterOutlined, CheckCircleOutlined, PauseCircleOutlined, ThunderboltOutlined, InboxOutlined } from '@ant-design/icons'
import { branchesService } from '../services/branches.service'
import { usersService } from '../services/users.service'
import type { Branch, User } from '../types'
import { BRANCH_TYPE_OPTIONS, BRANCH_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, formatBranchType } from '../utils/formatters'
import './Branches.css'

function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [filterType, setFilterType] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [searchText, setSearchText] = useState('')
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')

  useEffect(() => {
    fetchBranches()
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

  const fetchBranches = async () => {
    try {
      setLoading(true)
      const data = await branchesService.getAll()
      setBranches(data)
    } catch (error) {
      message.error('获取分支列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
    } catch (error) {
      message.error('获取用户列表失败')
    }
  }

  const filteredBranches = useMemo(() => {
    let result = branches
    
    // 根据状态筛选卡片进行筛选
    if (statusFilter !== 'ALL') {
      result = result.filter(b => b.status === statusFilter)
    }
    
    if (searchText) {
      result = result.filter(b => 
        b.name.toLowerCase().includes(searchText.toLowerCase()) ||
        b.description?.toLowerCase().includes(searchText.toLowerCase()) ||
        b.pmOwner?.username.toLowerCase().includes(searchText.toLowerCase())
      )
    }
    
    if (filterType) {
      result = result.filter(b => b.type === filterType)
    }
    
    if (filterStatus) {
      result = result.filter(b => b.status === filterStatus)
    }
    
    return result
  }, [branches, searchText, filterType, filterStatus, statusFilter])

  // 计算统计数据
  const stats = useMemo(() => {
    const activeBranches = branches.filter(b => b.status === 'ACTIVE').length
    const inactiveBranches = branches.filter(b => b.status === 'INACTIVE').length
    const totalBranches = branches.length
    return {
      activeBranches,
      inactiveBranches,
      total: totalBranches
    }
  }, [branches])

  // 处理状态筛选
  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
    setStatusFilter(filter)
    // 清空其他筛选条件
    setFilterStatus(undefined)
    setFilterType(undefined)
    setSearchText('')
  }

  const handleAdd = () => {
    setEditingBranch(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch)
    form.setFieldsValue({
      ...branch,
      pmOwnerId: branch.pmOwner?.id
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await branchesService.delete(id)
      message.success('删除成功')
      fetchBranches()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的分支')
      return
    }
    try {
      await Promise.all(selectedRowKeys.map(id => branchesService.delete(id as string)))
      message.success(`成功删除 ${selectedRowKeys.length} 个分支`)
      setSelectedRowKeys([])
      fetchBranches()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  const handleExport = () => {
    const csvContent = [
      ['分支名称', '类型', '状态', '描述', 'PM Owner', 'Wiki链接', '创建时间'].join(','),
      ...filteredBranches.map(b => [
        b.name,
        formatBranchType(b.type),
        b.status,
        b.description || '',
        b.pmOwner?.username || '',
        b.wikiUrl || '',
        formatDate(b.createdAt)
      ].join(','))
    ].join('\n')
    
    const BOM = '\uFEFF'
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `branches_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    message.success('导出成功')
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingBranch) {
        await branchesService.update(editingBranch.id, values)
        message.success('更新成功')
      } else {
        await branchesService.create(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchBranches()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    {
      title: '分支名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      fixed: 'left' as const,
      render: (name: string) => (
        <Space>
          <BranchesOutlined style={{ color: '#2563eb' }} />
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 150,
      filters: BRANCH_TYPE_OPTIONS.map(opt => ({ text: opt.label, value: opt.value })),
      onFilter: (value: any, record: Branch) => record.type === value,
      render: (type: string) => {
        const colorMap: Record<string, string> = {
          'HIONE_DEV': 'blue',
          'HIONE_MAIN': 'green',
          'COMMERCIAL': 'purple',
        }
        return <Tag color={colorMap[type] || 'default'}>{formatBranchType(type)}</Tag>
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      filters: BRANCH_STATUS_OPTIONS.map(opt => ({ text: opt.label, value: opt.value })),
      onFilter: (value: any, record: Branch) => record.status === value,
      render: (status: string) => {
        const statusConfig: Record<string, { color: string; icon: any; text: string }> = {
          'ACTIVE': { color: 'success', icon: <CheckCircleOutlined />, text: '活跃' },
          'INACTIVE': { color: 'default', icon: <PauseCircleOutlined />, text: '非活跃' },
        }
        const config = statusConfig[status] || { color: 'default', icon: null, text: status }
        return (
          <Badge 
            status={config.color as any} 
            text={
              <Space size={4}>
                {config.icon}
                <span>{config.text}</span>
              </Space>
            }
          />
        )
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: 250,
      render: (desc: string) => (
        <Tooltip title={desc}>
          <span style={{ color: desc ? undefined : '#94a3b8' }}>
            {desc || '暂无描述'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'PM Owner',
      dataIndex: 'pmOwner',
      key: 'pmOwner',
      width: 120,
      render: (pmOwner: User) => pmOwner ? (
        <Tag color="geekblue" style={{ margin: 0 }}>
          {pmOwner.username}
        </Tag>
      ) : <span style={{ color: '#94a3b8' }}>未分配</span>,
    },
    {
      title: 'Wiki链接',
      dataIndex: 'wikiUrl',
      key: 'wikiUrl',
      width: 100,
      render: (url: string) => url ? (
        <Button 
          type="link" 
          size="small" 
          icon={<LinkOutlined />}
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ padding: 0 }}
        >
          查看
        </Button>
      ) : <span style={{ color: '#94a3b8' }}>-</span>,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      sorter: (a: Branch, b: Branch) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
      render: (date: string) => (
        <Tooltip title={formatDate(date)}>
          <span>{formatDate(date)}</span>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right' as const,
      render: (_: any, record: Branch) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EditOutlined />} 
            onClick={() => handleEdit(record)}
            style={{ padding: '0 4px' }}
          >
            编辑
          </Button>
          <Popconfirm 
            title="确认删除" 
            description="确定要删除这个分支吗？此操作不可恢复。" 
            onConfirm={() => handleDelete(record.id)} 
            okText="确定" 
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button 
              type="link" 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
              style={{ padding: '0 4px' }}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="6" y1="3" x2="6" y2="15"/>
        <circle cx="18" cy="6" r="3"/>
        <circle cx="6" cy="18" r="3"/>
        <path d="M18 9a9 9 0 0 1-9 9"/>
      </svg>
      <h3 className="empty-state-title">暂无分支数据</h3>
      <p className="empty-state-description">系统中还没有分支，点击下方按钮创建第一个分支</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增分支</span>
      </button>
    </div>
  )

  return (
    <div className={`branches-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="branches-header">
        <div className="branches-header-left">
          <svg className="branches-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="6" y1="3" x2="6" y2="15"/>
            <circle cx="18" cy="6" r="3"/>
            <circle cx="6" cy="18" r="3"/>
            <path d="M18 9a9 9 0 0 1-9 9"/>
          </svg>
          <h1 className="branches-title">分支管理</h1>
        </div>
        <div className="branches-header-actions">
          {selectedRowKeys.length > 0 && (
            <Popconfirm
              title="批量删除确认"
              description={`确定要删除选中的 ${selectedRowKeys.length} 个分支吗？此操作不可恢复。`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <button className="add-branch-btn" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)' }}>
                <DeleteOutlined />
                <span>批量删除 ({selectedRowKeys.length})</span>
              </button>
            </Popconfirm>
          )}
          <button className="add-branch-btn" onClick={handleExport} disabled={filteredBranches.length === 0}>
            <ExportOutlined />
            <span>导出</span>
          </button>
          <button className="add-branch-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增分支</span>
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div 
          className={`stat-card ${statusFilter === 'ACTIVE' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('ACTIVE')}
        >
          <div className="stat-icon active">
            <ThunderboltOutlined />
          </div>
          <div className="stat-value">{stats.activeBranches}</div>
          <div className="stat-label">活跃分支</div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'INACTIVE' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('INACTIVE')}
        >
          <div className="stat-icon inactive">
            <InboxOutlined />
          </div>
          <div className="stat-value">{stats.inactiveBranches}</div>
          <div className="stat-label">非活跃分支</div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('ALL')}
        >
          <div className="stat-icon branches">
            <BranchesOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">所有分支</div>
        </div>
      </div>

      <div className="branches-table-wrapper">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <Input
              placeholder="搜索分支名称、描述或PM Owner"
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              style={{ width: 280 }}
            />
            {searchText && (
              <Button 
                icon={<ReloadOutlined />}
                onClick={() => {
                  setSearchText('')
                }}
              >
                重置
              </Button>
            )}
          </div>
        </div>
        {loading ? (
          renderSkeleton()
        ) : filteredBranches.length === 0 && branches.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="branches-table"
            columns={columns}
            dataSource={filteredBranches}
            rowKey="id"
            loading={false}
            scroll={{ x: 1300 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
            }}
            rowSelection={{
              selectedRowKeys,
              onChange: setSelectedRowKeys,
              selections: [
                Table.SELECTION_ALL,
                Table.SELECTION_INVERT,
                Table.SELECTION_NONE,
              ],
            }}
          />
        )}
      </div>

      <Modal 
        className="branches-modal"
        title={
          <Space>
            <BranchesOutlined style={{ color: '#2563eb' }} />
            <span>{editingBranch ? '编辑分支' : '新增分支'}</span>
          </Space>
        }
        open={modalVisible} 
        onCancel={() => setModalVisible(false)} 
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form 
          form={form} 
          layout="vertical" 
          onFinish={handleSubmit}
          style={{ marginTop: 24 }}
        >
          <Form.Item 
            label="分支名称" 
            name="name" 
            rules={[
              { required: true, message: '请输入分支名称' },
              { min: 2, message: '分支名称至少2个字符' },
              { max: 50, message: '分支名称最多50个字符' },
            ]}
          >
            <Input 
              placeholder="请输入分支名称" 
              prefix={<BranchesOutlined style={{ color: '#94a3b8' }} />}
            />
          </Form.Item>
          
          <Form.Item 
            label="分支类型" 
            name="type" 
            rules={[{ required: true, message: '请选择分支类型' }]}
          >
            <Select placeholder="请选择分支类型">
              {BRANCH_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>
                  <Space>
                    <Tag color={
                      opt.value === 'HIONE_DEV' ? 'blue' :
                      opt.value === 'HIONE_MAIN' ? 'green' : 'purple'
                    } style={{ margin: 0 }}>
                      {opt.label}
                    </Tag>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item 
            label="分支状态" 
            name="status" 
            rules={[{ required: true, message: '请选择分支状态' }]}
          >
            <Select placeholder="请选择分支状态">
              {BRANCH_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>
                  <Space>
                    {opt.value === 'ACTIVE' ? 
                      <CheckCircleOutlined style={{ color: '#22c55e' }} /> :
                      <PauseCircleOutlined style={{ color: '#94a3b8' }} />
                    }
                    {opt.label}
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="描述" name="description">
            <Input.TextArea 
              placeholder="请输入分支描述（可选）" 
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>
          
          <Form.Item label="PM Owner" name="pmOwnerId">
            <Select placeholder="请选择PM Owner" allowClear showSearch optionFilterProp="children">
              {users.map(user => (
                <Select.Option key={user.id} value={user.id}>
                  <Space>
                    <Tag color="geekblue" style={{ margin: 0 }}>{user.username}</Tag>
                    <span style={{ color: '#94a3b8', fontSize: 12 }}>{user.email}</span>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item 
            label="Wiki URL" 
            name="wikiUrl"
            rules={[
              { type: 'url', message: '请输入有效的URL地址' }
            ]}
          >
            <Input 
              placeholder="请输入Wiki URL" 
              prefix={<LinkOutlined style={{ color: '#94a3b8' }} />}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                {editingBranch ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default BranchesPage
