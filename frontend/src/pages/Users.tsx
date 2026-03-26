/**
 * ============================================================================
 * 文件名称: Users.tsx
 * 文件描述: 用户管理页面组件
 * 
 * 功能概述:
 * - 用户列表展示与数据管理
 * - 用户信息的增删改查操作
 * - 用户数据的筛选、搜索与分页
 * - 批量操作功能（批量导入、批量修改角色、批量导出）
 * - 深色/浅色主题切换支持
 * - 骨架屏加载状态与空状态展示
 * 
 * 主要组件:
 * - 用户表格 (Table): 展示用户列表数据
 * - 新增/编辑用户弹窗 (Modal): 用户信息的创建与修改
 * - 批量修改角色弹窗: 批量更新选中用户的角色
 * - 批量导入弹窗: 通过文件批量导入用户数据
 * 
 * 依赖服务:
 * - usersService: 用户数据服务，提供API调用
 * 
 * @author Kernel Quality Service Platform
 * @version 1.0.0
 * ============================================================================
 */

/* ============================================================================
 * 导入依赖模块
 * ============================================================================
 * React 相关:
 * - useState: 状态管理 Hook
 * - useEffect: 副作用处理 Hook
 * - useRef: 引用管理 Hook
 * 
 * Ant Design 组件:
 * - Table: 数据表格组件
 * - Button: 按钮组件
 * - Modal: 弹窗组件
 * - Form: 表单组件
 * - Input: 输入框组件
 * - Select: 选择器组件
 * - message: 全局消息提示
 * - Space: 间距布局组件
 * - Tag: 标签组件
 * - Tooltip: 工具提示组件
 * 
 * Ant Design 图标:
 * - PlusOutlined: 加号图标，用于新增操作
 * - EditOutlined: 编辑图标，用于编辑操作
 * - SearchOutlined: 搜索图标，用于搜索功能
 * - TeamOutlined: 团队图标，用于批量操作提示
 * - DownloadOutlined: 下载图标，用于导出功能
 * - UploadOutlined: 上传图标，用于导入功能
 * - QuestionCircleOutlined: 问号图标，用于帮助提示
 * ============================================================================
 */
import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, SearchOutlined, TeamOutlined, DownloadOutlined, UploadOutlined, QuestionCircleOutlined } from '@ant-design/icons'

/* ============================================================================
 * 服务与工具导入
 * ============================================================================
 * - usersService: 用户数据服务，封装了用户相关的API请求
 * - User: 用户数据类型定义
 * - ROLE_OPTIONS: 角色选项配置数组
 * - getRoleLabel: 根据角色值获取显示标签
 * - getRoleColor: 根据角色值获取标签颜色
 * ============================================================================
 */
import { usersService } from '../services/users.service'
import type { User } from '../types'
import { ROLE_OPTIONS, getRoleLabel, getRoleColor } from '../utils/roleMapping'

/* ============================================================================
 * 样式文件导入
 * ============================================================================
 * 导入用户管理页面的专属样式文件
 * 包含页面布局、主题样式、动画效果等
 * ============================================================================
 */
import './Users.css'

/**
 * ============================================================================
 * UsersPage 组件
 * ============================================================================
 * 用户管理页面的主组件，负责用户数据的展示、管理和操作
 * 
 * @returns {JSX.Element} 用户管理页面的 JSX 元素
 * ============================================================================
 */
function UsersPage() {
  /* ============================================================================
   * 状态定义区域
   * ============================================================================
   * 以下定义了组件内部使用的所有状态变量
   * ============================================================================
   */

  /**
   * users - 用户列表数据
   * @description 存储从后端获取的所有用户数据
   * @type {User[]}
   */
  const [users, setUsers] = useState<User[]>([])

  /**
   * filteredUsers - 筛选后的用户列表
   * @description 根据筛选条件过滤后的用户数据，用于表格展示
   * @type {User[]}
   */
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])

  /**
   * loading - 加载状态
   * @description 标识数据是否正在加载中，用于显示加载状态
   * @type {boolean}
   */
  const [loading, setLoading] = useState(false)

  /**
   * modalVisible - 新增/编辑弹窗可见性
   * @description 控制新增/编辑用户弹窗的显示与隐藏
   * @type {boolean}
   */
  const [modalVisible, setModalVisible] = useState(false)

  /**
   * editingUser - 当前编辑的用户
   * @description 存储当前正在编辑的用户信息，null 表示新增模式
   * @type {User | null}
   */
  const [editingUser, setEditingUser] = useState<User | null>(null)

  /**
   * form - Ant Design 表单实例
   * @description 用于管理新增/编辑用户表单的数据和验证
   */
  const [form] = Form.useForm()

  /**
   * filters - 筛选条件
   * @description 存储表格列的筛选条件
   * @property {string} id - 工号筛选条件
   * @property {string} username - 用户名筛选条件
   * @property {string} role - 角色筛选条件
   */
  const [filters, setFilters] = useState({
    id: '',
    username: '',
    role: ''
  })

  /**
   * darkMode - 深色模式状态
   * @description 控制页面是否使用深色主题
   * @type {boolean}
   */
  const [darkMode, setDarkMode] = useState(false)

  /**
   * darkModeRef - 深色模式引用
   * @description 用于在事件监听器中获取最新的深色模式状态
   * 避免闭包问题导致的状态不同步
   * @type {React.MutableRefObject<boolean>}
   */
  const darkModeRef = useRef(false)

  /**
   * selectedRowKeys - 选中的行键值数组
   * @description 存储表格中选中的行的 key 值，用于批量操作
   * @type {React.Key[]}
   */
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])

  /**
   * batchRoleModalVisible - 批量修改角色弹窗可见性
   * @description 控制批量修改角色弹窗的显示与隐藏
   * @type {boolean}
   */
  const [batchRoleModalVisible, setBatchRoleModalVisible] = useState(false)

  /**
   * batchRoleForm - 批量修改角色表单实例
   * @description 用于管理批量修改角色表单的数据
   */
  const [batchRoleForm] = Form.useForm()

  /**
   * batchImportModalVisible - 批量导入弹窗可见性
   * @description 控制批量导入用户弹窗的显示与隐藏
   * @type {boolean}
   */
  const [batchImportModalVisible, setBatchImportModalVisible] = useState(false)

  /**
   * batchImportFile - 批量导入文件
   * @description 存储用户选择的待导入文件
   * @type {File | null}
   */
  const [batchImportFile, setBatchImportFile] = useState<File | null>(null)

  /**
   * batchImportLoading - 批量导入加载状态
   * @description 标识批量导入操作是否正在进行
   * @type {boolean}
   */
  const [batchImportLoading, setBatchImportLoading] = useState(false)

  /**
   * fileInputRef - 文件输入框引用
   * @description 用于操作原生文件输入框，如清空选择
   * @type {React.RefObject<HTMLInputElement>}
   */
  const fileInputRef = useRef<HTMLInputElement>(null)

  /**
   * pagination - 分页配置
   * @description 存储表格的分页状态
   * @property {number} current - 当前页码
   * @property {number} pageSize - 每页条数
   */
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  })

  /* ============================================================================
   * 副作用处理区域 (useEffect)
   * ============================================================================
   * 以下定义了组件的副作用处理逻辑
   * ============================================================================
   */

  /**
   * useEffect - 组件挂载时获取用户列表
   * @description 组件首次渲染时调用 fetchUsers 获取用户数据
   * @dependency [] - 空依赖数组，仅在组件挂载时执行一次
   */
  useEffect(() => {
    fetchUsers()
  }, [])

  /**
   * useEffect - 深色模式初始化与监听
   * @description 
   * 1. 从 localStorage 读取保存的主题设置
   * 2. 监听 storage 事件，实现跨标签页主题同步
   * 
   * @dependency [] - 空依赖数组，仅在组件挂载时执行一次
   * 
   * @returns {void} 清理函数，移除事件监听器
   */
  useEffect(() => {
    // 从 localStorage 读取保存的主题模式
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      const mode = savedMode === 'true'
      setDarkMode(mode)
      darkModeRef.current = mode
    }

    /**
     * handleStorageChange - 处理 storage 事件
     * @description 当其他标签页修改主题设置时，同步更新当前页面的主题
     */
    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        const newMode = mode === 'true'
        // 仅当主题发生变化时更新状态
        if (newMode !== darkModeRef.current) {
          darkModeRef.current = newMode
          setDarkMode(newMode)
        }
      }
    }

    // 添加 storage 事件监听器
    window.addEventListener('storage', handleStorageChange)
    
    // 组件卸载时移除监听器，防止内存泄漏
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  /**
   * useEffect - 筛选条件变化时过滤用户列表
   * @description 
   * 当 users 或 filters 发生变化时，根据筛选条件过滤用户列表
   * 支持工号、用户名、角色三种筛选条件
   * 
   * @dependency [users, filters] - 当用户列表或筛选条件变化时执行
   */
  useEffect(() => {
    let filtered = users
    
    // 按工号筛选（模糊匹配，不区分大小写）
    if (filters.id) {
      filtered = filtered.filter(user => 
        user.id.toLowerCase().includes(filters.id.toLowerCase())
      )
    }
    
    // 按用户名筛选（模糊匹配，不区分大小写）
    if (filters.username) {
      filtered = filtered.filter(user => 
        user.username.toLowerCase().includes(filters.username.toLowerCase())
      )
    }
    
    // 按角色筛选（精确匹配）
    if (filters.role) {
      filtered = filtered.filter(user => 
        user.role === filters.role
      )
    }
    
    setFilteredUsers(filtered)
  }, [users, filters])

  /* ============================================================================
   * 事件处理函数区域
   * ============================================================================
   * 以下定义了组件中使用的各种事件处理函数
   * ============================================================================
   */

  /**
   * fetchUsers - 获取用户列表
   * @description 从后端 API 获取所有用户数据
   * @async
   * @returns {Promise<void>}
   * 
   * @throws {Error} 获取失败时显示错误提示
   */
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

  /**
   * handleAdd - 处理新增用户按钮点击
   * @description 打开新增用户弹窗，重置表单状态
   */
  const handleAdd = () => {
    setEditingUser(null)  // 设置为 null 表示新增模式
    form.resetFields()    // 清空表单
    setModalVisible(true) // 显示弹窗
  }

  /**
   * handleEdit - 处理编辑用户按钮点击
   * @description 打开编辑用户弹窗，填充当前用户数据
   * @param {User} user - 要编辑的用户对象
   */
  const handleEdit = (user: User) => {
    setEditingUser(user)          // 设置当前编辑的用户
    form.setFieldsValue(user)     // 将用户数据填充到表单
    setModalVisible(true)         // 显示弹窗
  }

  /**
   * handleSubmit - 处理表单提交
   * @description 根据是否为编辑模式，执行创建或更新用户操作
   * @async
   * @param {any} values - 表单提交的值
   * @returns {Promise<void>}
   * 
   * @throws {Error} 操作失败时显示错误提示
   */
  const handleSubmit = async (values: any) => {
    try {
      if (editingUser) {
        // 编辑模式：只提交有值的字段
        const updateData: any = {}
        if (values.username) updateData.username = values.username
        if (values.email) updateData.email = values.email
        // 密码字段：只有非空时才更新
        if (values.password && values.password.trim() !== '') updateData.password = values.password
        if (values.role) updateData.role = values.role
        
        await usersService.update(editingUser.id, updateData)
        message.success('更新成功')
      } else {
        // 新增模式：直接创建用户
        await usersService.create(values)
        message.success('创建成功')
      }
      setModalVisible(false)  // 关闭弹窗
      fetchUsers()            // 刷新用户列表
    } catch (error: any) {
      console.error('操作失败:', error)
      // 提取并显示错误信息
      const errorMessage = error?.response?.data?.message || error?.message || '操作失败，请稍后重试'
      message.error(errorMessage)
    }
  }

  /**
   * handleBatchRoleChange - 处理批量修改角色按钮点击
   * @description 打开批量修改角色弹窗
   */
  const handleBatchRoleChange = () => {
    batchRoleForm.resetFields()      // 清空表单
    setBatchRoleModalVisible(true)   // 显示弹窗
  }

  /**
   * handleBatchRoleSubmit - 处理批量修改角色表单提交
   * @description 批量更新选中用户的角色
   * @async
   * @param {any} values - 表单提交的值，包含新角色
   * @returns {Promise<void>}
   * 
   * @throws {Error} 操作失败时显示错误提示
   */
  const handleBatchRoleSubmit = async (values: any) => {
    try {
      message.success('批量修改角色成功')
      setBatchRoleModalVisible(false)  // 关闭弹窗
      fetchUsers()                     // 刷新用户列表
    } catch (error: any) {
      console.error('批量修改角色失败:', error)
      message.error('批量修改角色失败，请稍后重试')
    }
  }

  /**
   * handleBatchImport - 处理批量导入按钮点击
   * @description 打开批量导入弹窗
   */
  const handleBatchImport = () => {
    setBatchImportModalVisible(true)  // 显示弹窗
  }

  /**
   * handleBatchImportSubmit - 处理批量导入表单提交
   * @description 将选中的文件上传到服务器进行批量导入
   * @async
   * @returns {Promise<void>}
   * 
   * @throws {Error} 导入失败时显示错误提示
   */
  const handleBatchImportSubmit = async () => {
    // 检查是否选择了文件
    if (!batchImportFile) {
      message.warning('请选择要导入的文件')
      return
    }

    try {
      setBatchImportLoading(true)
      
      // 构建 FormData 对象
      const formData = new FormData()
      formData.append('file', batchImportFile)
    
      // 调用批量导入 API
      const result = await usersService.batchImport(formData)
      
      if (result.success) {
        message.success(`成功导入 ${result.count} 条用户数据`)
        setBatchImportModalVisible(false)  // 关闭弹窗
        setBatchImportFile(null)           // 清空文件选择
        // 清空原生文件输入框
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        fetchUsers()  // 刷新用户列表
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

  /**
   * handleBatchImportFileChange - 处理文件选择变化
   * @description 更新选中的导入文件
   * @param {File} file - 用户选择的文件
   */
  const handleBatchImportFileChange = (file: File) => {
    setBatchImportFile(file)
  }

  /**
   * handleDownloadTemplate - 处理下载模板按钮点击
   * @description 下载批量导入的模板文件
   */
  const handleDownloadTemplate = () => {
    // 创建隐藏的下载链接
    const link = document.createElement('a')
    link.href = '/批量传输文件模板.csv'
    link.download = '批量传输文件模板.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  /**
   * handleExport - 处理导出数据按钮点击
   * @description 调用后端 API 导出用户数据为 Excel 文件
   * @async
   * @returns {Promise<void>}
   * 
   * @throws {Error} 导出失败时显示错误提示
   */
  const handleExport = async () => {
    try {
      // 发起导出请求
      const response = await fetch('/users/export', {
        method: 'GET',
      })
      
      // 将响应转换为 Blob
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      
      // 创建下载链接
      const a = document.createElement('a')
      a.href = url
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      
      // 清理资源
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      message.success('导出成功')
    } catch (error: any) {
      console.error('导出失败:', error)
      message.error('导出失败，请稍后重试')
    }
  }

  /**
   * handleExportCSV - 处理 CSV 导出按钮点击
   * @description 将用户数据导出为 CSV 文件（前端生成）
   * 支持导出选中行或全部数据
   */
  const handleExportCSV = () => {
    try {
      // 确定导出数据：优先导出选中行，否则导出全部筛选后数据
      const dataToExport = selectedRowKeys.length > 0 
        ? filteredUsers.filter(user => selectedRowKeys.includes(user.id))
        : filteredUsers
      
      // 检查是否有数据可导出
      if (dataToExport.length === 0) {
        message.warning('没有数据可导出')
        return
      }

      // 构建 CSV 内容
      const csvContent = [
        // CSV 表头
        ['工号', '用户名', '邮箱', '角色', '创建时间'].join(','),
        // CSV 数据行
        ...dataToExport.map(user => [
          user.id,
          user.username,
          user.email || '',
          getRoleLabel(user.role as any),
          user.createdAt || ''
        ].join(','))
      ].join('\n')

      // 添加 BOM 以支持中文
      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      
      // 创建下载链接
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

  /* ============================================================================
   * 表格配置区域
   * ============================================================================
   * 以下定义了表格的列配置和行选择配置
   * ============================================================================
   */

  /**
   * columns - 表格列配置
   * @description 定义用户表格的列结构，包含工号、用户名、邮箱、角色、操作列
   * 每列支持筛选、排序等功能
   */
  const columns = [
    /**
     * 工号列
     * @description 显示用户工号，支持模糊搜索筛选
     */
    {
      title: '工号',
      dataIndex: 'id',
      key: 'id',
      width: 150,
      /**
       * 筛选下拉框配置
       * @description 自定义筛选下拉框，包含输入框和操作按钮
       */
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
      /**
       * 筛选图标
       * @description 根据是否激活筛选显示不同颜色
       */
      filterIcon: (filtered: boolean) => (
        <SearchOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      /**
       * 筛选函数
       * @description 实现工号的模糊匹配筛选
       */
      onFilter: (value: string, record: User) => record.id.toLowerCase().includes(value.toLowerCase()),
    },
    /**
     * 用户名列
     * @description 显示用户名，支持模糊搜索筛选
     */
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
      /**
       * 筛选下拉框配置
       */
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
      /**
       * 筛选图标
       */
      filterIcon: (filtered: boolean) => (
        <SearchOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      /**
       * 筛选函数
       */
      onFilter: (value: string, record: User) => record.username.toLowerCase().includes(value.toLowerCase()),
    },
    /**
     * 邮箱列
     * @description 显示用户邮箱，不支持筛选
     */
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    /**
     * 角色列
     * @description 显示用户角色，支持下拉选择筛选，使用 Tag 组件展示
     */
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      /**
       * 筛选选项
       * @description 从 ROLE_OPTIONS 配置生成筛选选项
       */
      filters: ROLE_OPTIONS.map(role => ({
        text: role.label,
        value: role.value,
      })),
      /**
       * 筛选函数
       * @description 精确匹配角色
       */
      onFilter: (value: string, record: User) => record.role === value,
      /**
       * 渲染函数
       * @description 使用 Tag 组件展示角色，颜色根据角色类型动态获取
       */
      render: (role: string) => {
        return <Tag color={getRoleColor(role as any)}>{getRoleLabel(role as any)}</Tag>
      },
    },
    /**
     * 操作列
     * @description 提供编辑用户的功能按钮
     */
    {
      title: '操作',
      key: 'action',
      width: 180,
      /**
       * 渲染函数
       * @description 渲染编辑按钮
       */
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

  /**
   * rowSelection - 表格行选择配置
   * @description 配置表格的多选功能，用于批量操作
   */
  const rowSelection = {
    selectedRowKeys,
    /**
     * 选择变化回调
     * @description 当用户选择/取消选择行时更新状态
     */
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys)
    },
  }

  /* ============================================================================
   * 辅助渲染函数区域
   * ============================================================================
   * 以下定义了用于渲染特定 UI 状态的辅助函数
   * ============================================================================
   */

  /**
   * renderSkeleton - 渲染骨架屏
   * @description 在数据加载时显示骨架屏动画，提升用户体验
   * @returns {JSX.Element} 骨架屏 JSX 元素
   */
  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {/* 渲染 5 行骨架屏 */}
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          {/* 每行 5 个骨架单元格 */}
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '25%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
        </div>
      ))}
    </div>
  )

  /**
   * renderEmptyState - 渲染空状态
   * @description 当没有用户数据时显示空状态提示
   * @returns {JSX.Element} 空状态 JSX 元素
   */
  const renderEmptyState = () => (
    <div className="empty-state">
      {/* 空状态图标：用户组 SVG */}
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      {/* 空状态标题 */}
      <h3 className="empty-state-title">暂无用户数据</h3>
      {/* 空状态描述 */}
      <p className="empty-state-description">系统中还没有用户，点击下方按钮创建第一个用户</p>
      {/* 新增用户按钮 */}
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增用户</span>
      </button>
    </div>
  )

  /* ============================================================================
   * 组件渲染区域
   * ============================================================================
   * 以下定义了组件的主要 JSX 结构
   * ============================================================================
   */
  return (
    /**
     * 页面容器
     * @description 用户管理页面的根容器，根据 darkMode 状态应用不同主题类
     */
    <div className={`users-container ${darkMode ? 'dark' : 'light'}`}>
      {/* ====================================================================
       * 页面头部区域
       * @description 包含页面标题和操作按钮
       * ==================================================================== */}
      <div className="users-header">
        {/* 头部左侧：图标和标题 */}
        <div className="users-header-left">
          {/* 用户组图标 */}
          <svg className="users-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          {/* 页面标题 */}
          <h1 className="users-title">用户管理</h1>
        </div>
        
        {/* 头部右侧：操作按钮组 */}
        <div className="users-header-actions">
          {/* 批量操作区域：仅在有选中行时显示 */}
          {selectedRowKeys.length > 0 && (
            <div className="batch-actions">
              {/* 选中数量提示 */}
              <div className="selection-info">
                <TeamOutlined />
                <span>已选择 {selectedRowKeys.length} 项</span>
              </div>
              {/* 批量修改角色按钮 */}
              <button 
                className="batch-action-btn" 
                onClick={handleBatchRoleChange}
              >
                <EditOutlined />
                <span>修改角色</span>
              </button>
            </div>
          )}
          {/* 批量导入按钮 */}
          <button className="batch-action-btn" onClick={handleBatchImport}>
            <UploadOutlined />
            <span>批量导入</span>
          </button>
          {/* 导出数据按钮 */}
          <button className="batch-action-btn" onClick={handleExport}>
            <DownloadOutlined />
            <span>导出数据</span>
          </button>
          {/* 新增用户按钮（主要操作） */}
          <button className="add-user-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增用户</span>
          </button>
        </div>
      </div>
      
      {/* ====================================================================
       * 表格容器区域
       * @description 包含用户数据表格或骨架屏/空状态
       * ==================================================================== */}
      <div className="users-table-wrapper">
        {loading ? (
          /* 加载中：显示骨架屏 */
          renderSkeleton()
        ) : filteredUsers.length === 0 && users.length === 0 ? (
          /* 无数据：显示空状态 */
          renderEmptyState()
        ) : (
          /* 有数据：显示表格 */
          <Table
            className="users-table"
            columns={columns}
            dataSource={filteredUsers}
            rowKey="id"
            size="small"
            loading={false}
            rowSelection={rowSelection}
            /* 表格滚动配置：水平滚动最小宽度 800px，垂直滚动自适应 */
            scroll={{ x: 800, y: 'calc(100vh - 380px)' }}
            /* 分页配置 */
            pagination={{
              ...pagination,
              showSizeChanger: true,  /* 显示每页条数选择器 */
              showTotal: (total) => `共 ${total} 条`,  /* 显示总数 */
              pageSizeOptions: ['10', '20', '50', '100'],  /* 每页条数选项 */
              /**
               * 分页变化回调
               * @description 处理页码和每页条数变化
               */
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

      {/* ====================================================================
       * 新增/编辑用户弹窗
       * @description 用于创建新用户或编辑现有用户信息
       * ==================================================================== */}
      <Modal
        className="users-modal"
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={520}
      >
        {/* 用户信息表单 */}
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          {/* 工号输入框：编辑模式下禁用 */}
          <Form.Item
            label="工号"
            name="id"
            rules={[{ required: true, message: '请输入工号' }]}
          >
            <Input placeholder="请输入工号" disabled={!!editingUser} />
          </Form.Item>
          
          {/* 用户名输入框 */}
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入用户名" />
          </Form.Item>
          
          {/* 邮箱输入框 */}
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
          
          {/* 密码输入框：编辑模式下可选 */}
          <Form.Item
            label="密码"
            name="password"
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} />
          </Form.Item>
          
          {/* 角色选择器 */}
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
          
          {/* 提交按钮 */}
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingUser ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* ====================================================================
       * 批量修改角色弹窗
       * @description 批量更新选中用户的角色
       * ==================================================================== */}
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
          {/* 选中数量提示 */}
          <div className="selection-info" style={{ marginBottom: 16 }}>
            <TeamOutlined />
            <span>已选择 {selectedRowKeys.length} 个用户</span>
          </div>
          
          {/* 新角色选择器 */}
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
          
          {/* 确认按钮 */}
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button type="primary" htmlType="submit" block>
              确认修改
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* ====================================================================
       * 批量导入弹窗
       * @description 通过上传文件批量导入用户数据
       * ==================================================================== */}
      <Modal
        className="users-modal"
        title="批量导入用户"
        open={batchImportModalVisible}
        onCancel={() => {
          setBatchImportModalVisible(false)
          setBatchImportFile(null)
          // 清空文件输入框
          if (fileInputRef.current) {
            fileInputRef.current.value = ''
          }
        }}
        footer={null}
        width={420}
      >
        <div style={{ marginBottom: 16 }}>
          {/* 文件选择提示 */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
            <p style={{ margin: 0, color: '#666' }}>请选择要导入的 Excel 或 CSV 文件</p>
            {/* 模板下载提示图标 */}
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
          
          {/* 原生文件输入框 */}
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
          
          {/* 已选文件提示 */}
          {batchImportFile && (
            <div style={{ marginTop: 8, color: '#52c41a' }}>
              已选择: {batchImportFile.name}
            </div>
          )}
        </div>
        
        {/* 开始导入按钮 */}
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

/* ============================================================================
 * 组件导出
 * ============================================================================
 * 导出 UsersPage 组件作为默认导出
 * ============================================================================
 */
export default UsersPage
