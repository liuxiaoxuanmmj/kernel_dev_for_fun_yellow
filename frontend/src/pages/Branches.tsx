import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, BranchesOutlined, LinkOutlined } from '@ant-design/icons'
import { branchesService } from '../services/branches.service'
import { projectsService } from '../services/projects.service'
import { usersService } from '../services/users.service'
import type { Branch, User, Project } from '../types'
import { BRANCH_TYPE_OPTIONS, BRANCH_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatBranchType } from '../utils/formatters'

function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [filterType, setFilterType] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [form] = Form.useForm()

  useEffect(() => {
    fetchBranches()
    fetchUsers()
  }, [])

  const fetchBranches = async () => {
    try {
      setLoading(true)
      const data = await branchesService.getAll()
      let filtered = data
      if (filterType) {
        filtered = filtered.filter(b => b.type === filterType)
      }
      if (filterStatus) {
        filtered = filtered.filter(b => b.status === filterStatus)
      }
      setBranches(filtered)
    } catch (error) {
      message.error('获取分支列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const data = await usersService.getAll()
      setUsers(data)
    } catch (error) {
      message.error('获取用户列表失败')
    }
  }

  const handleAdd = () => {
    setEditingBranch(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch)
    form.setFieldsValue(branch)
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
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color="blue">{formatBranchType(type)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: 'PM Owner',
      dataIndex: 'pmOwner',
      key: 'pmOwner',
      render: (pmOwner: User) => pmOwner?.username || '-',
    },
    {
      title: 'Wiki链接',
      dataIndex: 'wikiUrl',
      key: 'wikiUrl',
      render: (url: string) => url ? <a href={url} target="_blank" rel="noopener noreferrer"><LinkOutlined /> Wiki</a> : '-',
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
      render: (_: any, record: Branch) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除" description="确定要删除这个分支吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger icon={<DeleteOutlined />}>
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
        <h1>分支管理</h1>
        <Space>
          <Select placeholder="筛选类型" style={{ width: 150 }} allowClear onChange={setFilterType}>
            {BRANCH_TYPE_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选状态" style={{ width: 150 }} allowClear onChange={setFilterStatus}>
            {BRANCH_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增分支
          </Button>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={branches}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal title={editingBranch ? '编辑分支' : '新增分支'} open={modalVisible} onCancel={() => setModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="分支名称" name="name" rules={[{ required: true, message: '请输入分支名称' }]}>
            <Input placeholder="请输入分支名称" />
          </Form.Item>
          <Form.Item label="分支类型" name="type" rules={[{ required: true, message: '请选择分支类型' }]}>
            <Select placeholder="请选择分支类型">
              {BRANCH_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="分支状态" name="status" rules={[{ required: true, message: '请选择分支状态' }]}>
            <Select placeholder="请选择分支状态">
              {BRANCH_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="描述" name="description">
            <Input.TextArea placeholder="请输入分支描述" rows={4} />
          </Form.Item>
          <Form.Item label="PM Owner" name="pmOwnerId">
            <Select placeholder="请选择PM Owner" allowClear>
              {users.map(user => (
                <Select.Option key={user.id} value={user.id}>{user.username}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="Wiki URL" name="wikiUrl">
            <Input placeholder="请输入Wiki URL" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingBranch ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default BranchesPage
