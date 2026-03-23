import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Radio, Tabs, Upload, Alert } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, TeamOutlined, FilterOutlined, UserOutlined, CheckCircleOutlined, CloseCircleOutlined, UploadOutlined, DownloadOutlined } from '@ant-design/icons'
import { groupService } from '../services/group.service'
import { xmteamService } from '../services/xmteam.service'
import type { Group, PlUser, SeUser, XMTeam, User, GroupImportResult } from '../types'
import { useAuth } from '../contexts/AuthContext'
import './Group.css'

function GroupPage() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [memberModalVisible, setMemberModalVisible] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [viewingGroup, setViewingGroup] = useState<Group | null>(null)
  const [managingGroup, setManagingGroup] = useState<Group | null>(null)
  const [form] = Form.useForm()
  const [plUsers, setPlUsers] = useState<PlUser[]>([])
  const [seUsers, setSeUsers] = useState<SeUser[]>([])
  const [xmTeams, setXmTeams] = useState<XMTeam[]>([])
  const [activeFilter, setActiveFilter] = useState<string>('true')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [members, setMembers] = useState<User[]>([])
  const [memberLoading, setMemberLoading] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [searchPagination, setSearchPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchLoading, setSearchLoading] = useState(false)
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importResult, setImportResult] = useState<GroupImportResult | null>(null)
  const [importLoading, setImportLoading] = useState(false)

  useEffect(() => {
    fetchGroups()
    fetchPlUsers()
    fetchSeUsers()
    fetchXmTeams()
  }, [activeFilter, pagination.current, pagination.pageSize])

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

  const fetchGroups = async () => {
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

      const response = await groupService.getAll(params)
      setGroups(response.data)
      setPagination(prev => ({ ...prev, total: response.total }))
    } catch (error) {
      message.error('获取PL组列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchPlUsers = async () => {
    try {
      const users = await groupService.getPlUsers()
      setPlUsers(users)
    } catch (error) {
      console.error('获取PL用户列表失败:', error)
    }
  }

  const fetchSeUsers = async () => {
    try {
      const users = await groupService.getSeUsers()
      setSeUsers(users)
    } catch (error) {
      console.error('获取SE用户列表失败:', error)
    }
  }

  const fetchXmTeams = async () => {
    try {
      const response = await xmteamService.getAll({ active: true, pageSize: 100 })
      setXmTeams(response.data)
    } catch (error) {
      console.error('获取XM团队列表失败:', error)
    }
  }

  const canCreate = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM' || user?.role === 'PL'
  }

  const canImport = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM' || user?.role === 'PL'
  }

  const canManage = (group: Group) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') {
      return group.xmteam?.xmId === user.id
    }
    if (user?.role === 'PL') {
      return group.plId === user.id
    }
    return false
  }

  const handleAdd = () => {
    setEditingGroup(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (group: Group) => {
    setEditingGroup(group)
    form.setFieldsValue({
      name: group.name,
      plId: group.plId,
      seId: group.seId,
      xmteamId: group.xmteamId ? Number(group.xmteamId) : undefined,
      description: group.description,
      active: group.active
    })
    setModalVisible(true)
  }

  const handleView = (group: Group) => {
    setViewingGroup(group)
    setViewModalVisible(true)
  }

  const handleMemberManage = async (group: Group) => {
    setManagingGroup(group)
    setMemberModalVisible(true)
    await fetchMembers(group.id)
    // 默认加载用户列表
    await handleSearchUsers('', 1)
  }

  const fetchMembers = async (groupId: string) => {
    try {
      setMemberLoading(true)
      const memberList = await groupService.getMembers(groupId)
      setMembers(memberList)
    } catch (error) {
      message.error('获取成员列表失败')
    } finally {
      setMemberLoading(false)
    }
  }

  const handleSearchUsers = async (keyword: string, page: number = 1) => {
    try {
      setSearchLoading(true)
      // 调用API搜索用户，传入当前组ID以排除已在组中的成员
      const response = await groupService.searchUsers(
        keyword || '', 
        page, 
        searchPagination.pageSize,
        managingGroup?.id
      )
      setSearchResults(response.data)
      setSearchPagination(prev => ({
        ...prev,
        current: page,
        total: response.total
      }))
    } catch (error) {
      message.error('搜索用户失败')
    } finally {
      setSearchLoading(false)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    if (!managingGroup) return
    try {
      await groupService.removeMember(managingGroup.id, userId)
      message.success('移除成员成功')
      await fetchMembers(managingGroup.id)
      fetchGroups()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '移除成员失败'
      message.error(errorMessage)
    }
  }

  const handleAddSingleMember = async (userEmail: string) => {
    if (!managingGroup) return
    try {
      await groupService.addMembers(managingGroup.id, [userEmail])
      message.success('添加成员成功')
      await fetchMembers(managingGroup.id)
      fetchGroups()
      await handleSearchUsers(searchKeyword, searchPagination.current)
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '添加成员失败'
      message.error(errorMessage)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await groupService.delete(id)
      message.success('删除成功')
      fetchGroups()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '删除失败'
      message.error(errorMessage)
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        plId: values.plId || null,
        seId: values.seId || null,
        xmteamId: values.xmteamId || null
      }

      if (editingGroup) {
        await groupService.update(editingGroup.id, submitData)
        message.success('更新成功')
      } else {
        await groupService.create(submitData)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchGroups()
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

  const handleExport = async () => {
    try {
      const params: any = {}
      if (activeFilter === 'true') {
        params.active = true
      } else if (activeFilter === 'false') {
        params.active = false
      }
      const blob = await groupService.exportExcel(params)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `PL组_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const blob = await groupService.downloadTemplate()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'PL组导入模板.xlsx'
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
      const result = await groupService.importExcel(file)
      setImportResult(result)
      if (result.success) {
        message.success(result.message)
        fetchGroups()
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

  const handleActiveFilterChange = (value: string) => {
    setActiveFilter(value)
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  const stats = {
    total: pagination.total,
    activeGroups: groups.filter(g => g.active).length,
    inactiveGroups: groups.filter(g => !g.active).length,
    totalMembers: groups.reduce((sum, g) => sum + (g.memberCount || 0), 0)
  }

  const formatUserOption = (user: PlUser | SeUser) => {
    const assignedGroups = user.groups?.filter(g => g.active) || []
    if (assignedGroups.length > 0) {
      return {
        label: `${user.displayName || user.username} (${assignedGroups.map(g => g.name).join(', ')})`,
        value: user.email
      }
    }
    return {
      label: user.displayName || user.username,
      value: user.email
    }
  }

  const plUserOptions = plUsers.map(formatUserOption)
  const seUserOptions = seUsers.map(formatUserOption)

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (text: string) => (
        <span className="group-name">{text}</span>
      )
    },
    {
      title: '所属XM团队',
      dataIndex: 'xmteam',
      key: 'xmteam',
      width: 150,
      render: (xmteam: any) => xmteam?.name || '-'
    },
    {
      title: 'PL',
      dataIndex: 'pl',
      key: 'pl',
      width: 150,
      render: (pl: any) => (
        <span className="group-leader">
          {pl ? `${pl.username} ${pl.id}` : '-'}
        </span>
      )
    },
    {
      title: 'SE',
      dataIndex: 'se',
      key: 'se',
      width: 150,
      render: (se: any) => (
        <span className="group-leader">
          {se ? `${se.username} ${se.id}` : '-'}
        </span>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 200,
      ellipsis: true,
      render: (text: string) => text || '-'
    },
    {
      title: '是否有效',
      dataIndex: 'active',
      key: 'active',
      width: 100,
      render: (active: boolean) => (
        <Tag color={active ? 'success' : 'default'} className="group-tag">
          {active ? '有效' : '无效'}
        </Tag>
      )
    },
    {
      title: '成员数量',
      dataIndex: 'memberCount',
      key: 'memberCount',
      width: 80,
      render: (count: number) => count || 0
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      render: (_: any, record: Group) => (
        <Space className="group-actions">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
            className="action-btn view-btn"
          >
            查看
          </Button>
          {canManage(record) && (
            <Button
              type="link"
              icon={<TeamOutlined />}
              onClick={() => handleMemberManage(record)}
              className="action-btn member-btn"
            >
              成员管理
            </Button>
          )}
          {canManage(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              className="action-btn edit-btn"
            >
              编辑
            </Button>
          )}
          {canManage(record) && (
            <Popconfirm
              title="确认操作"
              description="是否将该PL组设置为无效？"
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
        </Space>
      )
    }
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '18%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '8%' }} />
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
      <h3 className="empty-state-title">暂无PL组数据</h3>
      <p className="empty-state-description">系统中还没有PL组，点击下方按钮创建第一个PL组</p>
      {canCreate() && (
        <button className="empty-state-btn" onClick={handleAdd}>
          <PlusOutlined />
          <span>新增PL组</span>
        </button>
      )}
    </div>
  )

  const memberModalTabs = [
    {
      key: 'current',
      label: '当前成员',
      children: (
        <div className="member-list">
          {memberLoading ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>加载中...</div>
          ) : members.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>暂无成员</div>
          ) : (
            <Table
              dataSource={members}
              rowKey="email"
              pagination={false}
              size="small"
              columns={[
                {
                  title: '用户名',
                  dataIndex: 'username',
                  key: 'username',
                  render: (text: string, record: any) => (
                    <span>
                      {text}
                      {record.isPL && <Tag color="blue" style={{ marginLeft: 4 }}>PL</Tag>}
                      {record.isSE && <Tag color="green" style={{ marginLeft: 4 }}>SE</Tag>}
                    </span>
                  )
                },
                {
                  title: '邮箱',
                  dataIndex: 'email',
                  key: 'email'
                },
                {
                  title: '角色',
                  dataIndex: 'role',
                  key: 'role'
                },
                {
                  title: '操作',
                  key: 'action',
                  render: (_: any, record: any) => (
                    !record.isPL && !record.isSE ? (
                      <Popconfirm
                        title="确认移除该成员？"
                        onConfirm={() => handleRemoveMember(record.email)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <Button type="link" danger size="small">移除</Button>
                      </Popconfirm>
                    ) : null
                  )
                }
              ]}
            />
          )}
        </div>
      )
    },
    {
      key: 'add',
      label: '添加成员',
      children: (
        <div className="add-member-panel">
          <Input.Search
            placeholder="搜索工号、用户名或邮箱"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onSearch={(value) => handleSearchUsers(value, 1)}
            enterButton="搜索"
            style={{ marginBottom: 16 }}
          />
          <Table
            dataSource={searchResults}
            rowKey="email"
            loading={searchLoading}
            size="small"
            pagination={{
              current: searchPagination.current,
              pageSize: searchPagination.pageSize,
              total: searchPagination.total,
              showSizeChanger: false,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page) => handleSearchUsers(searchKeyword, page)
            }}
            columns={[
              {
                title: '用户名',
                dataIndex: 'username',
                key: 'username',
                render: (text: string, record: any) => record.displayName ? `${record.displayName} (${text})` : text
              },
              {
                title: '邮箱',
                dataIndex: 'email',
                key: 'email'
              },
              {
                title: '角色',
                dataIndex: 'role',
                key: 'role'
              },
              {
                title: '操作',
                key: 'action',
                render: (_: any, record: any) => {
                  const isAlreadyMember = members.some(m => m.email === record.email)
                  return (
                    <Button
                      type="link"
                      size="small"
                      disabled={isAlreadyMember}
                      onClick={() => handleAddSingleMember(record.email)}
                    >
                      {isAlreadyMember ? '已添加' : '添加'}
                    </Button>
                  )
                }
              }
            ]}
          />
        </div>
      )
    }
  ]

  return (
    <div className={`group-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="group-header">
        <div className="group-header-left">
          <svg className="group-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <h1 className="group-title">PL组管理</h1>
        </div>
        <div className="group-header-actions">
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
            style={{ marginRight: 8 }}
          >
            导出
          </Button>
          {canImport() && (
            <>
              <Button
                icon={<UploadOutlined />}
                onClick={handleImportClick}
                style={{ marginRight: 8 }}
              >
                导入
              </Button>
            </>
          )}
          {canCreate() && (
            <button className="add-group-btn" onClick={handleAdd}>
              <PlusOutlined />
              <span>新增PL组</span>
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon groups">
            <TeamOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">PL组总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon active">
            <CheckCircleOutlined />
          </div>
          <div className="stat-value">{stats.activeGroups}</div>
          <div className="stat-label">有效PL组</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon inactive">
            <CloseCircleOutlined />
          </div>
          <div className="stat-value">{stats.inactiveGroups}</div>
          <div className="stat-label">无效PL组</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon members">
            <UserOutlined />
          </div>
          <div className="stat-value">{stats.totalMembers}</div>
          <div className="stat-label">成员总数</div>
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-label">筛选条件：</div>
        <Radio.Group
          value={activeFilter}
          onChange={(e) => handleActiveFilterChange(e.target.value)}
          buttonStyle="solid"
        >
          <Radio.Button value="all">全部</Radio.Button>
          <Radio.Button value="true">有效</Radio.Button>
          <Radio.Button value="false">无效</Radio.Button>
        </Radio.Group>
      </div>

      <div className="group-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : groups.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="group-table"
            columns={columns}
            dataSource={groups}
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
        className="group-modal"
        title={editingGroup ? '编辑PL组' : '新增PL组'}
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
            label="PL组名称"
            name="name"
            rules={[{ required: true, message: '请输入PL组名称' }]}
          >
            <Input placeholder="请输入PL组名称" maxLength={100} />
          </Form.Item>
          <Form.Item
            label="所属XM团队"
            name="xmteamId"
          >
            <Select
              placeholder="请选择所属XM团队"
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {xmTeams.map(team => (
                <Select.Option key={team.id} value={Number(team.id)}>
                  {team.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            label="PL"
            name="plId"
          >
            <Select
              placeholder="请选择PL"
              allowClear
              showSearch
              optionFilterProp="children"
              options={plUserOptions}
            />
          </Form.Item>
          <Form.Item
            label="SE"
            name="seId"
          >
            <Select
              placeholder="请选择SE"
              allowClear
              showSearch
              optionFilterProp="children"
              options={seUserOptions}
            />
          </Form.Item>
          <Form.Item
            label="描述"
            name="description"
          >
            <Input.TextArea
              placeholder="请输入描述"
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>
          {editingGroup && (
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
              {editingGroup ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="group-modal"
        title="PL组详情"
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
        {viewingGroup && (
          <div className="group-detail">
            <div className="detail-item">
              <span className="detail-label">PL组名称：</span>
              <span className="detail-value">{viewingGroup.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">所属XM团队：</span>
              <span className="detail-value">{viewingGroup.xmteam?.name || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">PL：</span>
              <span className="detail-value">
                {viewingGroup.pl ? (viewingGroup.pl.displayName || viewingGroup.pl.username) : '-'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">SE：</span>
              <span className="detail-value">
                {viewingGroup.se ? (viewingGroup.se.displayName || viewingGroup.se.username) : '-'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">描述：</span>
              <span className="detail-value">{viewingGroup.description || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">是否有效：</span>
              <Tag color={viewingGroup.active ? 'success' : 'default'}>
                {viewingGroup.active ? '有效' : '无效'}
              </Tag>
            </div>
            <div className="detail-item">
              <span className="detail-label">成员数量：</span>
              <span className="detail-value">{viewingGroup.memberCount || 0}</span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="group-modal member-modal"
        title={`成员管理 - ${managingGroup?.name || ''}`}
        open={memberModalVisible}
        onCancel={() => {
          setMemberModalVisible(false)
          setMembers([])
          setSearchKeyword('')
          setSearchResults([])
          setSearchPagination({ current: 1, pageSize: 10, total: 0 })
        }}
        footer={null}
        width={800}
        maskClosable={false}
      >
        <Tabs items={memberModalTabs} />
      </Modal>

      <Modal
        className="group-modal"
        title="导入PL组"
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
                            第{error.row}行: {error.groupName ? `[${error.groupName}] ` : ''}{error.reason}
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

export default GroupPage
