import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, Tabs, Upload, Alert } from 'antd'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, TeamOutlined, UploadOutlined, DownloadOutlined, FilterOutlined, UndoOutlined } from '@ant-design/icons'
import { groupService } from '../services/group.service'
import { xmteamService } from '../services/xmteam.service'
import type { Group, XMTeam, User, GroupImportResult } from '../types'
import { useAuth } from '../contexts/AuthContext'
import { SearchUserSelect } from '../components/SearchUserSelect'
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
  const [xmTeams, setXmTeams] = useState<XMTeam[]>([])
  /**
   * 分页状态管理
   * current: 当前页码，默认为1
   * pageSize: 每页显示条数，默认为10
   * total: 数据总条数，初始为0，从API获取后更新
   */
  /**
   * 分页状态管理
   * current: 当前页码，默认为1
   * pageSize: 每页显示条数，默认为10
   * total: 数据总条数，初始为0，从API获取后更新
   */
  /**
   * 分页状态管理
   * current: 当前页码，默认为1
   * pageSize: 每页显示条数，默认为10
   * total: 数据总条数，初始为0，从API获取后更新
   */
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
  /**
   * 成员搜索弹窗的分页状态
   * 独立于主表格的分页状态，用于成员搜索功能
   */
  const [searchPagination, setSearchPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchLoading, setSearchLoading] = useState(false)
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importResult, setImportResult] = useState<GroupImportResult | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  /**
   * 是否有效筛选状态
   * 使用数组支持多选：
   * - [true]：只显示有效（默认）
   * - [false]：只显示无效
   * - [true, false]：显示全部
   * - []：显示全部
   */
  const [activeFilter, setActiveFilter] = useState<boolean[]>([true])
  // 成员管理弹窗当前激活的标签页key，用于控制标签页切换
  const [activeMemberTab, setActiveMemberTab] = useState<string>('current')
  
  useEffect(() => {
    fetchXmTeams()
  }, [])

  useEffect(() => {
    fetchGroups()
  }, [pagination.current, pagination.pageSize, activeFilter])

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

          // 处理是否有效筛选
      // activeFilter 为 [true, false] 或 [] 时，查询全部，不传递 active 参数
      if (activeFilter.length === 1) {
        // 单选时传递具体值
        params.active = activeFilter[0]
      } else if (activeFilter.length === 2) {
        // 同时选中了有效和无效，查询全部
        // 不传递 active 参数，或者传递 [true, false]
        params.active = [true, false]
      }
      // activeFilter 为空数组时也查询全部，不传递参数

      const response = await groupService.getAll(params)
      setGroups(response.data)
      setPagination(prev => ({ ...prev, total: response.total }))
    } catch (error) {
      message.error('获取PL组列表失败')
    } finally {
      setLoading(false)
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
      return group.xmteam?.xmId === user.email
    }
    if (user?.role === 'PL') {
      return group.plId === user.email
    }
    if (user?.role === 'SE') {
      return group.seId === user.email
    }
    // 属地SE可以管理自己担任属地SE的责任组
    if (user?.role === 'LOCAL_CHIEF_SE') {
      return group.localChiefSeId === user.email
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
      localChiefSeId: group.localChiefSeId,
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

  /**
   * 打开成员管理弹窗
   * @param group - 要管理的责任组
   * 同时加载当前成员列表和可添加的用户列表（排除当前组已有成员）
   */
  const handleMemberManage = async (group: Group) => {
    setManagingGroup(group)
    setMemberModalVisible(true)
    await fetchMembers(group.id)
    // 传入 group.id 作为明确参数，避免 React 状态异步更新导致的查询不一致
    await handleSearchUsers('', 1, group.id)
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

  /**
   * 搜索可添加的用户
   * @param keyword - 搜索关键词
   * @param page - 页码，默认为1
   * @param explicitGroupId - 可选，明确指定要排除的责任组ID。
   *                         如果不传，则使用当前管理的责任组ID（managingGroup?.id）。
   *                         用于解决React状态异步更新导致的查询不一致问题。
   */
  const handleSearchUsers = async (keyword: string, page: number = 1, explicitGroupId?: string) => {
    try {
      setSearchLoading(true)
      // 优先使用传入的 explicitGroupId，解决状态异步更新问题
      const excludeGroupId = explicitGroupId !== undefined ? explicitGroupId : managingGroup?.id
      const response = await groupService.searchUsers(
        keyword || '', 
        page, 
        searchPagination.pageSize,
        excludeGroupId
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

  /**
   * 添加单个成员到当前管理的责任组
   * @param userEmail - 要添加的成员邮箱
   * 添加成功后刷新成员列表和搜索结果，确保用户切换到"当前成员"标签页时能看到最新数据
   */
  const handleAddSingleMember = async (userEmail: string) => {
    if (!managingGroup) return
    try {
      await groupService.addMembers(managingGroup.id, [userEmail])
      message.success('添加成员成功')
      // 重新获取成员列表，确保"当前成员"标签页显示最新数据
      await fetchMembers(managingGroup.id)
      // 刷新责任组列表，更新成员数量显示
      fetchGroups()
      // 刷新搜索结果，更新"已添加"状态
      // 传入 managingGroup.id 确保排除条件正确，避免状态异步问题
      await handleSearchUsers(searchKeyword, searchPagination.current, managingGroup.id)
      // 注意：不自动切换标签页，保持在当前"添加成员"标签页，让用户自行决定是否查看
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

  const handleRestore = async (id: string) => {
    try {
      await groupService.update(id, { active: true })
      message.success('恢复成功')
      fetchGroups()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '恢复失败'
      message.error(errorMessage)
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        plId: values.plId || null,
        seId: values.seId || null,
        localChiefSeId: values.localChiefSeId || null,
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
      const blob = await groupService.exportExcel({})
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

  /**
   * 处理是否有效筛选变化
   */
  const handleActiveFilterChange = (value: boolean[]) => {
    setActiveFilter(value)
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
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
      title: '属地SE',
      dataIndex: 'localChiefSe',
      key: 'localChiefSe',
      width: 150,
      render: (localChiefSe: any) => (
        <span className="group-leader">
          {localChiefSe ? `${localChiefSe.username} ${localChiefSe.id}` : '-'}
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
      width: 120,
      /**
       * 是否有效列的筛选下拉面板
       * 支持多选：可以同时选择有效和无效
       * 默认选中：[true]（只显示有效）
       */
      filteredValue: activeFilter,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择状态"
            mode="multiple"
            allowClear
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            // 下拉框宽度与按钮组（重置90 + 间隙8 + 确定90）对齐
            style={{ width: 196, marginBottom: 8 }}
            options={[
              { label: '有效', value: true },
              { label: '无效', value: false },
            ]}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                // 重置：清空筛选，显示全部
                clearFilters?.()
                confirm()
                handleActiveFilterChange([])
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                // 确定：应用筛选
                confirm()
                const values = (selectedKeys || []) as boolean[]
                handleActiveFilterChange(values)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filtered: activeFilter.length > 0,
      filterIcon: () => (
        <FilterOutlined 
          style={{ color: activeFilter.length > 0 ? '#2563eb' : undefined }} 
        />
      ),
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
      width: 100,
      render: (count: number) => count || 0
    },
    {
      title: '操作',
      key: 'action',
      // 操作列右固定，设置足够宽度让按钮在一行内显示
      width: 260,
      fixed: 'right' as const,
      render: (_: any, record: Group) => (
        // 按钮在一行内显示，不自动换行
        <Space size="small">
          {canManage(record) && (
            <Button
              type="link"
              icon={<TeamOutlined />}
              onClick={() => handleMemberManage(record)}
            >
              成员管理
            </Button>
          )}
          {canManage(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              编辑
            </Button>
          )}
          {canManage(record) && record.active && (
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
          {canManage(record) && !record.active && (
            <Popconfirm
              title="确认操作"
              description="是否将该PL组恢复为有效？"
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

  /**
   * 成员管理弹窗的标签页配置
   * - current: 当前成员列表，显示已添加的成员
   * - add: 添加成员，搜索并添加新成员到责任组
   */
  const memberModalTabs = [
    {
      key: 'current',
      label: '当前成员',
      // 当前成员标签页：显示责任组的所有现有成员列表
      // 支持移除成员操作（PL和SE成员不可移除）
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
                      {record.isLocalChiefSE && <Tag color="orange" style={{ marginLeft: 4 }}>属地SE</Tag>}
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
      // 添加成员标签页：提供搜索功能，允许用户搜索并添加新成员到责任组
      // 添加成功后自动切换到"当前成员"标签页显示结果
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
          <button className="batch-action-btn" onClick={handleExport}>
            <DownloadOutlined />
            <span>导出</span>
          </button>
          {canImport() && (
            <button className="batch-action-btn" onClick={handleImportClick}>
              <UploadOutlined />
              <span>导入</span>
            </button>
          )}
          {canCreate() && (
            <button className="add-group-btn" onClick={handleAdd}>
              <PlusOutlined />
              <span>新增PL组</span>
            </button>
          )}
        </div>
      </div>

      <div className="group-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            className="group-table"
            columns={columns}
            dataSource={groups}
            rowKey="id"
            size="small"
            loading={false}
            // 设置列宽总和（约1500）确保横向滚动条出现，操作列右固定正常工作
            scroll={{ x: 1500, y: 'calc(100vh - 380px)' }}
            // 固定表格布局，确保列宽设置生效，配合固定列功能正常工作
            tableLayout="fixed"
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
            onChange={(pagination) => {
              handleTableChange(pagination)
            }}
            locale={{
              emptyText: groups.length === 0 ? renderEmptyState() : '暂无数据'
            }}
          />
        )}
      </div>

      <Modal
        className="group-modal"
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
            <SearchUserSelect
              placeholder="请输入工号、姓名或邮箱搜索PL"
            />
          </Form.Item>
          <Form.Item
            label="SE"
            name="seId"
          >
            <SearchUserSelect
              placeholder="请输入工号、姓名或邮箱搜索SE"
            />
          </Form.Item>
          <Form.Item
            label="属地SE"
            name="localChiefSeId"
          >
            <SearchUserSelect
              placeholder="请输入工号、姓名或邮箱搜索属地SE"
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
              <span className="detail-label">属地SE：</span>
              <span className="detail-value">
                {viewingGroup.localChiefSe ? (viewingGroup.localChiefSe.displayName || viewingGroup.localChiefSe.username) : '-'}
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
        open={memberModalVisible}
        onCancel={() => {
          setMemberModalVisible(false)
          setMembers([])
          setSearchKeyword('')
          setSearchResults([])
          setSearchPagination({ current: 1, pageSize: 10, total: 0 })
          // 关闭弹窗时重置标签页到"当前成员"，确保下次打开时显示正确
          setActiveMemberTab('current')
        }}
        footer={null}
        width={800}
        maskClosable={false}
      >
        <Tabs 
          activeKey={activeMemberTab} 
          onChange={setActiveMemberTab}
          items={memberModalTabs} 
        />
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
