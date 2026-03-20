import { useState, useEffect, useMemo } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Badge, Avatar, Empty, List } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ProjectOutlined, UserOutlined, TeamOutlined, FileTextOutlined, ThunderboltOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, FilterOutlined, DownOutlined, RightOutlined, InboxOutlined } from '@ant-design/icons'
import { projectsService, type PaginatedResponse } from '../services/projects.service'
import { mrService } from '../services/mr.service'
import { usersService } from '../services/users.service'
import type { Project, MR, User } from '../types'
import './Projects.css'

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [form] = Form.useForm()
  const [projectMRs, setProjectMRs] = useState<Record<string, MR[]>>({})
  const [projectMembers, setProjectMembers] = useState<Record<string, User[]>>({})
  const [darkMode, setDarkMode] = useState(false)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [expandedType, setExpandedType] = useState<Record<string, string>>({})
  const [mrPagination, setMrPagination] = useState<Record<string, { current: number, pageSize: number, total: number }>>({})
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [mrLoading, setMrLoading] = useState<Record<string, boolean>>({})
  const [inactiveProjects, setInactiveProjects] = useState(0)
  const [activeProjects, setActiveProjects] = useState(0)
  const [totalProjects, setTotalProjects] = useState(0)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(false)

  useEffect(() => {
    fetchProjects(pagination.current, pagination.pageSize, 'ACTIVE')
  }, [])

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      setDarkMode(savedMode === 'true')
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        setDarkMode(mode === 'true')
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    const interval = setInterval(() => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode && (mode === 'true') !== darkMode) {
        setDarkMode(mode === 'true')
      }
    }, 500)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [darkMode])

  const fetchProjects = async (page = 1, pageSize = 10, status?: 'ACTIVE' | 'INACTIVE') => {
    try {
      setLoading(true)
      const response = await projectsService.getAll({ page, pageSize, status })
      setProjects(response.data)
      setPagination({ current: response.page, pageSize: response.pageSize, total: response.total })
      setInactiveProjects(response.inactiveProjects || 0)
      setActiveProjects(response.activeProjects || 0)
      setTotalProjects((response.inactiveProjects || 0) + (response.activeProjects || 0))
    } catch (error) {
      message.error('获取项目列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      setUsersLoading(true)
      const response = await usersService.getAll()
      setUsers(response)
    } catch (error) {
      message.error('获取用户列表失败')
    } finally {
      setUsersLoading(false)
    }
  }

  const fetchProjectMRs = async (projectId: string, page = 1, pageSize = 10) => {
    try {
      setMrLoading(prev => ({ ...prev, [projectId]: true }))
      const response = await projectsService.getProjectMRs(projectId, { page, pageSize })
      setProjectMRs(prev => ({
        ...prev,
        [projectId]: response.data
      }))
      setMrPagination(prev => ({
        ...prev,
        [projectId]: { current: response.page, pageSize: response.pageSize, total: response.total }
      }))
    } catch (error) {
      message.error('获取MR列表失败')
    } finally {
      setMrLoading(prev => ({ ...prev, [projectId]: false }))
    }
  }

  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
    setStatusFilter(filter)
    const status = filter === 'ALL' ? undefined : filter
    fetchProjects(1, pagination.pageSize, status)
  }

  const stats = useMemo(() => ({
    total: totalProjects,
    activeProjects,
    inactiveProjects
  }), [activeProjects, inactiveProjects, totalProjects])

  const handleAdd = () => {
    setEditingProject(null)
    form.resetFields()
    fetchUsers()
    setModalVisible(true)
  }

  const handleEdit = (project: Project) => {
    setEditingProject(project)
    form.setFieldsValue(project)
    fetchUsers()
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await projectsService.delete(id)
      message.success('删除成功')
      fetchProjects()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的项目')
      return
    }
    try {
      await Promise.all(selectedRowKeys.map(id => projectsService.delete(id as string)))
      message.success(`成功删除 ${selectedRowKeys.length} 个项目`)
      setSelectedRowKeys([])
      fetchProjects()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  const handleExport = () => {
    const csvContent = [
      ['项目名称', '描述', '负责人', 'MR数量', '成员数', '待评审', '创建时间'].join(','),
      ...projects.map(p => [
        p.name,
        p.description || '',
        p.owner?.username || p.ownerId || '',
        p.mrCount || 0,
        p.memberCount || 0,
        projectMRs[p.id]?.filter(mr => mr.reviewStatus === 'PENDING').length || 0,
        formatDate(p.createdAt)
      ].join(','))
    ].join('\n')
    
    const BOM = '\uFEFF'
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `projects_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    message.success('导出成功')
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingProject) {
        await projectsService.update(editingProject.id, values)
        message.success('更新成功')
      } else {
        await projectsService.create(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchProjects()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) {
      return '今天'
    } else if (diffDays === 1) {
      return '昨天'
    } else if (diffDays < 7) {
      return `${diffDays}天前`
    } else if (diffDays < 30) {
      return `${Math.floor(diffDays / 7)}周前`
    } else {
      return date.toLocaleDateString()
    }
  }

  const getReviewStatusTag = (status: string) => {
    const statusConfig: Record<string, { color: string; text: string; icon: React.ReactNode }> = {
      PENDING: { color: 'orange', text: '待评审', icon: <ClockCircleOutlined /> },
      APPROVED_WITH_MOUSE: { color: 'blue', text: '已通过(带意见)', icon: <CheckCircleOutlined /> },
      APPROVED_AND_RELEASED: { color: 'green', text: '已通过并发布', icon: <CheckCircleOutlined /> },
      REJECTED: { color: 'red', text: '已拒绝', icon: <CloseCircleOutlined /> },
      ARCHIVED: { color: 'default', text: '已归档', icon: <EyeOutlined /> }
    }
    const config = statusConfig[status] || statusConfig.PENDING
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    )
  }

  const handleExpandClick = async (projectId: string, type: string) => {
    const isExpanded = expandedRowKeys.includes(projectId) && expandedType[projectId] === type
    if (isExpanded) {
      setExpandedRowKeys([])
      setExpandedType({})
    } else {
      if (type === 'mr' || type === 'pending') {
        await fetchProjectMRs(projectId, 1, 10)
      }
      
      if (type === 'member') {
        if (!projectMembers[projectId] || projectMembers[projectId].length === 0) {
          try {
            const members = await projectsService.getMembers(projectId)
            setProjectMembers(prev => ({
              ...prev,
              [projectId]: members
            }))
          } catch (error) {
            message.error('获取成员详细信息失败')
          }
        }
      }
      
      setExpandedRowKeys([projectId])
      setExpandedType({ [projectId]: type })
    }
  }

  const renderMRList = (mrs: MR[], projectId: string) => {
    const pagination = mrPagination[projectId] || { current: 1, pageSize: 10, total: 0 }
    const loading = mrLoading[projectId]
    
    const calculateDaysAgo = (createdAt: string) => {
      const created = new Date(createdAt)
      const now = new Date()
      const diffTime = now.getTime() - created.getTime()
      const days = (diffTime / (1000 * 60 * 60 * 24)).toFixed(1)
      return days
    }
    
    const handlePageChange = async (page: number, pageSize: number) => {
      await fetchProjectMRs(projectId, page, pageSize)
    }

    const handleExportMRs = async () => {
      try {
        message.loading({ content: '正在导出MR数据...', key: 'exportMRs' })
        const response = await projectsService.getProjectMRs(projectId, { page: 1, pageSize: pagination.total })
        const allMRs = response.data
        
        const csvContent = [
          ['MR描述', 'MR链接', '单号', '类型', '状态', '创建人', '创建时长'].join(','),
          ...allMRs.map(mr => [
            mr.description || '',
            mr.mrUrl || '',
            mr.arOrDtsNumbers?.join('; ') || '',
            mr.mrTypes?.join('; ') || '',
            mr.reviewStatus || '',
            mr.creator?.username || mr.createdBy || '',
            mr.createdAt ? calculateDaysAgo(mr.createdAt) + '天前' : ''
          ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
        ].join('\n')
        
        const BOM = '\uFEFF'
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        const projectName = projects.find(p => p.id === projectId)?.name || projectId
        link.download = `${projectName}_MRs_${new Date().toISOString().split('T')[0]}.csv`
        link.click()
        message.success({ content: '导出成功', key: 'exportMRs' })
      } catch (error) {
        message.error({ content: '导出失败', key: 'exportMRs' })
      }
    }
    
    return (
      <div style={{ padding: '16px 0' }}>
        <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>
          <span>关联MR明细 (共{pagination.total}条)</span>
        </div>
        <Table
          dataSource={mrs}
          loading={loading}
          columns={[
            {
              title: 'MR描述',
              dataIndex: 'description',
              key: 'description',
              render: (text: string, record: MR) => (
                <a href={record.mrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#1890ff' }}>
                  {text}
                </a>
              )
            },
            {
              title: '单号',
              dataIndex: 'arOrDtsNumbers',
              key: 'arOrDtsNumbers',
              render: (numbers: string[]) => numbers?.join(', ') || ''
            },
            {
              title: '类型',
              dataIndex: 'mrTypes',
              key: 'mrTypes',
              render: (types: string[]) => types?.join(', ') || ''
            },
            {
              title: '状态',
              dataIndex: 'reviewStatus',
              key: 'reviewStatus',
              render: (status: string) => {
                const statusConfig: Record<string, { text: string; color: string }> = {
                  PENDING: { text: '待评审', color: 'orange' },
                  APPROVED_WITH_MOUSE: { text: '已通过(带意见)', color: 'blue' },
                  APPROVED_AND_RELEASED: { text: '已通过并发布', color: 'green' },
                  REJECTED: { text: '已拒绝', color: 'red' },
                  ARCHIVED: { text: '已归档', color: 'default' }
                }
                const config = statusConfig[status] || statusConfig.PENDING
                return (
                  <Tag color={config.color} style={{ margin: 0 }}>
                    {config.text}
                  </Tag>
                )
              }
            },
            {
              title: '创建人',
              dataIndex: 'createdBy',
              key: 'createdBy',
              render: (createdBy: string, record: MR) => {
                const creatorName = record.creator?.username || createdBy || '-'
                const creatorId = record.creator?.id || createdBy || ''
                return `${creatorName}(${creatorId})`
              }
            },
            {
              title: '创建时长',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (createdAt: string) => {
                const daysAgo = createdAt ? calculateDaysAgo(createdAt) : '0'
                return `${daysAgo}天前`
              }
            }
          ]}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            onChange: handlePageChange,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`
          }}
          size="small"
          rowKey="id"
          style={{ marginBottom: '16px' }}
        />
      </div>
    )
  }

  const renderMemberList = (members: User[], projectId: string) => {
    const memberList = projectMembers[projectId] || members
    if (!memberList || memberList.length === 0) {
      return null
    }
    
    const columns = [
      {
        title: '成员',
        dataIndex: 'username',
        key: 'username',
        width: 150,
        render: (username: string, record: User) => (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Avatar size={32} icon={<UserOutlined />} style={{ marginRight: '8px' }} />
            <div>
              <div style={{ fontWeight: 'bold' }}>{username}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{record.id}</div>
            </div>
          </div>
        ),
      },
      {
        title: 'MR数量',
        dataIndex: 'mrCount',
        key: 'mrCount',
        width: 100,
        align: 'center' as const,
        render: (count: number) => (
          <Tag color="blue" style={{ margin: 0 }}>
            {count || 0}
          </Tag>
        ),
      },
      {
        title: '责任组PL',
        key: 'pl',
        width: 150,
        render: (_: any, record: User) => {
          if (record.pl) {
            return (
              <Tag color="green" style={{ margin: 0 }}>
                {record.pl.username} ({record.pl.id})
              </Tag>
            )
          }
          return <span style={{ color: '#94a3b8' }}>暂无</span>
        },
      },
      {
        title: 'XM',
        key: 'xm',
        width: 150,
        render: (_: any, record: User) => {
          if (record.xm) {
            return (
              <Tag color="purple" style={{ margin: 0 }}>
                {record.xm.username} ({record.xm.id})
              </Tag>
            )
          }
          return <span style={{ color: '#94a3b8' }}>暂无</span>
        },
      },
    ]
    
    return (
      <div style={{ padding: '16px 0' }}>
        <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>
          项目成员 ({memberList.length}人)
        </div>
        <Table
          dataSource={memberList}
          columns={columns}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`
          }}
          size="small"
          rowKey="email"
          style={{ marginBottom: '16px' }}
        />
      </div>
    )
  }

  const renderPendingReviews = (mrs: MR[], projectId: string) => {
    const pendingMRs = mrs.filter(mr => mr.reviewStatus === 'PENDING')
    if (pendingMRs.length === 0) {
      return null
    }
    
    const calculateDaysAgo = (createdAt: string) => {
      const created = new Date(createdAt)
      const now = new Date()
      const diffTime = now.getTime() - created.getTime()
      const days = (diffTime / (1000 * 60 * 60 * 24)).toFixed(1)
      return days
    }
    
    const sortedMrs = [...pendingMRs].sort((a, b) => {
      const aDate = new Date(a.createdAt || '').getTime()
      const bDate = new Date(b.createdAt || '').getTime()
      return bDate - aDate
    })
    
    const pagination = mrPagination[projectId] || { current: 1, pageSize: 10 }
    const startIndex = (pagination.current - 1) * pagination.pageSize
    const endIndex = startIndex + pagination.pageSize
    const displayMrs = sortedMrs.slice(startIndex, endIndex)
    
    const handlePageChange = (page: number, pageSize: number) => {
      setMrPagination(prev => ({
        ...prev,
        [projectId]: { current: page, pageSize, total: prev[projectId]?.total || 0 }
      }))
    }
    
    return (
      <div style={{ padding: '16px 0' }}>
        <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>
          待评审MR ({pendingMRs.length}条)
        </div>
        <Table
          dataSource={displayMrs}
          columns={[
            {
              title: 'MR描述',
              dataIndex: 'description',
              key: 'description',
              render: (text: string, record: MR) => (
                <a href={record.mrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#1890ff' }}>
                  {text || `MR-${record.id.slice(0, 8)}`}
                </a>
              )
            },
            {
              title: '单号',
              dataIndex: 'arOrDtsNumbers',
              key: 'arOrDtsNumbers',
              render: (numbers: string[]) => numbers?.join(', ') || ''
            },
            {
              title: '类型',
              dataIndex: 'mrTypes',
              key: 'mrTypes',
              render: (types: string[]) => types?.join(', ') || ''
            },
            {
              title: '状态',
              dataIndex: 'reviewStatus',
              key: 'reviewStatus',
              render: () => '待评审'
            },
            {
              title: '创建人',
              dataIndex: 'createdBy',
              key: 'createdBy',
              render: (createdBy: string, record: MR) => {
                const creatorName = record.creator?.username || createdBy || '-'
                const creatorId = record.creator?.id || createdBy || ''
                return `${creatorName}(${creatorId})`
              }
            },
            {
              title: '创建时长',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (createdAt: string) => {
                const daysAgo = createdAt ? calculateDaysAgo(createdAt) : '0'
                return `${daysAgo}天前`
              }
            },
            {
              title: '规划商评',
              dataIndex: 'plannedCommercialReviewDate',
              key: 'plannedCommercialReviewDate',
              render: (date: string) => date ? formatDate(date) : '-'
            },
            {
              title: '规划主干评审',
              dataIndex: 'plannedMainReviewDate',
              key: 'plannedMainReviewDate',
              render: (date: string) => date ? formatDate(date) : '-'
            }
          ]}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pendingMRs.length,
            onChange: handlePageChange,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`
          }}
          size="small"
          rowKey="id"
          style={{ marginBottom: '16px' }}
        />
      </div>
    )
  }

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      fixed: 'left' as const,
      render: (name: string) => (
        <Space>
          <ProjectOutlined style={{ color: '#2563eb' }} />
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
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
      title: '负责人',
      dataIndex: 'owner',
      key: 'owner',
      width: 120,
      render: (owner: User | undefined, record: Project) => owner ? (
        <Tag color="geekblue" style={{ margin: 0 }}>
          {owner.username}({owner.id})
        </Tag>
      ) : <span style={{ color: '#94a3b8' }}>{record.ownerId || '未分配'}</span>,
    },
    {
      title: 'MR数量',
      dataIndex: 'mrCount',
      key: 'mrCount',
      width: 100,
      align: 'center' as const,
      render: (count: number, record: Project) => {
        const isExpanded = expandedRowKeys.includes(record.id) && expandedType[record.id] === 'mr'
        return (
          <div 
            className="expandable-cell-apple"
            onClick={() => handleExpandClick(record.id, 'mr')}
          >
            <span className="expandable-count">{count}</span>
            <span className="expandable-arrow">{isExpanded ? '▾' : '▸'}</span>
          </div>
        )
      }
    },
    {
      title: '成员数',
      dataIndex: 'memberCount',
      key: 'memberCount',
      width: 100,
      align: 'center' as const,
      render: (count: number, record: Project) => {
        const isExpanded = expandedRowKeys.includes(record.id) && expandedType[record.id] === 'member'
        return (
          <div 
            className="expandable-cell-apple"
            onClick={() => handleExpandClick(record.id, 'member')}
          >
            <span className="expandable-count">{count}</span>
            <span className="expandable-arrow">{isExpanded ? '▾' : '▸'}</span>
          </div>
        )
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center' as const,
      render: (status: string) => {
        const statusMap: Record<string, { text: string, color: string }> = {
          ACTIVE: { text: '活跃', color: 'green' },
          INACTIVE: { text: '归档', color: 'default' }
        }
        return (
          <Tag color={statusMap[status]?.color || 'default'} style={{ margin: 0 }}>
            {statusMap[status]?.text || status}
          </Tag>
        )
      }
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      sorter: (a: Project, b: Project) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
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
      render: (_: any, record: Project) => (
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
          <Button 
            type="link" 
            size="small" 
            icon={<ExportOutlined />} 
            onClick={() => handleExportProjectMRs(record.id, record.name)}
            style={{ padding: '0 4px' }}
            disabled={!record.mrCount || record.mrCount === 0}
          >
            导出
          </Button>
        </Space>
      ),
    },
  ]

  const handleExportProjectMRs = async (projectId: string, projectName: string) => {
    try {
      message.loading({ content: '正在导出MR数据...', key: 'exportMRs' })
      const response = await projectsService.getProjectMRs(projectId, { page: 1, pageSize: 10000 })
      const allMRs = response.data
      
      const csvContent = [
        ['MR描述', 'MR链接', '单号', '类型', '状态', '创建人', '创建时长'].join(','),
        ...allMRs.map(mr => [
          mr.description || '',
          mr.mrUrl || '',
          mr.arOrDtsNumbers?.join('; ') || '',
          mr.mrTypes?.join('; ') || '',
          mr.reviewStatus || '',
          mr.creator ? `${mr.creator.username}(${mr.creator.id})` : mr.createdBy || '',
          mr.createdAt ? calculateDaysAgoExport(mr.createdAt) + '天前' : ''
        ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
      ].join('\n')
      
      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${projectName}_MRs_${new Date().toISOString().split('T')[0]}.csv`
      link.click()
      message.success({ content: '导出成功', key: 'exportMRs' })
    } catch (error) {
      message.error({ content: '导出失败', key: 'exportMRs' })
    }
  }

  const calculateDaysAgoExport = (createdAt: string) => {
    const created = new Date(createdAt)
    const now = new Date()
    const diffTime = now.getTime() - created.getTime()
    const days = (diffTime / (1000 * 60 * 60 * 24)).toFixed(1)
    return days
  }

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => {
    const isFiltered = statusFilter !== 'ALL'
    const emptyTitle = isFiltered ? '暂无匹配数据' : '暂无项目数据'
    const emptyDesc = isFiltered 
      ? `当前筛选条件下没有${statusFilter === 'ACTIVE' ? '活跃' : '归档'}项目` 
      : '系统中还没有归档项目，点击上方按钮创建第一个项目'
    
    return (
      <div className="empty-state">
        <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
        </svg>
        <h3 className="empty-state-title">{emptyTitle}</h3>
        <p className="empty-state-description">{emptyDesc}</p>
      </div>
    )
  }

  return (
    <div className={`projects-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="projects-header">
        <div className="projects-header-left">
          <svg className="projects-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
          <h1 className="projects-title">项目管理</h1>
        </div>
        <div className="projects-header-actions">
          {selectedRowKeys.length > 0 && (
            <Popconfirm
              title="批量删除确认"
              description={`确定要删除选中的 ${selectedRowKeys.length} 个项目吗？此操作不可恢复。`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <button className="add-project-btn" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)' }}>
                <DeleteOutlined />
                <span>批量删除 ({selectedRowKeys.length})</span>
              </button>
            </Popconfirm>
          )}
          <button className="add-project-btn" onClick={handleExport} disabled={projects.length === 0}>
            <ExportOutlined />
            <span>导出</span>
          </button>
          <button className="add-project-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增项目</span>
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
          <div className="stat-value">{stats.activeProjects}</div>
          <div className="stat-label">活跃项目</div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'INACTIVE' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('INACTIVE')}
        >
          <div className="stat-icon inactive">
            <InboxOutlined />
          </div>
          <div className="stat-value">{stats.inactiveProjects}</div>
          <div className="stat-label">归档项目</div>
        </div>
        <div 
          className={`stat-card ${statusFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('ALL')}
        >
          <div className="stat-icon projects">
            <ProjectOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">项目总数</div>
        </div>
      </div>

      <div className="projects-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : projects.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="projects-table"
            columns={columns}
            dataSource={projects}
            rowKey="id"
            loading={loading}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              onChange: (page, pageSize) => {
                const status = statusFilter === 'ALL' ? undefined : statusFilter
                fetchProjects(page, pageSize, status)
              },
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
            expandable={{
              expandedRowKeys: expandedRowKeys,
              onExpandedRowsChange: (keys) => {
                if (keys.length === 0) {
                  setExpandedRowKeys([])
                  setExpandedType({})
                }
              },
              expandedRowRender: (record) => {
                const type = expandedType[record.id]
                const mrs = projectMRs[record.id] || []
                
                if (type === 'mr') {
                  return renderMRList(mrs, record.id)
                } else if (type === 'member') {
                  return renderMemberList(record.members || [], record.id)
                } else if (type === 'pending') {
                  return renderPendingReviews(mrs, record.id)
                }
                return null
              },
              expandIcon: () => null,
              expandIconColumnIndex: -1,
              rowExpandable: () => true
            }}
          />
        )}
      </div>

      <Modal
        title={editingProject ? '编辑项目' : '新增项目'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="项目名称"
            name="name"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>
          <Form.Item
            label="项目描述"
            name="description"
          >
            <Input.TextArea placeholder="请输入项目描述" rows={4} />
          </Form.Item>
          <Form.Item
            label="负责人"
            name="ownerId"
          >
            <Select
              placeholder="请选择负责人"
              showSearch
              loading={usersLoading}
              filterOption={(input, option) =>
                (option?.label?.toString() ?? '').toLowerCase().includes(input.toLowerCase())
              }
              options={users.map(user => ({
                label: `${user.username}(${user.email})`,
                value: user.email
              }))}
              allowClear
            />
          </Form.Item>
          {editingProject && (
            <Form.Item
              label="项目状态"
              name="status"
            >
              <Select
                placeholder="请选择项目状态"
                options={[
                  { label: '活跃', value: 'ACTIVE' },
                  { label: '归档', value: 'INACTIVE' }
                ]}
              />
            </Form.Item>
          )}
          <Form.Item>
            <Space style={{ width: '100%' }} direction="vertical">
              <Button type="primary" htmlType="submit" block loading={loading}>
                {editingProject ? '更新' : '创建'}
              </Button>
              {editingProject && (
                editingProject.mrCount === 0 || editingProject.mrCount === undefined ? (
                  <Popconfirm 
                    title="确认删除" 
                    description="确定要删除这个项目吗？此操作不可恢复。" 
                    onConfirm={() => {
                      handleDelete(editingProject.id)
                      setModalVisible(false)
                    }} 
                    okText="确定" 
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <Button 
                      danger 
                      block 
                      icon={<DeleteOutlined />}
                    >
                      删除项目
                    </Button>
                  </Popconfirm>
                ) : (
                  <Tooltip title="项目存在关联MR，无法删除">
                    <Button 
                      danger 
                      block 
                      icon={<DeleteOutlined />}
                      disabled
                    >
                      删除项目
                    </Button>
                  </Tooltip>
                )
              )}
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProjectsPage
