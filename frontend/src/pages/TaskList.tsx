import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Tabs, Tag, Progress, Button, Select, DatePicker, Input, message, Checkbox, Drawer, Descriptions, Spin, Alert, Dropdown, Pagination, Popover, Tooltip, Modal, Flex } from 'antd'
import { ProTable, ProColumns } from '@ant-design/pro-components'
import { formatDateTime } from '../utils/formatters'
import { ReloadOutlined,
  EyeOutlined,
  SearchOutlined,
  FilterOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  MinusCircleOutlined,
  LoadingOutlined,
  FileTextOutlined,
  DownloadOutlined,
  InfoCircleOutlined,
  StopOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import personalTasksService, {
  PersonalTask,
  TaskStatusEnumEnum,
  TestServiceStatus,
  PersonalTaskStatistics,
} from '../services/personal-tasks.service'
import versionTasksService, {
  VersionTask,
  VersionTestResult,
  VersionType,
  VersionTaskStatistics,
} from '../services/version-tasks.service'
import dayjs from 'dayjs'
import './TaskList.css'

const { RangePicker } = DatePicker

const TaskListPage = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabFromUrl = searchParams.get('tab')
  const pageFromUrl = searchParams.get('page')
  const pageSizeFromUrl = searchParams.get('pageSize')
  const [activeTab, setActiveTab] = useState(tabFromUrl || 'personal')
  const searchIconRefs = useRef<Record<string, HTMLSpanElement | null>>({})

  // 监听 URL 参数变化更新标签页
  useEffect(() => {
    if (tabFromUrl) {
      setActiveTab(tabFromUrl)
    }
  }, [tabFromUrl])

  // 轮询间隔 Ref
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const fetchTasksFuncsRef = useRef<{
    fetchPersonal: (() => void) | null
    fetchVersion: (() => void) | null
  }>({ fetchPersonal: null, fetchVersion: null })

  // 启动轮询
  const startPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
    }
    // 每30秒轮询一次
    pollingIntervalRef.current = setInterval(() => {
      if (activeTab === 'personal' && fetchTasksFuncsRef.current.fetchPersonal) {
        fetchTasksFuncsRef.current.fetchPersonal()
      } else if (activeTab === 'version' && fetchTasksFuncsRef.current.fetchVersion) {
        fetchTasksFuncsRef.current.fetchVersion()
      }
    }, 30000)
  }, [activeTab])

  // 停止轮询
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
  }, [])

  // 组件挂载时启动轮询，卸载时停止轮询
  useEffect(() => {
    startPolling()
    return () => stopPolling()
  }, [startPolling, stopPolling])

  // 切换标签页时重新启动轮询
  useEffect(() => {
    stopPolling()
    startPolling()
  }, [activeTab, startPolling, stopPolling])

  // 测试执行抽屉状态
  const [testExecutionDrawer, setTestExecutionDrawer] = useState<{
    visible: boolean
    taskId: string
    serviceName: string
    status: TestServiceStatus
  }>({
    visible: false,
    taskId: '',
    serviceName: '',
    status: TestServiceStatus.NOT_EXECUTED,
  })

  // 测试服务显示选项
  const [visibleTestCategories, setVisibleTestCategories] = useState<string[]>(['功能', '性能', '稳定性', '兼容性', '可靠性', '安全'])

  // 个人任务列状态管理 - 使用 ProTable 内置的 columnsState
  const [personalColumnsStateMap, setPersonalColumnsStateMap] = useState<Record<string, { show: boolean; fixed?: 'left' | 'right' }>>({
    index: { show: true },
    taskId: { show: true },
    taskName: { show: true },
    creatorName: { show: true },
    deviceSn: { show: true },
    createdAt: { show: true },
    currentDuration: { show: true },
    testServices: { show: true },
    status: { show: true },
    progress: { show: true },
    action: { show: true },
  })

  const personalColumnsState = useMemo(() => ({
    value: personalColumnsStateMap,
    onChange: (map: Record<string, { show: boolean; fixed?: 'left' | 'right' }>) => {
      setTimeout(() => setPersonalColumnsStateMap(map), 0)
    },
  }), [personalColumnsStateMap])

  // 版本任务列状态管理 - 使用 ProTable 内置的 columnsState
  const [versionColumnsStateMap, setVersionColumnsStateMap] = useState<Record<string, { show: boolean; fixed?: 'left' | 'right' }>>({
    index: { show: true },
    taskId: { show: true },
    versionAlias: { show: true },
    versionType: { show: true },
    createdAt: { show: true },
    scheduleDate: { show: true },
    status: { show: true },
    testResults: { show: true },
    action: { show: true },
  })

  const versionColumnsState = useMemo(() => ({
    value: versionColumnsStateMap,
    onChange: (map: Record<string, { show: boolean; fixed?: 'left' | 'right' }>) => {
      setTimeout(() => setVersionColumnsStateMap(map), 0)
    },
  }), [versionColumnsStateMap])

  const searchBoxRef = useRef<HTMLDivElement>(null)
  const statusFilterRef = useRef<HTMLDivElement>(null)
  const statusFilterIconRef = useRef<HTMLSpanElement>(null)

  // 搜索弹框状态
  const [searchPopover, setSearchPopover] = useState<{
    visible: boolean
    field: 'taskId' | 'taskName' | 'creatorName' | 'deviceSn' | ''
    value: string
  }>({
    visible: false,
    field: '',
    value: '',
  })

  // 状态筛选弹框状态
  const [statusFilterVisible, setStatusFilterVisible] = useState(false)
  const [tempSelectedStatus, setTempSelectedStatus] = useState<TaskStatusEnumEnum | undefined>(undefined)
  const [statusFilterPosition, setStatusFilterPosition] = useState({ top: 100, left: 400 })

  const statusOptions = [
    { value: TaskStatusEnumEnum.CREATED, label: '创建中' },
    { value: TaskStatusEnumEnum.PENDING, label: '待处理' },
    { value: TaskStatusEnumEnum.QUEUED, label: '排队中' },
    { value: TaskStatusEnumEnum.SCHEDULED, label: '已计划' },
    { value: TaskStatusEnumEnum.RUNNING, label: '执行中' },
    { value: TaskStatusEnumEnum.COMPLETED, label: '已完成' },
    { value: TaskStatusEnumEnum.FAILED, label: '失败' },
    { value: TaskStatusEnumEnum.TERMINATED, label: '已终止' },
    { value: TaskStatusEnumEnum.CANCELLED, label: '已取消' },
  ]

  // 打开状态筛选弹框
  const openStatusFilter = () => {
    setTempSelectedStatus(personalFilters.status)
    // 计算弹窗位置
    const iconRect = statusFilterIconRef.current?.getBoundingClientRect()
    const top = iconRect ? iconRect.bottom + 4 : 100
    const left = iconRect ? iconRect.left : 400
    setStatusFilterPosition({ top, left })
    setStatusFilterVisible(true)
  }

  // 确认状态筛选
  const confirmStatusFilter = () => {
    setPersonalFilters({ ...personalFilters, status: tempSelectedStatus })
    setStatusFilterVisible(false)
    fetchPersonalTasks(1, personalPagination.pageSize, undefined, personalSortOrder, tempSelectedStatus)
  }

  // 重置状态筛选
  const resetStatusFilter = () => {
    setTempSelectedStatus(undefined)
  }

  // 点击外部关闭状态筛选弹框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // 检查点击目标是否是过滤器图标
      const isClickOnFilterIcon = statusFilterIconRef.current?.contains(event.target as Node)
      // 只有点击不在弹窗内部且不在过滤器图标上时才关闭弹窗
      if (statusFilterRef.current && !statusFilterRef.current.contains(event.target as Node) && !isClickOnFilterIcon) {
        setStatusFilterVisible(false)
      }
    }
    if (statusFilterVisible) {
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside)
      }, 0)
    }
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [statusFilterVisible])

  // 执行搜索
  const doSearch = () => {
    const searchValue = searchPopover.value
    setPersonalFilters(prev => ({ ...prev, search: searchValue }))
    setSearchPopover({ visible: false, field: '', value: '' })
    fetchPersonalTasks(1, personalPagination.pageSize, searchValue)
  }

  // 重置搜索
  const doReset = () => {
    setSearchPopover(prev => ({ ...prev, value: '' }))
  }

  // 关闭弹框
  const closePopover = () => {
    setSearchPopover({ visible: false, field: '', value: '' })
  }

  // 个人任务状态
  const [personalTasks, setPersonalTasks] = useState<PersonalTask[]>([])
  const [personalLoading, setPersonalLoading] = useState(false)
  const [personalStats, setPersonalStats] = useState<PersonalTaskStatistics>({
    total: 0,
    running: 0,
    completed: 0,
    terminated: 0,
    cancelled: 0,
  })
  const [personalPagination, setPersonalPagination] = useState({
    current: parseInt(pageFromUrl || '1', 10),
    pageSize: parseInt(pageSizeFromUrl || '20', 10),
    total: 0,
  })
  const [personalFilters, setPersonalFilters] = useState({
    status: undefined as TaskStatusEnumEnum | undefined,
    dateRange: undefined as any,
    search: '',
  })
  const [personalSortOrder, setPersonalSortOrder] = useState<'desc' | 'asc'>('desc')

  // 版本任务状态
  const [versionTasks, setVersionTasks] = useState<VersionTask[]>([])
  const [versionLoading, setVersionLoading] = useState(false)
  const [versionStats, setVersionStats] = useState<VersionTaskStatistics>({
    total: 0,
    scheduled: 0,
    running: 0,
    completed: 0,
    failed: 0,
    cancelled: 0,
  })
  const [versionPagination, setVersionPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  })
  const [versionFilters, setVersionFilters] = useState({
    versionType: undefined as VersionType | undefined,
    status: undefined as TaskStatusEnumEnum | undefined,
    dateRange: undefined as any,
    search: '',
  })
  const [versionSortOrder, setVersionSortOrder] = useState<'desc' | 'asc'>('desc')

  // 版本任务搜索弹框状态
  const versionSearchIconRefs = useRef<Record<string, HTMLSpanElement | null>>({})
  const versionSearchBoxRef = useRef<HTMLDivElement>(null)
  const [versionSearchPopover, setVersionSearchPopover] = useState<{
    visible: boolean
    field: 'taskId' | 'versionAlias' | ''
    value: string
  }>({
    visible: false,
    field: '',
    value: '',
  })

  // 版本任务搜索弹框点击外部关闭
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (versionSearchBoxRef.current && !versionSearchBoxRef.current.contains(event.target as Node)) {
        setVersionSearchPopover({ visible: false, field: '', value: '' })
      }
    }
    if (versionSearchPopover.visible) {
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside)
      }, 0)
    }
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [versionSearchPopover.visible])

  // 版本任务执行搜索
  const doVersionSearch = () => {
    const searchValue = versionSearchPopover.value
    setVersionFilters(prev => ({ ...prev, search: searchValue }))
    setVersionSearchPopover({ visible: false, field: '', value: '' })
    fetchVersionTasks(1, versionPagination.pageSize, searchValue, versionSortOrder)
  }

  // 版本任务重置搜索
  const doVersionSearchReset = () => {
    setVersionSearchPopover(prev => ({ ...prev, value: '' }))
  }

  const versionStatusOptions = [
    { value: TaskStatusEnumEnum.CREATED, label: '创建中' },
    { value: TaskStatusEnumEnum.PENDING, label: '待处理' },
    { value: TaskStatusEnumEnum.QUEUED, label: '排队中' },
    { value: TaskStatusEnumEnum.SCHEDULED, label: '已计划' },
    { value: TaskStatusEnumEnum.RUNNING, label: '执行中' },
    { value: TaskStatusEnumEnum.COMPLETED, label: '已完成' },
    { value: TaskStatusEnumEnum.FAILED, label: '失败' },
    { value: TaskStatusEnumEnum.TERMINATED, label: '已终止' },
    { value: TaskStatusEnumEnum.CANCELLED, label: '已取消' },
  ]

  // 版本任务状态筛选弹框状态
  const versionStatusFilterRef = useRef<HTMLDivElement>(null)
  const versionStatusFilterIconRef = useRef<HTMLSpanElement>(null)
  const [versionStatusFilterVisible, setVersionStatusFilterVisible] = useState(false)
  const [tempVersionStatus, setTempVersionStatus] = useState<TaskStatusEnumEnum | undefined>(undefined)

  // 打开版本状态筛选弹框
  const openVersionStatusFilter = () => {
    setTempVersionStatus(versionFilters.status)
    setVersionStatusFilterVisible(true)
  }

  // 确认版本状态筛选
  const confirmVersionStatusFilter = () => {
    setVersionFilters({ ...versionFilters, status: tempVersionStatus })
    setVersionStatusFilterVisible(false)
    fetchVersionTasks(1, versionPagination.pageSize, undefined, versionSortOrder, undefined, tempVersionStatus)
  }

  // 重置版本状态筛选
  const resetVersionStatusFilter = () => {
    setTempVersionStatus(undefined)
  }

  // 点击外部关闭版本状态筛选弹框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (versionStatusFilterRef.current && !versionStatusFilterRef.current.contains(event.target as Node)) {
        setVersionStatusFilterVisible(false)
      }
    }
    if (versionStatusFilterVisible) {
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside)
      }, 0)
    }
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [versionStatusFilterVisible])

  // 版本任务类型筛选弹框状态
  const versionTypeFilterRef = useRef<HTMLDivElement>(null)
  const versionTypeFilterIconRef = useRef<HTMLSpanElement>(null)
  const [versionTypeFilterVisible, setVersionTypeFilterVisible] = useState(false)
  const [tempVersionType, setTempVersionType] = useState<VersionType | undefined>(undefined)

  const versionTypeOptions = [
    { value: VersionType.HMDEV, label: 'hmdev' },
    { value: VersionType.HMCC, label: 'hmcc' },
    { value: VersionType.TRUNKXBS, label: 'trunkxbs' },
    { value: VersionType.XBS0830, label: '0830xbs' },
    { value: VersionType.XBS0212, label: '0212xbs' },
    { value: VersionType.COMMERCIAL_6_0, label: '6.0商分' },
    { value: VersionType.COMMERCIAL_6_1, label: '6.1商分' },
  ]

  // 打开版本类型筛选弹框
  const openVersionTypeFilter = () => {
    setTempVersionType(versionFilters.versionType)
    setVersionTypeFilterVisible(true)
  }

  // 确认版本类型筛选
  const confirmVersionTypeFilter = () => {
    setVersionFilters({ ...versionFilters, versionType: tempVersionType })
    setVersionTypeFilterVisible(false)
    fetchVersionTasks(1, versionPagination.pageSize, undefined, versionSortOrder, tempVersionType)
  }

  // 重置版本类型筛选
  const resetVersionTypeFilter = () => {
    setTempVersionType(undefined)
  }

  // 渲染版本任务搜索弹框
  const renderVersionSearchPopover = (field: 'taskId' | 'versionAlias', title: string) => {
    if (!versionSearchPopover.visible || versionSearchPopover.field !== field) return null

    const iconElement = versionSearchIconRefs.current[field]
    if (!iconElement) return null

    const rect = iconElement.getBoundingClientRect()

    return createPortal(
      <>
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9998
          }}
          onClick={() => setVersionSearchPopover({ visible: false, field: '', value: '' })}
        />
        <div
          ref={versionSearchBoxRef}
          style={{
            position: 'fixed',
            top: rect.bottom + 4,
            left: rect.left,
            zIndex: 9999,
            width: 280,
            background: '#fff',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: 16
          }}
        >
          <div style={{ marginBottom: 8, fontWeight: 600 }}>{title}</div>
          <div style={{ marginBottom: 16 }}>
            <Input
              placeholder="请输入"
              value={versionSearchPopover.value}
              onChange={(e) => setVersionSearchPopover(prev => ({ ...prev, value: e.target.value }))}
              onPressEnter={doVersionSearch}
              autoFocus
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={doVersionSearchReset}>重 置</Button>
            <Button type="primary" onClick={doVersionSearch}>搜 索</Button>
          </div>
        </div>
      </>,
      document.body
    )
  }

  // 获取个人任务列表
  const fetchPersonalTasks = async (page: number = 1, pageSize: number = 20, searchValue?: string, sortOrder?: 'desc' | 'asc', statusValue?: TaskStatusEnumEnum) => {
    fetchTasksFuncsRef.current.fetchPersonal = () => fetchPersonalTasks(page, pageSize)
    setPersonalLoading(true)
    try {
      const params: any = { page, pageSize }

      const actualStatus = statusValue !== undefined ? statusValue : personalFilters.status
      if (actualStatus) {
        params.status = actualStatus
      }

      if (personalFilters.dateRange) {
        params.startDate = personalFilters.dateRange[0].format('YYYY-MM-DD')
        params.endDate = personalFilters.dateRange[1].format('YYYY-MM-DD')
      }

      const actualSearch = searchValue !== undefined ? searchValue : personalFilters.search
      if (actualSearch) {
        params.search = actualSearch
      }

      const actualSortOrder = sortOrder || personalSortOrder
      params.orderBy = actualSortOrder

      const response = await personalTasksService.getTasks(params)
      setPersonalTasks(response.tasks || [])
      setPersonalPagination({
        current: page,
        pageSize: pageSize,
        total: response.total || 0,
      })
    } catch (err: any) {
      console.error('Error fetching personal tasks:', err)
      if (err?.response?.status !== 401) {
        const errMsg = err?.response?.data?.message || err?.message || '未知错误'
        message.error(`获取个人任务列表失败: ${errMsg}`)
      }
    } finally {
      setPersonalLoading(false)
    }
  }

  // 获取个人任务统计
  const fetchPersonalStats = async () => {
    try {
      const stats = await personalTasksService.getStatistics()
      setPersonalStats(stats)
    } catch (err) {
      console.error('Error fetching personal stats:', err)
    }
  }

  // 获取版本任务列表
  const fetchVersionTasks = async (page: number = 1, pageSize: number = 20, searchValue?: string, sortOrder?: 'desc' | 'asc', versionTypeValue?: VersionType, statusValue?: TaskStatusEnumEnum) => {
    fetchTasksFuncsRef.current.fetchVersion = () => fetchVersionTasks(page, pageSize)
    setVersionLoading(true)
    try {
      const params: any = { page, pageSize }

      const actualVersionType = versionTypeValue !== undefined ? versionTypeValue : versionFilters.versionType
      if (actualVersionType) {
        params.versionType = actualVersionType
      }

      const actualStatus = statusValue !== undefined ? statusValue : versionFilters.status
      if (actualStatus) {
        params.status = actualStatus
      }

      if (versionFilters.dateRange) {
        params.startDate = versionFilters.dateRange[0].format('YYYY-MM-DD')
        params.endDate = versionFilters.dateRange[1].format('YYYY-MM-DD')
      }

      const actualSearch = searchValue !== undefined ? searchValue : versionFilters.search
      if (actualSearch) {
        params.search = actualSearch
      }

      const actualSortOrder = sortOrder || versionSortOrder
      params.orderBy = actualSortOrder

      const response = await versionTasksService.getTasks(params)
      setVersionTasks(response.tasks || [])
      setVersionPagination({
        current: page,
        pageSize: pageSize,
        total: response.total || 0,
      })
    } catch (err: any) {
      console.error('Error fetching version tasks:', err)
      if (err?.response?.status !== 401) {
        const errMsg = err?.response?.data?.message || err?.message || '未知错误'
        message.error(`获取版本任务列表失败: ${errMsg}`)
      }
    } finally {
      setVersionLoading(false)
    }
  }

  // 获取版本任务统计
  const fetchVersionStats = async () => {
    try {
      const stats = await versionTasksService.getStatistics()
      setVersionStats(stats)
    } catch (err) {
      console.error('Error fetching version stats:', err)
    }
  }

  useEffect(() => {
    if (activeTab === 'personal') {
      const initialPage = parseInt(pageFromUrl || '1', 10)
      const initialPageSize = parseInt(pageSizeFromUrl || '20', 10)
      fetchPersonalTasks(initialPage, initialPageSize)
      fetchPersonalStats()
    } else {
      fetchVersionTasks()
      fetchVersionStats()
    }
  }, [activeTab])

  // 个人任务状态颜色
  const getPersonalStatusColor = (status: TaskStatusEnumEnum | string) => {
    switch (status) {
      case TaskStatusEnumEnum.CREATED:
        return 'default'
      case TaskStatusEnumEnum.PENDING:
        return 'warning'
      case TaskStatusEnumEnum.QUEUED:
        return 'warning'
      case TaskStatusEnumEnum.SCHEDULED:
        return 'warning'
      case TaskStatusEnumEnum.RUNNING:
        return 'processing'
      case TaskStatusEnumEnum.COMPLETED:
        return 'success'
      case TaskStatusEnumEnum.FAILED:
        return 'error'
      case TaskStatusEnumEnum.TERMINATED:
        return 'error'
      case TaskStatusEnumEnum.CANCELLED:
        return 'default'
      case TaskStatusEnumEnum.ERROR:
        return 'error'
      default:
        return 'default'
    }
  }

  const getPersonalStatusText = (status: TaskStatusEnumEnum | string) => {
    switch (status) {
      case TaskStatusEnumEnum.CREATED:
        return '创建中'
      case TaskStatusEnumEnum.PENDING:
        return '待处理'
      case TaskStatusEnumEnum.QUEUED:
        return '排队中'
      case TaskStatusEnumEnum.SCHEDULED:
        return '已计划'
      case TaskStatusEnumEnum.RUNNING:
        return '执行中'
      case TaskStatusEnumEnum.COMPLETED:
        return '已完成'
      case TaskStatusEnumEnum.FAILED:
        return '失败'
      case TaskStatusEnumEnum.TERMINATED:
        return '已终止'
      case TaskStatusEnumEnum.CANCELLED:
        return '已取消'
      case TaskStatusEnumEnum.ERROR:
        return '失败'
      default:
        return status
    }
  }

  // 测试服务项状态颜色
  const getTestServiceColor = (status: TestServiceStatus): string => {
    switch (status) {
      case TestServiceStatus.NOT_EXECUTED:
        return '#8c8c8c' // 灰色 - 未执行
      case TestServiceStatus.WAITING:
        return '#faad14' // 黄色 - 等待中
      case TestServiceStatus.EXECUTING:
        return '#1890ff' // 蓝色 - 执行中
      case TestServiceStatus.COMPLETED:
        return '#52c41a' // 绿色 - 执行结束
      case TestServiceStatus.TERMINATED:
        return '#ff7a45' // 橙色 - 执行终止
      case TestServiceStatus.ERROR:
        return '#f5222d' // 红色 - 执行异常
      default:
        return '#8c8c8c'
    }
  }

  // 版本任务状态颜色
  const getVersionStatusColor = (status: TaskStatusEnumEnum) => {
    switch (status) {
      case TaskStatusEnumEnum.CREATED:
        return 'default'
      case TaskStatusEnumEnum.PENDING:
        return 'warning'
      case TaskStatusEnumEnum.QUEUED:
        return 'warning'
      case TaskStatusEnumEnum.SCHEDULED:
        return 'warning'
      case TaskStatusEnumEnum.RUNNING:
        return 'processing'
      case TaskStatusEnumEnum.COMPLETED:
        return 'success'
      case TaskStatusEnumEnum.FAILED:
        return 'error'
      case TaskStatusEnumEnum.TERMINATED:
        return 'error'
      case TaskStatusEnumEnum.CANCELLED:
        return 'default'
      case TaskStatusEnumEnum.ERROR:
        return 'error'
      default:
        return 'default'
    }
  }

  const getVersionStatusText = (status: TaskStatusEnumEnum) => {
    switch (status) {
      case TaskStatusEnumEnum.CREATED:
        return '创建中'
      case TaskStatusEnumEnum.PENDING:
        return '待处理'
      case TaskStatusEnumEnum.QUEUED:
        return '排队中'
      case TaskStatusEnumEnum.SCHEDULED:
        return '已计划'
      case TaskStatusEnumEnum.RUNNING:
        return '执行中'
      case TaskStatusEnumEnum.COMPLETED:
        return '已完成'
      case TaskStatusEnumEnum.FAILED:
        return '失败'
      case TaskStatusEnumEnum.TERMINATED:
        return '已终止'
      case TaskStatusEnumEnum.CANCELLED:
        return '已取消'
      case TaskStatusEnumEnum.ERROR:
        return '失败'
      default:
        return status
    }
  }

  // 版本测试结果颜色
  const getVersionTestResultColor = (result: VersionTestResult): string => {
    switch (result) {
      case VersionTestResult.SUCCESS:
        return '#52c41a' // 绿色
      case VersionTestResult.FAILED:
        return '#f5222d' // 红色
      case VersionTestResult.RUNNING:
        return '#faad14' // 黄色
      case VersionTestResult.NOT_EXECUTED:
        return '#d9d9d9' // 灰色
      default:
        return '#d9d9d9'
    }
  }

  // 版本类型颜色和文本
  const getVersionTypeColor = (type: VersionType) => {
    switch (type) {
      case VersionType.HMDEV:
        return 'blue'
      case VersionType.HMCC:
        return 'purple'
      case VersionType.TRUNKXBS:
        return 'green'
      case VersionType.XBS0830:
        return 'orange'
      case VersionType.XBS0212:
        return 'cyan'
      case VersionType.COMMERCIAL_6_0:
        return 'red'
      case VersionType.COMMERCIAL_6_1:
        return 'magenta'
      default:
        return 'default'
    }
  }

  const getVersionTypeText = (type: VersionType) => {
    switch (type) {
      case VersionType.HMDEV:
        return 'HMDev'
      case VersionType.HMCC:
        return 'HMCC'
      case VersionType.TRUNKXBS:
        return 'TrunkXBS'
      case VersionType.XBS0830:
        return '0830XBS'
      case VersionType.XBS0212:
        return '0212XBS'
      case VersionType.COMMERCIAL_6_0:
        return '6.0商分'
      case VersionType.COMMERCIAL_6_1:
        return '6.1商分'
      default:
        return type
    }
  }

  // 计算测试项完成进度
  const calculateProgress = (testServices: Record<string, any> | null | undefined): number => {
    if (!testServices) return 0

    let total = 0
    let completed = 0

    Object.values(testServices).forEach((services) => {
      // services可能是一个对象（包含status、passed、failed）或者一个数组
      const serviceObj = services as any
      if (Array.isArray(serviceObj)) {
        serviceObj.forEach((status) => {
          total++
          if (status === TestServiceStatus.COMPLETED) {
            completed++
          }
        })
      } else if (serviceObj?.status) {
        total++
        if (serviceObj.status === TestServiceStatus.COMPLETED) {
          completed++
        }
      }
    })

    return total > 0 ? Math.round((completed / total) * 100) : 0
  }

  // 计算测试项数量
  const calculateTestCount = (testServices: Record<string, any> | null | undefined): [number, number] => {
    if (!testServices) return [0, 0]

    let total = 0
    let completed = 0

    Object.values(testServices).forEach((services) => {
      // services可能是一个对象（包含status、passed、failed）或者一个数组
      const serviceObj = services as any
      if (Array.isArray(serviceObj)) {
        serviceObj.forEach((status) => {
          total++
          if (status === TestServiceStatus.COMPLETED) {
            completed++
          }
        })
      } else if (serviceObj?.status) {
        total++
        if (serviceObj.status === TestServiceStatus.COMPLETED) {
          completed++
        }
      }
    })

    return [completed, total]
  }

  // 格式化时长
  const formatDuration = (duration?: bigint | null): string => {
    if (!duration || duration === null) return '-'
    const seconds = Number(duration)
    if (isNaN(seconds) || seconds < 0) return '-'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}h${minutes}m`
    } else if (minutes > 0) {
      return `${minutes}m${secs}s`
    } else {
      return `${secs}s`
    }
  }

  // 格式化时间（UTC+8）
  const formatTime = (time: string): string => {
    return formatDateTime(time)
  }

  // 渲染搜索弹框
  const renderSearchPopover = (field: 'taskId' | 'taskName' | 'creatorName' | 'deviceSn', title: string) => {
    if (!searchPopover.visible || searchPopover.field !== field) return null

    const iconElement = searchIconRefs.current[field]
    if (!iconElement) return null

    const rect = iconElement.getBoundingClientRect()

    return createPortal(
      <>
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9998
          }}
          onClick={closePopover}
        />
        <div
          ref={searchBoxRef}
          style={{
            position: 'fixed',
            top: rect.bottom + 4,
            left: rect.left,
            zIndex: 9999,
            width: 280,
            background: '#fff',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: 16
          }}
        >
          <div style={{ marginBottom: 8, fontWeight: 600 }}>{title}</div>
          <div style={{ marginBottom: 16 }}>
            <Input
              placeholder="请输入"
              value={searchPopover.value}
              onChange={(e) => setSearchPopover(prev => ({ ...prev, value: e.target.value }))}
              onPressEnter={doSearch}
              autoFocus
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={doReset}>重 置</Button>
            <Button type="primary" onClick={doSearch}>搜 索</Button>
          </div>
        </div>
      </>,
      document.body
    )
  }

  // 测试项到一级分类的映射
  const SERVICE_TO_CATEGORY: Record<string, string> = {
    // 功能测试 - 内核功能子分类（标准类型标识）
    'KERNEL_FUNC_MEMORY': '功能测试',
    'KERNEL_FUNC_SCHEDULE': '功能测试',
    'KERNEL_FUNC_STORAGE': '功能测试',
    'KERNEL_FUNC_DRIVER': '功能测试',
    'KERNEL_FUNC_NETWORK': '功能测试',
    'KERNEL_FUNC_POWER': '功能测试',
    'KERNEL_FUNC_DFX': '功能测试',
    'KERNEL_FUNC_SECURITY': '功能测试',
    'KERNEL_FUNC_MICROKERNEL': '功能测试',
    'SYSTEM_FUNC_GENERAL': '功能测试',
    // 功能测试 - 中文名称映射（兼容旧数据）
    '内存': '功能测试', '存储': '功能测试', '网络': '功能测试', '驱动&驱动框架': '功能测试',
    '调度': '功能测试', '功耗': '功能测试', 'DFX': '功能测试', '安全': '功能测试', '微核': '功能测试',
    '整机功能': '功能测试',
    // 性能测试 - 标准类型标识
    'MICRO_PERF_HMBENCHMARK': '性能测试',
    'MICRO_PERF_MUSL_BENCHMARK': '性能测试',
    'MICRO_PERF_LMBENCH': '性能测试',
    'MICRO_PERF_NETPERF': '性能测试',
    'MICRO_PERF_FIO': '性能测试',
    'MICRO_PERF_FS_MARK': '性能测试',
    'MICRO_PERF_IOZONE': '性能测试',
    'MICRO_PERF_IPERF': '性能测试',
    'MICRO_PERF_LIBMICRO': '性能测试',
    'MICRO_PERF_SYSBENCH': '性能测试',
    'MICRO_PERF_RT_TESTS': '性能测试',
    'MICRO_PERF_MIMALLOC_BENCH': '性能测试',
    'MICRO_PERF_LIBC_BENCH': '性能测试',
    'MICRO_PERF_VIRTUALIZATION': '性能测试',
    'SYSTEM_PERF_STATIC': '性能测试',
    // 性能测试 - 中文名称映射（兼容旧数据）
    'hmbenchmark': '性能测试', 'musl-benchmark': '性能测试', 'muslbenchmark': '性能测试',
    'lmbench': '性能测试', 'netperf': '性能测试', 'fio': '性能测试', 'fs-mark': '性能测试',
    'iozone': '性能测试', 'iperf': '性能测试', 'libmicro': '性能测试', 'sysbench': '性能测试',
    'rt-tests': '性能测试', 'mimalloc-bench-master': '性能测试', 'libc-bench': '性能测试',
    '虚拟化微观性能': '性能测试',
    '存储老化模型': '性能测试', '长时重载模型': '性能测试', '动态性能模型': '性能测试',
    '静态性能模型': '性能测试', '内存底噪模型': '性能测试', '降负载模型': '性能测试',
    '动态功耗模型': '性能测试',
    // 稳定性测试 - 标准类型标识
    'KERNEL_STABILITY_STORAGE': '稳定性测试',
    // 稳定性测试 - 中文名称映射（兼容旧数据）
    '存储一致性压测': '稳定性测试', '全量白盒压测': '稳定性测试', '底层白盒长稳': '稳定性测试',
    '内存专项压测': '稳定性测试', '内存模块压测': '稳定性测试', '网络专项压测': '稳定性测试',
    '驱动&驱动框架压测': '稳定性测试', '调度专项压测': '稳定性测试', '文件系统压测': '稳定性测试',
    '快照模块压测': '稳定性测试', '7*24h长稳压测': '稳定性测试',
    'kingkong': '稳定性测试', 'MTBF': '稳定性测试', '开关机': '稳定性测试', '休眠唤醒': '稳定性测试',
    '整机稳定性压测': '稳定性测试',
    // 兼容性测试
    'XTS': '兼容性测试', 'libc-test': '兼容性测试', 'VTS-ltp': '兼容性测试',
    'HM-KCTS-内存': '兼容性测试', 'HM-KCTS-存储': '兼容性测试', 'HM-KCTS-网络': '兼容性测试',
    'HM-KCTS-驱动&驱动框架': '兼容性测试', 'HM-KCTS-调度': '兼容性测试', 'HM-KCTS-功耗': '兼容性测试',
    'HM-KCTS-DFX': '兼容性测试', 'HM-KCTS-安全': '兼容性测试', 'HM-KCTS-微核': '兼容性测试',
    'hm-kcts': '兼容性测试', '应用兼容性': '兼容性测试', '东湖黑花闪测试': '兼容性测试',
    // 可靠性测试
    'rHongmeng': '可靠性测试',
    // 安全测试
    'hm-fuzz': '安全测试', 'hm-fuzz-test': '安全测试', 'hm-syzkaller': '安全测试', 'syzkaller': '安全测试',
    'hm-dt-fuzz': '安全测试', 'dt-fuzz': '安全测试', 'hm-trinity': '安全测试', 'trinity': '安全测试',
    'coccinelle': '安全测试', 'hm-test白盒功能': '安全测试', 'device_test一致性': '安全测试',
  }

  const CATEGORY_PRIORITY = ['功能测试', '性能测试', '稳定性测试', '兼容性测试', '可靠性测试', '安全测试']

  const CATEGORY_STATUS_PRIORITY: Record<string, number> = {
    [TestServiceStatus.ERROR]: 5,
    [TestServiceStatus.EXECUTING]: 4,
    [TestServiceStatus.TERMINATED]: 3,
    [TestServiceStatus.WAITING]: 2,
    [TestServiceStatus.COMPLETED]: 1,
    [TestServiceStatus.NOT_EXECUTED]: 0,
  }

  const getCategoryStatus = (testServices: Record<string, any> | null | undefined): Record<string, { status: TestServiceStatus; total: number; completed: number }> => {
    const result: Record<string, { status: TestServiceStatus; total: number; completed: number }> = {}
    for (const cat of CATEGORY_PRIORITY) {
      result[cat] = { status: TestServiceStatus.NOT_EXECUTED, total: 0, completed: 0 }
    }
    if (!testServices) return result
    Object.entries(testServices).forEach(([serviceName, serviceObj]) => {
      // 兼容两种数据格式：数组或对象
      const statusStr: string = Array.isArray(serviceObj) ? serviceObj[0] : (serviceObj?.status || 'NOT_EXECUTED')
      // 将字符串状态转换为 TestServiceStatus 枚举
      const status: TestServiceStatus = TestServiceStatus[statusStr as keyof typeof TestServiceStatus] || TestServiceStatus.NOT_EXECUTED

      // 优先使用level1字段确定分类，如果没有则使用SERVICE_TO_CATEGORY映射
      let category = '功能测试'
      if (serviceObj?.level1) {
        category = serviceObj.level1
      } else {
        category = SERVICE_TO_CATEGORY[serviceName] || '功能测试'
      }

      if (!result[category]) {
        result[category] = { status: TestServiceStatus.NOT_EXECUTED, total: 0, completed: 0 }
      }
      result[category].total++
      if (status === TestServiceStatus.COMPLETED) {
        result[category].completed++
      }
      if ((CATEGORY_STATUS_PRIORITY[status] || 0) > (CATEGORY_STATUS_PRIORITY[result[category].status] || 0)) {
        result[category].status = status
      }
    })
    return result
  }

  const getCategoryServices = (testServices: Record<string, any> | null | undefined, catName: string): { serviceName: string; level1: string; level2: string; status: string; passed: number; failed: number; total: number }[] => {
    const services: { serviceName: string; level1: string; level2: string; status: string; passed: number; failed: number; total: number }[] = []
    if (!testServices) return services
    Object.entries(testServices).forEach(([serviceName, serviceObj]) => {
      const category = serviceObj?.level1 || SERVICE_TO_CATEGORY[serviceName] || '功能测试'
      if (category !== catName) return
      services.push({
        serviceName,
        level1: serviceObj?.level1 || SERVICE_TO_CATEGORY[serviceName] || catName,
        level2: serviceObj?.level2 || serviceName,
        status: Array.isArray(serviceObj) ? serviceObj[0] : (serviceObj?.status || 'NOT_EXECUTED'),
        passed: serviceObj?.passed ?? 0,
        failed: serviceObj?.failed ?? 0,
        total: serviceObj?.total ?? (serviceObj?.passed ?? 0) + (serviceObj?.failed ?? 0),
      })
    })
    return services
  }

  const renderServiceTooltip = (services: { serviceName: string; level1: string; level2: string; status: string; passed: number; failed: number; total: number }[]) => {
    if (services.length === 0) return null
    return (
      <div style={{ maxHeight: 300, overflow: 'auto' }}>
        {services.map((svc) => {
          const statusColor = [VersionTestResult.SUCCESS, VersionTestResult.FAILED, VersionTestResult.RUNNING].includes(svc.status as VersionTestResult)
            ? getVersionTestResultColor(svc.status as VersionTestResult)
            : getTestServiceColor(svc.status as TestServiceStatus)
          return (
            <div key={svc.serviceName} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid #f0f0f0', fontSize: 12 }}>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{svc.serviceName}</div>
              <div style={{ color: '#666' }}>一级分类: {svc.level1}</div>
              <div style={{ color: '#666' }}>二级分类: {svc.level2}</div>
              <div style={{ color: statusColor, marginTop: 4 }}>状态: {svc.status}</div>
            </div>
          )
        })}
      </div>
    )
  }

  // 个人任务列定义
  const personalColumns: ProColumns<PersonalTask>[] = [
    {
      title: '序号',
      key: 'index',
      width: 50,
      fixed: 'left',
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <span>
          {(personalPagination.current - 1) * personalPagination.pageSize + index + 1}
        </span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>任务ID</span>
          <SearchOutlined
            ref={(el) => { searchIconRefs.current['taskId'] = el }}
            style={{ cursor: 'pointer', color: '#1890ff' }}
            onClick={(e) => {
              e.stopPropagation()
              setSearchPopover({ visible: true, field: 'taskId', value: personalFilters.search })
            }}
          />
          {renderSearchPopover('taskId', '搜索任务ID')}
        </div>
      ),
      dataIndex: 'taskId',
      key: 'taskId',
      width: 140,
      fixed: 'left',
      render: (text: string) => (
        <span className="task-id-cell" style={{
          wordBreak: 'break-all',
          whiteSpace: 'normal',
          display: 'inline-block',
          maxWidth: '100%'
        }}>
          {text}
        </span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>任务名称</span>
          <SearchOutlined
            ref={(el) => { searchIconRefs.current['taskName'] = el }}
            style={{ cursor: 'pointer', color: '#1890ff' }}
            onClick={(e) => {
              e.stopPropagation()
              setSearchPopover({ visible: true, field: 'taskName', value: personalFilters.search })
            }}
          />
          {renderSearchPopover('taskName', '搜索任务名称')}
        </div>
      ),
      dataIndex: 'taskName',
      key: 'taskName',
      width: 120,
      ellipsis: true,
      render: (text: string) => (
        <span>{text}</span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>创建人</span>
          <SearchOutlined
            ref={(el) => { searchIconRefs.current['creatorName'] = el }}
            style={{ cursor: 'pointer', color: '#1890ff' }}
            onClick={(e) => {
              e.stopPropagation()
              setSearchPopover({ visible: true, field: 'creatorName', value: personalFilters.search })
            }}
          />
          {renderSearchPopover('creatorName', '搜索创建人')}
        </div>
      ),
      dataIndex: 'creatorName',
      key: 'creatorName',
      width: 140,
      render: (text: string, record: PersonalTask) => (
        <span>{text || '-'}{record.createdBy ? ` (${record.createdBy})` : ''}</span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>设备SN</span>
          <SearchOutlined
            ref={(el) => { searchIconRefs.current['deviceSn'] = el }}
            style={{ cursor: 'pointer', color: '#1890ff' }}
            onClick={(e) => {
              e.stopPropagation()
              setSearchPopover({ visible: true, field: 'deviceSn', value: personalFilters.search })
            }}
          />
          {renderSearchPopover('deviceSn', '搜索设备SN')}
        </div>
      ),
      dataIndex: 'deviceSn',
      key: 'deviceSn',
      width: 150,
      render: (text: string, record: PersonalTask) => {
        const deviceInfo = (record as any).forwarder || {}
        const tooltipContent = (
          <div style={{ padding: 8, minWidth: 200 }}>
            <div style={{ fontWeight: 'bold', marginBottom: 8 }}>设备信息</div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: '#666' }}>SN号: </span>
              <span>{deviceInfo.deviceSn || '-'}</span>
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: '#666' }}>设备名称: </span>
              <span>{deviceInfo.deviceName || '-'}</span>
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: '#666' }}>设备型号: </span>
              <span>{deviceInfo.deviceModel || '-'}</span>
            </div>
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: '#666' }}>设备IP: </span>
              <span>{deviceInfo.deviceIp || '-'}</span>
            </div>
            <div>
              <span style={{ color: '#666' }}>OHOS版本: </span>
              <span>{deviceInfo.ohosVersion || '-'}</span>
            </div>
          </div>
        )
        const handleClick = () => {
          window.location.href = `/devices?sn=${encodeURIComponent(text || '')}`
        }
        return (
          <Tooltip title={tooltipContent} placement="top">
            <a
              onClick={handleClick}
              style={{ cursor: 'pointer', color: '#1890ff', textDecoration: 'underline' }}
            >
              {text || '-'}
            </a>
          </Tooltip>
        )
      },
    },
    {
      title: (
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
          onClick={() => {
            const newOrder = personalSortOrder === 'desc' ? 'asc' : 'desc'
            setPersonalSortOrder(newOrder)
            fetchPersonalTasks(1, personalPagination.pageSize, undefined, newOrder)
          }}
        >
          <span>创建时间</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginLeft: 2 }}>
            <svg viewBox="0 0 1024 1024" width="10" height="10" fill={personalSortOrder === 'asc' ? '#1890ff' : '#bfbfbf'}>
              <path d="M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z" />
            </svg>
            <svg viewBox="0 0 1024 1024" width="10" height="10" fill={personalSortOrder === 'desc' ? '#1890ff' : '#bfbfbf'} style={{ marginTop: -2 }}>
              <path d="M165.1 335l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35H183.6c-19.7 0-30.7 20.8-18.5 35z" />
            </svg>
          </div>
        </div>
      ),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 110,
      render: (time: string) => (
        <span className="time-cell">
          {formatDateTime(time)}
        </span>
      ),
    },
    {
      title: '时长',
      dataIndex: 'currentDuration',
      key: 'currentDuration',
      width: 80,
      render: (duration: bigint) => (
        <span className="case-count-badge">{formatDuration(duration)}</span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>测试项执行状态</span>
          <Tooltip
            title={
              <div style={{ fontSize: 12 }}>
                {[
                  { color: '#8c8c8c', label: '未执行' },
                  { color: '#faad14', label: '等待中' },
                  { color: '#1890ff', label: '执行中' },
                  { color: '#52c41a', label: '执行结束' },
                  { color: '#ff7a45', label: '执行终止' },
                  { color: '#f5222d', label: '执行异常' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: item.color, display: 'inline-block' }} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            }
          >
            <InfoCircleOutlined style={{ color: '#1890ff', cursor: 'pointer', fontSize: 14 }} />
          </Tooltip>
        </div>
      ),
      dataIndex: 'testServices',
      key: 'testServices',
      width: 140,
      render: (_: any, record: PersonalTask) => {
        const categoryStatus = getCategoryStatus(record.testServices)
        return (
          <div className="test-results-container">
            {CATEGORY_PRIORITY.map((catName) => {
              const catInfo = categoryStatus[catName]
              if (!catInfo || catInfo.total === 0) return null
              const services = getCategoryServices(record.testServices, catName)
              return (
                <Tooltip
                  key={catName}
                  title={renderServiceTooltip(services)}
                  placement="top"
                  mouseEnterDelay={0.3}
                >
                  <div
                    className="test-result-item"
                    style={{
                      backgroundColor: getTestServiceColor(catInfo.status),
                      cursor: 'pointer',
                      minWidth: 60,
                    }}
                    onClick={() => {
                      const params = new URLSearchParams()
                      params.set('tab', 'personal')
                      params.set('page', String(personalPagination.current))
                      params.set('pageSize', String(personalPagination.pageSize))
                      navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
                    }}
                  >
                    {catName}
                  </div>
                </Tooltip>
              )
            })}
          </div>
        )
      },
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
          <span>任务状态</span>
          <FilterOutlined
            ref={statusFilterIconRef}
            style={{ cursor: 'pointer', color: personalFilters.status ? '#1890ff' : '#666' }}
            onClick={(e) => {
              e.stopPropagation()
              openStatusFilter()
            }}
          />
          {statusFilterVisible && createPortal(
            <>
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 9998
                }}
                onClick={() => setStatusFilterVisible(false)}
              />
              <div
                ref={statusFilterRef}
                style={{
                  position: 'fixed',
                  top: statusFilterPosition.top,
                  left: statusFilterPosition.left,
                  zIndex: 9999,
                  width: 260,
                  background: '#fff',
                  borderRadius: 8,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  padding: 8
                }}
                onClick={(e) => e.stopPropagation()}
              >
                  <Select
                    placeholder="选择状态"
                    value={tempSelectedStatus}
                    onChange={(value) => setTempSelectedStatus(value)}
                    style={{ width: '100%', marginBottom: 8 }}
                    allowClear
                    showSearch={{ filterOption: (input, option) =>
                      String(option?.children)
                        .toLowerCase()
                        .includes(input.toLowerCase())
                    }}
                  >
                    {statusOptions.map(opt => (
                      <Select.Option key={opt.value} value={opt.value}>
                        {opt.label}
                      </Select.Option>
                    ))}
                  </Select>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Button size="small" style={{ width: 90 }} onClick={() => {
                      resetStatusFilter()
                      setPersonalFilters({ ...personalFilters, status: undefined })
                      setStatusFilterVisible(false)
                      fetchPersonalTasks(1, personalPagination.pageSize, undefined, personalSortOrder, undefined)
                    }}>重置</Button>
                    <Button size="small" type="primary" style={{ width: 90 }} onClick={confirmStatusFilter}>确定</Button>
                  </div>
                </div>
              </>,
              document.body
            )}
        </div>
      ),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status: TaskStatusEnumEnum, record: PersonalTask) => (
        <Tag
          className="status-tag"
          color={getPersonalStatusColor(status)}
          style={{ cursor: 'pointer' }}
          onClick={() => {
            const params = new URLSearchParams()
            params.set('tab', 'personal')
            params.set('page', String(personalPagination.current))
            params.set('pageSize', String(personalPagination.pageSize))
            navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
          }}
        >
          {status === TaskStatusEnumEnum.RUNNING && <LoadingOutlined style={{ marginRight: 4 }} spin />}
          {status === TaskStatusEnumEnum.COMPLETED && <CheckCircleOutlined style={{ marginRight: 4 }} />}
          {status === TaskStatusEnumEnum.TERMINATED && <CloseCircleOutlined style={{ marginRight: 4 }} />}
          {status === TaskStatusEnumEnum.CANCELLED && <MinusCircleOutlined style={{ marginRight: 4 }} />}
          {getPersonalStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '进度',
      dataIndex: 'testServices',
      key: 'progress',
      width: 100,
      render: (_: any, record: PersonalTask) => {
        const [completed, total] = calculateTestCount(record.testServices)
        const percentage = calculateProgress(record.testServices)
        return (
          <div className="progress-container" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Progress
              percent={percentage}
              size="small"
              status={percentage === 100 ? 'success' : 'active'}
              strokeColor={{
                '0%': '#108ee9',
                '100%': '#87d068',
              }}
              style={{ flex: 1, marginBottom: 0 }}
            />
            <span style={{ fontSize: '11px', color: '#666', whiteSpace: 'nowrap' }}>{completed}/{total}</span>
          </div>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right',
      align: 'center',
      render: (_, record) => {
        const canStop = record.status && ['RUNNING', 'PENDING', 'QUEUED', 'SCHEDULED', 'CREATED'].includes(record.status)
        return (
          <div className="action-buttons">
            <Button
              type="link"
              size="small"
              icon={<FileTextOutlined />}
              onClick={() => {
                const params = new URLSearchParams()
                params.set('tab', 'personal')
                params.set('page', String(personalPagination.current))
                params.set('pageSize', String(personalPagination.pageSize))
                navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
              }}
              disabled={!record.taskId}
            >
              日志
            </Button>
            <Button
              type="link"
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => {
                console.log('[TaskList] 点击报告按钮, taskId:', record.taskId, 'record:', record);
                if (!record.taskId) {
                  message.error('任务ID不存在');
                  return;
                }
                navigate(`/test-report/${record.taskId}`)
              }}
              disabled={!record.taskId}
            >
              报告
            </Button>
            <Button
              type="link"
              size="small"
              danger
              icon={<StopOutlined />}
              disabled={!canStop}
              onClick={async () => {
                console.log('[TaskList] 点击停止按钮, taskId:', record.taskId, 'status:', record.status);
                if (!record.taskId) {
                  message.error('任务ID不存在');
                  return;
                }
                try {
                  const result = await personalTasksService.stopTask(record.taskId)
                  if (result.success) {
                    message.success('任务已停止')
                    fetchPersonalTasks(personalPagination.current, personalPagination.pageSize)
                  } else {
                    message.error(result.message || '停止任务失败')
                  }
                } catch (error) {
                  console.error('[TaskList] 停止任务失败:', error)
                  message.error('停止任务失败')
                }
              }}
            >
              停止
            </Button>
          </div>
        )
      },
    },
  ]

  // 版本任务列定义
  const versionColumns: ProColumns<VersionTask>[] = [
    {
      title: '序号',
      key: 'index',
      width: 60,
      fixed: 'left',
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <span>
          {(versionPagination.current - 1) * versionPagination.pageSize + index + 1}
        </span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>任务ID</span>
          <SearchOutlined
            ref={(el) => { versionSearchIconRefs.current['taskId'] = el }}
            style={{ cursor: 'pointer', color: versionFilters.search ? '#1890ff' : '#666' }}
            onClick={(e) => {
              e.stopPropagation()
              setVersionSearchPopover({ visible: true, field: 'taskId', value: versionFilters.search })
            }}
          />
          {renderVersionSearchPopover('taskId', '搜索任务ID')}
        </div>
      ),
      dataIndex: 'taskId',
      key: 'taskId',
      width: 160,
      fixed: 'left',
      render: (text: string) => (
        <span className="task-id-cell" style={{
          wordBreak: 'break-all',
          whiteSpace: 'normal',
          display: 'inline-block',
          maxWidth: '100%'
        }}>
          {text}
        </span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>版本名称</span>
          <SearchOutlined
            ref={(el) => { versionSearchIconRefs.current['versionAlias'] = el }}
            style={{ cursor: 'pointer', color: versionFilters.search ? '#1890ff' : '#666' }}
            onClick={(e) => {
              e.stopPropagation()
              setVersionSearchPopover({ visible: true, field: 'versionAlias', value: versionFilters.search })
            }}
          />
          {renderVersionSearchPopover('versionAlias', '搜索版本名称')}
        </div>
      ),
      dataIndex: 'versionAlias',
      key: 'versionAlias',
      width: 140,
      ellipsis: true,
      render: (text: string) => (
        <span>{text}</span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
          <span>版本类型</span>
          <FilterOutlined
            ref={versionTypeFilterIconRef}
            style={{ cursor: 'pointer', color: versionFilters.versionType ? '#1890ff' : '#666' }}
            onClick={(e) => {
              e.stopPropagation()
              openVersionTypeFilter()
            }}
          />
          {versionTypeFilterVisible && (() => {
            const iconRect = versionTypeFilterIconRef.current?.getBoundingClientRect()
            const top = iconRect ? iconRect.bottom + 4 : 100
            const left = iconRect ? iconRect.left : 400
            return createPortal(
              <>
                <div
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 9998
                  }}
                  onClick={() => setVersionTypeFilterVisible(false)}
                />
                <div
                  ref={versionTypeFilterRef}
                  style={{
                    position: 'fixed',
                    top: top,
                    left: left,
                    zIndex: 9999,
                    width: 260,
                    background: '#fff',
                    borderRadius: 8,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    padding: 8
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Select
                    placeholder="选择类型"
                    value={tempVersionType}
                    onChange={(value) => setTempVersionType(value)}
                    style={{ width: '100%', marginBottom: 8 }}
                    allowClear
                    showSearch={{ filterOption: (input, option) =>
                      String(option?.children)
                        .toLowerCase()
                        .includes(input.toLowerCase())
                    }}
                  >
                    {versionTypeOptions.map(opt => (
                      <Select.Option key={opt.value} value={opt.value}>
                        {opt.label}
                      </Select.Option>
                    ))}
                  </Select>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Button size="small" style={{ width: 90 }} onClick={() => {
                      resetVersionTypeFilter()
                      setVersionFilters({ ...versionFilters, versionType: undefined })
                      setVersionTypeFilterVisible(false)
                      fetchVersionTasks(1, versionPagination.pageSize, undefined, versionSortOrder, undefined)
                    }}>重置</Button>
                    <Button size="small" type="primary" style={{ width: 90 }} onClick={confirmVersionTypeFilter}>确定</Button>
                  </div>
                </div>
              </>,
              document.body
            )
          })()}
        </div>
      ),
      dataIndex: 'versionType',
      key: 'versionType',
      width: 110,
      render: (type: VersionType) => (
        <Tag className="test-type-tag" color={getVersionTypeColor(type)}>
          {getVersionTypeText(type)}
        </Tag>
      ),
    },
    {
      title: (
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
          onClick={() => {
            const newOrder = versionSortOrder === 'desc' ? 'asc' : 'desc'
            setVersionSortOrder(newOrder)
            fetchVersionTasks(1, versionPagination.pageSize, undefined, newOrder)
          }}
        >
          <span>创建时间</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginLeft: 2 }}>
            <svg viewBox="0 0 1024 1024" width="10" height="10" fill={versionSortOrder === 'asc' ? '#1890ff' : '#bfbfbf'}>
              <path d="M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z" />
            </svg>
            <svg viewBox="0 0 1024 1024" width="10" height="10" fill={versionSortOrder === 'desc' ? '#1890ff' : '#bfbfbf'} style={{ marginTop: -2 }}>
              <path d="M165.1 335l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35H183.6c-19.7 0-30.7 20.8-18.5 35z" />
            </svg>
          </div>
        </div>
      ),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (time: string) => (
        <span className="time-cell">
          {formatDateTime(time)}
        </span>
      ),
    },
    {
      title: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
          <span>任务状态</span>
          <FilterOutlined
            ref={versionStatusFilterIconRef}
            style={{ cursor: 'pointer', color: versionFilters.status ? '#1890ff' : '#666' }}
            onClick={(e) => {
              e.stopPropagation()
              openVersionStatusFilter()
            }}
          />
          {versionStatusFilterVisible && (() => {
            const iconRect = versionStatusFilterIconRef.current?.getBoundingClientRect()
            const top = iconRect ? iconRect.bottom + 4 : 100
            const left = iconRect ? iconRect.left : 400
            return createPortal(
              <>
                <div
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 9998
                  }}
                  onClick={() => setVersionStatusFilterVisible(false)}
                />
                <div
                  ref={versionStatusFilterRef}
                  style={{
                    position: 'fixed',
                    top: top,
                    left: left,
                    zIndex: 9999,
                    width: 260,
                    background: '#fff',
                    borderRadius: 8,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    padding: 8
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Select
                    placeholder="选择状态"
                    value={tempVersionStatus}
                    onChange={(value) => setTempVersionStatus(value)}
                    style={{ width: '100%', marginBottom: 8 }}
                    allowClear
                    showSearch={{ filterOption: (input, option) =>
                      String(option?.children)
                        .toLowerCase()
                        .includes(input.toLowerCase())
                    }}
                  >
                    {versionStatusOptions.map(opt => (
                      <Select.Option key={opt.value} value={opt.value}>
                        {opt.label}
                      </Select.Option>
                    ))}
                  </Select>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Button size="small" style={{ width: 90 }} onClick={() => {
                      resetVersionStatusFilter()
                      setVersionFilters({ ...versionFilters, status: undefined })
                      setVersionStatusFilterVisible(false)
                      fetchVersionTasks(1, versionPagination.pageSize, undefined, versionSortOrder, undefined, undefined)
                    }}>重置</Button>
                    <Button size="small" type="primary" style={{ width: 90 }} onClick={confirmVersionStatusFilter}>确定</Button>
                  </div>
                </div>
              </>,
              document.body
            )
          })()}
        </div>
      ),
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: TaskStatusEnumEnum, record: VersionTask) => (
        <Tag
          className="status-tag"
          color={getVersionStatusColor(status)}
          style={{ cursor: 'pointer' }}
          onClick={() => {
            const params = new URLSearchParams()
            params.set('tab', 'personal')
            params.set('page', String(personalPagination.current))
            params.set('pageSize', String(personalPagination.pageSize))
            navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
          }}
        >
          {status === TaskStatusEnumEnum.RUNNING && <LoadingOutlined style={{ marginRight: 4 }} spin />}
          {status === TaskStatusEnumEnum.COMPLETED && <CheckCircleOutlined style={{ marginRight: 4 }} />}
          {status === TaskStatusEnumEnum.TERMINATED && <CloseCircleOutlined style={{ marginRight: 4 }} />}
          {status === TaskStatusEnumEnum.CANCELLED && <MinusCircleOutlined style={{ marginRight: 4 }} />}
          {getVersionStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '测试项结果',
      dataIndex: 'testResults',
      key: 'testResults',
      width: 140,
      render: (_: any, record: VersionTask) => {
        if (!record.testResults) return null
        const categoryResult: Record<string, { result: VersionTestResult; total: number; success: number }> = {}
        for (const cat of CATEGORY_PRIORITY) {
          categoryResult[cat] = { result: VersionTestResult.NOT_EXECUTED, total: 0, success: 0 }
        }
        const VERSION_RESULT_PRIORITY: Record<string, number> = {
          [VersionTestResult.FAILED]: 3,
          [VersionTestResult.RUNNING]: 2,
          [VersionTestResult.SUCCESS]: 1,
          [VersionTestResult.NOT_EXECUTED]: 0,
        }
        Object.entries(record.testResults).forEach(([serviceName, result]) => {
          const category = SERVICE_TO_CATEGORY[serviceName] || '功能测试'
          if (!categoryResult[category]) {
            categoryResult[category] = { result: VersionTestResult.NOT_EXECUTED, total: 0, success: 0 }
          }
          categoryResult[category].total++
          if (result === VersionTestResult.SUCCESS) {
            categoryResult[category].success++
          }
          if ((VERSION_RESULT_PRIORITY[result] || 0) > (VERSION_RESULT_PRIORITY[categoryResult[category].result] || 0)) {
            categoryResult[category].result = result
          }
        })
        return (
          <div className="test-results-container">
            {CATEGORY_PRIORITY.map((catName) => {
              const catInfo = categoryResult[catName]
              if (!catInfo || catInfo.total === 0) return null
              const versionServices = Object.entries(record.testResults || {})
                .filter(([svcName]) => (SERVICE_TO_CATEGORY[svcName] || '功能测试') === catName)
                .map(([svcName, result]) => ({
                  serviceName: svcName,
                  level1: SERVICE_TO_CATEGORY[svcName] || catName,
                  level2: svcName,
                  status: result,
                  passed: result === VersionTestResult.SUCCESS ? 1 : 0,
                  failed: result === VersionTestResult.FAILED ? 1 : 0,
                  total: 1,
                }))
              return (
                <Tooltip
                  key={catName}
                  title={renderServiceTooltip(versionServices)}
                  placement="top"
                  mouseEnterDelay={0.3}
                >
                  <div
                    className="test-result-item"
                    style={{
                      backgroundColor: getVersionTestResultColor(catInfo.result),
                      cursor: 'pointer',
                      minWidth: 60,
                    }}
                    onClick={() => {
                      const params = new URLSearchParams()
                      params.set('tab', 'personal')
                      params.set('page', String(personalPagination.current))
                      params.set('pageSize', String(personalPagination.pageSize))
                      navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
                    }}
                  >
                    {catName}
                  </div>
                </Tooltip>
              )
            })}
          </div>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right',
      align: 'center',
      render: (_, record) => {
        const canStop = record.status && ['RUNNING', 'PENDING', 'QUEUED', 'SCHEDULED', 'CREATED'].includes(record.status)
        return (
          <div className="action-buttons">
            <Button
              type="link"
              size="small"
              icon={<FileTextOutlined />}
              onClick={() => {
                const params = new URLSearchParams()
                params.set('tab', 'personal')
                params.set('page', String(personalPagination.current))
                params.set('pageSize', String(personalPagination.pageSize))
                navigate(`/personal-task-detail/${record.taskId}?${params.toString()}`)
              }}
              disabled={!record.taskId}
            >
              日志
            </Button>
            <Button
              type="link"
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => {
                console.log('[TaskList] 点击报告按钮, taskId:', record.taskId, 'record:', record);
                if (!record.taskId) {
                  message.error('任务ID不存在');
                  return;
                }
                navigate(`/test-report/${record.taskId}`)
              }}
              disabled={!record.taskId}
            >
              报告
            </Button>
            <Button
              type="link"
              size="small"
              danger
              icon={<StopOutlined />}
              disabled={!canStop}
              onClick={async () => {
                console.log('[TaskList] 点击停止按钮, taskId:', record.taskId, 'status:', record.status);
                if (!record.taskId) {
                  message.error('任务ID不存在');
                  return;
                }
                try {
                  const result = await personalTasksService.stopTask(record.taskId)
                  if (result.success) {
                    message.success('任务已停止')
                    fetchVersionTasks(versionPagination.current, versionPagination.pageSize)
                  } else {
                    message.error(result.message || '停止任务失败')
                  }
                } catch (error) {
                  console.error('[TaskList] 停止任务失败:', error)
                  message.error('停止任务失败')
                }
              }}
            >
              停止
            </Button>
          </div>
        )
      },
    },
  ]

  // 状态指示器组件
  const StatusIndicator = () => (
    <div className="status-indicator-container">
      <div className="status-indicator-wrapper">
        {activeTab === 'personal' ? (
          <>
            <div className="status-indicator-item">
              <div className="status-indicator-dot finished"></div>
              <span className="status-indicator-label">执行结束</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot executing"></div>
              <span className="status-indicator-label">执行中</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot waiting"></div>
              <span className="status-indicator-label">等待中</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot terminated"></div>
              <span className="status-indicator-label">执行终止</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot error"></div>
              <span className="status-indicator-label">执行异常</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot not-executed"></div>
              <span className="status-indicator-label">未执行</span>
            </div>
          </>
        ) : (
          <>
            <div className="status-indicator-item">
              <div className="status-indicator-dot success"></div>
              <span className="status-indicator-label">成功</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot failed"></div>
              <span className="status-indicator-label">失败</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot running"></div>
              <span className="status-indicator-label">执行中</span>
            </div>
            <div className="status-indicator-item">
              <div className="status-indicator-dot not-executed"></div>
              <span className="status-indicator-label">未执行</span>
            </div>
          </>
        )}
      </div>
    </div>
  )

  return (
    <div className="extended-task-list-container">
      <div className="task-list-header">
        <div className="task-list-header-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UnorderedListOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <h1 className="task-list-title" style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5, margin: 0 }}>任务列表</h1>
          </div>
        </div>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        destroyOnHidden={true}
        items={[
          {
            key: 'personal',
            label: '个人任务',
            children: (
              <ProTable
                columns={personalColumns}
                dataSource={personalTasks}
                rowKey="taskId"
                loading={personalLoading}
                search={false}
                className="issue-table-small"
                toolBarRender={() => [
                  <Flex key="toolbar" gap="small" wrap="wrap" align="center">
                    {/* 个人任务的筛选器将放在这里 */}
                  </Flex>,
                ]}
                pagination={{
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条`,
                  pageSizeOptions: ['10', '20', '50', '100'],
                  defaultPageSize: 20,
                  pageSize: personalPagination.pageSize,
                  current: personalPagination.current,
                  total: personalPagination.total,
                  onChange: (page, pageSize) => {
                    fetchPersonalTasks(page, pageSize)
                  },
                }}
                options={{
                  reload: true,
                  density: true,
                  setting: {
                    draggable: true,
                    checkable: true,
                    checkedReset: true,
                    listsHeight: 400,
                  },
                }}
                scroll={{ x: '100%', y: 'calc(100vh - 280px)' }}
                columnsState={personalColumnsState}
              />
            ),
          },
          {
            key: 'version',
            label: '版本任务',
            children: (
              <ProTable
                columns={versionColumns}
                dataSource={versionTasks}
                rowKey="taskId"
                loading={versionLoading}
                search={false}
                className="issue-table-small"
                toolBarRender={() => [
                  <Flex key="toolbar" gap="small" wrap="wrap" align="center">
                    {/* 版本任务的筛选器将放在这里 */}
                  </Flex>,
                ]}
                pagination={{
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条`,
                  pageSizeOptions: ['10', '20', '50', '100'],
                  defaultPageSize: 20,
                  pageSize: versionPagination.pageSize,
                  current: versionPagination.current,
                  total: versionPagination.total,
                  onChange: (page, pageSize) => {
                    fetchVersionTasks(page, pageSize)
                  },
                }}
                options={{
                  reload: true,
                  density: true,
                  setting: {
                    draggable: true,
                    checkable: true,
                    checkedReset: true,
                    listsHeight: 400,
                  },
                }}
                scroll={{ x: '100%', y: 'calc(100vh - 280px)' }}
                columnsState={versionColumnsState}
              />
            ),
          },
        ]}
      />

      {/* 测试执行抽屉 - 非完成状态 */}
      <Drawer
        title={
          <span>
            {testExecutionDrawer.serviceName} 测试执行情况
            <span style={{ marginLeft: 8, fontSize: 14, color: '#666' }}>
              （任务ID：{testExecutionDrawer.taskId}）
            </span>
          </span>
        }
        placement="bottom"
        size={400}
        open={testExecutionDrawer.visible && testExecutionDrawer.status !== TestServiceStatus.COMPLETED}
        onClose={() => setTestExecutionDrawer({ ...testExecutionDrawer, visible: false })}
      >
        <div style={{ display: 'flex', gap: 24 }}>
          {/* 左侧：测试基本信息 */}
          <div style={{ flex: 1 }}>
            <Descriptions title={`${testExecutionDrawer.serviceName}测试基本信息`} bordered column={1}>
              <Descriptions.Item label="子任务ID">{testExecutionDrawer.taskId}</Descriptions.Item>
              <Descriptions.Item label="执行时长">-</Descriptions.Item>
              <Descriptions.Item label="执行状态">
                <Tag color={getTestServiceColor(testExecutionDrawer.status)}>
                  {testExecutionDrawer.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="执行进度">
                <Progress percent={0} size="small" />
              </Descriptions.Item>
            </Descriptions>
          </div>

          {/* 右侧：执行步骤 */}
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, marginBottom: 12 }}>执行步骤</div>
            <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, fontFamily: 'monospace', fontSize: 12, minHeight: 200 }}>
              <div>[{dayjs.utc().utcOffset(8).format('YYYY-MM-DD HH:mm:ss')}][{testExecutionDrawer.serviceName}]初始化子任务...</div>
            </div>
          </div>
        </div>
      </Drawer>

      {/* 测试执行抽屉 - 完成状态 */}
      <Drawer
        title={
          <span>
            {testExecutionDrawer.serviceName} 测试执行情况
            <span style={{ marginLeft: 8, fontSize: 14, color: '#666' }}>
              （任务ID：{testExecutionDrawer.taskId}）
            </span>
          </span>
        }
        placement="bottom"
        size={600}
        open={testExecutionDrawer.visible && testExecutionDrawer.status === TestServiceStatus.COMPLETED}
        onClose={() => setTestExecutionDrawer({ ...testExecutionDrawer, visible: false })}
      >
        <Spin spinning={false}>
          <Alert title="暂无数据" type="info" />
        </Spin>
      </Drawer>
    </div>
  )
}

export default TaskListPage
