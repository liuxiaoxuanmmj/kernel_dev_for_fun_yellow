import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Radio, Upload, Alert } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, TeamOutlined, FilterOutlined, UserOutlined, CheckCircleOutlined, CloseCircleOutlined, UploadOutlined, DownloadOutlined, UndoOutlined } from '@ant-design/icons'
import { xmteamService } from '../services/xmteam.service'
import type { XMTeam, XMUser, XMTeamImportResult } from '../types'
import { useAuth } from '../contexts/AuthContext'
import './XMTeam.css'

function XMTeamPage() {
  const { user } = useAuth()
  const [teams, setTeams] = useState<XMTeam[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [editingTeam, setEditingTeam] = useState<XMTeam | null>(null)
  const [viewingTeam, setViewingTeam] = useState<XMTeam | null>(null)
  const [form] = Form.useForm()
  const [xmUsers, setXmUsers] = useState<XMUser[]>([])
  const [activeFilter, setActiveFilter] = useState<string>('true')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [importResult, setImportResult] = useState<XMTeamImportResult | null>(null)
  const [importLoading, setImportLoading] = useState(false)

  useEffect(() => {
    fetchTeams()
  }, [activeFilter, pagination.current, pagination.pageSize])

  useEffect(() => {
    fetchXmUsers()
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

  const fetchTeams = async () => {
    try {
      setLoading(true)
      const params: any = {
        page: pagination.current,
        pageSize: pagination.pageSize
      }

      if (activeFilter === 'true') {
        params.active = true
      } else if (activeFilter === 'false') {
        params.active = false
      }

      const response = await xmteamService.getAll(params)
      setTeams(response.data)
      setPagination(prev => ({ ...prev, total: response.total }))
    } catch (error) {
      message.error('获取XM团队列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchXmUsers = async () => {
    try {
      const users = await xmteamService.getXmUsers()
      setXmUsers(users)
    } catch (error) {
      console.error('获取XM用户列表失败:', error)
    }
  }

  const canCreate = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM'
  }

  const canEdit = (team: XMTeam) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') return team.xmId === user.email
    return false
  }

  const canDelete = (team: XMTeam) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') return team.xmId === user.email
    return false
  }

  const handleAdd = () => {
    setEditingTeam(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (team: XMTeam) => {
    setEditingTeam(team)
    form.setFieldsValue({
      name: team.name,
      xmId: team.xmId,
      description: team.description,
      active: team.active
    })
    setModalVisible(true)
  }

  const handleView = (team: XMTeam) => {
    setViewingTeam(team)
    setViewModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await xmteamService.delete(id)
      message.success('删除成功')
      fetchTeams()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '删除失败'
      message.error(errorMessage)
    }
  }

  const handleRestore = async (id: string) => {
    try {
      await xmteamService.update(id, { active: true })
      message.success('恢复成功')
      fetchTeams()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '恢复失败'
      message.error(errorMessage)
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        xmId: values.xmId || null
      }

      if (editingTeam) {
        await xmteamService.update(editingTeam.id, submitData)
        message.success('更新成功')
      } else {
        await xmteamService.create(submitData)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchTeams()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '操作失败'
      message.error(errorMessage)
    }
  }

  const handleTableChange = (newPagination: any) => {
    setPagination(prev => ({
      ...prev,
      current: newPagination.current,
      pageSize: newPagination.pageSize
    }))
  }

  const handleActiveFilterChange = (value: string) => {
    setActiveFilter(value)
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  const handleExport = async () => {
    try {
      const params: any = {}
      if (activeFilter === 'true') {
        params.active = true
      } else if (activeFilter === 'false') {
        params.active = false
      }
      const blob = await xmteamService.exportExcel(params)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `XM团队_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const blob = await xmteamService.downloadTemplate()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'XM团队导入模板.xlsx'
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('模板下载成功')
    } catch (error) {
      message.error('模板下载失败')
    }
  }

  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const result = await xmteamService.importExcel(file)
      setImportResult(result)
      if (result.success) {
        message.success(result.message)
        fetchTeams()
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败')
    } finally {
      setImportLoading(false)
    }
  }

  const handleImportClick = () => {
    setImportResult(null)
    setImportModalVisible(true)
  }

  // 统计数据
  const stats = {
    total: pagination.total,
    activeTeams: teams.filter(t => t.active).length,
    inactiveTeams: teams.filter(t => !t.active).length,
    leaders: new Set(teams.map(t => t.xmId).filter(Boolean)).size
  }

  const columns = [
    {
      title: '团队名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
    },
    {
      title: '团队XM',
      dataIndex: 'xm',
      key: 'xm',
      width: 180,
      render: (xm: any) => (
        <span className="xmteam-leader">
          {xm ? `${xm.username} ${xm.id}` : '-'}
        </span>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 250,
      ellipsis: true,
      render: (text: string) => text || '-'
    },
    {
      title: '是否有效',
      dataIndex: 'active',
      key: 'active',
      width: 100,
      filterDropdown: ({ close }: any) => (
        <div style={{ padding: '8px' }}>
          <Radio.Group
            value={activeFilter}
            onChange={(e) => {
              handleActiveFilterChange(e.target.value)
              close()
            }}
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <Radio value="all" style={{ margin: '4px 0' }}>全部</Radio>
            <Radio value="true" style={{ margin: '4px 0' }}>有效</Radio>
            <Radio value="false" style={{ margin: '4px 0' }}>无效</Radio>
          </Radio.Group>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined 
          style={{ color: activeFilter !== 'true' ? '#2563eb' : undefined }} 
        />
      ),
      render: (active: boolean) => (
        <Tag color={active ? 'success' : 'default'} className="xmteam-tag">
          {active ? '有效' : '无效'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: XMTeam) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
          >
            查看
          </Button>
          {canEdit(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              编辑
            </Button>
          )}
          {canDelete(record) && record.active && (
            <Popconfirm
              title="确认操作"
              description="是否将该XM团队设置为无效？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="link"
                icon={<DeleteOutlined />}
                danger
              >
                删除
              </Button>
            </Popconfirm>
          )}
          {canDelete(record) && !record.active && (
            <Popconfirm
              title="确认操作"
              description="是否将该XM团队恢复为有效？"
              onConfirm={() => handleRestore(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="link"
                icon={<UndoOutlined />}
              >
                恢复
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '18%' }} />
          <div className="skeleton-cell" style={{ width: '25%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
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
      <h3 className="empty-state-title">暂无XM团队数据</h3>
      <p className="empty-state-description">系统中还没有XM团队，点击下方按钮创建第一个团队</p>
      {canCreate() && (
        <button className="empty-state-btn" onClick={handleAdd}>
          <PlusOutlined />
          <span>新增XM团队</span>
        </button>
      )}
    </div>
  )

  return (
    <div className={`xmteam-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="xmteam-header">
        <div className="xmteam-header-left">
          <svg className="xmteam-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <h1 className="xmteam-title">团队管理</h1>
        </div>
        <div className="xmteam-header-actions">
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
            style={{ marginRight: 8 }}
          >
            导出
          </Button>
          {canCreate() && (
            <>
              <Button
                icon={<UploadOutlined />}
                onClick={handleImportClick}
                style={{ marginRight: 8 }}
              >
                导入
              </Button>
              <button className="add-xmteam-btn" onClick={handleAdd}>
                <PlusOutlined />
                <span>新增团队</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="xmteam-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            className="xmteam-table"
            columns={columns}
            dataSource={teams}
            rowKey="id"
            size="small"
            loading={false}
            scroll={{ x: 800, y: 'calc(100vh - 380px)' }}
            locale={{
              emptyText: teams.length === 0 && pagination.total === 0 ? renderEmptyState() : '暂无数据'
            }}
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: (page, pageSize) => {
                if (pageSize !== pagination.pageSize) {
                  setPagination(prev => ({ ...prev, current: 1, pageSize }))
                } else {
                  setPagination(prev => ({ ...prev, current: page, pageSize }))
                }
              },
            }}
          />
        )}
      </div>

      <Modal
        className="xmteam-modal"
        title={editingTeam ? '编辑XM团队' : '新增XM团队'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={520}
        maskClosable={false}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="团队名称"
            name="name"
            rules={[{ required: true, message: '请输入团队名称' }]}
          >
            <Input placeholder="请输入团队名称" />
          </Form.Item>
          <Form.Item
            label="团队XM"
            name="xmId"
          >
            <Select
              placeholder="请选择团队XM"
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {xmUsers.map(user => (
                <Select.Option key={user.id} value={user.id}>
                  {user.username} {user.id}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            label="描述"
            name="description"
          >
            <Input.TextArea
              placeholder="请输入团队描述"
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>
          {editingTeam && (
            <Form.Item
              label="是否有效"
              name="active"
            >
              <Select>
                <Select.Option value={true}>有效</Select.Option>
                <Select.Option value={false}>无效</Select.Option>
              </Select>
            </Form.Item>
          )}
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingTeam ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="xmteam-modal"
        title="XM团队详情"
        open={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setViewModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={520}
        mask={{ closable: false }}
      >
        {viewingTeam && (
          <div className="xmteam-detail">
            <div className="detail-item">
              <span className="detail-label">团队名称：</span>
              <span className="detail-value">{viewingTeam.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">团队XM：</span>
              <span className="detail-value">
                {viewingTeam.xm ? `${viewingTeam.xm.username} ${viewingTeam.xm.id}` : '-'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">描述：</span>
              <span className="detail-value">{viewingTeam.description || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">是否有效：</span>
              <Tag color={viewingTeam.active ? 'success' : 'default'}>
                {viewingTeam.active ? '有效' : '无效'}
              </Tag>
            </div>
            {viewingTeam.createdAt && (
              <div className="detail-item">
                <span className="detail-label">创建时间：</span>
                <span className="detail-value">
                  {new Date(viewingTeam.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
            )}
            {viewingTeam.updatedAt && (
              <div className="detail-item">
                <span className="detail-label">更新时间：</span>
                <span className="detail-value">
                  {new Date(viewingTeam.updatedAt).toLocaleString('zh-CN')}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        className="xmteam-modal"
        title="导入XM团队"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={600}
        maskClosable={false}
      >
        <div style={{ marginBottom: 16 }}>
          <Button onClick={handleDownloadTemplate} style={{ marginRight: 8 }}>
            下载导入模板
          </Button>
          <span style={{ color: '#666', fontSize: 12 }}>
            请先下载模板，按模板格式填写数据后上传
          </span>
        </div>

        <Upload
          accept=".xlsx,.xls"
          beforeUpload={(file) => {
            handleImport(file)
            return false
          }}
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} loading={importLoading}>
            选择Excel文件
          </Button>
        </Upload>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={importResult.success ? 'success' : 'warning'}
              message={importResult.message}
              description={
                <div>
                  <p>总计: {importResult.data.total} 条</p>
                  <p>成功: {importResult.data.successCount} 条</p>
                  <p>失败: {importResult.data.failedCount} 条</p>
                  {importResult.data.errors.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <strong>失败详情:</strong>
                      <ul style={{ marginTop: 4, maxHeight: 200, overflow: 'auto' }}>
                        {importResult.data.errors.map((error, index) => (
                          <li key={index} style={{ color: '#ff4d4f' }}>
                            第{error.row}行: {error.teamName ? `[${error.teamName}] ` : ''}{error.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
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

export default XMTeamPage
