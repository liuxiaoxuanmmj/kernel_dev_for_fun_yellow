import { useState, useEffect, useMemo } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Badge, Avatar, Empty } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ProjectOutlined, UserOutlined, TeamOutlined, FileTextOutlined, ThunderboltOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, FilterOutlined, DownOutlined, RightOutlined } from '@ant-design/icons'
import { projectsService } from '../services/projects.service'
import { mrService } from '../services/mr.service'
import type { Project, MR, User } from '../types'
import './Projects.css'

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [form] = Form.useForm()
  const [searchText, setSearchText] = useState('')
  const [filterOwner, setFilterOwner] = useState('')
  const [projectMRs, setProjectMRs] = useState<Record<string, MR[]>>({})
  const [darkMode, setDarkMode] = useState(false)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [expandedType, setExpandedType] = useState<Record<string, string>>({})

  useEffect(() => {
    fetchProjects()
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

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const data = await projectsService.getAll()
      
      const projectMRData: Record<string, MR[]> = {}
      for (const project of data) {
        try {
          const mrs = await mrService.getMRsByProject(project.id)
          projectMRData[project.id] = mrs
        } catch (error) {
          projectMRData[project.id] = []
        }
      }
      
      setProjectMRs(projectMRData)
      
      const projectsWithStats = data.map(project => ({
        ...project,
        mrCount: projectMRData[project.id]?.length || 0,
        memberCount: project.members?.length || 0
      }))
      
      setProjects(projectsWithStats)
    } catch (error) {
      message.error('获取项目列表失败')
    } finally {
      setLoading(false)
    }
  }

  const filteredProjects = useMemo(() => {
    let result = projects
    
    if (searchText) {
      result = result.filter(p => 
        p.name.toLowerCase().includes(searchText.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchText.toLowerCase())
      )
    }
    
    if (filterOwner) {
      result = result.filter(p => 
        p.owner?.username?.toLowerCase().includes(filterOwner.toLowerCase()) ||
        p.ownerId?.toLowerCase().includes(filterOwner.toLowerCase())
      )
    }
    
    return result
  }, [projects, searchText, filterOwner])

  const stats = useMemo(() => ({
    total: projects.length,
    totalMRs: projects.reduce((sum, p) => sum + (p.mrCount || 0), 0),
    totalMembers: projects.reduce((sum, p) => sum + (p.memberCount || 0), 0),
    activeProjects: projects.filter(p => {
      const mrs = projectMRs[p.id] || []
      const recentMRs = mrs.filter(mr => {
        const created = new Date(mr.createdAt || '')
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        return created > weekAgo
      })
      return recentMRs.length > 0
    }).length
  }), [projects, projectMRs])

  const handleAdd = () => {
    setEditingProject(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (project: Project) => {
    setEditingProject(project)
    form.setFieldsValue(project)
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
      ...filteredProjects.map(p => [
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

  const handleExpandClick = (projectId: string, type: string) => {
    if (expandedRowKeys.includes(projectId) && expandedType[projectId] === type) {
      setExpandedRowKeys([])
      setExpandedType({})
    } else {
      setExpandedRowKeys([projectId])
      setExpandedType({ [projectId]: type })
    }
  }

  const renderMRList = (mrs: MR[]) => {
    if (mrs.length === 0) {
      return <Empty description="暂无MR记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
    }
    return (
      <div className="expand-content">
        <div className="expand-list">
          {mrs.map(mr => (
            <div key={mr.id} className="expand-item">
              <div className="expand-item-header">
                <div className="expand-item-title">
                  <FileTextOutlined className="expand-item-icon" />
                  <a href={mr.mrUrl} target="_blank" rel="noopener noreferrer" className="mr-link">
                    {mr.description || `MR-${mr.id.slice(0, 8)}`}
                  </a>
                </div>
                {getReviewStatusTag(mr.reviewStatus)}
              </div>
              <div className="expand-item-meta">
                <span className="meta-item">
                  <UserOutlined /> {mr.creator?.username || mr.createdBy}
                </span>
                <span className="meta-item">
                  <ClockCircleOutlined /> {formatDate(mr.createdAt || '')}
                </span>
                {mr.arOrDtsNumbers && mr.arOrDtsNumbers.length > 0 && (
                  <span className="meta-item">
                    <Tag color="purple">{mr.arOrDtsNumbers.join(', ')}</Tag>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderMemberList = (members: User[]) => {
    if (!members || members.length === 0) {
      return <Empty description="暂无成员" image={Empty.PRESENTED_IMAGE_SIMPLE} />
    }
    return (
      <div className="expand-content">
        <div className="expand-list member-list">
          {members.map(member => (
            <div key={member.id} className="expand-item member-item">
              <Avatar size={40} icon={<UserOutlined />} className="member-avatar" />
              <div className="member-info">
                <div className="member-name">{member.username}</div>
                <div className="member-meta">
                  <span>{member.email || '暂无邮箱'}</span>
                  <Tag color="blue" style={{ marginLeft: 8 }}>{member.role}</Tag>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderPendingReviews = (mrs: MR[]) => {
    const pendingMRs = mrs.filter(mr => mr.reviewStatus === 'PENDING')
    if (pendingMRs.length === 0) {
      return <Empty description="暂无待评审MR" image={Empty.PRESENTED_IMAGE_SIMPLE} />
    }
    return (
      <div className="expand-content">
        <div className="expand-list">
          {pendingMRs.map(mr => (
            <div key={mr.id} className="expand-item pending-item">
              <div className="expand-item-header">
                <div className="expand-item-title">
                  <ClockCircleOutlined className="expand-item-icon pending-icon" />
                  <a href={mr.mrUrl} target="_blank" rel="noopener noreferrer" className="mr-link">
                    {mr.description || `MR-${mr.id.slice(0, 8)}`}
                  </a>
                </div>
                <Tag color="orange" icon={<ClockCircleOutlined />}>待评审</Tag>
              </div>
              <div className="expand-item-meta">
                <span className="meta-item">
                  <UserOutlined /> {mr.creator?.username || mr.createdBy}
                </span>
                <span className="meta-item">
                  <ClockCircleOutlined /> {formatDate(mr.createdAt || '')}
                </span>
                {mr.plannedCommercialReviewDate && (
                  <span className="meta-item highlight">
                    <ThunderboltOutlined /> 规划商评: {formatDate(mr.plannedCommercialReviewDate)}
                  </span>
                )}
                {mr.plannedMainReviewDate && (
                  <span className="meta-item highlight">
                    <ThunderboltOutlined /> 规划主干评审: {formatDate(mr.plannedMainReviewDate)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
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
          {owner.username}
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
      title: '待评审',
      key: 'pendingReviews',
      width: 100,
      align: 'center' as const,
      render: (_: any, record: Project) => {
        const mrs = projectMRs[record.id] || []
        const pendingCount = mrs.filter(mr => mr.reviewStatus === 'PENDING').length
        const isExpanded = expandedRowKeys.includes(record.id) && expandedType[record.id] === 'pending'
        return (
          <div 
            className="expandable-cell-apple"
            onClick={() => handleExpandClick(record.id, 'pending')}
          >
            <span className="expandable-count">{pendingCount}</span>
            <span className="expandable-arrow">{isExpanded ? '▾' : '▸'}</span>
          </div>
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
          <Popconfirm 
            title="确认删除" 
            description="确定要删除这个项目吗？此操作不可恢复。" 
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

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
      </svg>
      <h3 className="empty-state-title">暂无项目数据</h3>
      <p className="empty-state-description">系统中还没有项目，点击下方按钮创建第一个项目</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增项目</span>
      </button>
    </div>
  )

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
          <button className="add-project-btn" onClick={handleExport} disabled={filteredProjects.length === 0}>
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
        <div className="stat-card">
          <div className="stat-icon projects">
            <ProjectOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">项目总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon mrs">
            <FileTextOutlined />
          </div>
          <div className="stat-value">{stats.totalMRs}</div>
          <div className="stat-label">MR总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon members">
            <TeamOutlined />
          </div>
          <div className="stat-value">{stats.totalMembers}</div>
          <div className="stat-label">成员总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon active">
            <ThunderboltOutlined />
          </div>
          <div className="stat-value">{stats.activeProjects}</div>
          <div className="stat-label">活跃项目</div>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <div className="filter-input-wrapper">
              <SearchOutlined className="filter-input-icon" />
              <input
                type="text"
                className="filter-input"
                placeholder="搜索项目名称或描述"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
              {searchText && (
                <button className="filter-input-clear" onClick={() => setSearchText('')}>
                  ×
                </button>
              )}
            </div>
          </div>
          <div className="filter-item">
            <div className="filter-input-wrapper">
              <UserOutlined className="filter-input-icon" />
              <input
                type="text"
                className="filter-input"
                placeholder="筛选负责人"
                value={filterOwner}
                onChange={(e) => setFilterOwner(e.target.value)}
              />
              {filterOwner && (
                <button className="filter-input-clear" onClick={() => setFilterOwner('')}>
                  ×
                </button>
              )}
            </div>
          </div>
          {(searchText || filterOwner) && (
            <div className="filter-item filter-item-reset">
              <button className="filter-reset-btn" onClick={() => { setSearchText(''); setFilterOwner('') }}>
                <ReloadOutlined />
                <span>重置</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="projects-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : filteredProjects.length === 0 && projects.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="projects-table"
            columns={columns}
            dataSource={filteredProjects}
            rowKey="id"
            loading={false}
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
                  return renderMRList(mrs)
                } else if (type === 'member') {
                  return renderMemberList(record.members || [])
                } else if (type === 'pending') {
                  return renderPendingReviews(mrs)
                }
                return null
              },
              expandIcon: () => null,
              rowExpandable: () => true
            }}
          />
        )}
      </div>

      <Modal 
        className="projects-modal"
        title={
          <Space>
            <ProjectOutlined style={{ color: '#2563eb' }} />
            <span>{editingProject ? '编辑项目' : '新增项目'}</span>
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
            label="项目名称" 
            name="name" 
            rules={[
              { required: true, message: '请输入项目名称' },
              { min: 2, message: '项目名称至少2个字符' },
              { max: 50, message: '项目名称最多50个字符' },
            ]}
          >
            <Input 
              placeholder="请输入项目名称" 
              prefix={<ProjectOutlined style={{ color: '#94a3b8' }} />}
            />
          </Form.Item>
          
          <Form.Item label="项目描述" name="description">
            <Input.TextArea 
              placeholder="请输入项目描述（可选）" 
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>
          
          <Form.Item label="负责人工号" name="ownerId">
            <Input 
              placeholder="请输入负责人工号" 
              prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                {editingProject ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProjectsPage
