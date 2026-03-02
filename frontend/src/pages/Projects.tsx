import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, message, Space, 
  Popconfirm, Card, List, Typography, Pagination } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, 
  ProjectOutlined, UserOutlined, DownOutlined, UpOutlined } from '@ant-design/icons'
import { projectsService } from '../services/projects.service'
import { mrService } from '../services/mr.service'
import type { Project, MR } from '../types'

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [form] = Form.useForm()
  const [sortedInfo, setSortedInfo] = useState<any>({
    order: 'descend',
    field: 'updatedAt',
  })
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [projectMRs, setProjectMRs] = useState<Record<string, MR[]>>({})
  const [mrPagination, setMrPagination] = useState<Record<string, { current: number, pageSize: number }>>({})

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      let data = await projectsService.getAll()
      
      // 为每个项目获取MR数据
      const projectMRData: Record<string, MR[]> = {}
      for (const project of data) {
        try {
          const mrs = await mrService.getMRsByProject(project.id)
          const sortedMrs = mrs.sort((a, b) => {
            const aDate = new Date(a.createdAt || '').getTime()
            const bDate = new Date(b.createdAt || '').getTime()
            return bDate - aDate
          })
          projectMRData[project.id] = sortedMrs
        } catch (error) {
          projectMRData[project.id] = []
        }
      }
      
      // 将MR数据存储到状态中
      setProjectMRs(projectMRData)
      
      // 将MR数量添加到项目数据中
      data = data.map(project => ({
        ...project,
        mrCount: projectMRData[project.id]?.length || 0
      }))
      
      // 根据排序信息对项目进行排序
      if (sortedInfo.field) {
        data = data.sort((a, b) => {
          const aValue = a[sortedInfo.field as keyof Project]
          const bValue = b[sortedInfo.field as keyof Project]
          
          if (sortedInfo.field === 'updatedAt' || sortedInfo.field === 'createdAt') {
            const aDate = new Date(aValue as string).getTime()
            const bDate = new Date(bValue as string).getTime()
            return sortedInfo.order === 'ascend' ? aDate - bDate : bDate - aDate
          }
          
          if (typeof aValue === 'string' && typeof bValue === 'string') {
            return sortedInfo.order === 'ascend' 
              ? aValue.localeCompare(bValue) 
              : bValue.localeCompare(aValue)
          }
          
          return 0
        })
      }
      
      setProjects(data)
    } catch (error) {
      message.error('获取项目列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchProjectMRs = async (projectId: string) => {
    try {
      const mrs = await mrService.getMRsByProject(projectId)
      
      const sortedMrs = mrs.sort((a, b) => {
        const aDate = new Date(a.createdAt || '').getTime()
        const bDate = new Date(b.createdAt || '').getTime()
        return bDate - aDate
      })
      
      setProjectMRs(prev => ({
        ...prev,
        [projectId]: sortedMrs
      }))
    } catch (error) {
      message.error('获取MR列表失败')
    }
  }

  const handleExpand = async (projectId: string) => {
    const isExpanded = expandedRowKeys.includes(projectId)
    if (isExpanded) {
      setExpandedRowKeys(expandedRowKeys.filter(id => id !== projectId))
    } else {
      // 只有在没有MR数据时才获取
      if (!projectMRs[projectId] || projectMRs[projectId].length === 0) {
        await fetchProjectMRs(projectId)
      }
      
      // 初始化分页状态
      if (!mrPagination[projectId]) {
        setMrPagination(prev => ({
          ...prev,
          [projectId]: { current: 1, pageSize: 10 }
        }))
      }
      
      // 延迟设置展开状态，确保数据加载完成
      setTimeout(() => {
        setExpandedRowKeys(prev => [...prev, projectId])
      }, 100)
    }
  }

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

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      sortOrder: sortedInfo.field === 'name' ? sortedInfo.order : null,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '负责人',
      dataIndex: 'owner',
      key: 'owner',
      sorter: (a: Project, b: Project) => {
        const aOwner = a.owner?.username || ''
        const bOwner = b.owner?.username || ''
        return aOwner.localeCompare(bOwner)
      },
      sortOrder: sortedInfo.field === 'owner' ? sortedInfo.order : null,
      render: (owner: any) => owner ? `${owner.username} (${owner.id})` : '-',
    },
    {
      title: '成员数量',
      dataIndex: 'members',
      key: 'members',
      sorter: (a: Project, b: Project) => {
        const aCount = a.members?.length || 0
        const bCount = b.members?.length || 0
        return aCount - bCount
      },
      sortOrder: sortedInfo.field === 'members' ? sortedInfo.order : null,
      render: (members: any[]) => members?.length || 0,
    },
    {
      title: 'MR数量',
      dataIndex: 'mrCount',
      key: 'mrCount',
      sorter: (a: any, b: any) => {
        const aCount = a.mrCount || 0
        const bCount = b.mrCount || 0
        return aCount - bCount
      },
      sortOrder: sortedInfo.field === 'mrCount' ? sortedInfo.order : null,
      render: (_: any, record: Project) => {
        const mrCount = record.mrCount || 0
        return (
          <Button 
            type="link" 
            onClick={() => handleExpand(record.id)}
          >
            {mrCount} {expandedRowKeys.includes(record.id) ? <UpOutlined /> : <DownOutlined />}
          </Button>
        )
      },
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      sorter: true,
      sortOrder: sortedInfo.field === 'updatedAt' ? sortedInfo.order : null,
      render: (updatedAt: string) => {
        if (!updatedAt) return '-'
        const date = new Date(updatedAt)
        return date.toLocaleString()
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Project) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description="确定要删除这个项目吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>项目管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增项目
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={projects}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
        onChange={(pagination, filters, sorter) => {
          setSortedInfo({
            order: Array.isArray(sorter) ? sorter[0]?.order : sorter.order,
            field: Array.isArray(sorter) ? sorter[0]?.field : sorter.field,
          })
        }}
        expandable={{
          expandedRowRender: (record: Project) => {
            const mrs = projectMRs[record.id] || []
            
            if (mrs.length === 0) {
              return null
            }
            
            const calculateDaysAgo = (createdAt: string) => {
              const created = new Date(createdAt)
              const now = new Date()
              const diffTime = now.getTime() - created.getTime()
              const days = (diffTime / (1000 * 60 * 60 * 24)).toFixed(1)
              return days
            }
            
            const sortedMrs = [...mrs].sort((a, b) => {
              const aDate = new Date(a.createdAt || '').getTime()
              const bDate = new Date(b.createdAt || '').getTime()
              return bDate - aDate
            })
            
            const pagination = mrPagination[record.id] || { current: 1, pageSize: 10 }
            const startIndex = (pagination.current - 1) * pagination.pageSize
            const endIndex = startIndex + pagination.pageSize
            const displayMrs = sortedMrs.slice(startIndex, endIndex)
            
            return (
              <div style={{ padding: '16px 0' }}>
                <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>
                  关联MR明细 ({mrs.length}条)
                </div>
                <Table
                  dataSource={displayMrs}
                  columns={[
                    {
                      title: 'MR描述',
                      dataIndex: 'description',
                      key: 'description',
                      render: (text: string, record: MR) => (
                        <Typography.Link href={record.mrUrl} target="_blank" style={{ color: '#1890ff' }}>
                          {text}
                        </Typography.Link>
                      )
                    },
                    {
                      title: '单号',
                      dataIndex: 'arOrDtsNumbers',
                      key: 'arOrDtsNumbers',
                      render: (numbers: string[]) => {
                        if (!numbers || numbers.length === 0) return '-';
                        return numbers.join(', ');
                      }
                    },
                    {
                      title: '类型',
                      dataIndex: 'mrType',
                      key: 'mrType',
                      render: (types: string[]) => types.join(', ')
                    },
                    {
                      title: '状态',
                      dataIndex: 'reviewStatus',
                      key: 'reviewStatus'
                    },
                    {
                      title: '创建人',
                      dataIndex: 'createdBy',
                      key: 'createdBy',
                      render: (createdBy: string, record: MR) => {
                        const creatorName = record.creator?.username || createdBy || '-'
                        return creatorName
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
                  pagination={false}
                  size="small"
                  rowKey="id"
                />
                {sortedMrs.length > pagination.pageSize && (
                  <div style={{ marginTop: '16px', textAlign: 'center' }}>
                    <Pagination
                      current={pagination.current}
                      pageSize={pagination.pageSize}
                      total={sortedMrs.length}
                      onChange={(page, pageSize) => {
                        setMrPagination(prev => ({
                          ...prev,
                          [record.id]: { current: page, pageSize: pageSize || 10 }
                        }))
                      }}
                      showSizeChanger
                      showTotal={(total) => `共 ${total} 条`}
                    />
                  </div>
                )}
              </div>
            )
          },
          expandedRowKeys,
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
            label="负责人工号"
            name="ownerId"
          >
            <Input placeholder="请输入负责人工号" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingProject ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProjectsPage
