import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Table, Button, Modal, Form, Input, Radio, message, Space, Tag, Tooltip, Select, DatePicker, type TableColumnsType } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { EyeOutlined, EditOutlined, FilterOutlined, RightOutlined, DownOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { approvalsService, type ApprovalFilters } from '../services/approvals.service'
import { branchesService } from '../services/branches.service'
// [2026-04-08] 移除项目筛选功能，不再需要导入 projectsService
// import { projectsService } from '../services/projects.service'
import type { Approval, Branch, Project } from '../types'
import { formatDate, formatDateOnly, formatApprovalStatus } from '../utils/formatters'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import './Approvals.css'
import { PlusOutlined } from '@ant-design/icons'

const { TextArea } = Input
const { RangePicker } = DatePicker

// 【新增】审批状态选项
const APPROVAL_STATUS_OPTIONS = [
  { label: '待审批', value: 'PENDING' },
  { label: '已通过', value: 'APPROVED' },
  { label: '已拒绝', value: 'REJECTED' },
]

/**
 * 将 dayjs 日期对象格式化为 YYYY-MM-DD 字符串
 * 用于日期筛选，确保只比较日期部分
 */
const formatDateToString = (date: dayjs.Dayjs): string => date.format('YYYY-MM-DD')

/**
 * 审批管理页面
 * 
 * 展示商分评审通过后的多级审批记录：
 * - 需要首席架构师和分支Owner都审批通过
 * - 任一方拒绝则整体拒绝
 * 
 * 权限：
 * - 首席架构师（CHIEF_ARCHITECT）可以审批所有记录
 * - 分支Owner（pmOwners）只能审批对应分支的记录
 */
function ApprovalsPage() {
  // 审批记录列表
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  
  // 展开行状态（历史记录）
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [historyMap, setHistoryMap] = useState<Record<string, Approval[]>>({})
  const [historyLoadingMap, setHistoryLoadingMap] = useState<Record<string, boolean>>({})
  
  // 弹窗状态
  const [detailVisible, setDetailVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [viewingApproval, setViewingApproval] = useState<Approval | null>(null)
  const [reviewingApproval, setReviewingApproval] = useState<Approval | null>(null)
  
  // 表单
  const [form] = Form.useForm()
  const [submitLoading, setSubmitLoading] = useState(false)
  
  // 分页
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  
  // 主题
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  
  // 表格滚动高度 - 动态计算
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableKey, setTableKey] = useState(0)
  const [scrollY, setScrollY] = useState<number | string>('calc(100vh - 380px)')

  /**
   * 根据表格包装器的实际高度动态计算 Table 的 scroll.y
   */
  const calculateScrollY = useCallback(() => {
    if (!tableRef.current) return
    const wrapperHeight = tableRef.current.clientHeight
    // 表头高度(48) + 分页高度(39) + padding等预留(64+8)
    const reserved = 48 + 39 + 64 + 8
    const nextScrollY = Math.max(wrapperHeight - reserved, 200)
    setScrollY(nextScrollY)
  }, [])

  const scheduleCalculateScrollY = useCallback(() => {
    calculateScrollY()
    const t1 = setTimeout(calculateScrollY, 100)
    const t2 = setTimeout(calculateScrollY, 300)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [calculateScrollY])

  useEffect(() => {
    const handleResize = () => {
      setTimeout(() => {
        calculateScrollY()
        setTableKey(prev => prev + 1)
      }, 100)
    }
    scheduleCalculateScrollY()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [calculateScrollY, scheduleCalculateScrollY])

  useEffect(() => {
    if (!loading) {
      return scheduleCalculateScrollY()
    }
  }, [loading, scheduleCalculateScrollY])

  /**
   * 【修改】使用 useMemo 缓存初始筛选状态，避免每次渲染创建新对象
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
   * 
   * 支持以下筛选条件：
   * - status: 审批状态（PENDING/APPROVED/REJECTED）
   * - mrRecordIds: MR记录ID列表
   * - createdByIds: 创建人ID列表
   * - branchIds: 分支ID列表
   * - reviewerIds: 商分评审人ID列表
   * - architectIds: 首席架构师ID列表
   * - ownerIds: 分支Owner ID列表
   * - startDate/endDate: 创建时间日期范围
   * 
   * 所有筛选条件通过后端API进行过滤，支持组合筛选
   */
  const initialFilters = useMemo<ApprovalFilters>(() => ({
    status: [],
    mrRecordIds: [],
    createdByIds: [],
    branchIds: [],
    reviewerIds: [],
    architectIds: [],
    ownerIds: [],
    dateRange: undefined,
  }), [])
  const [filters, setFilters] = useState<ApprovalFilters>(initialFilters)

  // 【新增】分支数据（用于分支筛选下拉框）
  const [branches, setBranches] = useState<Branch[]>([])
  // [2026-04-08] 移除项目筛选功能：删除 projects state

  // 【新增】排序状态
  const [sortField, setSortField] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)

  // 监听主题变化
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
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  /**
   * 【新增】控制父级 layout-content 的滚动行为
   * 审批管理页面使用表格内部滚动，不需要页面级滚动条
   */
  useEffect(() => {
    const layoutContent = document.querySelector('.layout-content')
    if (layoutContent) {
      layoutContent.classList.add('no-scroll')
    }
    return () => {
      if (layoutContent) {
        layoutContent.classList.remove('no-scroll')
      }
    }
  }, [])

  /**
   * 【修改】使用 useCallback 缓存获取审批列表函数
   * 
   * 问题修复：避免每次渲染都创建新的函数引用，导致 useEffect 重复触发。
   * 
   * 功能：获取审批记录列表（支持后端分页、筛选和排序）
   * 
   * @param page - 页码（默认使用 currentPage）
   * @param size - 每页条数（默认使用 pageSize）
   * @param isPaginationChange - 是否是翻页操作（避免重复设置 loading）
   */
  /**
   * 【修改】获取审批记录列表（支持后端分页、筛选和排序）
   * 
   * 问题修复：原代码未使用 useCallback，导致每次渲染创建新函数引用。
   * 解决方案：使用 useCallback 缓存函数，避免 useEffect 重复触发。
   * 
   * 注意：移除 loading 依赖，通过统一控制器防止重复请求，而非函数内部判断。
   * 
   * @param page - 页码
   * @param size - 每页条数
   */
  const fetchApprovals = useCallback(async (page: number, size: number) => {
    try {
      setLoading(true)
      const data = await approvalsService.getAll(page, size, filters, {
        sortField: sortField || undefined,
        sortOrder: sortOrder ? (sortOrder === 'ascend' ? 'asc' : 'desc') : undefined,
      })
      setApprovals(data.list)
      setTotal(data.total)
    } catch (error) {
      message.error('获取审批列表失败')
    } finally {
      setLoading(false)
    }
    // 【重要】不依赖 loading，避免 loading 变化导致函数重新创建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, sortField, sortOrder])

  /**
   * 【修改】加载分支数据（用于分支筛选下拉框）
   * 
   * 问题修复：React StrictMode 下 useEffect 会执行两次，导致重复请求。
   * 解决方案：使用 loadedRef 标志确保只请求一次。
   */
  const branchesLoadedRef = useRef(false)
  useEffect(() => {
    // 防止重复加载（React StrictMode 或状态更新导致）
    if (branchesLoadedRef.current) return
    branchesLoadedRef.current = true
    
    const fetchBranches = async () => {
      try {
        const result = await branchesService.getAll()
        setBranches(result.data)
      } catch (error) {
        console.error('获取分支列表失败', error)
        // 出错时重置标志，允许重试
        branchesLoadedRef.current = false
      }
    }
    fetchBranches()
  }, [])

  // [2026-04-08] 移除项目筛选功能：删除 fetchProjects useEffect

  /**
   * 【新增】统一的数据加载控制器 - 处理所有数据加载场景
   * 
   * 问题修复：原代码有多个 useEffect 监听不同状态，导致重复请求。
   * 解决方案：
   * 1. 使用单一 useEffect 监听所有需要触发加载的状态
   * 2. 使用 mountedRef 标志区分初始挂载和后续更新
   * 3. 使用 refs 跟踪前值，区分筛选变化和分页变化
   * 
   * 触发场景：
   * - 首次挂载：加载初始数据（第1页）
   * - 分页变化：加载指定页数据
   * - 筛选/排序变化：重置到第1页并加载数据
   */
  const mountedRef = useRef(false)
  const prevFiltersRef = useRef(filters)
  const prevSortRef = useRef({ sortField, sortOrder })
  const prevPageRef = useRef(currentPage)
  const prevPageSizeRef = useRef(pageSize)
  
  useEffect(() => {
    // 判断各类变化
    const isMount = !mountedRef.current
    const filtersChanged = JSON.stringify(prevFiltersRef.current) !== JSON.stringify(filters)
    const sortChanged = prevSortRef.current.sortField !== sortField || 
                        prevSortRef.current.sortOrder !== sortOrder
    const pageChanged = prevPageRef.current !== currentPage
    const pageSizeChanged = prevPageSizeRef.current !== pageSize
    
    // 更新引用
    prevFiltersRef.current = filters
    prevSortRef.current = { sortField, sortOrder }
    prevPageRef.current = currentPage
    prevPageSizeRef.current = pageSize
    
    if (isMount) {
      // 【场景1】首次挂载 - 加载初始数据
      mountedRef.current = true
      fetchApprovals(1, pageSize)
    } else if (filtersChanged || sortChanged) {
      // 【场景2】筛选或排序变化 - 重置到第1页
      if (currentPage !== 1) {
        // 页码不为1时，先重置页码（会再次触发此 effect）
        setCurrentPage(1)
      } else {
        // 页码已经是1，直接加载数据
        fetchApprovals(1, pageSize)
      }
    } else if (pageChanged || pageSizeChanged) {
      // 【场景3】分页变化 - 加载指定页
      fetchApprovals(currentPage, pageSize)
    }
    // 【重要】fetchApprovals 已通过 useCallback 缓存，不会导致无限循环
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, filters, sortField, sortOrder])

  /**
   * 查看详情
   */
  const handleView = (approval: Approval) => {
    setViewingApproval(approval)
    setDetailVisible(true)
  }

  /**
   * 加载历史审批记录（用于展开行）
   * @param reviewRecordId - 商分评审记录ID
   */
  const loadHistoryData = async (reviewRecordId: string) => {
    // 如果已经加载过，直接返回
    if (historyMap[reviewRecordId]) {
      return historyMap[reviewRecordId]
    }

    try {
      setHistoryLoadingMap(prev => ({ ...prev, [reviewRecordId]: true }))
      const history = await approvalsService.getHistoryByReviewRecordId(reviewRecordId)
      setHistoryMap(prev => ({ ...prev, [reviewRecordId]: history }))
      
      // 如果只有1条记录（没有历史），标记为无历史，收起后隐藏展开按钮
      if (history.length <= 1) {
        setNoHistorySet(prev => new Set(prev).add(reviewRecordId))
        // 自动收起展开的行
        setExpandedRowKeys(prev => prev.filter(key => {
          const record = approvals.find(a => a.id === key)
          return (record?.reviewRecordId || record?.ReviewRecord?.id) !== reviewRecordId
        }))
      }
      
      return history
    } catch (error) {
      message.error('获取历史记录失败')
      return []
    } finally {
      setHistoryLoadingMap(prev => ({ ...prev, [reviewRecordId]: false }))
    }
  }

  /**
   * 处理展开/折叠行
   */
  const handleExpand = async (expanded: boolean, record: Approval) => {
    const reviewRecordId = record.reviewRecordId || record.ReviewRecord?.id
    if (!reviewRecordId) return

    if (expanded) {
      // 展开时加载历史数据
      await loadHistoryData(reviewRecordId)
      setExpandedRowKeys(prev => [...prev, record.id])
    } else {
      // 折叠时移除
      setExpandedRowKeys(prev => prev.filter(key => key !== record.id))
    }
  }

  /**
   * 打开审批弹窗
   */
  const handleOpenReview = (approval: Approval) => {
    setReviewingApproval(approval)
    form.resetFields()
    setReviewModalVisible(true)
  }

  /**
   * 提交审批
   */
  const handleReviewSubmit = async (values: { approve: boolean; comments?: string }) => {
    if (!reviewingApproval) return
    
    try {
      setSubmitLoading(true)
      await approvalsService.review(reviewingApproval.id, {
        approve: values.approve,
        comments: values.comments,
      })
      
      message.success(values.approve ? '审批通过成功' : '已拒绝')
      setReviewModalVisible(false)
      setReviewingApproval(null)
      form.resetFields()
      // 【修改】刷新当前页数据，传入当前页码和页大小
      fetchApprovals(currentPage, pageSize)
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败')
    } finally {
      setSubmitLoading(false)
    }
  }

  /**
   * 关闭审批弹窗
   */
  const handleReviewModalCancel = () => {
    setReviewModalVisible(false)
    setReviewingApproval(null)
    form.resetFields()
  }

  /**
   * 【修改】处理分页变化 - 仅更新状态，数据加载由 useEffect 处理
   * 
   * 问题修复：原代码直接调用 fetchApprovals，导致状态更新和手动调用重复请求。
   * 解决方案：只更新状态，通过 useEffect 监听 page 和 pageSize 变化来统一加载数据。
   * 
   * @param page - 目标页码
   * @param size - 目标每页条数
   */
  const handlePaginationChange = useCallback((page: number, size: number) => {
    // 如果每页条数变化，重置到第一页
    const newPage = size !== pageSize ? 1 : page
    setCurrentPage(newPage)
    setPageSize(size)
    // 【重要】不要在这里调用 fetchApprovals，由 useEffect 监听状态变化后统一加载
  }, [pageSize])

  /**
   * 【新增】处理表格排序变化
   * 
   * 当前支持排序的字段：
   * - createdAt: 创建时间
   * 
   * @param _pagination - 分页信息（由单独的分页组件处理）
   * @param _filters - 筛选信息（由单独的筛选状态处理）
   * @param sorter - 排序信息 { field: 排序字段, order: 'ascend' | 'descend' | null }
   */
  const handleTableChange = (_pagination: any, _filters: any, sorter: any) => {
    // Ant Design Table 的 sorter 可能是数组（多列排序）或对象（单列排序）
    // 这里只处理单列排序
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter
    if (singleSorter && singleSorter.field) {
      setSortField(singleSorter.field)
      setSortOrder(singleSorter.order || null)
    } else {
      setSortField('')
      setSortOrder(null)
    }
  }

  /**
   * 获取分页数据（后端已分页，直接返回）
   */
  const getPaginatedData = () => {
    return approvals
  }

  // 存储确认没有历史记录的 ReviewRecord ID（用于隐藏展开按钮）
  const [noHistorySet, setNoHistorySet] = useState<Set<string>>(new Set())

  /**
   * 判断记录是否有历史审批记录（多条记录）
   */
  const hasHistory = (record: Approval) => {
    const reviewRecordId = record.reviewRecordId || record.ReviewRecord?.id
    if (!reviewRecordId) return false

    // 优先使用后端返回的历史记录数量
    if (record.historyCount !== undefined) {
      return record.historyCount > 1
    }

    // 如果已经确认没有历史记录，不显示展开按钮
    if (noHistorySet.has(reviewRecordId)) {
      return false
    }

    // 如果已经加载过历史数据，根据实际历史记录数量判断
    const history = historyMap[reviewRecordId]
    if (history) {
      return history.length > 1
    }

    // 还没加载过历史数据，默认显示展开按钮（让用户可以点击加载）
    return true
  }

  /**
   * 渲染 MR 描述（带链接、tooltip 和展开箭头）
   * 参考 commercial-reviews 页面的设计
   */
  const renderMRDescription = (mr?: Approval['MRRecord'], record?: Approval) => {
    if (!mr) return '-'
    const description = mr.description || ''
    const maxLength = 30
    const displayText = description.length > maxLength 
      ? `${description.slice(0, maxLength)}...` 
      : description || `MR-${mr.id.slice(-6)}`
    
    const linkElement = (
      <a 
        href={mr.mrUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{ color: '#1890ff' }}
      >
        {displayText}
      </a>
    )
    
    // 如果没有记录或不显示展开按钮，只返回链接
    if (!record || !hasHistory(record)) {
      if (description.length > maxLength) {
        return (
          <Tooltip title={description} placement="topLeft">
            {linkElement}
          </Tooltip>
        )
      }
      return linkElement
    }
    
    // 有历史记录，显示展开/收起箭头
    const isExpanded = expandedRowKeys.includes(record.id)
    const reviewRecordId = record.reviewRecordId || record.ReviewRecord?.id || ''
    const history = historyMap[reviewRecordId]
    const historyCount = history?.length || 0
    const isHistoryLoaded = history !== undefined
    
    return (
      <span style={{ display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
        {/* 链接部分 */}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {description.length > maxLength ? (
            <Tooltip title={description} placement="topLeft">
              {linkElement}
            </Tooltip>
          ) : (
            linkElement
          )}
        </span>
        {/* 展开/收起箭头 */}
        <Tooltip title={isExpanded ? '收起历史记录' : isHistoryLoaded ? `展开查看历史记录 (${historyCount}条)` : '展开查看历史记录'}>
          <span 
            style={{ 
              cursor: 'pointer', 
              color: '#1890ff',
              fontSize: '12px',
              userSelect: 'none',
              marginLeft: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px 4px',
              borderRadius: '4px',
              transition: 'background-color 0.2s',
              flexShrink: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#e6f7ff'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleExpand(!isExpanded, record)
            }}
          >
            {isExpanded ? <DownOutlined /> : <RightOutlined />}
          </span>
        </Tooltip>
      </span>
    )
  }

  /**
   * 渲染人员（用户名 id 格式）
   */
  const renderPerson = (username?: string, id?: string) => {
    if (!username && !id) return '-'
    return `${username || ''} ${id || ''}`.trim()
  }

  /**
   * 渲染商分评审人列表
   */
  const renderReviewers = (reviewers?: Approval['ReviewRecord']['reviewers']) => {
    if (!reviewers || reviewers.length === 0) return '-'
    return (
      <div>
        {reviewers.map((r, index) => (
          <div key={index}>
            {renderPerson(r.reviewer?.username, r.reviewer?.id)}
          </div>
        ))}
      </div>
    )
  }

  /**
   * 渲染评审意见（表格只显示意见带颜色，tooltip显示日期和完整意见）
   */
  const renderReviewComment = (params: {
    approved?: boolean
    comments?: string
    reviewedAt?: string
  }) => {
    const { approved, comments, reviewedAt } = params
    
    const content = comments || '-'
    const dateStr = reviewedAt ? formatDate(reviewedAt) : ''
    const tooltipText = dateStr ? `${dateStr}：${content}` : content
    
    // 根据审批结果显示颜色：通过=绿色，拒绝=红色，未审批=无颜色
    let color: string | undefined = undefined
    if (approved === true) {
      color = 'green'
    } else if (approved === false) {
      color = 'red'
    }
    
    return (
      <Tooltip title={tooltipText} placement="topLeft">
        <Tag 
          color={color}
          style={{ 
            maxWidth: 200, 
            overflow: 'hidden', 
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {content}
        </Tag>
      </Tooltip>
    )
  }

  // 表格列配置
  const columns: TableColumnsType<Approval> = [
    {
      title: 'MR',
      key: 'mrRecord',
      width: 320,
      ellipsis: true,
      // 【新增】添加MR筛选下拉框
      filteredValue: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : null,
      filterDropdown: (props: any) => (
        <MRFilterDropdown
          {...props}
          value={filters.mrRecordIds}
          onChange={(values) => {
            setFilters(prev => ({ ...prev, mrRecordIds: values }))
          }}
          placeholder="搜索MR描述关键词"
        />
      ),
      filterIcon: () => getMRFilterIcon(filters.mrRecordIds.length > 0),
      render: (_, record) => renderMRDescription(record.MRRecord, record),
    },
    {
      title: '创建人',
      key: 'creator',
      width: 150,
      ellipsis: true,
      // 【修改】使用 User.id 显示创建人ID，而不是 createdBy（邮箱）
      // 【新增】添加用户筛选下拉框
      filteredValue: filters.createdByIds.length > 0 ? filters.createdByIds : null,
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filters.createdByIds}
          onChange={(values) => {
            setFilters(prev => ({ ...prev, createdByIds: values }))
          }}
          placeholder="搜索姓名或工号"
        />
      ),
      filterIcon: () => getUserFilterIcon(filters.createdByIds.length > 0),
      render: (_, record) => renderPerson(
        record.MRRecord?.User?.username,
        record.MRRecord?.User?.id
      ),
    },
    // 【移除】商分评审人和商分评审意见列已从表格中移除
    // 如需查看评审详情，请点击"查看"按钮在详情弹窗中查看
    {
      title: '分支',
      key: 'branch',
      width: 120,
      ellipsis: true,
      // 【新增】添加分支筛选下拉框
      filteredValue: filters.branchIds.length > 0 ? filters.branchIds : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            allowClear
            maxTagCount={1}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 200, marginBottom: 8 }}
            placeholder="选择分支"
          >
            {branches.map(branch => (
              <Select.Option key={branch.id} value={branch.id}>{branch.name}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button 
              onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, branchIds: [] })); }} 
              size="small" 
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button 
              type="primary" 
              onClick={() => { confirm(); setFilters(prev => ({ ...prev, branchIds: selectedKeys || [] })); }} 
              size="small" 
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.branchIds.length > 0 ? '#2563eb' : undefined }} />,
      render: (_, record) => record.ReviewRecord?.ReviewBranch?.name || '-',
    },
    // 【修改】将审批状态列移到分支列右侧
    // 【新增】添加审批状态筛选
    {
      title: '审批状态',
      key: 'status',
      // 【修改】增加列宽，避免文字换行
      width: 120,
      align: 'center',
      ellipsis: true,
      filteredValue: filters.status.length > 0 ? filters.status : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            allowClear
            maxTagCount={1}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 180, marginBottom: 8 }}
            placeholder="选择状态"
          >
            {APPROVAL_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button 
              onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, status: [] })); }} 
              size="small" 
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button 
              type="primary" 
              onClick={() => { confirm(); setFilters(prev => ({ ...prev, status: selectedKeys || [] })); }} 
              size="small" 
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.status.length > 0 ? '#2563eb' : undefined }} />,
      render: (_, record) => (
        <Tag color={getStatusColor(record.status)}>
          {formatApprovalStatus(record.status)}
        </Tag>
      ),
    },
    /**
     * 【修改】合并首席架构师和分支Owner的评审意见为一列
     * 
     * 原4列（评审人-首席架构师、首席架构师评审意见、评审人-分支Owner、分支Owner评审意见）
     * 合并为1列"评审意见"，显示两行：
     * - 第一行：首席架构师评审意见（格式：姓名 id：意见）
     * - 第二行：分支Owner评审意见（格式：姓名 id：意见）
     * 
     * 颜色规则：
     * - 通过（approved=true）：绿色
     * - 拒绝（approved=false）：红色
     * - 未审批：灰色
     * 
     * Tooltip：鼠标悬停在单元格上，显示所有评审意见的完整信息
     * 格式："年月日：姓名 id：评审意见"（每行一条）
     */
    {
      title: '评审意见',
      key: 'reviewComments',
      width: 280,
      ellipsis: true,
      render: (_, record) => {
        // 首席架构师评审信息
        const architectName = record.ArchitectUser?.username || '首席架构师'
        const architectId = record.ArchitectUser?.id || record.architectApproverId || '-'
        const architectComment = record.architectComments
        const architectDate = record.architectReviewedAt
        const architectApproved = record.architectApproved
        
        // 分支Owner评审信息
        const ownerName = record.OwnerUser?.username || '分支Owner'
        const ownerId = record.OwnerUser?.id || record.ownerApproverId || '-'
        const ownerComment = record.ownerComments
        const ownerDate = record.ownerReviewedAt
        const ownerApproved = record.ownerApproved
        
        // 渲染单行评审意见（表格内显示，带省略号）
        // 【修改】未评审的行不显示
        const renderCommentLine = (
          name: string,
          id: string,
          comment: string | null | undefined,
          approved: boolean | null | undefined
        ) => {
          // 未评审则不显示
          if (approved === null || approved === undefined) {
            return null
          }
          
          // 确定颜色：通过=绿色，拒绝=红色
          const color = approved ? '#52c41a' : '#ff4d4f'
          const displayText = `${name} ${id}：${comment || '-'}`
          
          return (
            <div 
              style={{ 
                color, 
                fontSize: 12,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 260
              }}
            >
              {displayText}
            </div>
          )
        }
        
        // 构建 Tooltip 内容（显示所有评审意见的完整信息）
        // 【修改】未评审的行不包含在 Tooltip 中
        const getTooltipContent = () => {
          const lines: string[] = []
          
          // 首席架构师评审意见（仅已评审时显示）
          if (architectApproved !== null && architectApproved !== undefined) {
            const dateStr = architectDate ? formatDate(architectDate) : ''
            const statusStr = architectApproved ? '通过' : '拒绝'
            const commentStr = architectComment || '-'
            lines.push(`${dateStr}：${architectName} ${architectId}：${statusStr} - ${commentStr}`)
          }
          
          // 分支Owner评审意见（仅已评审时显示）
          if (ownerApproved !== null && ownerApproved !== undefined) {
            const dateStr = ownerDate ? formatDate(ownerDate) : ''
            const statusStr = ownerApproved ? '通过' : '拒绝'
            const commentStr = ownerComment || '-'
            lines.push(`${dateStr}：${ownerName} ${ownerId}：${statusStr} - ${commentStr}`)
          }
          
          return lines.join('\n')
        }
        
        const tooltipContent = getTooltipContent()
        const architectLine = renderCommentLine(architectName, architectId, architectComment, architectApproved)
        const ownerLine = renderCommentLine(ownerName, ownerId, ownerComment, ownerApproved)
        
        // 如果都没有评审，显示 "-"
        if (!architectLine && !ownerLine) {
          return <span style={{ color: '#999' }}>-</span>
        }
        
        return (
          <Tooltip
            title={
              tooltipContent ? (
                <div style={{ whiteSpace: 'pre-line' }}>
                  {tooltipContent}
                </div>
              ) : null
            }
            placement="topLeft"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {architectLine}
              {ownerLine}
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: '创建时间',
      key: 'createdAt',
      dataIndex: 'createdAt',
      width: 150,
      ellipsis: true,
      /**
       * 【修改】创建时间筛选与排序功能
       * 
       * 参考 commercial-reviews 页面实现：
       * 1. 使用 dayjs 对象存储日期范围
       * 2. 结束日期使用 endOf('day') 确保包含当天
       * 3. 后端过滤使用闭区间 [startDate, endDate]
       */
      filteredValue: filters.dateRange ? [filters.dateRange[0].toISOString(), filters.dateRange[1].toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <DatePicker.RangePicker
            style={{ width: 260, marginBottom: 8 }}
            value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.dateRange}
            onChange={(dates) => {
              if (!dates) {
                setSelectedKeys([])
                return
              }
              // 结束日期使用 endOf('day') 确保包含当天
              setSelectedKeys([dates[0].toISOString(), dates[1].endOf('day').toISOString()])
            }}
            placeholder={['开始日期(含)', '结束日期(含)']}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button 
              onClick={() => { 
                clearFilters(); 
                confirm(); 
                setFilters(prev => ({ ...prev, dateRange: undefined })); 
                setCurrentPage(1)
              }} 
              size="small" 
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button 
              type="primary" 
              onClick={() => { 
                confirm(); 
                setFilters(prev => ({ 
                  ...prev, 
                  dateRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] as [dayjs.Dayjs, dayjs.Dayjs] : undefined
                })); 
                setCurrentPage(1)
              }} 
              size="small" 
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.dateRange ? '#2563eb' : undefined }} />,
      // 【新增】启用排序功能
      sorter: true,
      sortOrder: sortField === 'createdAt' ? sortOrder : null,
      // 【修改】只显示日期部分，不显示时间
      render: (_, record) => formatDateOnly(record.createdAt),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      ellipsis: true,
      render: (_, record) => {
        const canReview = record.canCurrentUserReview?.asArchitect || 
                          record.canCurrentUserReview?.asOwner
        const isPending = record.status === 'PENDING'
        
        return (
          <Space size="small">
            <Button 
              type="link" 
              size="small"
              icon={<EyeOutlined />} 
              onClick={() => handleView(record)}
            >
              查看
            </Button>
            {isPending && canReview && (
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleOpenReview(record)}
              >
                审批
              </Button>
            )}
          </Space>
        )
      },
    },
  ]

  /**
   * 获取状态颜色
   */
  function getStatusColor(status: string): string {
    switch (status) {
      case 'APPROVED':
        return 'green'
      case 'REJECTED':
        return 'red'
      case 'PENDING':
      default:
        return 'blue'
    }
  }

  /**
   * 渲染展开的历史审批记录
   */
  const renderExpandedRow = (record: Approval) => {
    const reviewRecordId = record.reviewRecordId || record.ReviewRecord?.id
    if (!reviewRecordId) return null

    const history = historyMap[reviewRecordId] || []
    const isLoading = historyLoadingMap[reviewRecordId]

    // 如果没有历史记录或只有当前这一条，显示提示并自动收起
    if (!isLoading && history.length <= 1) {
      return (
        <div style={{ padding: '16px 24px', color: '#999', background: '#f5f5f5' }}>
          暂无历史审批记录（仅当前一条记录）
        </div>
      )
    }

    // 历史记录表格列（简化版）
    const historyColumns: TableColumnsType<Approval> = [
      {
        title: '审批时间',
        dataIndex: 'createdAt',
        width: 150,
        render: (value) => formatDate(value),
      },
      {
        title: '评审人-首席架构师',
        width: 150,
        render: (_, item) => item.architectApproverId 
          ? renderPerson(item.ArchitectUser?.username, item.architectApproverId)
          : '-',
      },
      {
        title: '首席架构师评审意见',
        width: 200,
        render: (_, item) => renderReviewComment({
          approved: item.architectApproved,
          comments: item.architectComments,
          reviewedAt: item.architectReviewedAt,
        }),
      },
      {
        title: '评审人-分支Owner',
        width: 150,
        render: (_, item) => item.ownerApproverId
          ? renderPerson(item.OwnerUser?.username, item.ownerApproverId)
          : '-',
      },
      {
        title: '分支Owner评审意见',
        width: 200,
        render: (_, item) => renderReviewComment({
          approved: item.ownerApproved,
          comments: item.ownerComments,
          reviewedAt: item.ownerReviewedAt,
        }),
      },
      {
        title: '审批状态',
        width: 100,
        render: (_, item) => (
          <Tag color={getStatusColor(item.status)}>
            {formatApprovalStatus(item.status)}
          </Tag>
        ),
      },
      // 【新增】历史记录表格添加查看按钮，与主表格查看功能一致
      {
        title: '操作',
        key: 'action',
        width: 80,
        render: (_, item) => (
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleView(item)}
          >
            查看
          </Button>
        ),
      },
    ]

    return (
      <div style={{ padding: '12px 24px', background: '#f5f5f5' }}>
        <div style={{ marginBottom: '8px', fontWeight: 600, color: '#666' }}>
          历史审批记录 ({history.length}条)
        </div>
        <Table
          columns={historyColumns}
          dataSource={history}
          rowKey="id"
          pagination={false}
          size="small"
          loading={isLoading}
        />
      </div>
    )
  }

  /**
   * 判断是否显示展开按钮
   * 如果有历史记录（该 ReviewRecord 关联的 ApprovalRecord 数量 > 1），则显示展开按钮
   */
  const rowExpandable = (record: Approval) => {
    const reviewRecordId = record.reviewRecordId || record.ReviewRecord?.id
    if (!reviewRecordId) return false

    // 优先使用后端返回的历史记录数量
    if (record.historyCount !== undefined) {
      return record.historyCount > 1
    }

    // 如果已经加载过历史数据，根据历史记录数量判断
    const history = historyMap[reviewRecordId]
    if (history) {
      return history.length > 1
    }

    // 默认显示展开按钮（加载后如果没有多条记录，展开时会显示"暂无历史"）
    return true
  }

  return (
    <div className={`approvals-container ${darkMode ? 'dark' : 'light'}`}>
      {/* 页面标题 */}
      <div className="approvals-header">
        <div className="approvals-header-left">
          <svg className="approvals-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <h1 className="approvals-title">审批管理</h1>
        </div>
      </div>

      {/* [2026-04-08] 移除项目筛选功能：删除项目筛选栏 */}

      {/* 表格区域 */}
      <div className="approvals-table-wrapper" ref={tableRef}>
        {loading ? (
          <div className="skeleton-wrapper">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="skeleton-cell" style={{ width: 180 }} />
                <div className="skeleton-cell" style={{ width: 120 }} />
                <div className="skeleton-cell" style={{ width: 100 }} />
                <div className="skeleton-cell" style={{ width: 160 }} />
                <div className="skeleton-cell" style={{ width: 200 }} />
                <div className="skeleton-cell" style={{ width: 140 }} />
                <div className="skeleton-cell" style={{ width: 130 }} />
                <div className="skeleton-cell" style={{ width: 120 }} />
                <div className="skeleton-cell" style={{ width: 100 }} />
                <div className="skeleton-cell" style={{ width: 160 }} />
              </div>
            ))}
          </div>
        ) : (
          <Table
            key={tableKey}
            className="approvals-table"
          columns={columns}
          dataSource={getPaginatedData()}
          rowKey="id"
          loading={loading}
          scroll={{ x: 'max-content', y: scrollY }}
          expandable={{
            expandedRowRender: renderExpandedRow,
            rowExpandable,
            expandedRowKeys,
            onExpand: handleExpand,
            // 隐藏默认展开图标列，使用 MR 列的自定义箭头
            showExpandColumn: false,
          }}
          onChange={handleTableChange}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 条`,
            onChange: handlePaginationChange,
          }}
            locale={{
              emptyText: (
                <div className="empty-state">
                  <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  <h3 className="empty-state-title">暂无审批记录</h3>
                  <p className="empty-state-description">商分评审通过后会自动生成审批记录</p>
                </div>
              )
            }}
          />
        )}
      </div>

      {/* 审批弹窗 */}
      <Modal
        className="review-modal"
        // 【修改】去掉标题，简化弹窗头部
        title={null}
        open={reviewModalVisible}
        onCancel={handleReviewModalCancel}
        footer={null}
        width={500}
      >
        <Form 
          form={form} 
          layout="vertical" 
          onFinish={handleReviewSubmit}
          initialValues={{ approve: true }}
        >
          <Form.Item 
            name="approve" 
            label="审批结果"
            rules={[{ required: true, message: '请选择审批结果' }]}
          >
            <Radio.Group>
              <Radio value={true}>通过</Radio>
              <Radio value={false}>拒绝</Radio>
            </Radio.Group>
          </Form.Item>
          
          <Form.Item 
            name="comments" 
            label="审批意见"
          >
            <TextArea 
              placeholder="请输入审批意见（选填）" 
              rows={4} 
              allowClear 
            />
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={submitLoading}
              >
                确认
              </Button>
              <Button onClick={handleReviewModalCancel}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal
        className="detail-modal"
        // 【修改】去掉标题，内容区自带标签说明
        title={null}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={700}
      >
        {viewingApproval && (
          <div className="approval-detail">
            <div className="detail-item">
              <div className="detail-label">MR</div>
              <div className="detail-value">
                {renderMRDescription(viewingApproval.MRRecord)}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">创建人</div>
              <div className="detail-value">
                {renderPerson(
                  viewingApproval.MRRecord?.User?.username,
                  viewingApproval.MRRecord?.User?.id
                )}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">商分评审人</div>
              <div className="detail-value">
                {renderReviewers(viewingApproval.ReviewRecord?.reviewers)}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">商分评审意见</div>
              <div className="detail-value">
                {viewingApproval.ReviewRecord?.content || '-'}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">分支</div>
              <div className="detail-value">
                {viewingApproval.ReviewRecord?.ReviewBranch?.name || '-'}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">首席架构师评审</div>
              <div className="detail-value">
                {viewingApproval.ArchitectUser ? (
                  <div>
                    <div>
                      审批人：{renderPerson(
                        viewingApproval.ArchitectUser.username,
                        viewingApproval.ArchitectUser.id
                      )}
                    </div>
                    <div>
                      结果：{viewingApproval.architectApproved ? (
                        <Tag color="green">通过</Tag>
                      ) : viewingApproval.architectApproved === false ? (
                        <Tag color="red">拒绝</Tag>
                      ) : (
                        <Tag color="blue">待审批</Tag>
                      )}
                    </div>
                    {viewingApproval.architectReviewedAt && (
                      <div>时间：{formatDate(viewingApproval.architectReviewedAt)}</div>
                    )}
                    {viewingApproval.architectComments && (
                      <div>意见：{viewingApproval.architectComments}</div>
                    )}
                  </div>
                ) : (
                  <Tag color="blue">待审批</Tag>
                )}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">分支Owner评审</div>
              <div className="detail-value">
                {viewingApproval.OwnerUser ? (
                  <div>
                    <div>
                      审批人：{renderPerson(
                        viewingApproval.OwnerUser.username,
                        viewingApproval.OwnerUser.id
                      )}
                    </div>
                    <div>
                      结果：{viewingApproval.ownerApproved ? (
                        <Tag color="green">通过</Tag>
                      ) : viewingApproval.ownerApproved === false ? (
                        <Tag color="red">拒绝</Tag>
                      ) : (
                        <Tag color="blue">待审批</Tag>
                      )}
                    </div>
                    {viewingApproval.ownerReviewedAt && (
                      <div>时间：{formatDate(viewingApproval.ownerReviewedAt)}</div>
                    )}
                    {viewingApproval.ownerComments && (
                      <div>意见：{viewingApproval.ownerComments}</div>
                    )}
                  </div>
                ) : (
                  <Tag color="blue">待审批</Tag>
                )}
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">整体状态</div>
              <div className="detail-value">
                <Tag color={getStatusColor(viewingApproval.status)}>
                  {formatApprovalStatus(viewingApproval.status)}
                </Tag>
              </div>
            </div>
            
            <div className="detail-item">
              <div className="detail-label">创建时间</div>
              <div className="detail-value">
                {formatDate(viewingApproval.createdAt)}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ApprovalsPage
