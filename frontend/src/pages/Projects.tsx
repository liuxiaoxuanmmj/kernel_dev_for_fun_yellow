import { useState, useEffect, useRef } from 'react'
import { Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tooltip, Avatar, Card, Statistic, Row, Col } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ProjectOutlined, UserOutlined, ThunderboltOutlined, InboxOutlined, ExportOutlined } from '@ant-design/icons'
import { ProTable } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { projectsService, type PaginatedResponse } from '../services/projects.service'
import { usersService } from '../services/users.service'
import type { Project, MR, User } from '../types'
import { formatMRTypes } from '../utils/formatters'

function ProjectsPage() {
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [form] = Form.useForm()
  const [projectMRs, setProjectMRs] = useState<Record<string, MR[]>>({})
  const [projectMembers, setProjectMembers] = useState<Record<string, User[]>>({})
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [expandedType, setExpandedType] = useState<Record<string, string>>({})
  const [mrPagination, setMrPagination] = useState<Record<string, { current: number, pageSize: number, total: number }>>({})
  const [mrLoading, setMrLoading] = useState<Record<string, boolean>>({})
  const [inactiveProjects, setInactiveProjects] = useState(0)
  const [activeProjects, setActiveProjects] = useState(0)
  const [totalProjects, setTotalProjects] = useState(0)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(false)

  const actionRef = useRef<ActionType>(null)

  const fetchUsers = async () => {
    try {
      setUsersLoading(true)
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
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
    actionRef.current?.reload()
  }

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
      actionRef.current?.reload()
    } catch (error) {
      message.error('删除失败')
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

  const formatDateOnly = (dateString: string) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-')
  }

  /**
   * 导出项目列表为CSV
   */
  const handleExport = async () => {
    try {
      const status = statusFilter === 'ALL' ? undefined : statusFilter
      
      // 获取所有数据（设置较大的pageSize）
      const response = await projectsService.getAll({ page: 1, pageSize: 10000, status })
      const data = response.data
      
      if (data.length === 0) {
        message.warning('暂无数据可导出')
        return
      }
      
      const csvContent = [
        ['项目名称', '描述', '负责人', 'MR数量', '成员数', '创建时间'].join(','),
        ...data.map(p => [
          p.name,
          p.description || '',
          p.owner?.username || p.ownerId || '',
          p.mrCount || 0,
          p.memberCount || 0,
          formatDate(p.createdAt || '')
        ].join(','))
      ].join('\n')
      
      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `projects_${new Date().toISOString().split('T')[0]}.csv`
      link.click()
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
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
        const projectName = mrs.find((p: MR) => p.projectId === projectId)?.description?.slice(0, 20) || projectId
        link.download = `${projectName}_MRs_${new Date().toISOString().split('T')[0]}.csv`
        link.click()
        message.success({ content: '导出成功', key: 'exportMRs' })
      } catch (error) {
        message.error({ content: '导出失败', key: 'exportMRs' })
      }
    }
    
    const mrColumns: ProColumns<MR>[] = [
      {
        title: 'MR描述',
        dataIndex: 'description',
        key: 'description',
        width: '40%',
        ellipsis: {
          showTitle: false,
        },
        render: (text: string, record: MR) => (
          <Tooltip
            title={<span style={{ color: '#fff' }}>{text}</span>}
            placement="topLeft"
            color="#1f1f1f"
            styles={{
              root: {
                maxWidth: 'min(500px, 100vw)',
              },
              container: {
                maxHeight: 'min(200px, 50vh)',
                overflow: 'auto',
                wordBreak: 'break-word',
                backgroundColor: '#1f1f1f',
              }
            }}
          >
            <a
              href={record.mrUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#1890ff' }}
            >
              {text}
            </a>
          </Tooltip>
        )
      },
      {
        title: '单号',
        dataIndex: 'arOrDtsNumbers',
        key: 'arOrDtsNumbers',
        width: '15%',
        render: (_: any, record: MR) => {
          // 从 record 中获取实际数据
          const numbers = record.arOrDtsNumbers
          
          // 处理各种类型的问题单号
          let displayText = '-'
          
          try {
            if (Array.isArray(numbers)) {
              // 数组类型
              displayText = numbers
                .filter((n): n is string => typeof n === 'string' && n.trim() !== '')
                .join(', ')
            } else if (typeof numbers === 'string' && numbers) {
              displayText = numbers
            }
          } catch (error) {
            console.error('Error processing arOrDtsNumbers:', error)
          }

          return (
            <Tooltip
              title={<span style={{ color: '#fff' }}>{displayText}</span>}
              placement="topLeft"
              color="#1f1f1f"
              styles={{
                root: {
                  maxWidth: 'min(300px, 80vw)',
                },
                container: {
                  maxHeight: 'min(150px, 40vh)',
                  overflow: 'auto',
                  wordBreak: 'break-all',
                }
              }}
            >
              <span>{displayText}</span>
            </Tooltip>
          )
        }
      },
      {
        title: '类型',
        dataIndex: 'mrTypes',
        key: 'mrTypes',
        width: '15%',
        render: (types: string[]) => formatMRTypes(types)
      },
      {
        title: '状态',
        dataIndex: 'reviewStatus',
        key: 'reviewStatus',
        width: '10%',
        align: 'center',
        render: (status: string) => {
          const statusConfig: Record<string, { text: string; color: string }> = {
            PENDING: { text: '主干待评审', color: 'orange' },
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
        width: '12%',
        render: (createdBy: string, record: MR) => {
          const creatorName = record.User?.username || createdBy || '-'
          const creatorId = record.User?.id || createdBy || ''
          return `${creatorName}(${creatorId})`
        }
      },
      {
        title: '创建时长',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: '8%',
        align: 'center',
        render: (createdAt: string) => {
          const daysAgo = createdAt ? calculateDaysAgo(createdAt) : '0'
          return `${daysAgo}天前`
        }
      }
    ]
    
    return (
      <div style={{ padding: 0, margin: 0 }}>
        <ProTable<MR>
          columns={mrColumns}
          dataSource={mrs}
          loading={loading}
          rowKey="id"
          search={false}
          options={false}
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
    
    const memberColumns: ProColumns<User>[] = [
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
      <div style={{ padding: '0px 0' }}>
        <ProTable<User>
          columns={memberColumns}
          dataSource={memberList}
          rowKey="email"
          search={false}
          options={false}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`
          }}
          size="small"
          style={{ marginBottom: '16px' }}
        />
      </div>
    )
  }

  const handleExportProjectMRs = async (projectId: string, projectName: string) => {
    try {
      message.loading({ content: '正在导出MR数据...', key: 'exportMRs' })
      const response = await projectsService.getProjectMRs(projectId, { page: 1, pageSize: 10000 })
      const allMRs = response.data
      
      const calculateDaysAgoExport = (createdAt: string) => {
        const created = new Date(createdAt)
        const now = new Date()
        const diffTime = now.getTime() - created.getTime()
        const days = (diffTime / (1000 * 60 * 60 * 24)).toFixed(1)
        return days
      }
      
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

  const columns: ProColumns<Project>[] = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      width: '15%',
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
      width: '30%',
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
      title: '负责人',
      dataIndex: 'owner',
      key: 'owner',
      width: '10%',
      align: 'center',
      render: (_: React.ReactNode, record: Project) => record.owner ? (
        <Tag color="geekblue" style={{ margin: 0 }}>
          {record.owner.username}({record.owner.id})
        </Tag>
      ) : <span style={{ color: '#94a3b8' }}>{record.ownerId || '未分配'}</span>,
    },
    {
      title: 'MR数量',
      dataIndex: 'mrCount',
      key: 'mrCount',
      width: '6%',
      align: 'center',
      render: (count: number, record: Project) => {
        const isExpanded = expandedRowKeys.includes(record.id) && expandedType[record.id] === 'mr'
        return (
          <div 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: 6, 
              cursor: 'pointer', 
              padding: '6px 12px', 
              borderRadius: 6,
              transition: 'all 0.2s ease',
            }}
            onClick={() => handleExpandClick(record.id, 'mr')}
          >
            <span style={{ fontSize: 15, fontWeight: 500 }}>{count}</span>
            <span style={{ fontSize: 10, opacity: 0.5 }}>{isExpanded ? '▾' : '▸'}</span>
          </div>
        )
      }
    },
    {
      title: '成员数',
      dataIndex: 'memberCount',
      key: 'memberCount',
      width: '6%',
      align: 'center',
      render: (count: number, record: Project) => {
        const isExpanded = expandedRowKeys.includes(record.id) && expandedType[record.id] === 'member'
        return (
          <div 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: 6, 
              cursor: 'pointer', 
              padding: '6px 12px', 
              borderRadius: 6,
              transition: 'all 0.2s ease',
            }}
            onClick={() => handleExpandClick(record.id, 'member')}
          >
            <span style={{ fontSize: 15, fontWeight: 500 }}>{count}</span>
            <span style={{ fontSize: 10, opacity: 0.5 }}>{isExpanded ? '▾' : '▸'}</span>
          </div>
        )
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '6%',
      align: 'center',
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
      width: '8%',
      align: 'center',
      sorter: (a: Project, b: Project) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
      render: (date: string) => (
        <Tooltip title={formatDate(date)}>
          <span>{formatDateOnly(date)}</span>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: '19%',
      render: (_, record: Project) => (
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

  return (
    <div style={{ padding: 24 }}>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'ACTIVE' ? '#52c41a' : undefined,
              background: 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
            }}
            onClick={() => handleStatusFilter('ACTIVE')}
          >
            <Statistic 
              title="活跃项目" 
              value={activeProjects} 
              prefix={<ThunderboltOutlined style={{ color: '#52c41a' }} />}
              styles={{ content: { color: '#52c41a' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'INACTIVE' ? '#8c8c8c' : undefined,
              background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
            }}
            onClick={() => handleStatusFilter('INACTIVE')}
          >
            <Statistic 
              title="归档项目" 
              value={inactiveProjects} 
              prefix={<InboxOutlined style={{ color: '#8c8c8c' }} />}
              styles={{ content: { color: '#8c8c8c' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'ALL' ? '#667eea' : undefined,
              background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
            }}
            onClick={() => handleStatusFilter('ALL')}
          >
            <Statistic 
              title="项目总数" 
              value={totalProjects} 
              prefix={<ProjectOutlined style={{ color: '#667eea' }} />}
              styles={{ content: { color: '#667eea' } }}
            />
          </Card>
        </Col>
      </Row>

      {/* 表格 */}
      <ProTable<Project>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        headerTitle="项目管理"
        toolBarRender={() => [
          <Button
            key="export"
            icon={<ExportOutlined />}
            onClick={handleExport}
          >
            导出
          </Button>,
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            新增项目
          </Button>,
        ]}
        request={async (params) => {
          const { current, pageSize } = params
          const status = statusFilter === 'ALL' ? undefined : statusFilter
          
          try {
            const response = await projectsService.getAll({ page: current, pageSize, status })
            setInactiveProjects(response.inactiveProjects || 0)
            setActiveProjects(response.activeProjects || 0)
            setTotalProjects((response.inactiveProjects || 0) + (response.activeProjects || 0))
            return {
              data: response.data,
              total: response.total,
              success: true,
            }
          } catch (error) {
            message.error('获取项目列表失败')
            return {
              data: [],
              total: 0,
              success: false,
            }
          }
        }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        search={false}
        options={{
          reload: true,
          density: true,
          setting: true,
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
            }
            return null
          },
          expandIcon: () => null,
          expandIconColumnIndex: -1,
          rowExpandable: () => true
        }}
      />

      <Modal
        title={editingProject ? '编辑项目' : '新增项目'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            try {
              if (editingProject) {
                await projectsService.update(editingProject.id, values)
                message.success('更新成功')
              } else {
                await projectsService.create(values)
                message.success('创建成功')
              }
              setModalVisible(false)
              actionRef.current?.reload()
            } catch (error) {
              message.error('操作失败')
            }
          }}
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
              <Button type="primary" htmlType="submit" block>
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
