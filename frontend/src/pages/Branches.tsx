import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Badge, Row, Col, Upload, Alert } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { PlusOutlined, EditOutlined, DeleteOutlined, ExportOutlined, FilterOutlined, CheckCircleOutlined, PauseCircleOutlined, ThunderboltOutlined, InboxOutlined, UploadOutlined } from '@ant-design/icons'
import { branchesService } from '../services/branches.service'
import { SearchUserMultiSelect } from '../components/SearchUserMultiSelect'
import type { Branch } from '../types'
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
 * 5. 支持多PM Owner管理（多对多关系）
 * 6. 支持代码仓地址和Git分支名管理
 */
function BranchesPage() {
  // ================== 状态管理 ==================
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)

  // 导入相关状态
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  // 状态筛选：ALL(全部)、ACTIVE(活跃)、INACTIVE(非活跃)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')

  // 分页和过滤状态
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState({
    types: [] as string[],  // 类型过滤（表头）
  })
  // 排序状态：'ascend' | 'descend' | null
  const [sortField, setSortField] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)
  const isFirstRender = useRef(true)
  const isLoadingRef = useRef(false)

  // ================== 副作用 ==================
  // 初始加载：只在组件挂载时执行一次
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      fetchBranches(1, pageSize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 分页变化：仅在页码或页大小真正改变时触发（跳过初始渲染）
  useEffect(() => {
    if (isFirstRender.current) {
      return
    }
    fetchBranches(currentPage, pageSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize])

  // 监听暗黑模式变化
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
    customSortOrder?: 'asc' | 'desc'
  ) => {
    // 防止并发请求
    if (isLoadingRef.current) {
      return
    }
    
    const activeFilters = customFilters !== undefined ? customFilters : filters
    const activeStatusFilter = customStatusFilter !== undefined ? customStatusFilter : statusFilter
    const activeSortField = customSortField !== undefined ? customSortField : sortField
    const activeBackendSortOrder = customSortOrder !== undefined 
      ? customSortOrder 
      : (sortOrder === 'ascend' ? 'asc' : 'desc')
    
    // 确定最终的状态过滤：仅通过统计卡片
    let finalStatuses: string[] | undefined
    if (activeStatusFilter !== 'ALL') {
      finalStatuses = [activeStatusFilter]
    }
    
    try {
      isLoadingRef.current = true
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
      // 只在服务器返回的页码与当前不同时才更新，避免触发额外渲染
      if (result.page !== page) {
        setCurrentPage(result.page)
      }
    } catch (error) {
      message.error('获取分支列表失败')
    } finally {
      setLoading(false)
      isLoadingRef.current = false
    }
  }

  /**
   * 统计数据管理
   * 使用后端统计接口获取各状态分支数量
   */
  const [stats, setStats] = useState({
    activeBranches: 0,
    inactiveBranches: 0,
    total: 0,
  })
  const isStatsLoadingRef = useRef(false)

  const fetchStats = async () => {
    // 防止并发请求
    if (isStatsLoadingRef.current) {
      return
    }
    try {
      isStatsLoadingRef.current = true
      const result = await branchesService.getStats()
      setStats({
        activeBranches: result.active,
        inactiveBranches: result.inactive,
        total: result.total,
      })
    } catch (error) {
      // 忽略错误，不影响主要功能
    } finally {
      isStatsLoadingRef.current = false
    }
  }

  // 初始加载统计数据：只在组件挂载时执行一次
  useEffect(() => {
    fetchStats()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
   * 
   * 注意：pageSize 变化时需要直接调用 fetchBranches，
   * 因为 React 的 setState 是异步的，useEffect 可能读取到旧的 pageSize
   */
  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      // 先更新状态
      setPageSize(size)
      setCurrentPage(1)
      // 直接调用 fetchBranches，使用新的 size 值，而不是等待 useEffect
      fetchBranches(1, size, filters, statusFilter, sortField, sortOrder === 'ascend' ? 'asc' : 'desc')
    } else if (page !== currentPage) {
      setCurrentPage(page)
    }
  }

  /**
   * 处理表格变化（分页、过滤、排序）
   * 支持三种状态循环切换：升序 -> 降序 -> 取消 -> 升序
   * 
   * 注意：使用 _filters 参数而不是 filters 状态，确保获取最新的过滤值
   * 因为 confirm() 触发 onChange 时，filters 状态可能还没有更新
   */
  const handleTableChange = (pagination: any, _filters: any, sorter: any) => {
    const newSortOrder: SortOrder = sorter?.order || null
    const newSortField = sorter?.field || 'createdAt'
    
    // 从 _filters 获取最新的类型过滤值（key 为列的 dataIndex 'type'）
    const newFilters = {
      types: _filters?.type || []
    }
    setFilters(newFilters)
    
    setSortField(newSortField)
    setSortOrder(newSortOrder)
    
    // 更新分页状态
    if (pagination) {
      setCurrentPage(pagination.current)
      setPageSize(pagination.pageSize)
    }
    
    const backendSortOrder = newSortOrder === 'ascend' ? 'asc' : 'desc'
    fetchBranches(
      pagination?.current || currentPage, 
      pagination?.pageSize || pageSize, 
      newFilters, 
      statusFilter, 
      newSortField, 
      backendSortOrder
    )
  }

  /**
   * 打开新增分支弹窗
   */
  const handleAdd = () => {
    setEditingBranch(null)
    form.resetFields()
    setModalVisible(true)
  }

  /**
   * 打开编辑分支弹窗
   * 将分支数据转换为表单格式（pmOwners -> pmOwnerIds）
   */
  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch)
    form.setFieldsValue({
      name: branch.name,
      type: branch.type,
      status: branch.status,
      description: branch.description,
      branchName: branch.branchName,
      repoUrl: branch.repoUrl,
      wikiUrl: branch.wikiUrl,
      // 将pmOwners数组转换为pmOwnerIds数组用于表单多选
      pmOwnerIds: branch.pmOwners?.map(po => po.pmOwnerId) || []
    })
    setModalVisible(true)
  }

  /**
   * 删除分支
   */
  const handleDelete = async (id: string) => {
    try {
      await branchesService.delete(id)
      message.success('删除成功')
      fetchBranches()
      fetchStats()
    } catch (error) {
      message.error('删除失败')
    }
  }

  /**
   * 批量删除分支
   */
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
      fetchStats()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  /**
   * 导出分支列表为CSV
   * 导出格式与导入格式保持一致
   */
  const handleExport = () => {
    const csvContent = [
      ['分支名称', 'Git分支名', '类型', '状态', '描述', 'PM Owner', '代码仓地址', 'Wiki链接', '创建时间'].join(','),
      ...branches.map(b => [
        b.name,
        b.branchName || '',
        formatBranchType(b.type),
        b.status,
        b.description || '',
        // 多个PM Owner用分号分隔，格式：姓名 ID
        b.pmOwners?.map(po => po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId).filter(Boolean).join(';') || '',
        b.repoUrl || '',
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

  /**
   * 打开导入模态框
   */
  const handleImportClick = () => {
    setImportResult(null)
    setImportModalVisible(true)
  }

  /**
   * 处理文件导入
   */
  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const result = await branchesService.import(file)
      setImportResult(result)
      if (result.successCount > 0) {
        message.success(`成功导入 ${result.successCount} 条数据`)
        fetchBranches()
        fetchStats()
      }
      if (result.skippedCount > 0) {
        message.warning(`跳过 ${result.skippedCount} 条已存在的数据`)
      }
      if (result.errorCount > 0) {
        message.error(`导入失败 ${result.errorCount} 条数据`)
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || '导入失败'
      message.error(errorMessage)
      setImportResult({
        success: false,
        successCount: 0,
        skippedCount: 0,
        errorCount: 1,
        errorMessages: [errorMessage],
      })
    } finally {
      setImportLoading(false)
    }
  }

  /**
   * 提交表单（创建或更新分支）
   */
  const handleSubmit = async (values: any) => {
    try {
      // 过滤掉空的pmOwnerIds
      const submitData = {
        ...values,
        pmOwnerIds: values.pmOwnerIds?.filter(Boolean) || []
      }
      
      if (editingBranch) {
        await branchesService.update(editingBranch.id, submitData)
        message.success('更新成功')
      } else {
        await branchesService.create(submitData)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchBranches()
      fetchStats()
    } catch (error) {
      message.error('操作失败')
    }
  }

  // ================== 表格列配置 ==================
  const columns = [
    {
      title: '分支名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
    },
    {
      title: 'Git分支名',
      dataIndex: 'branchName',
      key: 'branchName',
      render: (branchName: string) => branchName ? (
        <Tag color="cyan" style={{ fontFamily: 'monospace' }}>
          {branchName}
        </Tag>
      ) : <span style={{ color: '#94a3b8' }}>-</span>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      // filteredValue 用于控制过滤图标的显示状态，必须是数组类型
      // 空数组表示没有过滤，Ant Design 会显示未激活的过滤图标
      filteredValue: filters.types,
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
            {/* clearFilters() + confirm() 会触发 onChange，handleTableChange 会处理后续逻辑 */}
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                setCurrentPage(1)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            {/* 确定按钮：应用类型过滤并将页码重置为1 */}
            {/* confirm() 会触发 Table 的 onChange，handleTableChange 会处理状态更新和请求 */}
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setCurrentPage(1)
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
          'INTERNAL': 'orange',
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
      dataIndex: 'pmOwners',
      key: 'pmOwners',
      // 渲染多个PM Owner标签，格式：姓名 ID
      render: (pmOwners: any[]) => {
        if (!pmOwners || pmOwners.length === 0) {
          return <span style={{ color: '#94a3b8' }}>未分配</span>
        }
        return (
          <Space size={4} wrap>
            {pmOwners.slice(0, 3).map((po, index) => (
              <Tag key={index} color="geekblue" style={{ margin: 0 }}>
                {po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId}
              </Tag>
            ))}
            {pmOwners.length > 3 && (
              <Tooltip title={pmOwners.slice(3).map(po => 
                po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId
              ).join(', ')}>
                <Tag style={{ margin: 0 }}>+{pmOwners.length - 3}</Tag>
              </Tooltip>
            )}
          </Space>
        )
      },
    },
    {
      title: 'Wiki链接',
      dataIndex: 'wikiUrl',
      key: 'wikiUrl',
      render: (url: string) => url ? (
        <Button 
          type="link" 
          size="small" 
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
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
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
      {/* 页面头部 */}
      <div className="branches-header">
        <div className="branches-header-left">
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
          <button className="add-branch-btn" onClick={handleImportClick}>
            <UploadOutlined />
            <span>导入</span>
          </button>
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

      {/* 统计卡片 */}
      <div className="stats-grid">
        <div 
          className={`stat-card ${statusFilter === 'ACTIVE' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('ACTIVE')}
        >
          <div className="stat-icon active">
            <ThunderboltOutlined />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats.activeBranches}</div>
            <div className="stat-label">活跃分支</div>
          </div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'INACTIVE' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('INACTIVE')}
        >
          <div className="stat-icon inactive">
            <InboxOutlined />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats.inactiveBranches}</div>
            <div className="stat-label">非活跃分支</div>
          </div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('ALL')}
        >
          <div className="stat-icon branches">
            <ThunderboltOutlined />
          </div>
          <div className="stat-info">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">所有分支</div>
          </div>
        </div>
      </div>

      {/* 分支表格 */}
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
            // scroll.y 设置表格最大高度，超出后表格内部出现纵向滚动条，表头固定
            // calc(100vh - 350px) 根据视口高度动态计算，预留空间给顶部导航、标题、统计卡片和分页器
            scroll={{ x: '100%', y: 'calc(100vh - 350px)' }}
            tableLayout="auto"
            onChange={handleTableChange}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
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
            locale={{ emptyText: renderEmptyState() }}
          />
        )}
      </div>

      {/* 新增/编辑弹窗 - 双列布局，禁止点击空白处关闭 */}
      <Modal 
        className="branches-modal"
        open={modalVisible} 
        onCancel={() => setModalVisible(false)} 
        footer={null}
        width={720}
        destroyOnClose
        maskClosable={false}
        keyboard={false}
      >
        <Form 
          form={form} 
          layout="vertical" 
          onFinish={handleSubmit}
          style={{ marginTop: 16 }}
        >
          {/* 第一行：分支名称 + Git分支名 */}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="分支名称" 
                name="name" 
                rules={[
                  { required: true, message: '请输入分支名称' },
                  { min: 2, message: '分支名称至少2个字符' },
                  { max: 50, message: '分支名称最多50个字符' },
                ]}
              >
                <Input placeholder="请输入分支名称，如 HIONE_MAIN" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="Git分支名" 
                name="branchName"
                tooltip="代码仓中的实际分支名，如 main、develop 等"
              >
                <Input placeholder="请输入Git分支名，如 main" />
              </Form.Item>
            </Col>
          </Row>
           
          {/* 第二行：分支类型 + 分支状态 */}
          <Row gutter={24}>
            <Col span={12}>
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
                          opt.value === 'HIONE_MAIN' ? 'green' :
                          opt.value === 'COMMERCIAL' ? 'purple' : 'orange'
                        } style={{ margin: 0 }}>
                          {opt.label}
                        </Tag>
                      </Space>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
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
            </Col>
          </Row>

          {/* 第三行：代码仓地址 + Wiki地址 */}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="代码仓地址" 
                name="repoUrl"
                tooltip="支持SSH或HTTPS格式的代码仓克隆地址"
                rules={[
                  { type: 'url', message: '请输入有效的URL地址', warningOnly: true }
                ]}
              >
                <Input placeholder="请输入代码仓克隆地址，支持SSH或HTTPS格式" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="Wiki地址" 
                name="wikiUrl"
                rules={[
                  { type: 'url', message: '请输入有效的URL地址', warningOnly: true }
                ]}
              >
                <Input placeholder="请输入Wiki文档地址" />
              </Form.Item>
            </Col>
          </Row>

          {/* 第四行：PM Owner（整行） */}
          <Row>
            <Col span={24}>
              <Form.Item 
                label="PM Owner" 
                name="pmOwnerIds"
                tooltip="可以选择多个PM Owner"
              >
                <SearchUserMultiSelect 
                  placeholder="请输入工号、姓名或邮箱搜索PM Owner"
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 第五行：描述（整行） */}
          <Row>
            <Col span={24}>
              <Form.Item label="描述" name="description">
                <Input.TextArea 
                  placeholder="请输入分支描述信息（选填）" 
                  rows={3}
                  maxLength={500}
                  showCount
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 操作按钮 */}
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

      {/* 导入模态框 */}
      <Modal
        title="批量导入分支"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <Button onClick={handleExport} style={{ marginRight: 8 }}>
            下载导入模板
          </Button>
          <span style={{ color: '#666', fontSize: 12 }}>
            请先下载模板，按模板格式填写数据后上传
          </span>
        </div>

        <Upload
          accept=".xlsx,.xls,.csv"
          beforeUpload={(file) => {
            handleImport(file)
            return false
          }}
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} loading={importLoading}>
            选择文件
          </Button>
        </Upload>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={
                importResult.successCount > 0 && importResult.errorCount === 0
                  ? 'success'
                  : importResult.errorCount > 0
                  ? 'warning'
                  : 'info'
              }
              message="导入结果"
              description={
                <div>
                  <p>成功导入: {importResult.successCount} 条</p>
                  {importResult.skippedCount > 0 && (
                    <p>跳过重复: {importResult.skippedCount} 条</p>
                  )}
                  {importResult.errorCount > 0 && (
                    <div>
                      <p>导入失败: {importResult.errorCount} 条</p>
                      {importResult.errorMessages.length > 0 && (
                        <div style={{ marginTop: 8, maxHeight: 200, overflow: 'auto' }}>
                          {importResult.errorMessages.map((msg: string, idx: number) => (
                            <div key={idx} style={{ fontSize: 12, color: '#ff4d4f' }}>
                              {msg}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              }
              showIcon
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default BranchesPage
