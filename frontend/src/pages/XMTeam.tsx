import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Radio } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, TeamOutlined, FilterOutlined, UserOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { xmteamService } from '../services/xmteam.service'
import type { XMTeam, XMUser } from '../types'
import { useAuth } from '../contexts/AuthContext'
import './XMTeam.css'

function XMTeamPage() {
  const { user } = useAuth()
  const [teams, setTeams] = useState<XMTeam[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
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

  useEffect(() => {
    fetchTeams()
    fetchXmUsers()
  }, [activeFilter, pagination.current, pagination.pageSize])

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
    if (user?.role === 'XM') return team.xmId === user.id
    return false
  }

  const canDelete = (team: XMTeam) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') return team.xmId === user.id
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
      width: 200,
      render: (text: string) => (
        <span className="xmteam-name">{text}</span>
      )
    },
    {
      title: '团队领导人',
      dataIndex: 'xm',
      key: 'xm',
      width: 180,
      render: (xm: any) => (
        <span className="xmteam-leader">
          {xm ? (xm.displayName || xm.username) : '-'}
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
      width: 200,
      render: (_: any, record: XMTeam) => (
        <Space className="xmteam-actions">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
            className="action-btn view-btn"
          >
            查看
          </Button>
          {canEdit(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              className="action-btn edit-btn"
            >
              编辑
            </Button>
          )}
          {canDelete(record) && (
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
                className="action-btn delete-btn"
              >
                删除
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
          <h1 className="xmteam-title">XM团队管理</h1>
        </div>
        {canCreate() && (
          <button className="add-xmteam-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增XM团队</span>
          </button>
        )}
      </div>

      {/* 统计卡片区域 */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon teams">
            <TeamOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">团队总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon active">
            <CheckCircleOutlined />
          </div>
          <div className="stat-value">{stats.activeTeams}</div>
          <div className="stat-label">有效团队</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon inactive">
            <CloseCircleOutlined />
          </div>
          <div className="stat-value">{stats.inactiveTeams}</div>
          <div className="stat-label">无效团队</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon leaders">
            <UserOutlined />
          </div>
          <div className="stat-value">{stats.leaders}</div>
          <div className="stat-label">团队领导</div>
        </div>
      </div>

      <div className="xmteam-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : teams.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="xmteam-table"
            columns={columns}
            dataSource={teams}
            rowKey="id"
            loading={false}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100']
            }}
            onChange={handleTableChange}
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
            label="团队领导人"
            name="xmId"
          >
            <Select
              placeholder="请选择团队领导人"
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {xmUsers.map(user => (
                <Select.Option key={user.id} value={user.id}>
                  {user.displayName || user.username}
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
        maskClosable={false}
      >
        {viewingTeam && (
          <div className="xmteam-detail">
            <div className="detail-item">
              <span className="detail-label">团队名称：</span>
              <span className="detail-value">{viewingTeam.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">团队领导人：</span>
              <span className="detail-value">
                {viewingTeam.xm ? (viewingTeam.xm.displayName || viewingTeam.xm.username) : '-'}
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
    </div>
  )
}

export default XMTeamPage
