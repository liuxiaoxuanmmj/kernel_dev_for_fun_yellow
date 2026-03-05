import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Typography, Card, Input as AntInput } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, SearchOutlined, FilterOutlined } from '@ant-design/icons'
import { usersService } from '../services/users.service'
import type { User } from '../types'
import { ROLE_OPTIONS, getRoleLabel, getRoleColor } from '../utils/roleMapping'

const { Title, Text } = Typography
const { Search } = AntInput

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
  const [searchValue, setSearchValue] = useState('')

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
    
    // 全局搜索
    if (searchValue) {
      const searchLower = searchValue.toLowerCase()
      filtered = filtered.filter(user => 
        user.id.toLowerCase().includes(searchLower) ||
        user.username.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower)
      )
    }
    
    setFilteredUsers(filtered)
  }, [users, filters, searchValue])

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
        <div style={{ padding: 12, minWidth: 200 }}>
          <Input
            placeholder="搜索工号"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setFilters({...filters, id: selectedKeys[0] || ''})
            }}
            style={{ marginBottom: 12, width: '100%' }}
          />
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({...filters, id: selectedKeys[0] || ''})
              }}
              icon={<SearchOutlined />}
              size="small"
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({...filters, id: ''})
              }}
              size="small"
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <FilterOutlined style={{ color: filtered ? '#1890ff' : undefined, fontSize: '16px' }} />
      ),
      onFilter: (value: string, record: User) => record.id.toLowerCase().includes(value.toLowerCase()),
      sorter: (a: User, b: User) => a.id.localeCompare(b.id),
      width: 120
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 12, minWidth: 200 }}>
          <Input
            placeholder="搜索用户名"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setFilters({...filters, username: selectedKeys[0] || ''})
            }}
            style={{ marginBottom: 12, width: '100%' }}
          />
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({...filters, username: selectedKeys[0] || ''})
              }}
              icon={<SearchOutlined />}
              size="small"
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({...filters, username: ''})
              }}
              size="small"
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <FilterOutlined style={{ color: filtered ? '#1890ff' : undefined, fontSize: '16px' }} />
      ),
      onFilter: (value: string, record: User) => record.username.toLowerCase().includes(value.toLowerCase()),
      sorter: (a: User, b: User) => a.username.localeCompare(b.username),
      width: 150
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      sorter: (a: User, b: User) => a.email.localeCompare(b.email),
      ellipsis: true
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
        const color = getRoleColor(role as any)
        return (
          <Tag 
            color={color} 
            style={{
              borderRadius: '4px',
              padding: '2px 8px',
              fontSize: '12px',
              fontWeight: '500'
            }}
          >
            {getRoleLabel(role as any)}
          </Tag>
        )
      },
      width: 120
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: User) => (
        <Space size="middle">
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            style={{
              borderColor: '#1890ff',
              color: '#1890ff',
              borderRadius: '4px',
              transition: 'all 0.3s ease'
            }}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description="确定要删除这个用户吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
            okType="danger"
            placement="top"
          >
            <Button
              danger
              size="small"
              icon={<DeleteOutlined />}
              style={{
                borderRadius: '4px',
                transition: 'all 0.3s ease'
              }}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
      width: 160,
      fixed: 'right'
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '32px', gap: '12px' }}>
        <UserOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
        <Title level={2} style={{ margin: 0, color: '#001529' }}>用户管理</Title>
      </div>
      
      <Card
        style={{
          borderRadius: '12px',
          border: 'none',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)',
          marginBottom: '24px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <Search
            placeholder="搜索用户（工号、用户名、邮箱）"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onSearch={() => {}}
            style={{ width: 300 }}
            allowClear
            prefix={<SearchOutlined />}
          />
          <Button 
            type="primary" 
            icon={<PlusOutlined />} 
            onClick={handleAdd}
            size="middle"
            style={{
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              border: 'none',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(24, 144, 255, 0.4)'
            }}
          >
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
            pageSizeOptions: ['10', '20', '50'],
            style: {
              marginTop: '24px'
            }
          }}
          scroll={{
            x: 800
          }}
          className="user-table"
          rowClassName={(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'}
        />
      </Card>
      
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {editingUser ? <EditOutlined style={{ color: '#1890ff' }} /> : <PlusOutlined style={{ color: '#1890ff' }} />}
            <Text style={{ fontSize: '18px', fontWeight: '600', color: '#001529' }}>
              {editingUser ? '编辑用户' : '新增用户'}
            </Text>
          </div>
        }
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
        style={{
          borderRadius: '12px'
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ marginTop: '24px' }}
        >
          <Form.Item
            label="工号"
            name="id"
            rules={[{ required: true, message: '请输入工号' }]}
            style={{ marginBottom: '20px' }}
          >
            <Input 
              placeholder="请输入工号" 
              disabled={!!editingUser}
              size="large"
              style={{ borderRadius: '8px' }}
            />
          </Form.Item>
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
            style={{ marginBottom: '20px' }}
          >
            <Input 
              placeholder="请输入用户名" 
              size="large"
              style={{ borderRadius: '8px' }}
            />
          </Form.Item>
          <Form.Item
            label="邮箱"
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
            style={{ marginBottom: '20px' }}
          >
            <Input 
              placeholder="请输入邮箱" 
              size="large"
              style={{ borderRadius: '8px' }}
            />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
            style={{ marginBottom: '24px' }}
          >
            <Input.Password 
              placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} 
              size="large"
              style={{ borderRadius: '8px' }}
              visibilityToggle
            />
          </Form.Item>
          <Form.Item
            label="角色"
            name="role"
            rules={[{ required: true, message: '请选择角色' }]}
            style={{ marginBottom: '32px' }}
          >
            <Select 
              placeholder="请选择角色"
              size="large"
              style={{ width: '100%', borderRadius: '8px' }}
            >
              {ROLE_OPTIONS.map(option => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              block 
              loading={loading}
              size="large"
              style={{
                borderRadius: '8px',
                height: '48px',
                fontSize: '16px',
                background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                border: 'none',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(24, 144, 255, 0.4)'
              }}
            >
              {editingUser ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default UsersPage
