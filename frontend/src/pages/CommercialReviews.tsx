import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio, DatePicker, type TableColumnsType } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { EyeOutlined, FilterOutlined, EditOutlined, PlusOutlined, RightOutlined, DownOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { reviewsService } from '../services/reviews.service'
import { projectsService } from '../services/projects.service'
import { branchesService } from '../services/branches.service'
import { mrService } from '../services/mr.service'
import { usersService } from '../services/users.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, ReviewStatus, Project, Branch } from '../types'
import { REVIEW_STATUS_OPTIONS, MR_TYPE_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus, formatMRTypes, formatDateOnly } from '../utils/formatters'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import './CommercialReviews.css'

const { TextArea } = Input
const { RangePicker } = DatePicker

/**
 * 将 dayjs 日期对象格式化为 YYYY-MM-DD 字符串
 * 用于评审时间筛选，确保只比较日期部分
 */
const formatDateToString = (date: dayjs.Dayjs): string => date.format('YYYY-MM-DD')

// 商分评审结论选项
const COMMERCIAL_REVIEW_OPTIONS = [
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
]

// 表头筛选状态类型
interface ColumnFilters {
  mrRecordIds: string[]
  projectIds: string[]
  mrTypes: string[]
  reviewStatuses: string[]
  createdByIds: string[]
  plannedCommercialReviewDateRange: [dayjs.Dayjs, dayjs.Dayjs] | null
  branchIds: string[]
  reviewStatuses2: string[]
  reviewerIds: string[]
  reviewTimeRange: [dayjs.Dayjs, dayjs.Dayjs] | null
}

/**
 * 商分评审页面
 * 展示分支类型为 COMMERCIAL 的 ReviewRecord
 * 按 (MR, 分支) 维度聚合，支持历史记录展开
 */
function CommercialReviewsPage() {
  const { user } = useAuth()
  
  // 商分评审列表数据，包含 historyCount 字段用于判断是否有历史记录
  const [reviews, setReviews] = useState<(Review & { historyCount?: number })[]>([])
  const [loading, setLoading] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [viewingReview, setViewingReview] = useState<Review | null>(null)
  const [reviewingRecord, setReviewingRecord] = useState<Review | null>(null)
  const [form] = Form.useForm()
  const [createForm] = Form.useForm()
  const [submitLoading, setSubmitLoading] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [historyMap, setHistoryMap] = useState<Record<string, Review[]>>({})
  const [historyLoadingMap, setHistoryLoadingMap] = useState<Record<string, boolean>>({})
  
  // 排序状态
  const [sortField, setSortField] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)
  
  // 表头筛选状态
  const [filters, setFilters] = useState<ColumnFilters>({
    mrRecordIds: [],
    projectIds: [],
    mrTypes: [],
    reviewStatuses: [],
    createdByIds: [],
    plannedCommercialReviewDateRange: null,
    branchIds: [],
    reviewStatuses2: [],
    reviewerIds: [],
    reviewTimeRange: null,
  })
  
  // 下拉数据
  const [projects, setProjects] = useState<Project[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [availableMRs, setAvailableMRs] = useState<MR[]>([])
  const [users, setUsers] = useState<any[]>([])

  const isFetchingRef = useRef(false)
  const dataFetchedRef = useRef(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableKey, setTableKey] = useState(0)
  const [scrollY, setScrollY] = useState<number | string>('calc(100vh - 380px)')

  /**
   * 根据表格包装器的实际高度动态计算 Table 的 scroll.y
   */
  const calculateScrollY = useCallback(() => {
    if (!tableRef.current) return
    const wrapperHeight = tableRef.current.clientHeight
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

  useEffect(() => {
    fetchReviews()
  }, [filters, currentPage, pageSize, sortField, sortOrder])

  useEffect(() => {
    if (dataFetchedRef.current) return
    dataFetchedRef.current = true
    fetchProjects()
    fetchBranches()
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
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  /**
   * 获取商分评审列表
   */
  const fetchReviews = async () => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    try {
      setLoading(true)
      setExpandedRowKeys([])
      const result = await reviewsService.getCommercialReviews({
        mrRecordIds: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : undefined,
        projectIds: filters.projectIds.length > 0 ? filters.projectIds : undefined,
        mrTypes: filters.mrTypes.length > 0 ? filters.mrTypes : undefined,
        reviewStatuses: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : undefined,
        createdByIds: filters.createdByIds.length > 0 ? filters.createdByIds : undefined,
        startDate: filters.plannedCommercialReviewDateRange?.[0]?.toISOString(),
        endDate: filters.plannedCommercialReviewDateRange?.[1]?.toISOString(),
        branchIds: filters.branchIds.length > 0 ? filters.branchIds : undefined,
        status: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2.join(',') : undefined,
        reviewerIds: filters.reviewerIds.length > 0 ? filters.reviewerIds : undefined,
        reviewTimeStart: filters.reviewTimeRange?.[0] ? formatDateToString(filters.reviewTimeRange[0]) : undefined,
        reviewTimeEnd: filters.reviewTimeRange?.[1] ? formatDateToString(filters.reviewTimeRange[1]) : undefined,
        page: currentPage,
        pageSize: pageSize,
        sortField: sortField || undefined,
        sortOrder: sortOrder ? (sortOrder === 'ascend' ? 'asc' : 'desc') : undefined,
      })
      setReviews(result.data)
      setTotal(result.total)
    } catch (error) {
      message.error('获取评审列表失败')
    } finally {
      setLoading(false)
      isFetchingRef.current = false
    }
  }

  const fetchProjects = async () => {
    try {
      const result = await projectsService.getAll({ page: 1, pageSize: 1000 })
      setProjects(result.data)
    } catch (error) {
      message.error('获取项目列表失败')
    }
  }

  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll()
      setBranches(result.data.filter((b: Branch) => b.type === 'COMMERCIAL'))
    } catch (error) {
      message.error('获取分支列表失败')
    }
  }

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
    } catch (error) {
      console.error('获取用户列表失败', error)
    }
  }

  /**
   * 处理表格行展开/收起事件
   */
  const handleExpand = async (expanded: boolean, record: Review & { historyCount?: number }) => {
    const key = record.id
    if (expanded) {
      setExpandedRowKeys([...expandedRowKeys, key])
      if (!historyMap[key] && (record.historyCount || 0) > 0) {
        setHistoryLoadingMap({ ...historyLoadingMap, [key]: true })
        try {
          const history = await reviewsService.getCommercialReviewHistory(
            record.mrRecordId,
            String(record.branchId)
          )
          setHistoryMap({ ...historyMap, [key]: history })
        } catch (error) {
          message.error('加载历史记录失败')
        } finally {
          setHistoryLoadingMap((prev) => ({ ...prev, [key]: false }))
        }
      }
    } else {
      setExpandedRowKeys(expandedRowKeys.filter((k) => k !== key))
    }
  }

  const handleView = (review: Review) => {
    setViewingReview(review)
    setDetailVisible(true)
  }

  // 判断当前用户是否是评审人
  const isCurrentUserReviewer = (review: Review): boolean => {
    if (!user || !review.reviewers || review.reviewers.length === 0) {
      return false
    }
    return review.reviewers.some(
      (r) => r.reviewerId === user.id || 
             r.reviewerId === user.email ||
             r.reviewer?.id === user.id ||
             r.reviewer?.email === user.email
    )
  }

  // 判断评审是否可以进行（当前用户是评审人）
  const canReview = (review: Review): boolean => {
    if (!isCurrentUserReviewer(review)) {
      return false
    }
    const finalStatuses = ['COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_REJECTED', 'COMMERCIAL_REVIEW_PARTIAL_APPROVED', 'COMMERCIAL_MOUSE_RELEASE_APPROVED', 'COMMERCIAL_MOUSE_RELEASE_REJECTED', 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED']
    return !finalStatuses.includes(review.status)
  }

  const handleReview = (review: Review) => {
    setReviewingRecord(review)
    form.resetFields()
    setReviewModalVisible(true)
  }

  const handleReviewSubmit = async (values: { conclusion: ReviewStatus; comment: string }) => {
    if (!reviewingRecord) return
    try {
      setSubmitLoading(true)
      await reviewsService.submitReview(reviewingRecord.id, {
        status: values.conclusion,
        content: values.comment,
      })
      message.success('评审提交成功')
      setReviewModalVisible(false)
      setReviewingRecord(null)
      form.resetFields()
      fetchReviews()
    } catch (error: any) {
      message.error(error.response?.data?.message || '评审提交失败')
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleReviewModalCancel = () => {
    setReviewModalVisible(false)
    setReviewingRecord(null)
    form.resetFields()
  }

  // 获取可创建商分评审的MR列表
  const fetchAvailableMRs = async (keyword?: string) => {
    try {
      const result = await mrService.getAll({ 
        reviewStatus: 'COMMERCIAL_PENDING',
        excludeWithCommercialReview: true,
        keyword,
        pageSize: 100 
      })
      setAvailableMRs(result.data)
    } catch (error) {
      message.error('获取可用MR列表失败')
    }
  }

  const handleMRSearch = async (value: string) => {
    if (value && value.trim()) {
      await fetchAvailableMRs(value.trim())
    }
  }

  const handleOpenCreateModal = async () => {
    await fetchAvailableMRs()
    createForm.resetFields()
    setCreateModalVisible(true)
  }

  const handleCreateModalCancel = () => {
    setCreateModalVisible(false)
    createForm.resetFields()
  }

  const handleCreateCommercialReview = async (values: { mrRecordId: string; reviewerIds: string[] }) => {
    try {
      setCreateLoading(true)
      await reviewsService.createCommercialReview({
        mrRecordId: values.mrRecordId,
        reviewerIds: values.reviewerIds,
      })
      message.success('商分评审创建成功')
      setCreateModalVisible(false)
      createForm.resetFields()
      fetchReviews()
    } catch (error: any) {
      message.error(error.response?.data?.message || '创建失败')
    } finally {
      setCreateLoading(false)
    }
  }

  /**
   * 处理表格变化（排序、分页、筛选）
   */
  const handleTableChange = (pagination: any, _filters: any, sorter: any, extra: any) => {
    const action = extra?.action || ''
    if (action === 'sort') {
      const newSortOrder: SortOrder = sorter?.order || null
      const newSortField = sorter?.field || ''
      setSortField(newSortField)
      setSortOrder(newSortOrder)
      setCurrentPage(1)
    } else if (action === 'paginate' && pagination) {
      const newPage = pagination.current || 1
      const newPageSize = pagination.pageSize || pageSize
      if (newPageSize !== pageSize) {
        setCurrentPage(1)
        setPageSize(newPageSize)
      } else {
        setCurrentPage(newPage)
      }
    }
  }

  /**
   * 渲染 MR 描述
   */
  const renderMRDescription = (mr: MR | undefined, review?: Review & { historyCount?: number }) => {
    if (!mr) return '-'
    const description = mr.description || ''
    const maxLength = 30
    const displayText = description.length > maxLength 
      ? `${description.slice(0, maxLength)}...` 
      : description
    
    const hasHistory = (review?.historyCount || 0) > 0
    const isExpanded = hasHistory && expandedRowKeys.includes(review?.id || '')
    
    const linkElement = (
      <a 
        href={mr.mrUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{ color: '#1890ff' }}
      >
        {displayText || `MR-${mr.id.slice(-6)}`}
      </a>
    )
    
    // 使用 flex 布局确保 MR 链接和展开箭头始终在一行显示，不被截断
    return (
      <span style={{ display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
        {/* 链接部分：使用 overflow hidden 和 text overflow 处理超长文本 */}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {description.length > maxLength ? (
            <Tooltip title={description} placement="topLeft">
              {linkElement}
            </Tooltip>
          ) : (
            linkElement
          )}
        </span>
        {/* 展开/收起箭头：当 MR 有多个商分评审记录时显示，点击可查看历史记录 */}
        {hasHistory && (
          <Tooltip title={isExpanded ? '收起历史记录' : `展开查看历史记录 (${review?.historyCount}条)`}>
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
                flexShrink: 0  // 防止箭头被压缩
              }}
              onMouseEnter={(e) => {
                // 鼠标悬停时添加背景色高亮
                e.currentTarget.style.backgroundColor = '#e6f7ff'
              }}
              onMouseLeave={(e) => {
                // 鼠标移出时移除背景色
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
              onClick={(e) => {
                // 阻止事件冒泡，避免触发行点击或其他操作
                e.stopPropagation()
                if (review) {
                  handleExpand(!isExpanded, review)
                }
              }}
            >
              {isExpanded ? <DownOutlined /> : <RightOutlined />}
            </span>
          </Tooltip>
        )}
      </span>
    )
  }

  // 商分评审页面表格列配置
  const columns: TableColumnsType<Review> = [
    {
      title: 'MR',
      key: 'mrRecord',
      width: 320,  // 与主干评审页面保持一致
      ellipsis: false,  // 关闭默认 ellipsis，由 render 函数内部处理
      filteredValue: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : null,
      filterDropdown: (props: any) => (
        <MRFilterDropdown
          {...props}
          value={filters.mrRecordIds}
          onChange={(values) => {
            setFilters(prev => ({ ...prev, mrRecordIds: values }))
            setCurrentPage(1)
          }}
          placeholder="搜索MR描述关键词"
        />
      ),
      filterIcon: () => getMRFilterIcon(filters.mrRecordIds.length > 0),
      render: (_: any, record: Review & { historyCount?: number }) => renderMRDescription(record.MRRecord, record),
    },
    {
      title: 'MR类型',
      key: 'mrTypes',
      width: 150,
      filteredValue: filters.mrTypes.length > 0 ? filters.mrTypes : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            allowClear
            maxTagCount={1}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 260, marginBottom: 8 }}
          >
            {MR_TYPE_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, mrTypes: [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, mrTypes: selectedKeys || [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.mrTypes.length > 0 ? '#2563eb' : undefined }} />,
      render: (_: any, record: Review) => formatMRTypes(record.MRRecord?.mrTypes),
    },
    {
      title: 'MR状态',
      key: 'mrStatus',
      width: 120,
      filteredValue: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select mode="multiple" allowClear maxTagCount={1} value={selectedKeys} onChange={(values) => setSelectedKeys(values)} style={{ width: 260, marginBottom: 8 }}>
            {REVIEW_STATUS_OPTIONS.map(opt => <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>)}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, reviewStatuses: [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, reviewStatuses: selectedKeys || [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.reviewStatuses.length > 0 ? '#2563eb' : undefined }} />,
      render: (_: any, record: Review) => <Tag color={getStatusColor(record.MRRecord?.reviewStatus)}>{formatReviewStatus(record.MRRecord?.reviewStatus)}</Tag>,
    },
    {
      title: '主干评审人',
      key: 'mainBranchReviewers',
      width: 160,
      ellipsis: true,
      render: (_: any, record: Review) => {
        const reviewers = record.mainBranchReview?.reviewers
        if (!reviewers || reviewers.length === 0) return '-'
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {reviewers.map((r, index) => {
              const reviewer = r.reviewer
              const text = reviewer ? `${reviewer.username} ${reviewer.id}` : r.reviewerId
              return (
                <div key={index} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {text}
                </div>
              )
            })}
          </div>
        )
      },
    },
    {
      title: '主干评审意见',
      key: 'mainBranchContent',
      width: 200,
      ellipsis: true,
      render: (_: any, record: Review) => {
        const content = record.mainBranchReview?.content
        if (!content) return '-'
        return (
          <Tooltip title={content} placement="topLeft">
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
              {content}
            </span>
          </Tooltip>
        )
      },
    },
    {
      title: '创建人',
      key: 'mrCreator',
      width: 160,
      ellipsis: true,
      filteredValue: filters.createdByIds.length > 0 ? filters.createdByIds : null,
      filterDropdown: (props: any) => (
        <UserFilterDropdown {...props} value={filters.createdByIds} onChange={(values) => { setFilters(prev => ({ ...prev, createdByIds: values })); setCurrentPage(1) }} placeholder="搜索姓名或工号" />
      ),
      filterIcon: () => getUserFilterIcon(filters.createdByIds.length > 0),
      render: (_: any, record: Review) => record.MRRecord?.User ? `${record.MRRecord.User.username} ${record.MRRecord.User.id}` : record.MRRecord?.createdBy || '-',
    },
    {
      title: '规划商分评审日期',
      dataIndex: 'plannedCommercialReviewDate',
      key: 'plannedCommercialReviewDate',
      width: 170,
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      sortOrder: sortField === 'plannedCommercialReviewDate' ? sortOrder : undefined,
      filteredValue: filters.plannedCommercialReviewDateRange ? [filters.plannedCommercialReviewDateRange[0].toISOString(), filters.plannedCommercialReviewDateRange[1].toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <RangePicker value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.plannedCommercialReviewDateRange} onChange={(dates) => { if (!dates) { setSelectedKeys([]); return }; setSelectedKeys([dates[0].toISOString(), dates[1].endOf('day').toISOString()]) }} style={{ width: 260, marginBottom: 8 }} placeholder={['开始日期(含)', '结束日期(含)']} />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, plannedCommercialReviewDateRange: null })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, plannedCommercialReviewDateRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] as [dayjs.Dayjs, dayjs.Dayjs] : null })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.plannedCommercialReviewDateRange ? '#2563eb' : undefined }} />,
      render: (_: any, record: Review) => formatDateOnly(record.MRRecord?.plannedCommercialReviewDate),
    },
    {
      title: '评审分支',
      key: 'reviewBranch',
      width: 150,
      ellipsis: true,
      filteredValue: filters.branchIds.length > 0 ? filters.branchIds : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select mode="multiple" allowClear showSearch optionFilterProp="children" maxTagCount="responsive" value={selectedKeys} onChange={(values) => setSelectedKeys(values)} style={{ width: 260, marginBottom: 8 }}>
            {branches.filter(b => b.status === 'ACTIVE').map(b => <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>)}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, branchIds: [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, branchIds: selectedKeys || [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.branchIds.length > 0 ? '#2563eb' : undefined }} />,
      render: (_: any, record: Review) => record.ReviewBranch?.name || '-',
    },
    {
      title: '评审状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      filteredValue: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2 : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select mode="multiple" allowClear maxTagCount={1} value={selectedKeys} onChange={(values) => setSelectedKeys(values)} style={{ width: 260, marginBottom: 8 }}>
            {REVIEW_STATUS_OPTIONS.map(opt => <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>)}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, reviewStatuses2: [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, reviewStatuses2: selectedKeys || [] })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.reviewStatuses2.length > 0 ? '#2563eb' : undefined }} />,
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>,
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: 160,
      filteredValue: filters.reviewerIds.length > 0 ? filters.reviewerIds : null,
      filterDropdown: (props: any) => <UserFilterDropdown {...props} value={filters.reviewerIds} onChange={(values) => { setFilters(prev => ({ ...prev, reviewerIds: values })); setCurrentPage(1) }} placeholder="搜索姓名或工号" />,
      filterIcon: () => getUserFilterIcon(filters.reviewerIds.length > 0),
      render: (_: any, record: Review) => {
        if (!record.reviewers || record.reviewers.length === 0) return '-'
        return <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>{record.reviewers.map((r, index) => { const reviewer = r.reviewer; const text = reviewer ? `${reviewer.username} ${reviewer.id}` : r.reviewerId; return <div key={index} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</div> })}</div>
      },
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: 180,
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      sortOrder: sortField === 'reviewTime' ? sortOrder : undefined,
      filteredValue: filters.reviewTimeRange ? [formatDateToString(filters.reviewTimeRange[0]), formatDateToString(filters.reviewTimeRange[1])] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <RangePicker value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.reviewTimeRange} onChange={(dates) => { if (!dates) { setSelectedKeys([]); return }; setSelectedKeys([formatDateToString(dates[0]), formatDateToString(dates[1])]) }} style={{ width: 280, marginBottom: 8 }} placeholder={['开始日期(含)', '结束日期(含)']} format="YYYY-MM-DD" />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button onClick={() => { clearFilters(); confirm(); setFilters(prev => ({ ...prev, reviewTimeRange: null })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>重置</Button>
            <Button type="primary" onClick={() => { confirm(); setFilters(prev => ({ ...prev, reviewTimeRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0], 'YYYY-MM-DD'), dayjs(selectedKeys[1], 'YYYY-MM-DD')] as [dayjs.Dayjs, dayjs.Dayjs] : null })); setCurrentPage(1) }} size="small" style={{ width: 90 }}>确定</Button>
          </div>
        </div>
      ),
      filterIcon: () => <FilterOutlined style={{ color: filters.reviewTimeRange ? '#2563eb' : undefined }} />,
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right' as const,
      render: (_: any, record: Review) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>查看</Button>
          {canReview(record) && <Button type="link" icon={<EditOutlined />} onClick={() => handleReview(record)}>评审</Button>}
        </Space>
      ),
    },
  ]

  // 历史记录表格列配置
  const historyColumns: TableColumnsType<Review> = [
    { title: '评审状态', dataIndex: 'status', key: 'status', width: 120, render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag> },
    { title: '评审人', key: 'reviewers', width: 150, render: (_: any, record: Review) => record.reviewers?.map(r => r.reviewer?.username || r.reviewerId).join(', ') || '-' },
    { title: '评审时间', dataIndex: 'reviewTime', key: 'reviewTime', width: 150, render: (date: string) => formatDateOnly(date) },
    { title: '评审意见', dataIndex: 'content', key: 'content', width: 300, ellipsis: true, render: (content: string) => content || '-' },
    { title: '操作', key: 'action', width: 80, render: (_: any, record: Review) => <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>查看</Button> },
  ]

  const renderSkeleton = () => (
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
          <div className="skeleton-cell" style={{ width: 150 }} />
          <div className="skeleton-cell" style={{ width: 180 }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
      </svg>
      <h3 className="empty-state-title">暂无商分评审记录</h3>
      <p className="empty-state-description">评审记录在创建MR时自动生成，请先创建MR</p>
    </div>
  )

  return (
    <div className={`reviews-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="reviews-header">
        <div className="reviews-header-left">
          <svg className="reviews-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="reviews-title">商分评审</h1>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreateModal}>添加商分评审</Button>
      </div>

      <div className="reviews-filter-bar">
        <Select mode="multiple" placeholder="筛选项目" value={filters.projectIds} onChange={(values) => { setFilters(prev => ({ ...prev, projectIds: values })); setCurrentPage(1) }} options={projects.map((p) => ({ label: p.name, value: p.id }))} style={{ minWidth: 300, maxWidth: 500 }} allowClear maxTagCount={3} maxTagPlaceholder={(omittedValues) => `+${omittedValues.length} 项`} />
      </div>

      <div className="reviews-table-wrapper" style={{ marginTop: 0 }} ref={tableRef}>
        {loading ? renderSkeleton() : (
          <Table
            key={tableKey}
            className="reviews-table"
            columns={columns}
            dataSource={reviews}
            rowKey="id"
            loading={false}
            size="small"
            onChange={handleTableChange}
            expandable={{
              expandedRowKeys,
              onExpand: () => {},
              rowExpandable: () => true,
              // 使用 showExpandColumn: false 隐藏默认展开图标列，改用 MR 列的自定义箭头
              showExpandColumn: false,
              expandedRowRender: (record: any) => {
                const key = record.id as string
                const history = historyMap[key] || []
                const loading = historyLoadingMap[key]
                return (
                  <div style={{ padding: '12px 16px', background: '#f0f5ff', borderRadius: '8px', margin: '8px 0', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '12px', color: '#1d39c4' }}>历史评审记录 ({history.length}条)</div>
                    <Table columns={historyColumns} dataSource={history} rowKey="id" loading={loading} pagination={false} size="small" bordered={false} style={{ background: 'transparent' }} scroll={{ x: 'max-content' }} />
                  </div>
                )
              },
            }}
            pagination={{ current: currentPage, pageSize: pageSize, total: total, showSizeChanger: true, pageSizeOptions: ['10', '20', '50', '100'], showTotal: (total) => `共 ${total} 条` }}
            scroll={{ x: 2200, y: scrollY }}
            locale={{ emptyText: renderEmptyState() }}
          />
        )}
      </div>

      {/* 评审详情模态框 */}
      <Modal className="reviews-modal" title={null} open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={600} closable={true}>
        {viewingReview && (
          <div className="review-detail">
            <div className="review-detail-item"><div className="review-detail-label">项目</div><div className="review-detail-value">{viewingReview.MRRecord?.Project?.name || '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">MR</div><div className="review-detail-value">{viewingReview.MRRecord ? renderMRDescription(viewingReview.MRRecord) : '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">MR类型</div><div className="review-detail-value">{formatMRTypes(viewingReview.MRRecord?.mrTypes)}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">MR状态</div><div className="review-detail-value"><Tag color={getStatusColor(viewingReview.MRRecord?.reviewStatus)}>{formatReviewStatus(viewingReview.MRRecord?.reviewStatus)}</Tag></div></div>
            <div className="review-detail-item"><div className="review-detail-label">评审分支</div><div className="review-detail-value">{viewingReview.ReviewBranch?.name || '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">创建人</div><div className="review-detail-value">{viewingReview.MRRecord?.User ? `${viewingReview.MRRecord.User.username} ${viewingReview.MRRecord.User.id}` : viewingReview.MRRecord?.createdBy || '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">评审人</div><div className="review-detail-value">{viewingReview.reviewers?.map(r => r.reviewer ? `${r.reviewer.username} ${r.reviewer.id}` : r.reviewerId).join(', ') || '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">评审状态</div><div className="review-detail-value"><Tag color={getStatusColor(viewingReview.status)}>{formatReviewStatus(viewingReview.status)}</Tag></div></div>
            <div className="review-detail-item"><div className="review-detail-label">评审意见</div><div className="review-detail-value">{viewingReview.content || '-'}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">评审时间</div><div className="review-detail-value">{formatDateOnly(viewingReview.reviewTime)}</div></div>
            <div className="review-detail-item"><div className="review-detail-label">创建时间</div><div className="review-detail-value">{formatDate(viewingReview.createdAt)}</div></div>
          </div>
        )}
      </Modal>

      {/* 评审提交模态框 */}
      <Modal className="reviews-modal" title={null} open={reviewModalVisible} onCancel={handleReviewModalCancel} onOk={() => form.submit()} confirmLoading={submitLoading} width={560} okText="提交" cancelText="取消" closable={true} maskClosable={false}>
        <Form form={form} layout="vertical" onFinish={handleReviewSubmit} autoComplete="off">
          <Form.Item name="conclusion" label="评审结论" rules={[{ required: true, message: '请选择评审结论' }]}>
            <Radio.Group>
              {COMMERCIAL_REVIEW_OPTIONS.map(option => <Radio key={option.value} value={option.value}>{option.label}</Radio>)}
            </Radio.Group>
          </Form.Item>
          <Form.Item name="comment" label="评审意见" rules={[{ required: true, message: '请输入评审意见' }, { min: 1, message: '评审意见不能为空' }, { max: 2000, message: '评审意见最多2000字符' }]}>
            <TextArea rows={4} placeholder="请输入评审意见..." showCount maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 添加商分评审模态框 */}
      <Modal className="reviews-modal" title={null} open={createModalVisible} onCancel={handleCreateModalCancel} onOk={() => createForm.submit()} confirmLoading={createLoading} width={600} okText="创建" cancelText="取消" closable={true} maskClosable={false}>
        <Form form={createForm} layout="vertical" onFinish={handleCreateCommercialReview} autoComplete="off">
          <Form.Item name="mrRecordId" label="选择MR" rules={[{ required: true, message: '请选择MR' }]}>
            <Select placeholder="输入关键词搜索MR" showSearch onSearch={handleMRSearch} filterOption={false}>
              {availableMRs.map(mr => <Select.Option key={mr.id} value={mr.id}>MR-{mr.id.slice(-6)} - {mr.description?.slice(0, 30) || '无描述'}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="reviewerIds" label="评审人" rules={[{ required: true, message: '请选择评审人' }]}>
            <Select mode="multiple" placeholder="请选择评审人" showSearch optionFilterProp="children">
              {users.map(user => <Select.Option key={user.email} value={user.email}>{user.username} ({user.id})</Select.Option>)}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CommercialReviewsPage
