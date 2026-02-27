import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons'
import { usersService } from '../services/users.service'
import type { User } from '../types'
import { ROLE_OPTIONS, getRoleLabel, getRoleColor } from '../utils/roleMapping'

function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [form] = Form.useForm()
  const [filters, setFilters] = useState({
    id: '',
    username: '',
    role: ''
  })

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    // 应用筛选逻辑
    let filtered = users
    
    if (filters.id) {
      filtered = filtered.filter(user => 
        user.id.toLowerCase().includes(filters.id.toLowerCase())
      )
    }
    
    if (filters.username) {
      filtered = filtered.filter(user => 
        user.username.toLowerCase().includes(filters.username.toLowerCase())
      )
    }
    
    if (filters.role) {
      filtered = filtered.filter(user => 
        user.role === filters.role
      )
    }
    
    setFilteredUsers(filtered)
  }, [users, filters])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const data = await usersService.getAll()
      setUsers(data)
    } catch (error) {
      message.error('获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingUser(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (user: User) => {
    setEditingUser(user)
    form.setFieldsValue(user)
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await usersService.delete(id)
      message.success('删除成功')
      fetchUsers()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingUser) {
        const updateData: any = {}
        if (values.username) updateData.username = values.username
        if (values.email) updateData.email = values.email
        if (values.password && values.password.trim() !== '') updateData.password = values.password
        if (values.role) updateData.role = values.role
        
        await usersService.update(editingUser.id, updateData)
        message.success('更新成功')
      } else {
        await usersService.create(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchUsers()
    } catch (error: any) {
      console.error('操作失败:', error)
      const errorMessage = error?.response?.data?.message || error?.message || '操作失败，请稍后重试'
      message.error(errorMessage)
    }
  }

  const columns = [
    {
      title: '工号',
      dataIndex: 'id',
      key: 'id',
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="搜索工号"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setFilters({...filters, id: selectedKeys[0] || ''})
            }}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({...filters, id: selectedKeys[0] || ''})
              }}
              icon={<span>🔍</span>}
              size="small"
              style={{ width: 90 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({...filters, id: ''})
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => <span style={{ color: filtered ? '#1890ff' : undefined }}>🔍</span>,
      onFilter: (value: string, record: User) => record.id.toLowerCase().includes(value.toLowerCase()),
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="搜索用户名"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setFilters({...filters, username: selectedKeys[0] || ''})
            }}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({...filters, username: selectedKeys[0] || ''})
              }}
              icon={<span>🔍</span>}
              size="small"
              style={{ width: 90 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({...filters, username: ''})
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => <span style={{ color: filtered ? '#1890ff' : undefined }}>🔍</span>,
      onFilter: (value: string, record: User) => record.username.toLowerCase().includes(value.toLowerCase()),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      filters: ROLE_OPTIONS.map(role => ({
        text: role.label,
        value: role.value,
      })),
      onFilter: (value: string, record: User) => record.role === value,
      render: (role: string) => {
        return <Tag color={getRoleColor(role as any)}>{getRoleLabel(role as any)}</Tag>
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: User) => (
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
            description="确定要删除这个用户吗？"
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
        <h1>用户管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增用户
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={filteredUsers}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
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
            label="工号"
            name="id"
            rules={[{ required: true, message: '请输入工号' }]}
          >
            <Input placeholder="请输入工号" disabled={!!editingUser} />
          </Form.Item>
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item
            label="邮箱"
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
          >
            <Input placeholder="请输入邮箱" />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} />
          </Form.Item>
          <Form.Item
            label="角色"
            name="role"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="请选择角色">
              {ROLE_OPTIONS.map(option => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingUser ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default UsersPage
