import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, message, Space, Tag, Popconfirm, Card, List, Typography } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ProjectOutlined, UserOutlined, DownOutlined, UpOutlined } from '@ant-design/icons'
import { projectsService } from '../services/projects.service'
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

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      let data = await projectsService.getAll()
      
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
      // 这里需要调用后端API获取项目的MR列表
      // 暂时模拟数据
      const mrs: MR[] = [
        {
          id: '1',
          arOrDtsNumbers: ['AR000001'],
          projectId: projectId,
          description: '测试MR 1',
          mrUrl: 'https://example.com/mr/1',
          mrType: ['HIONE_DEV'],
          selfTestResult: '自测通过',
          problemType: 'STSTABILITY',
          impactFactors: ['PERFORMANCE'],
          createdBy: 'TEST001',
          reviewType: '代码评审',
          reviewStatus: 'PENDING'
        },
        {
          id: '2',
          arOrDtsNumbers: ['AR000002'],
          projectId: projectId,
          description: '测试MR 2',
          mrUrl: 'https://example.com/mr/2',
          mrType: ['HIONE_MAIN'],
          selfTestResult: '自测通过',
          problemType: 'PERFORMANCE',
          impactFactors: ['POWER'],
          createdBy: 'TEST001',
          reviewType: '代码评审',
          reviewStatus: 'APPROVED'
        }
      ]
      setProjectMRs(prev => ({
        ...prev,
        [projectId]: mrs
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
      // 先获取MR数据，然后展开
      await fetchProjectMRs(projectId)
      setExpandedRowKeys([...expandedRowKeys, projectId])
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
        const mrCount = projectMRs[record.id]?.length || 2 // 暂时使用模拟数据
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
      sortOrder: sortedInfo.field === 'updatedAt' ? sortedInfo.order : 'descend',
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
        onSort={(pagination, filters, sorter) => {
          setSortedInfo({
            order: sorter.order,
            field: sorter.field,
          })
        }}
        expandable={{
          expandedRowRender: (record: Project) => {
            const mrs = projectMRs[record.id] || []
            return (
              <Card style={{ margin: '16px 0' }} title="关联MR明细">
                <List
                  dataSource={mrs}
                  renderItem={(mr) => (
                    <List.Item>
                      <List.Item.Meta
                        title={
                          <Typography.Link href={mr.mrUrl} target="_blank">
                            {mr.description}
                          </Typography.Link>
                        }
                        description={`AR/DTS: ${mr.arOrDtsNumbers.join(', ')} | 状态: ${mr.reviewStatus} | 类型: ${mr.mrType.join(', ')}`}
                      />
                    </List.Item>
                  )}
                />
              </Card>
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
