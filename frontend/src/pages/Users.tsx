import { useState, useRef } from 'react'
import { Button, Modal, message, Space, Tag, Popconfirm, Upload, Alert, App, Form, Select, Input } from 'antd'
import { PlusOutlined, EditOutlined, TeamOutlined, UploadOutlined, DownloadOutlined, FilterOutlined, KeyOutlined, DeleteOutlined } from '@ant-design/icons'
import { ProTable, ModalForm, ProFormText, ProFormSelect } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { usersService } from '../services/users.service'
import type { User, Role } from '../types'
import { ROLE_OPTIONS, getRoleLabel, getRoleColor } from '../utils/roleMapping'
import { useAuth } from '../contexts/AuthContext'

function UsersPage() {
  const { user: currentUser } = useAuth()
  const { modal } = App.useApp()
  const actionRef = useRef<ActionType>(null)
  const [form] = Form.useForm()
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [batchRoleModalVisible, setBatchRoleModalVisible] = useState(false)
  const [batchRoleForm] = Form.useForm()
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [batchImportLoading, setBatchImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [idFilter, setIdFilter] = useState<string>('')
  const [usernameFilter, setUsernameFilter] = useState<string>('')
  const [roleFilter, setRoleFilter] = useState<string[]>([])

  const canCreate = () => {
    return currentUser?.role === 'ADMINISTRATOR'
  }

  const canEdit = () => {
    return currentUser?.role === 'ADMINISTRATOR'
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

  const handleBatchRoleChange = () => {
    batchRoleForm.resetFields()
    setBatchRoleModalVisible(true)
  }

  const handleResetPassword = async (user: User) => {
    // 权限检查：只有系统管理员可以重置密码
    if (!canEdit()) {
      message.error('只有系统管理员可以重置用户密码')
      return
    }

    Modal.confirm({
      title: '确认重置密码',
      content: `确定要重置用户 "${user.username}" 的密码吗？重置后用户将无法使用原密码登录。`,
      okText: '确认重置',
      cancelText: '取消',
      onOk: async () => {
        try {
          const result = await usersService.resetPassword(user.email)
          message.success(result.message)
          actionRef.current?.reload()
        } catch (error: any) {
          const errorMessage = error?.response?.data?.message || '重置密码失败'
          message.error(errorMessage)
        }
      },
    })
  }

  const handleDelete = async (user: User) => {
    // 权限检查：只有系统管理员可以删除用户
    if (!canEdit()) {
      message.error('只有系统管理员可以删除用户')
      return
    }

    Modal.confirm({
      title: '确认删除用户',
      content: (
        <div>
          <p>确定要删除用户 <strong>"{user.username}"</strong> 吗？</p>
          <p style={{ color: '#ff4d4f', marginTop: 8 }}>此操作不可恢复，请谨慎操作。</p>
          <p style={{ color: '#8c8c8c', marginTop: 8, fontSize: 12 }}>
            注意：如果用户存在关联数据（如MR记录、构建任务等），将无法删除。审计日志将随用户一并删除。
          </p>
        </div>
      ),
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      width: 520,
      onOk: async () => {
        try {
          const result = await usersService.remove(user.id)
          message.success(result.message)
          actionRef.current?.reload()
        } catch (error: any) {
          const errorMessage = error?.response?.data?.message || '删除用户失败'
          // 使用Modal.error显示详细的错误信息
          Modal.error({
            title: '删除失败',
            content: errorMessage,
            width: 600,
          })
        }
      },
    })
  }

  const handleBatchRoleSubmit = async (values: any) => {
    // 权限检查：只有系统管理员可以执行批量修改
    if (!canEdit()) {
      message.error('只有系统管理员可以执行批量修改角色操作')
      return false
    }
    
    try {
      if (selectedRowKeys.length === 0) {
        message.warning('请先选择要修改的用户')
        return false
      }
      
      // 调用批量修改角色 API
      const result = await usersService.batchUpdateRole(
        selectedRowKeys as string[],
        values.role
      )
      
      message.success(`成功修改 ${result.updatedCount} 个用户的角色`)
      setBatchRoleModalVisible(false)
      setSelectedRowKeys([]) // 清空选择
      actionRef.current?.reload()
      return true
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '批量修改角色失败'
      message.error(errorMessage)
      return false
    }
  }

  const handleDownloadTemplate = () => {
    const link = document.createElement('a')
    link.href = '/批量传输文件模板.csv'
    link.download = '批量传输文件模板.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleImport = async (file: File) => {
    setBatchImportLoading(true)
    setImportResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const result = await usersService.batchImport(formData)
      setImportResult(result)
      if (result.success) {
        message.success(`成功导入 ${result.importedCount} 条数据`)
        actionRef.current?.reload()
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '导入失败'
      message.error(errorMessage)
    } finally {
      setBatchImportLoading(false)
    }
  }

  const handleImportClick = () => {
    setImportResult(null)
    setImportModalVisible(true)
  }

  const columns: ProColumns<User>[] = [
    {
      title: '工号',
      dataIndex: 'id',
      key: 'id',
      ellipsis: true,
      filteredValue: idFilter ? [idFilter] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="搜索工号"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setIdFilter(selectedKeys[0] || '')
              actionRef.current?.reload()
            }}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                setIdFilter('')
                actionRef.current?.reload()
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setIdFilter(selectedKeys[0] || '')
                actionRef.current?.reload()
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </Space>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: idFilter ? '#2563eb' : undefined }} />
      ),
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      ellipsis: true,
      filteredValue: usernameFilter ? [usernameFilter] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="搜索用户名"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => {
              confirm()
              setUsernameFilter(selectedKeys[0] || '')
              actionRef.current?.reload()
            }}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                setUsernameFilter('')
                actionRef.current?.reload()
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setUsernameFilter(selectedKeys[0] || '')
                actionRef.current?.reload()
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </Space>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: usernameFilter ? '#2563eb' : undefined }} />
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      ellipsis: true,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      ellipsis: true,
      filteredValue: roleFilter.length > 0 ? roleFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择角色"
            mode="multiple"
            allowClear
            maxTagCount={1}
            maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 200, marginBottom: 8 }}
          >
            {ROLE_OPTIONS.map(role => (
              <Select.Option key={role.value} value={role.value}>{role.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                setRoleFilter([])
                actionRef.current?.reload()
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setRoleFilter(selectedKeys || [])
                actionRef.current?.reload()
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
        <FilterOutlined style={{ color: roleFilter.length > 0 ? '#2563eb' : undefined }} />
      ),
      render: (text: any, record: User) => {
        // 重要: ProTable 的 text 参数可能是 React 元素,需要从 record.role 获取原始值
        const roleValue: string = record.role as string
        const label: string = getRoleLabel(roleValue as Role)
        const color: string = getRoleColor(roleValue as Role)
        return <Tag color={color}>{label}</Tag>
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="small">
          {canEdit() && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              title="编辑"
            />
          )}
          {canEdit() && (
            <Button
              type="link"
              icon={<KeyOutlined />}
              onClick={() => handleResetPassword(record)}
              title="重置密码"
            />
          )}
          {canEdit() && (
            <Button
              type="link"
              icon={<DeleteOutlined />}
              onClick={() => handleDelete(record)}
              title="删除"
              danger
            />
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="users-container" style={{ padding: '16px 24px' }}>
      <ProTable<User>
        className="users-table"
        columns={columns}
        actionRef={actionRef}
        rowKey="email"
        size="small"
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <TeamOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>用户管理</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params

          const response = await usersService.getAll({
            page: current,
            pageSize: pageSize,
            id: idFilter || undefined,
            username: usernameFilter || undefined,
            roles: roleFilter.length > 0 ? roleFilter : undefined,
          })
          return {
            data: response.data,
            total: response.total,
            success: true
          }
        }}
        rowSelection={{
          selectedRowKeys,
          onChange: (newSelectedRowKeys) => setSelectedRowKeys(newSelectedRowKeys),
        }}
        tableAlertRender={false}
        toolBarRender={() => [
          canEdit() && selectedRowKeys.length > 0 && (
            <Button
              key="batch-role"
              icon={<EditOutlined />}
              onClick={handleBatchRoleChange}
              style={{ borderRadius: 6 }}
            >
              批量修改角色 ({selectedRowKeys.length})
            </Button>
          ),
          currentUser?.role === 'ADMINISTRATOR' && (
            <Button
              key="download-template"
              icon={<DownloadOutlined />}
              onClick={handleDownloadTemplate}
              style={{ borderRadius: 6 }}
            >
              下载模板
            </Button>
          ),
          currentUser?.role === 'ADMINISTRATOR' && (
            <Button
              key="import"
              icon={<UploadOutlined />}
              onClick={handleImportClick}
              style={{ borderRadius: 6 }}
            >
              批量导入
            </Button>
          ),
          canCreate() && (
            <Button
              key="add"
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
              style={{ borderRadius: 6 }}
            >
              新增用户
            </Button>
          )
        ]}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          pageSizeOptions: ['10', '20', '50', '100']
        }}
        search={false}
        options={false}
      />

      <ModalForm
        form={form}
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalVisible}
        onOpenChange={setModalVisible}
        width={520}
        modalProps={{
          mask: { closable: false }
        }}
        submitter={{
          searchConfig: {
            submitText: editingUser ? '更新' : '创建'
          }
        }}
        onFinish={async (values) => {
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
            actionRef.current?.reload()
            return true
          } catch (error: any) {
            const errorMessage = error?.response?.data?.message || error?.message || '操作失败'
            message.error(errorMessage)
            return false
          }
        }}
      >
        <ProFormText
          name="id"
          label="工号"
          placeholder="请输入工号"
          rules={[{ required: true, message: '请输入工号' }]}
          disabled={!!editingUser}
        />
        <ProFormText
          name="username"
          label="用户名"
          placeholder="请输入用户名"
          rules={[{ required: true, message: '请输入用户名' }]}
          disabled={!!editingUser}
        />
        <ProFormText
          name="email"
          label="邮箱"
          placeholder="请输入邮箱"
          rules={[
            { required: true, message: '请输入邮箱' },
            { type: 'email', message: '请输入有效的邮箱地址' }
          ]}
          disabled={!!editingUser}
        />
        <ProFormText
          name="password"
          label="密码"
          placeholder={editingUser ? '留空则不修改密码' : '请输入密码'}
          rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
          fieldProps={{
            type: 'password'
          }}
        />
        <ProFormSelect
          name="role"
          label="角色"
          placeholder="请选择角色"
          rules={[{ required: true, message: '请选择角色' }]}
          options={ROLE_OPTIONS.map(option => ({
            label: option.label,
            value: option.value
          }))}
        />
      </ModalForm>

      <ModalForm
        form={batchRoleForm}
        title="批量修改角色"
        open={batchRoleModalVisible}
        onOpenChange={setBatchRoleModalVisible}
        width={420}
        modalProps={{
          mask: { closable: false }
        }}
        submitter={{
          searchConfig: {
            submitText: '确认修改'
          }
        }}
        onFinish={handleBatchRoleSubmit}
      >
        <div style={{ marginBottom: 16 }}>
          <TeamOutlined style={{ marginRight: 8 }} />
          <span>已选择 {selectedRowKeys.length} 个用户</span>
        </div>
        <ProFormSelect
          name="role"
          label="新角色"
          placeholder="请选择角色"
          rules={[{ required: true, message: '请选择角色' }]}
          options={ROLE_OPTIONS.map(option => ({
            label: option.label,
            value: option.value
          }))}
        />
      </ModalForm>

      <Modal
        title="批量导入用户"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={600}
        mask={{ closable: false }}
      >
        <div style={{ marginBottom: 16 }}>
          <Button onClick={handleDownloadTemplate} style={{ marginRight: 8 }}>
            下载导入模板
          </Button>
          <span style={{ color: '#666', fontSize: 12 }}>
            请先下载模板,按模板格式填写数据后上传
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
          <Button icon={<UploadOutlined />} loading={batchImportLoading}>
            选择文件
          </Button>
        </Upload>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={importResult.success ? 'success' : 'warning'}
              message={importResult.message || '导入完成'}
              description={
                <div>
                  <p>成功导入: {importResult.importedCount || 0} 条</p>
                  {importResult.skippedCount > 0 && (
                    <p>跳过重复: {importResult.skippedCount} 条</p>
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

export default UsersPage
