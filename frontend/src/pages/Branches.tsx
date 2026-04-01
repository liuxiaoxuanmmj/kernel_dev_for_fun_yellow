import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Badge } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { PlusOutlined, EditOutlined, DeleteOutlined, BranchesOutlined, LinkOutlined, ExportOutlined, FilterOutlined, CheckCircleOutlined, PauseCircleOutlined, ThunderboltOutlined, InboxOutlined } from '@ant-design/icons'
import { branchesService } from '../services/branches.service'
import { usersService } from '../services/users.service'
import type { Branch, User } from '../types'
import { BRANCH_TYPE_OPTIONS, BRANCH_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, formatBranchType } from '../utils/formatters'
import './Branches.css'

/**
 * 分支管理页面
 * 
 * 功能特性：
 * 1. 支持后端分页查询，减轻前端渲染压力
 * 2. 表头集成过滤功能（类型、状态）
 * 3. 统计卡片支持快速筛选（活跃分支、非活跃分支、所有分支）
 * 4. 支持批量删除和导出
 */
function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  
  // 状态筛选：ALL(全部)、ACTIVE(活跃)、INACTIVE(非活跃)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')

  // ========== 分页和过滤状态 ==========
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  // 仅保留类型过滤，状态过滤通过统计卡片实现
  const [filters, setFilters] = useState({
    types: [] as string[],  // 类型过滤（表头）
  })
  // 排序状态：'ascend' | 'descend' | null 对应 Ant Design 的 SortOrder 类型
  // 默认 null 表示不显示排序箭头，但后端仍按 createdAt 降序排列
  const [sortField, setSortField] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    fetchBranches(1, pageSize)
    fetchUsers()
    isFirstRender.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isFirstRender.current) {
      return
    }
    fetchBranches(currentPage, pageSize)
  }, [currentPage, pageSize])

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

  /**
   * 获取分支列表
   * 支持类型过滤（表头）和状态过滤（统计卡片）
   */
  const fetchBranches = async (
    page = currentPage,
    size = pageSize,
    customFilters?: typeof filters,
    customStatusFilter?: typeof statusFilter,
    customSortField?: string,
    customSortOrder?: 'asc' | 'desc'  // 后端格式：'asc' | 'desc'
  ) => {
    const activeFilters = customFilters || filters
    const activeStatusFilter = customStatusFilter !== undefined ? customStatusFilter : statusFilter
    const activeSortField = customSortField !== undefined ? customSortField : sortField
    // 将 Ant Design 的 SortOrder 转换为后端格式
    const activeBackendSortOrder = customSortOrder !== undefined 
      ? customSortOrder 
      : (sortOrder === 'ascend' ? 'asc' : 'desc')
    
    // 确定最终的状态过滤：仅通过统计卡片
    let finalStatuses: string[] | undefined
    if (activeStatusFilter !== 'ALL') {
      finalStatuses = [activeStatusFilter]
    }
    
    try {
      setLoading(true)
      const result = await branchesService.getAll({
        page,
        pageSize: size,
        types: activeFilters.types.length > 0 ? activeFilters.types : undefined,
        statuses: finalStatuses,
        sortField: activeSortField,
        sortOrder: activeBackendSortOrder,
      })
      setBranches(result.data)
      setTotal(result.total)
      setCurrentPage(result.page)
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

  /**
   * 统计数据管理
   * 由于后端分页，统计数据需要单独获取全部数据计算
   * 这样在切换分页时统计数字不会变化
   */
  const [allBranchesForStats, setAllBranchesForStats] = useState<Branch[]>([])

  const fetchAllBranchesForStats = async () => {
    try {
      // 使用大 pageSize 获取所有数据用于统计
      const result = await branchesService.getAll({ pageSize: 10000 })
      setAllBranchesForStats(result.data)
    } catch (error) {
      // 忽略错误，不影响主要功能
    }
  }

  useEffect(() => {
    fetchAllBranchesForStats()
  }, [])

  const stats = {
    activeBranches: allBranchesForStats.filter(b => b.status === 'ACTIVE').length,
    inactiveBranches: allBranchesForStats.filter(b => b.status === 'INACTIVE').length,
    total: allBranchesForStats.length,
  }

  // 处理状态筛选
  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
    setStatusFilter(filter)
    setFilters({ types: [] })
    setSelectedRowKeys([])
    setCurrentPage(1)
    fetchBranches(1, pageSize, { types: [] }, filter)
  }

  /**
   * 处理分页变化
   * 当修改每页条目数时，自动将页码重置为 1，避免数据为空
   */
  const handlePaginationChange = (page: number, size: number) => {
    // 如果每页条目数发生变化，重置页码为 1
    if (size !== pageSize) {
      setCurrentPage(1)
      setPageSize(size)
      // 注意：由于 setState 是异步的，这里直接调用 fetchBranches 使用新参数
      fetchBranches(1, size)
    } else {
      // 仅页码变化，正常设置
      setCurrentPage(page)
    }
  }

  /**
   * 处理表格排序变化
   * 将排序变化同步到状态并重新获取数据
   * 支持三种状态循环切换：升序 -> 降序 -> 取消 -> 升序
   */
  const handleTableChange = (_pagination: any, _filters: any, sorter: any) => {
    // sorter.order 可能是 'ascend' | 'descend' | null
    const newSortOrder: SortOrder = sorter?.order || null
    const newSortField = sorter?.field || 'createdAt'
    
    setSortField(newSortField)
    setSortOrder(newSortOrder)
    
    // 转换为后端的格式：'asc' | 'desc'，取消排序时默认用 'desc'
    const backendSortOrder = newSortOrder === 'ascend' ? 'asc' : 'desc'
    fetchBranches(currentPage, pageSize, filters, statusFilter, newSortField, backendSortOrder)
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
      // 使用邮箱作为 pmOwnerId，因为数据库外键关联的是 User.email
      pmOwnerId: branch.pmOwner?.email
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await branchesService.delete(id)
      message.success('删除成功')
      fetchBranches()
      fetchAllBranchesForStats()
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
      fetchAllBranchesForStats()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  const handleExport = () => {
    const csvContent = [
      ['分支名称', '类型', '状态', '描述', 'PM Owner', 'Wiki链接', '创建时间'].join(','),
      ...branches.map(b => [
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
      fetchAllBranchesForStats()
    } catch (error) {
      message.error('操作失败')
    }
  }

  /**
   * 表格列配置
   * 类型和状态列支持表头过滤（filterDropdown）
   * filteredValue 绑定当前过滤值，用于显示过滤图标状态
   */
  const columns = [
    {
      title: '分支名称',
      dataIndex: 'name',
      key: 'name',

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

      filteredValue: filters.types.length > 0 ? filters.types : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择类型"
            mode="multiple"
            allowClear
            maxTagCount={1}
            maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
            value={selectedKeys}
            onChange={(values: string[]) => setSelectedKeys(values)}
            style={{ width: 200, marginBottom: 8 }}
          >
            {BRANCH_TYPE_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            {/* 重置按钮：清除类型过滤并将页码重置为1 */}
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { types: [] }
                setFilters(newFilters)
                setCurrentPage(1) // 重置页码为1，避免数据为空
                fetchBranches(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            {/* 确定按钮：应用类型过滤并将页码重置为1 */}
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { types: selectedKeys || [] }
                setFilters(newFilters)
                setCurrentPage(1) // 重置页码为1，确保从第一页开始浏览
                fetchBranches(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.types.length > 0 ? '#2563eb' : undefined }} />
      ),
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

      // 启用后端排序，支持升序 -> 降序 -> 取消 循环切换
      sorter: true,
      // sortDirections 包含 null 才能支持取消排序
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      // 受控排序：根据当前排序状态显示高亮箭头，null 时不显示箭头
      sortOrder: sortField === 'createdAt' ? sortOrder : undefined,
      render: (date: string) => (
        <Tooltip title={formatDate(date)}>
          <span>{formatDate(date)}</span>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'action',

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
          <button className="add-branch-btn" onClick={handleExport} disabled={branches.length === 0}>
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
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            className="branches-table"
            columns={columns}
            dataSource={branches}
            rowKey="id"
            loading={false}
            size="small"
            scroll={{ x: '100%' }}
            tableLayout="auto"
            onChange={handleTableChange}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['1', '10', '20', '50', '100'],
              onChange: handlePaginationChange,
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
            // 使用 locale.emptyText 显示空状态，保留表头，允许用户重新筛选
            locale={{ emptyText: renderEmptyState() }}
          />
        )}
      </div>

      <Modal 
        className="branches-modal"
        // 不设置 title，让表单内容更简洁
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
            {/* 使用用户邮箱(email)作为值，因为数据库外键关联的是 User.email */}
            <Select placeholder="请选择PM Owner" allowClear showSearch optionFilterProp="children">
              {users.map(user => (
                <Select.Option key={user.email} value={user.email}>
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
