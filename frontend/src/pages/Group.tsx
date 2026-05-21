import { useState, useRef, useEffect } from 'react'
import { Button, Modal, message, Space, Tag, Popconfirm, Tabs, Upload, Alert, App, Form, Select, Tree, Checkbox } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined, UploadOutlined, SafetyOutlined } from '@ant-design/icons'
import { ProTable, ModalForm, ProFormText, ProFormSelect, ProFormTextArea } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { groupService } from '../services/group.service'
import { xmteamService } from '../services/xmteam.service'
import { usersService } from '../services/users.service'
import { userPermissionsService } from '../services/user-permissions.service'
import type { Group, XMTeam, User, GroupImportResult } from '../types'
import type { MenuItem, UserPermissionItem } from '../services/user-permissions.service'
import { useAuth } from '../contexts/AuthContext'
import { SearchUserSelect } from '../components/SearchUserSelect'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'
import { FilterOutlined } from '@ant-design/icons'

function GroupPage() {
  const { user } = useAuth()
  const { modal } = App.useApp()
  const actionRef = useRef<ActionType>(null)
  const [form] = Form.useForm()
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [memberModalVisible, setMemberModalVisible] = useState(false)
  const [managingGroup, setManagingGroup] = useState<Group | null>(null)
  const [xmTeams, setXmTeams] = useState<XMTeam[]>([])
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
  const [activeMemberTab, setActiveMemberTab] = useState<string>('current')
  const [xmteamFilter, setXmteamFilter] = useState<string[]>([])
  const [plFilter, setPlFilter] = useState<string[]>([])
  const [localChiefSeFilter, setLocalChiefSeFilter] = useState<string[]>([])
  const [plUsers, setPlUsers] = useState<User[]>([])
  const [localChiefSeUsers, setLocalChiefSeUsers] = useState<User[]>([])
  
  // 权限管理相关状态
  const [permissionModalVisible, setPermissionModalVisible] = useState(false)
  const [editingPermissionGroup, setEditingPermissionGroup] = useState<Group | null>(null)
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])
  const [permissionLoading, setPermissionLoading] = useState(false)

  useEffect(() => {
    if (modalVisible && editingGroup) {
      form.setFieldsValue({
        name: editingGroup.name,
        plId: editingGroup.plId,
        seId: editingGroup.seId,
        localChiefSeId: editingGroup.localChiefSeId,
        xmteamId: editingGroup.xmteamId ? Number(editingGroup.xmteamId) : undefined,
        groupNum: editingGroup.groupNum,
        description: editingGroup.description
      })
    } else if (modalVisible && !editingGroup) {
      form.resetFields()
    }
  }, [modalVisible, editingGroup, form])

  useEffect(() => {
    fetchXmTeams()
    fetchGroupUsers()
  }, [])

  const fetchXmTeams = async () => {
    try {
      const response = await xmteamService.getAll({ active: true, pageSize: 100 })
      setXmTeams(response.data)
    } catch (error) {
      console.error('获取XM团队列表失败:', error)
    }
  }

  const fetchGroupUsers = async () => {
    try {
      // 从Group表中获取所有PL和属地SE用户
      const response = await groupService.getAll({ pageSize: 1000 })

      // 提取唯一的PL用户
      const plUsersMap = new Map<string, User>()
      response.data.forEach(group => {
        if (group.pl && group.pl.email) {
          plUsersMap.set(group.pl.email, {
            id: group.pl.id,
            username: group.pl.username,
            email: group.pl.email,
            role: 'PL' as any
          })
        }
      })
      setPlUsers(Array.from(plUsersMap.values()))

      // 提取唯一的属地SE用户
      const localChiefSeMap = new Map<string, User>()
      response.data.forEach(group => {
        if (group.localChiefSe && group.localChiefSe.email) {
          localChiefSeMap.set(group.localChiefSe.email, {
            id: group.localChiefSe.id,
            username: group.localChiefSe.username,
            email: group.localChiefSe.email,
            role: 'SE' as any
          })
        }
      })
      setLocalChiefSeUsers(Array.from(localChiefSeMap.values()))
    } catch (error) {
      console.error('获取Group用户列表失败:', error)
    }
  }

  const canCreate = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM' || user?.role === 'PL'
  }

  const canImport = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM' || user?.role === 'PL'
  }

  const canManage = (group: Group) => {
    // 系统管理员可以管理所有PL组
    if (user?.role === 'ADMINISTRATOR') return true
    // PL本人可以管理自己的PL组
    if (user?.role === 'PL') {
      return group.plId === user.email
    }
    // XM可以管理所属团队的PL组
    if (user?.role === 'XM') {
      return group.xmteam?.xmId === user.email
    }
    return false
  }
  
  const canManagePermissions = () => {
    return user?.role === 'ADMINISTRATOR'
  }
  
  const handleGroupPermissionManage = async (group: Group) => {
    if (!canManagePermissions()) {
      message.error('只有系统管理员可以管理组权限')
      return
    }
    
    setEditingPermissionGroup(group)
    setPermissionLoading(true)
    setPermissionModalVisible(true)
    
    try {
      const menus = await userPermissionsService.getMenuItems()
      setMenuItems(menus)
      
      const members = await groupService.getMembers(group.id)
      if (!members || members.length === 0) {
        message.warning('该组暂无成员')
        setPermissionLoading(false)
        return
      }
      
      const allMenuKeys: string[] = []
      const flattenMenus = (items: MenuItem[]) => {
        items.forEach(item => {
          allMenuKeys.push(item.key)
          if (item.children) flattenMenus(item.children)
        })
      }
      flattenMenus(menus)
      
      const allowedCountMap = new Map<string, number>()
      for (const member of members) {
        const permissions = await userPermissionsService.getUserPermissions(member.email)
        permissions.filter(p => p.hasAccess).forEach(p => {
          allowedCountMap.set(p.menuKey, (allowedCountMap.get(p.menuKey) || 0) + 1)
        })
      }
      
      setCheckedKeys(allMenuKeys.filter(key => (allowedCountMap.get(key) || 0) > 0))
    } catch (error: any) {
      message.error(error?.response?.data?.message || '加载权限失败')
      setPermissionModalVisible(false)
    } finally {
      setPermissionLoading(false)
    }
  }
  
  const handleGroupPermissionSubmit = async () => {
    if (!editingPermissionGroup) return
    
    setPermissionLoading(true)
    
    try {
      const members = await groupService.getMembers(editingPermissionGroup.id)
      if (!members || members.length === 0) {
        message.error('该组暂无成员')
        return
      }
      
      const allMenuKeys: string[] = []
      const flattenMenus = (items: MenuItem[]) => {
        items.forEach(item => {
          allMenuKeys.push(item.key)
          if (item.children) flattenMenus(item.children)
        })
      }
      flattenMenus(menuItems)
      
      const permissions: UserPermissionItem[] = allMenuKeys.map(menuKey => ({
        menuKey,
        hasAccess: checkedKeys.includes(menuKey),
      }))
      
      for (const member of members) {
        await userPermissionsService.updateUserPermissions(member.email, permissions)
      }
      
      message.success(`已为 ${members.length} 名成员更新权限`)
      setPermissionModalVisible(false)
      setEditingPermissionGroup(null)
    } catch (error: any) {
      message.error(error?.response?.data?.message || '权限更新失败')
    } finally {
      setPermissionLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingGroup(null)
    fetchXmTeams()
    setModalVisible(true)
  }

  const handleEdit = (group: Group) => {
    setEditingGroup(group)
    fetchXmTeams()
    setModalVisible(true)
  }

  const handleMemberManage = async (group: Group) => {
    setManagingGroup(group)
    setMemberModalVisible(true)
    await fetchMembers(group.id)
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

  const handleSearchUsers = async (keyword: string, page: number = 1, explicitGroupId?: string) => {
    try {
      setSearchLoading(true)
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
      actionRef.current?.reload()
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
      actionRef.current?.reload()
      await handleSearchUsers(searchKeyword, searchPagination.current, managingGroup.id)
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '添加成员失败'
      message.error(errorMessage)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await groupService.delete(id)
      message.success('删除成功')
      actionRef.current?.reload()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '删除失败'
      message.error(errorMessage)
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
        actionRef.current?.reload()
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
   * 以下三列使用受控筛选框架，屏蔽点击外部自动关闭的行为。
   * 筛选面板仅允许通过点击【确定】、【重置】或表头筛选图标来关闭。
   */

  // 所属XM团队列：多选下拉型受控筛选（动态选项）
  const xmteamColumnFilter = useControlledFilterColumn({
    filteredValue: xmteamFilter.length > 0 ? xmteamFilter : null,
    filterIcon: <FilterOutlined style={{ color: xmteamFilter.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择XM团队"
        width={250}
        options={xmTeams.map((team) => ({ label: team.name, value: String(team.id) }))}
        onChange={(values) => {
          setXmteamFilter(values)
          setTimeout(() => actionRef.current?.reload(), 0)
        }}
      />
    ),
  })

  // PL列：使用 UserFilterDropdown 的远程搜索多选筛选
  const plColumnFilter = useControlledFilterColumn({
    filteredValue: plFilter.length > 0 ? plFilter : null,
    filterIcon: getUserFilterIcon(plFilter.length > 0),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={plFilter}
        onChange={(values) => {
          setPlFilter(values)
          setTimeout(() => actionRef.current?.reload(), 0)
        }}
        placeholder="搜索姓名或工号"
      />
    ),
  })

  // 属地SE列：使用 UserFilterDropdown 的远程搜索多选筛选
  const localChiefSeColumnFilter = useControlledFilterColumn({
    filteredValue: localChiefSeFilter.length > 0 ? localChiefSeFilter : null,
    filterIcon: getUserFilterIcon(localChiefSeFilter.length > 0),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={localChiefSeFilter}
        onChange={(values) => {
          setLocalChiefSeFilter(values)
          setTimeout(() => actionRef.current?.reload(), 0)
        }}
        placeholder="搜索姓名或工号"
      />
    ),
  })

  const columns: ProColumns<Group>[] = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: '所属XM团队',
      dataIndex: 'xmteamId',
      key: 'xmteamId',
      ellipsis: true,
      // 展开受控筛选项
      ...xmteamColumnFilter,
      render: (_, record) => record.xmteam?.name || '-'
    },
    {
      title: 'PL',
      dataIndex: 'plId',
      key: 'plId',
      ellipsis: true,
      // 展开受控筛选项
      ...plColumnFilter,
      render: (_, record) => record.pl ? `${record.pl.username} ${record.pl.id}` : '-'
    },
    {
      title: 'SE',
      dataIndex: 'seId',
      key: 'seId',
      ellipsis: true,
      filters: [],
      filterMultiple: false,
      render: (_, record) => record.se ? `${record.se.username} ${record.se.id}` : '-'
    },
    {
      title: '属地SE',
      dataIndex: 'localChiefSeId',
      key: 'localChiefSeId',
      ellipsis: true,
      // 展开受控筛选项
      ...localChiefSeColumnFilter,
      render: (_, record) => record.localChiefSe ? `${record.localChiefSe.username} ${record.localChiefSe.id}` : '-'
    },
    {
      title: '群号',
      dataIndex: 'groupNum',
      key: 'groupNum',
      ellipsis: true,
      render: (_, record) => record.groupNum || '-'
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (_, record) => record.description || '-'
    },
    {
      title: '人数',
      dataIndex: 'memberCount',
      key: 'memberCount',
      width: 80,
      align: 'center',
      render: (_, record) => record.memberCount || 0
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small" wrap>
          {canManage(record) && (
            <Button
              type="link"
              icon={<TeamOutlined />}
              onClick={() => handleMemberManage(record)}
              title="成员管理"
            />
          )}
          {canManage(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              title="编辑"
            />
          )}
          {canManagePermissions() && (
            <Button
              type="link"
              icon={<SafetyOutlined />}
              onClick={() => handleGroupPermissionManage(record)}
              title="权限管理"
            />
          )}
          {canManage(record) && (
            <Popconfirm
              title="确认操作"
              description="是否确认删除该PL组?"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="link"
                icon={<DeleteOutlined />}
                danger
                title="删除"
              />
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  const memberModalTabs = [
    {
      key: 'current',
      label: '当前成员',
      children: (
        <div style={{ maxHeight: 400, overflow: 'auto' }}>
          {memberLoading ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>加载中...</div>
          ) : members.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>暂无成员</div>
          ) : (
            <ProTable
              dataSource={members}
              rowKey="email"
              pagination={false}
              size="small"
              search={false}
              options={false}
              columns={[
                {
                  title: '用户名',
                  dataIndex: 'username',
                  key: 'username',
                  render: (text, record: any) => (
                    <span>
                      {text}
                      {/* PL和SE在成员列表中展示标签（保留） */}
                      {record.isPL && <Tag color="blue" style={{ marginLeft: 4 }}>PL</Tag>}
                      {record.isSE && <Tag color="green" style={{ marginLeft: 4 }}>SE</Tag>}
                      {/* 【修改】属地SE不再自动加入成员列表，因此不再展示属地SE标签 */}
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
                  render: (_, record: any) => {
                    // 保护组的PL负责人、SE工程师不被移除（属地SE已不在成员列表中，无需保护）
                    const isGroupPL = record.email === managingGroup?.plId;
                    const isGroupSE = record.email === managingGroup?.seId;
                    const canRemove = !isGroupPL && !isGroupSE;

                    return canRemove ? (
                      <Popconfirm
                        title="确认移除该成员?"
                        onConfirm={() => handleRemoveMember(record.email)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <Button type="link" danger size="small">移除</Button>
                      </Popconfirm>
                    ) : null;
                  }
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
        <div style={{ padding: '0 4px' }}>
          <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
            <input
              placeholder="搜索工号、用户名或邮箱"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ flex: 1, padding: '4px 11px', border: '1px solid #d9d9d9', borderRadius: '6px 0 0 6px' }}
            />
            <Button type="primary" onClick={() => handleSearchUsers(searchKeyword, 1)}>搜索</Button>
          </Space.Compact>
          <ProTable
            dataSource={searchResults}
            rowKey="email"
            loading={searchLoading}
            size="small"
            search={false}
            options={false}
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
                render: (text, record: any) => record.displayName ? `${record.displayName} (${text})` : text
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
                render: (_, record: any) => {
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
    <div style={{ padding: '16px 24px' }}>
      <ProTable<Group>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        size="small"
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <TeamOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>PL组管理</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params

          const response = await groupService.getAll({
            page: current,
            pageSize: pageSize,
            xmteamId: xmteamFilter.length > 0 ? xmteamFilter.map(id => Number(id)) : undefined,
            plId: plFilter.length > 0 ? plFilter : undefined,
            localChiefSeId: localChiefSeFilter.length > 0 ? localChiefSeFilter : undefined,
          })
          return {
            data: response.data,
            total: response.total,
            success: true
          }
        }}
        toolBarRender={() => [
          canImport() && (
            <Button
              key="import"
              icon={<UploadOutlined />}
              onClick={handleImportClick}
              style={{ borderRadius: 6 }}
            >
              导入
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
              新增PL组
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
        title={editingGroup ? '编辑PL组' : '新增PL组'}
        open={modalVisible}
        onOpenChange={setModalVisible}
        width={520}
        modalProps={{
          mask: { closable: false }
        }}
        submitter={{
          searchConfig: {
            submitText: editingGroup ? '更新' : '创建'
          }
        }}
        onFinish={async (values) => {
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
            actionRef.current?.reload()
            return true
          } catch (error: any) {
            const errorMessage = error?.response?.data?.message || '操作失败'
            message.error(errorMessage)
            return false
          }
        }}
      >
        <ProFormText
          name="name"
          label="PL组名称"
          placeholder="请输入PL组名称"
          rules={[{ required: true, message: '请输入PL组名称' }]}
          fieldProps={{ maxLength: 100 }}
        />
        <ProFormSelect
          name="xmteamId"
          label="所属XM团队"
          placeholder="请选择所属XM团队"
          options={xmTeams.map(team => ({
            label: team.name,
            value: Number(team.id)
          }))}
          showSearch
          fieldProps={{
            allowClear: true,
            optionFilterProp: 'children'
          }}
        />
        <ProFormText
          name="plId"
          label="PL"
        >
          <SearchUserSelect placeholder="请输入工号、姓名或邮箱搜索PL" />
        </ProFormText>
        <ProFormText
          name="seId"
          label="SE"
        >
          <SearchUserSelect placeholder="请输入工号、姓名或邮箱搜索SE" />
        </ProFormText>
        <ProFormText
          name="localChiefSeId"
          label="属地SE"
        >
          <SearchUserSelect placeholder="请输入工号、姓名或邮箱搜索属地SE" />
        </ProFormText>
        <ProFormText
          name="groupNum"
          label="群号"
          placeholder="请输入群号（用于通知接收方）"
          fieldProps={{ maxLength: 100 }}
        />
        <ProFormTextArea
          name="description"
          label="描述"
          placeholder="请输入描述"
          fieldProps={{
            rows: 4,
            maxLength: 500,
            showCount: true
          }}
        />
      </ModalForm>

      <Modal
        open={memberModalVisible}
        onCancel={() => {
          setMemberModalVisible(false)
          setMembers([])
          setSearchKeyword('')
          setSearchResults([])
          setSearchPagination({ current: 1, pageSize: 10, total: 0 })
          setActiveMemberTab('current')
        }}
        footer={null}
        width={800}
        mask={{ closable: false }}
      >
        <Tabs
          activeKey={activeMemberTab}
          onChange={setActiveMemberTab}
          items={memberModalTabs}
        />
      </Modal>

      <Modal
        title="导入PL组"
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
      
      {/* 组权限管理弹框 */}
      <Modal
        title={`权限管理 - ${editingPermissionGroup?.name || ''}`}
        open={permissionModalVisible}
        onCancel={() => {
          setPermissionModalVisible(false)
          setEditingPermissionGroup(null)
        }}
        onOk={handleGroupPermissionSubmit}
        confirmLoading={permissionLoading}
        width={600}
      >
        <Alert
          message="权限设置将对组内所有成员生效"
          description="勾选的菜单项表示允许访问，未勾选的表示禁止访问"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <div style={{ maxHeight: 400, overflow: 'auto' }}>
          <Tree
            checkable
            checkedKeys={checkedKeys}
            onCheck={(keys) => setCheckedKeys(keys as string[])}
            treeData={menuItems.map(item => ({
              key: item.key,
              title: item.label,
              children: item.children?.map(child => ({
                key: child.key,
                title: child.label,
              })),
            }))}
          />
        </div>
      </Modal>
    </div>
  )
}

export default GroupPage
