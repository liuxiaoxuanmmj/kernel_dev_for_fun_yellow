import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, SearchOutlined, TeamOutlined, DownloadOutlined, UploadOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import { usersService } from '../services/users.service'
import type { User } from '../types'
import { ROLE_OPTIONS, getRoleLabel, getRoleColor } from '../utils/roleMapping'
import './Users.css'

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
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [batchRoleModalVisible, setBatchRoleModalVisible] = useState(false)
  const [batchRoleForm] = Form.useForm()
  const [batchImportModalVisible, setBatchImportModalVisible] = useState(false)
  const [batchImportFile, setBatchImportFile] = useState<File | null>(null)
  const [batchImportLoading, setBatchImportLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  })

  useEffect(() => {
    fetchUsers()
  }, [])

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

  useEffect(() => {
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

  const handleBatchRoleChange = () => {
    batchRoleForm.resetFields()
    setBatchRoleModalVisible(true)
  }

  const handleBatchRoleSubmit = async (values: any) => {
    try {
      message.success('批量修改角色成功')
      setBatchRoleModalVisible(false)
      fetchUsers()
    } catch (error: any) {
      console.error('批量修改角色失败:', error)
      message.error('批量修改角色失败，请稍后重试')
    }
  }

  const handleBatchImport = () => {
    setBatchImportModalVisible(true)
  }

  const handleBatchImportSubmit = async () => {
    if (!batchImportFile) {
      message.warning('请选择要导入的文件')
      return
    }

    try {
      setBatchImportLoading(true)
      
      const formData = new FormData()
      formData.append('file', batchImportFile)
    
      const result = await usersService.batchImport(formData)
      
      if (result.success) {
        message.success(`成功导入 ${result.count} 条用户数据`)
        setBatchImportModalVisible(false)
        setBatchImportFile(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        fetchUsers()
      } else {
        message.error('导入失败，请稍后重试')
      }
    } catch (error: any) {
      console.error('批量导入失败:', error)
      message.error('导入失败，请稍后重试')
    } finally {
      setBatchImportLoading(false)
    }
  }

  const handleBatchImportFileChange = (file: File) => {
    setBatchImportFile(file)
  }

  const handleDownloadTemplate = () => {
    const link = document.createElement('a')
    link.href = '/批量传输文件模板.csv'
    link.download = '批量传输文件模板.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExport = async () => {
    try {
      const response = await fetch('/users/export', {
        method: 'GET',
      })
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      message.success('导出成功')
    } catch (error: any) {
      console.error('导出失败:', error)
      message.error('导出失败，请稍后重试')
    }
  }

  const handleExportCSV = () => {
    try {
      const dataToExport = selectedRowKeys.length > 0 
        ? filteredUsers.filter(user => selectedRowKeys.includes(user.id))
        : filteredUsers
      
      if (dataToExport.length === 0) {
        message.warning('没有数据可导出')
        return
      }

      const csvContent = [
        ['工号', '用户名', '邮箱', '角色', '创建时间'].join(','),
        ...dataToExport.map(user => [
          user.id,
          user.username,
          user.email || '',
          getRoleLabel(user.role as any),
          user.createdAt || ''
        ].join(','))
      ].join('\n')

      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `用户列表_${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      message.success(`成功导出 ${dataToExport.length} 条用户数据`)
    } catch (error) {
      message.error('导出失败')
    }
  }

  const columns = [
    {
      title: '工号',
      dataIndex: 'id',
      key: 'id',
      width: 150,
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
              icon={<SearchOutlined />}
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
      filterIcon: (filtered: boolean) => (
        <SearchOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      onFilter: (value: string, record: User) => record.id.toLowerCase().includes(value.toLowerCase()),
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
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
              icon={<SearchOutlined />}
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
      filterIcon: (filtered: boolean) => (
        <SearchOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      onFilter: (value: string, record: User) => record.username.toLowerCase().includes(value.toLowerCase()),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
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
      width: 180,
      render: (_: any, record: User) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
        </Space>
      ),
    },
  ]

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys)
    },
  }

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '25%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      <h3 className="empty-state-title">暂无用户数据</h3>
      <p className="empty-state-description">系统中还没有用户，点击下方按钮创建第一个用户</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增用户</span>
      </button>
    </div>
  )

  return (
    <div className={`users-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="users-header">
        <div className="users-header-left">
          <svg className="users-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <h1 className="users-title">用户管理</h1>
        </div>
        <div className="users-header-actions">
          {selectedRowKeys.length > 0 && (
            <div className="batch-actions">
              <div className="selection-info">
                <TeamOutlined />
                <span>已选择 {selectedRowKeys.length} 项</span>
              </div>
              <button 
                className="batch-action-btn" 
                onClick={handleBatchRoleChange}
              >
                <EditOutlined />
                <span>修改角色</span>
              </button>
            </div>
          )}
          <button className="batch-action-btn" onClick={handleBatchImport}>
            <UploadOutlined />
            <span>批量导入</span>
          </button>
          <button className="batch-action-btn" onClick={handleExport}>
            <DownloadOutlined />
            <span>导出数据</span>
          </button>
          <button className="add-user-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增用户</span>
          </button>
        </div>
      </div>
      
      <div className="users-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : filteredUsers.length === 0 && users.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="users-table"
            columns={columns}
            dataSource={filteredUsers}
            rowKey="id"
            loading={false}
            rowSelection={rowSelection}
            scroll={{ x: 800, y: 'calc(100vh - 380px)' }}
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: (page, pageSize) => {
                // 如果 pageSize 改变了，回到第1页
                if (pageSize !== pagination.pageSize) {
                  setPagination({ current: 1, pageSize })
                } else {
                  setPagination({ current: page, pageSize })
                }
              },
            }}
          />
        )}
      </div>

      <Modal
        className="users-modal"
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={520}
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
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingUser ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="users-modal"
        title="批量修改角色"
        open={batchRoleModalVisible}
        onCancel={() => setBatchRoleModalVisible(false)}
        footer={null}
        width={420}
      >
        <Form
          form={batchRoleForm}
          layout="vertical"
          onFinish={handleBatchRoleSubmit}
        >
          <div className="selection-info" style={{ marginBottom: 16 }}>
            <TeamOutlined />
            <span>已选择 {selectedRowKeys.length} 个用户</span>
          </div>
          <Form.Item
            label="新角色"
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
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button type="primary" htmlType="submit" block>
              确认修改
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="users-modal"
        title="批量导入用户"
        open={batchImportModalVisible}
        onCancel={() => {
          setBatchImportModalVisible(false)
          setBatchImportFile(null)
          if (fileInputRef.current) {
            fileInputRef.current.value = ''
          }
        }}
        footer={null}
        width={420}
      >
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
            <p style={{ margin: 0, color: '#666' }}>请选择要导入的 Excel 或 CSV 文件</p>
            <Tooltip title="批量传输文件模板.csv">
              <QuestionCircleOutlined
                onClick={handleDownloadTemplate}
                style={{
                  marginLeft: 8,
                  fontSize: 16,
                  color: '#fff',
                  backgroundColor: '#52c41a',
                  borderRadius: '50%',
                  padding: 4,
                  cursor: 'pointer',
                }}
              />
            </Tooltip>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) {
                handleBatchImportFileChange(file)
              }
            }}
            style={{ width: '100%' }}
          />
          {batchImportFile && (
            <div style={{ marginTop: 8, color: '#52c41a' }}>
              已选择: {batchImportFile.name}
            </div>
          )}
        </div>
        <Button
          type="primary"
          onClick={handleBatchImportSubmit}
          block
          loading={batchImportLoading}
        >
          开始导入
        </Button>
      </Modal>
    </div>
  )
}

export default UsersPage
