import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio, DatePicker, Spin, type TableColumnsType } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { EyeOutlined, FilterOutlined, EditOutlined, RightOutlined, DownOutlined, UserSwitchOutlined, DownloadOutlined } from '@ant-design/icons'
import * as XLSX from 'xlsx'
import dayjs from 'dayjs'
import { reviewsService } from '../services/reviews.service'
// [2026-04-20] 导入用户服务，用于转他人功能搜索用户
import { usersService } from '../services/users.service'
// [2026-04-08] 移除项目筛选功能，不再需要导入 projectsService
// import { projectsService } from '../services/projects.service'
import { branchesService } from '../services/branches.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, ReviewStatus, Project, Branch, User } from '../types'
import { REVIEW_STATUS_OPTIONS, MR_TYPE_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus, formatMRTypes, formatDateOnly, formatArOrDtsNumbers, formatImpactFactors } from '../utils/formatters'
import { getRoleLabel } from '../utils/roleMapping'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'
import { DateRangeFilterDropdown } from '../components/DateRangeFilterDropdown'
import { TextFilterDropdown } from '../components/TextFilterDropdown'
import { buildCommercialReviewExportSheets } from './commercialReviews.utils'
import './CommercialReviews.css'
import { problemTagService, type ProblemTag } from '../services/problemTag.service'
import { MarkdownPreview } from '../components/MarkdownEditor'
import ArOrDtsNumbersRenderer from '../components/ArOrDtsNumbersRenderer'

const { TextArea } = Input
const { RangePicker } = DatePicker

/**
 * 将 dayjs 日期对象格式化为 YYYY-MM-DD 字符串
 * 用于评审时间筛选，确保只比较日期部分
 */
const formatDateToString = (date: dayjs.Dayjs): string => date.format('YYYY-MM-DD')

// 允许撤回评审的商分 MR 状态列表：仅当 MR 处于这三种商分评审终态时才显示撤回按钮
const ALLOWED_WITHDRAW_MR_STATUSES = [
  'COMMERCIAL_REVIEW_APPROVED',
  'COMMERCIAL_REVIEW_REJECTED',
  'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
]

// 商分评审结论选项
const COMMERCIAL_REVIEW_OPTIONS = [
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
]

// 商分评审页面-评审状态筛选项
const COMMERCIAL_REVIEW_STATUS_FILTER_OPTIONS = [
  { label: '商分待评审', value: 'COMMERCIAL_PENDING' },
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
]

// [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
// 表头筛选状态类型
interface ColumnFilters {
  mrRecordIds: string[]
  mrTypes: string[]
  impactFactors: string[]
  reviewStatuses: string[]
  createdByIds: string[]
  plannedCommercialReviewDateRange: [dayjs.Dayjs, dayjs.Dayjs] | null
  branchIds: string[]
  reviewStatuses2: string[]
  reviewerIds: string[]
  reviewTimeRange: [dayjs.Dayjs, dayjs.Dayjs] | null
  arOrDtsNumber: string
}

/**
 * 判断商分评审记录是否已经评审过
 * 商分评审状态不是 COMMERCIAL_PENDING 即视为已评审
 * [2026-04-14] 提取为模块级函数，方便单元测试
 */
export function isReviewed(review: Review): boolean {
  return review.status !== 'COMMERCIAL_PENDING'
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
  const [viewingReview, setViewingReview] = useState<Review | null>(null)
  const [reviewingRecord, setReviewingRecord] = useState<Review | null>(null)
  const [form] = Form.useForm()
  const [submitLoading, setSubmitLoading] = useState(false)
  // 撤回评审按钮的 loading 状态
  const [withdrawLoading, setWithdrawLoading] = useState(false)

  // [2026-04-20] 转他人评审相关状态
  const [transferModalVisible, setTransferModalVisible] = useState(false)
  const [transferringRecord, setTransferringRecord] = useState<Review | null>(null)
  const [transferLoading, setTransferLoading] = useState(false)
  const [transferCandidateUsers, setTransferCandidateUsers] = useState<User[]>([])
  const [transferSearchLoading, setTransferSearchLoading] = useState(false)
  const [transferForm] = Form.useForm()
  const transferSearchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [historyMap, setHistoryMap] = useState<Record<string, Review[]>>({})
  const [historyLoadingMap, setHistoryLoadingMap] = useState<Record<string, boolean>>({})
  // 问题标签列表，用于在查看详情中显示问题标签名称
  const [problemTags, setProblemTags] = useState<ProblemTag[]>([])
  
  // 排序状态
  const [sortField, setSortField] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)
  
  // [2026-04-08] 移除项目筛选功能：删除 projectIds 初始值
  // 表头筛选状态
  const [filters, setFilters] = useState<ColumnFilters>({
    mrRecordIds: [],
    mrTypes: [],
    impactFactors: [],
    reviewStatuses: [],
    createdByIds: [],
    plannedCommercialReviewDateRange: null,
    branchIds: [],
    reviewStatuses2: [],
    reviewerIds: [],
    reviewTimeRange: null,
    arOrDtsNumber: '',
  })
  
  // [2026-04-08] 移除项目筛选功能：删除 projects state
  const [branches, setBranches] = useState<Branch[]>([])

  const isFetchingRef = useRef(false)
  const dataFetchedRef = useRef(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableKey, setTableKey] = useState(0)
  const [scrollY, setScrollY] = useState<number | string>('calc(100vh - 380px)')
  // Excel 导出按钮的 loading 状态
  const [exporting, setExporting] = useState(false)

  // [2026-05-15] 导出商分评审列表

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

  // [2026-04-08] 移除项目筛选功能：删除 fetchProjects() 调用
  useEffect(() => {
    if (dataFetchedRef.current) return
    dataFetchedRef.current = true
    fetchBranches()
    fetchProblemTags()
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
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
      const result = await reviewsService.getCommercialReviews({
        mrRecordIds: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : undefined,
        mrTypes: filters.mrTypes.length > 0 ? filters.mrTypes : undefined,
        impactFactors: filters.impactFactors.length > 0 ? filters.impactFactors : undefined,
        reviewStatuses: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : undefined,
        createdByIds: filters.createdByIds.length > 0 ? filters.createdByIds : undefined,
        startDate: filters.plannedCommercialReviewDateRange?.[0]?.toISOString(),
        endDate: filters.plannedCommercialReviewDateRange?.[1]?.toISOString(),
        branchIds: filters.branchIds.length > 0 ? filters.branchIds : undefined,
        status: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2.join(',') : undefined,
        reviewerIds: filters.reviewerIds.length > 0 ? filters.reviewerIds : undefined,
        reviewTimeStart: filters.reviewTimeRange?.[0] ? formatDateToString(filters.reviewTimeRange[0]) : undefined,
        reviewTimeEnd: filters.reviewTimeRange?.[1] ? formatDateToString(filters.reviewTimeRange[1]) : undefined,
        arOrDtsNumber: filters.arOrDtsNumber || undefined,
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

  // [2026-04-08] 移除项目筛选功能：删除 fetchProjects 函数

  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll()
      setBranches(result.data.filter((b: Branch) => b.type === 'COMMERCIAL'))
    } catch (error) {
      message.error('获取分支列表失败')
    }
  }

  const fetchProblemTags = async () => {
    try {
      const result = await problemTagService.getProblemTags({ pageSize: 1000 })
      setProblemTags(result.data)
    } catch (error) {
      console.error('加载问题标签失败:', error)
    }
  }

  /**
   * 处理表格行展开/收起事件
   */
  const handleExpand = async (expanded: boolean, record: Review & { historyCount?: number }) => {
    const key = record.id
    if (expanded) {
      setExpandedRowKeys([...expandedRowKeys, key])
      if (!historyMap[key]) {
        setHistoryLoadingMap({ ...historyLoadingMap, [key]: true })
        try {
          const [commercialRes, mainBranchRes] = await Promise.allSettled([
            reviewsService.getCommercialReviewHistory(record.mrRecordId, String(record.branchId)),
            reviewsService.getMainBranchReviewHistory(record.mrRecordId, true),
          ])
          const commercialHistory = commercialRes.status === 'fulfilled' ? commercialRes.value : []
          const mainBranchHistory = mainBranchRes.status === 'fulfilled' ? mainBranchRes.value : []
          const merged = [...commercialHistory, ...mainBranchHistory].sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
            return timeB - timeA
          })
          setHistoryMap({ ...historyMap, [key]: merged })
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
    // 已归档或进入小白鼠发布阶段的评审记录不能再修改商分评审结论
    const finalStatuses = ['ARCHIVED', 'COMMERCIAL_MOUSE_RELEASE_APPROVED', 'COMMERCIAL_MOUSE_RELEASE_REJECTED', 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED']
    return !finalStatuses.includes(review.status)
  }

  const handleReview = (review: Review) => {
    setReviewingRecord(review)
    // 如果已经评审过，回显已有的评审结论和意见，供修改
    if (isReviewed(review)) {
      form.setFieldsValue({
        conclusion: review.status,
        comment: review.content || '',
      })
    } else {
      form.resetFields()
    }
    setReviewModalVisible(true)
  }

  const handleReviewSubmit = async (values: { conclusion: ReviewStatus; comment: string }) => {
    if (!reviewingRecord) return
    try {
      setSubmitLoading(true)
      // [2026-04-17] 根据当前记录状态调用不同接口：
      // 待评审 → review（首次评审），已评审 → modifyConclusion（修改结论）
      const apiMethod = isReviewed(reviewingRecord)
        ? reviewsService.modifyConclusion
        : reviewsService.review
      await apiMethod(reviewingRecord.id, {
        status: values.conclusion,
        content: values.comment,
      })
      message.success(isReviewed(reviewingRecord) ? '修改结论成功' : '评审提交成功')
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

  /**
   * 处理撤回评审
   * 不校验表单，直接弹出二次确认框，确认后调用后端接口
   * 将 ReviewRecord 和 MRRecord 的状态重置为商分待评审，清空 reviewTime 和 content
   */
  const handleWithdrawReview = () => {
    if (!reviewingRecord) return

    Modal.confirm({
      title: '提示',
      content: '撤回评审后将清空结论和评审意见，是否继续',
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        try {
          setWithdrawLoading(true)
          await reviewsService.withdrawReview(reviewingRecord.id)
          message.success('撤回评审成功')
          setReviewModalVisible(false)
          setReviewingRecord(null)
          form.resetFields()
          fetchReviews()
        } catch (error: any) {
          message.error(error.response?.data?.message || '撤回评审失败')
        } finally {
          setWithdrawLoading(false)
        }
      },
    })
  }

  // [2026-04-20] 判断当前用户是否可以转移评审（当前用户是评审人且记录处于待评审状态）
  const canTransfer = (review: Review): boolean => {
    if (!isCurrentUserReviewer(review)) {
      return false
    }
    // 只有待评审状态（商分为 COMMERCIAL_PENDING）才能转移评审
    return review.status === 'COMMERCIAL_PENDING'
  }

  // [2026-04-20] 打开转他人模态框
  const handleTransfer = (review: Review) => {
    setTransferringRecord(review)
    setTransferCandidateUsers([])
    transferForm.resetFields()
    setTransferModalVisible(true)
  }

  // [2026-04-20] 关闭转他人模态框
  const handleTransferCancel = () => {
    setTransferModalVisible(false)
    setTransferringRecord(null)
    transferForm.resetFields()
    setTransferCandidateUsers([])
    if (transferSearchTimeoutRef.current) {
      clearTimeout(transferSearchTimeoutRef.current)
    }
  }

  // [2026-04-20] 搜索可转移的用户（远程搜索，300ms 防抖）
  const searchTransferUsers = useCallback(async (keyword: string) => {
    if (!keyword || keyword.length < 1) {
      setTransferCandidateUsers([])
      return
    }
    try {
      setTransferSearchLoading(true)
      const result = await usersService.getAll({ keyword, pageSize: 100 })
      setTransferCandidateUsers(result.data)
    } catch (error) {
      console.error('搜索用户失败:', error)
      setTransferCandidateUsers([])
    } finally {
      setTransferSearchLoading(false)
    }
  }, [])

  // [2026-04-20] 处理搜索输入变化
  const handleTransferSearch = useCallback((keyword: string) => {
    if (transferSearchTimeoutRef.current) {
      clearTimeout(transferSearchTimeoutRef.current)
    }
    transferSearchTimeoutRef.current = setTimeout(() => {
      searchTransferUsers(keyword)
    }, 300)
  }, [searchTransferUsers])

  // [2026-04-20] 提交转他人评审
  const handleTransferSubmit = async (values: { newReviewerId: string }) => {
    if (!transferringRecord) return
    try {
      setTransferLoading(true)
      await reviewsService.transferReview(transferringRecord.id, {
        newReviewerId: values.newReviewerId,
      })
      message.success('转移评审成功')
      setTransferModalVisible(false)
      setTransferringRecord(null)
      transferForm.resetFields()
      setTransferCandidateUsers([])
      fetchReviews()
    } catch (error: any) {
      message.error(error.response?.data?.message || '转移评审失败')
    } finally {
      setTransferLoading(false)
    }
  }

  /**
   * 导出商分评审列表为 Excel
   * 携带当前页面所有表头过滤条件，后端不分页返回完整数据
   * 按分支（ReviewBranch.name）分 sheet，每个分支一个 sheet 页
   *
   * [2026-05-15] 新增导出功能
   */
  const handleExportExcel = async () => {
    setExporting(true)
    try {
      // 调用导出接口，携带与列表查询完全一致的过滤条件
      const data = await reviewsService.exportCommercialReviews({
        mrRecordIds: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : undefined,
        mrTypes: filters.mrTypes.length > 0 ? filters.mrTypes : undefined,
        impactFactors: filters.impactFactors.length > 0 ? filters.impactFactors : undefined,
        reviewStatuses: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : undefined,
        createdByIds: filters.createdByIds.length > 0 ? filters.createdByIds : undefined,
        startDate: filters.plannedCommercialReviewDateRange?.[0]?.toISOString(),
        endDate: filters.plannedCommercialReviewDateRange?.[1]?.toISOString(),
        branchIds: filters.branchIds.length > 0 ? filters.branchIds : undefined,
        status: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2.join(',') : undefined,
        reviewerIds: filters.reviewerIds.length > 0 ? filters.reviewerIds : undefined,
        // 评审时间筛选：只发送日期部分（YYYY-MM-DD），后端按日期比较
        reviewTimeStart: filters.reviewTimeRange?.[0] ? formatDateToString(filters.reviewTimeRange[0]) : undefined,
        reviewTimeEnd: filters.reviewTimeRange?.[1] ? formatDateToString(filters.reviewTimeRange[1]) : undefined,
        arOrDtsNumber: filters.arOrDtsNumber || undefined,
        sortField: sortField || undefined,
        sortOrder: sortOrder ? (sortOrder === 'ascend' ? 'asc' : 'desc') : undefined,
      })

      if (!data || data.length === 0) {
        message.warning('暂无数据可导出')
        return
      }

      // 使用工具函数按分支分组组装 AOA 数据
      const sheets = buildCommercialReviewExportSheets(data)
      const workbook = XLSX.utils.book_new()

      // 每个分支一个 sheet
      for (const [sheetName, aoa] of Object.entries(sheets)) {
        const worksheet = XLSX.utils.aoa_to_sheet(aoa)
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
      }

      const fileName = `商分评审_${dayjs().format('YYYYMMDD')}.xlsx`
      XLSX.writeFile(workbook, fileName)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    } finally {
      setExporting(false)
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
    
    // 所有 MR 都允许展开查看历史，因为主干和商分都可能有历史记录
    const hasHistory = true
    const isExpanded = hasHistory && expandedRowKeys.includes(review?.id || '')

    // 已加载的历史记录条数（包含商分和主干），用于在 Tooltip 中展示准确数量
    const loadedHistory = review ? historyMap[review.id] : undefined
    const tooltipTitle = isExpanded
      ? '收起历史记录'
      : loadedHistory !== undefined
        ? `展开查看历史记录 (${loadedHistory.length}条)`
        : '展开查看历史记录'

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
        {/* 展开/收起箭头：点击可查看该 MR 的商分 + 主干历史评审记录 */}
        {hasHistory && (
          <Tooltip title={tooltipTitle}>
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

  /**
   * 以下各列使用受控筛选框架，屏蔽点击外部自动关闭的行为。
   * 筛选面板仅允许通过点击【确定】、【重置】或表头筛选图标来关闭。
   */

  // AR/DTS 编号列：文本输入型实时筛选
  const arOrDtsNumberColumnFilter = useControlledFilterColumn({
    filteredValue: filters.arOrDtsNumber ? [filters.arOrDtsNumber] : null,
    filterIcon: <FilterOutlined style={{ color: filters.arOrDtsNumber ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown
        {...props}
        placeholder="搜索AR/DTS编号（≥2字自动搜索）"
        minLength={2}
        debounceMs={300}
        onChange={(val) => {
          setFilters(prev => ({ ...prev, arOrDtsNumber: val }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // MR列：使用 MRFilterDropdown 的远程搜索多选筛选
  const mrColumnFilter = useControlledFilterColumn({
    filteredValue: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : null,
    filterIcon: getMRFilterIcon(filters.mrRecordIds.length > 0),
    renderContent: (props) => (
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
  })

  // MR类型列：多选下拉型受控筛选（固定选项）
  const mrTypeColumnFilter = useControlledFilterColumn({
    filteredValue: filters.mrTypes.length > 0 ? filters.mrTypes : null,
    filterIcon: <FilterOutlined style={{ color: filters.mrTypes.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择MR类型"
        width={260}
        options={MR_TYPE_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, mrTypes: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 影响因素列：多选下拉型受控筛选（固定选项）
  const impactFactorColumnFilter = useControlledFilterColumn({
    filteredValue: filters.impactFactors.length > 0 ? filters.impactFactors : null,
    filterIcon: <FilterOutlined style={{ color: filters.impactFactors.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择影响因素"
        width={260}
        options={IMPACT_FACTOR_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, impactFactors: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // MR状态列：多选下拉型受控筛选（固定选项）
  const mrStatusColumnFilter = useControlledFilterColumn({
    filteredValue: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : null,
    filterIcon: <FilterOutlined style={{ color: filters.reviewStatuses.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择MR状态"
        width={260}
        options={REVIEW_STATUS_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, reviewStatuses: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 创建人列：使用 UserFilterDropdown 的远程搜索多选筛选
  const creatorColumnFilter = useControlledFilterColumn({
    filteredValue: filters.createdByIds.length > 0 ? filters.createdByIds : null,
    filterIcon: getUserFilterIcon(filters.createdByIds.length > 0),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={filters.createdByIds}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, createdByIds: values }))
          setCurrentPage(1)
        }}
        placeholder="搜索姓名或工号"
      />
    ),
  })

  // 规划商分评审日期列：日期范围型受控筛选
  const commercialDateColumnFilter = useControlledFilterColumn({
    filteredValue: filters.plannedCommercialReviewDateRange
      ? [filters.plannedCommercialReviewDateRange[0].toISOString(), filters.plannedCommercialReviewDateRange[1].toISOString()]
      : null,
    filterIcon: <FilterOutlined style={{ color: filters.plannedCommercialReviewDateRange ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <DateRangeFilterDropdown
        {...props}
        placeholder={['开始日期(含)', '结束日期(含)']}
        width={260}
        onChange={(dates) => {
          setFilters(prev => ({
            ...prev,
            plannedCommercialReviewDateRange: dates
              ? ([dayjs(dates[0]), dayjs(dates[1])] as [dayjs.Dayjs, dayjs.Dayjs])
              : null,
          }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 评审分支列：多选下拉型受控筛选（动态选项，仅 ACTIVE）
  const branchColumnFilter = useControlledFilterColumn({
    filteredValue: filters.branchIds.length > 0 ? filters.branchIds : null,
    filterIcon: <FilterOutlined style={{ color: filters.branchIds.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择分支"
        width={260}
        options={branches.filter((b) => b.status === 'ACTIVE').map((b) => ({ label: b.name, value: b.id }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, branchIds: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 评审状态列：多选下拉型受控筛选（固定选项）
  const reviewStatusColumnFilter = useControlledFilterColumn({
    filteredValue: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2 : null,
    filterIcon: <FilterOutlined style={{ color: filters.reviewStatuses2.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择评审状态"
        width={260}
        options={COMMERCIAL_REVIEW_STATUS_FILTER_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, reviewStatuses2: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 评审人列：使用 UserFilterDropdown 的远程搜索多选筛选
  const reviewerColumnFilter = useControlledFilterColumn({
    filteredValue: filters.reviewerIds.length > 0 ? filters.reviewerIds : null,
    filterIcon: getUserFilterIcon(filters.reviewerIds.length > 0),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={filters.reviewerIds}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, reviewerIds: values }))
          setCurrentPage(1)
        }}
        placeholder="搜索姓名或工号"
      />
    ),
  })

  // 评审时间列：日期范围型受控筛选（仅日期，不含时间）
  const reviewTimeColumnFilter = useControlledFilterColumn({
    filteredValue: filters.reviewTimeRange
      ? [formatDateToString(filters.reviewTimeRange[0]), formatDateToString(filters.reviewTimeRange[1])]
      : null,
    filterIcon: <FilterOutlined style={{ color: filters.reviewTimeRange ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <DateRangeFilterDropdown
        {...props}
        placeholder={['开始日期(含)', '结束日期(含)']}
        width={280}
        format="YYYY-MM-DD"
        dateOnly
        onChange={(dates) => {
          setFilters(prev => ({
            ...prev,
            reviewTimeRange: dates
              ? ([dayjs(dates[0], 'YYYY-MM-DD'), dayjs(dates[1], 'YYYY-MM-DD')] as [dayjs.Dayjs, dayjs.Dayjs])
              : null,
          }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // 商分评审页面表格列配置
  const columns: TableColumnsType<Review> = [
    {
      title: 'AR/DTS编号',
      key: 'arOrDtsNumbers',
      width: 150,
      // 展开受控筛选项
      ...arOrDtsNumberColumnFilter,
      render: (_: any, record: Review) => <ArOrDtsNumbersRenderer numbers={record.MRRecord?.arOrDtsNumbers} />,
    },
    {
      title: 'MR',
      key: 'mrRecord',
      width: 320,  // 与主干评审页面保持一致
      ellipsis: false,  // 关闭默认 ellipsis，由 render 函数内部处理
      // 展开受控筛选项
      ...mrColumnFilter,
      render: (_: any, record: Review & { historyCount?: number }) => renderMRDescription(record.MRRecord, record),
    },
    {
      title: 'MR类型',
      key: 'mrTypes',
      width: 150,
      // 展开受控筛选项
      ...mrTypeColumnFilter,
      render: (_: any, record: Review) => formatMRTypes(record.MRRecord?.mrTypes),
    },
    {
      title: '影响因素',
      key: 'impactFactors',
      width: 150,
      // 展开受控筛选项
      ...impactFactorColumnFilter,
      render: (_: any, record: Review) => formatImpactFactors(record.MRRecord?.impactFactors),
    },
    {
      title: 'MR状态',
      key: 'mrStatus',
      width: 160,
      // 展开受控筛选项
      ...mrStatusColumnFilter,
      render: (_: any, record: Review) => {
        const status = record.MRRecord?.reviewStatus
        return <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>
      },
    },

    {
      title: '创建人',
      key: 'mrCreator',
      width: 160,
      ellipsis: true,
      // 展开受控筛选项
      ...creatorColumnFilter,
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
      // 展开受控筛选项
      ...commercialDateColumnFilter,
      render: (_: any, record: Review) => formatDateOnly(record.MRRecord?.plannedCommercialReviewDate),
    },
    {
      title: '评审分支',
      key: 'reviewBranch',
      width: 150,
      ellipsis: true,
      // 展开受控筛选项
      ...branchColumnFilter,
      render: (_: any, record: Review) => record.ReviewBranch?.name || '-',
    },
    {
      title: '评审状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      // 展开受控筛选项
      ...reviewStatusColumnFilter,
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>,
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: 280,
      // 展开受控筛选项
      ...reviewerColumnFilter,
      render: (_: any, record: Review) => {
        if (!record.reviewers || record.reviewers.length === 0) return '-'
        const first = record.reviewers[0]
        const firstText = first.reviewer
          ? `${first.reviewer.username} ${first.reviewer.id}（${getRoleLabel(first.reviewer.role)}）`
          : first.reviewerId
        if (record.reviewers.length === 1) {
          return (
            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {firstText}
            </div>
          )
        }
        const tooltipContent = record.reviewers.map((r) => {
          return r.reviewer
            ? `${r.reviewer.username} ${r.reviewer.id}（${getRoleLabel(r.reviewer.role)}）`
            : r.reviewerId
        }).join('\n')
        return (
          <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{tooltipContent}</div>} placement="topLeft">
            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {firstText}
              <span style={{ color: '#1890ff', marginLeft: 4 }}>+{record.reviewers.length - 1}</span>
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: 220,
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      sortOrder: sortField === 'reviewTime' ? sortOrder : undefined,
      // 展开受控筛选项
      ...reviewTimeColumnFilter,
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      fixed: 'right' as const,
      render: (_: any, record: Review) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>查看</Button>
          {canReview(record) && (
            <Button type="link" icon={<EditOutlined />} onClick={() => handleReview(record)}>
              {isReviewed(record) ? '修改结论' : '评审'}
            </Button>
          )}
          {/* [2026-04-20] 转他人按钮：当前用户是评审人且记录处于待评审状态时显示 */}
          {canTransfer(record) && (
            <Button
              type="link"
              icon={<UserSwitchOutlined />}
              onClick={() => handleTransfer(record)}
            >
              转他人
            </Button>
          )}
        </Space>
      ),
    },
  ]

  // 历史记录表格列配置
  const historyColumns: TableColumnsType<Review> = [
    { title: '评审分支', key: 'reviewBranch', width: 150, render: (_: any, record: Review) => {
      if (record.ReviewBranch?.name) return record.ReviewBranch.name
      if (record.branchType === 'HIONE_MAIN') return '主干'
      if (record.branchType === 'COMMERCIAL') return '商分'
      return record.branchType || '-'
    } },
    { title: '评审状态', dataIndex: 'status', key: 'status', width: 120, render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag> },
    { title: '评审人', key: 'reviewers', width: 180, render: (_: any, record: Review) => {
      if (!record.reviewers || record.reviewers.length === 0) return '-'
      const first = record.reviewers[0]
      const firstText = first.reviewer ? `${first.reviewer.username}（${getRoleLabel(first.reviewer.role)}）` : first.reviewerId
      if (record.reviewers.length === 1) {
        return <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{firstText}</div>
      }
      const tooltipContent = record.reviewers.map((r) => {
        return r.reviewer ? `${r.reviewer.username}（${getRoleLabel(r.reviewer.role)}）` : r.reviewerId
      }).join('\n')
      return (
        <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{tooltipContent}</div>} placement="topLeft">
          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {firstText}
            <span style={{ color: '#1890ff', marginLeft: 4 }}>+{record.reviewers.length - 1}</span>
          </div>
        </Tooltip>
      )
    } },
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
    <div className="reviews-container">
      <div className="reviews-header">
        <div className="reviews-header-left">
          <svg className="reviews-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="reviews-title">商分评审</h1>
        </div>
        <div className="reviews-header-actions">
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            loading={exporting}
            onClick={handleExportExcel}
          >
            导出 Excel
          </Button>
        </div>
      </div>

      {/* [2026-04-08] 移除项目筛选功能：删除项目筛选区域 */}

      <div className="reviews-table-wrapper" style={{ marginTop: 0 }} ref={tableRef}>
        {/* Table 始终挂载，避免 skeleton ↔ Table 条件切换导致卸载/重新挂载，
         * 从而保持横向滚动位置不丢失。 */}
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
          scroll={{ x: 2600, y: scrollY }}
          locale={{ emptyText: renderEmptyState() }}
        />
        {/* loading 时用绝对定位遮罩层显示骨架屏，Table 保持挂载状态。 */}
        {loading && (
          <div className="table-skeleton-overlay">
            {renderSkeleton()}
          </div>
        )}
      </div>

      {/* 评审详情模态框 */}
      <Modal className="commercial-reviews-modal" title={null} open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={1400} closable={true}>
        {viewingReview && (
          <div className="review-detail">
            <div className="review-detail-section">MR 基本信息</div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR编号</div>
              <div className="review-detail-value">MR-{viewingReview.MRRecord?.id}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">项目</div>
              <div className="review-detail-value">{viewingReview.MRRecord?.Project?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">AR/DTS编号</div>
              <div className="review-detail-value">{formatArOrDtsNumbers(viewingReview.MRRecord?.arOrDtsNumbers)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR类型</div>
              <div className="review-detail-value">{formatMRTypes(viewingReview.MRRecord?.mrTypes)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR状态</div>
              <div className="review-detail-value">
                <Tag color={getStatusColor(viewingReview.MRRecord?.reviewStatus)}>{formatReviewStatus(viewingReview.MRRecord?.reviewStatus)}</Tag>
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">问题标签</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.problemTagIds && viewingReview.MRRecord.problemTagIds.length > 0 ? (
                  <Space size="small" wrap>
                    {viewingReview.MRRecord.problemTagIds.map(id => {
                      const tag = problemTags.find(t => t.id === String(id))
                      return <Tag key={id} color="orange">{tag?.name || String(id)}</Tag>
                    })}
                  </Space>
                ) : '-'}
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">规划商评日期</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.MRRecord?.plannedCommercialReviewDate)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">规划主干评审日期</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.MRRecord?.plannedMainReviewDate)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">创建人</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.User ? `${viewingReview.MRRecord.User.username} ${viewingReview.MRRecord.User.id}` : viewingReview.MRRecord?.createdBy || '-'}
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">创建时间</div>
              <div className="review-detail-value">{formatDate(viewingReview.MRRecord?.createdAt)}</div>
            </div>
            <div className="review-detail-item full-width">
              <div className="review-detail-label">描述</div>
              <div className="review-detail-value">{viewingReview.MRRecord?.description || '-'}</div>
            </div>
            <div className="review-detail-item full-width">
              <div className="review-detail-label">MR链接</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.mrUrl ? (
                  <a href={viewingReview.MRRecord.mrUrl} target="_blank" rel="noopener noreferrer" className="review-detail-link">
                    {viewingReview.MRRecord.mrUrl}
                  </a>
                ) : '-'}
              </div>
            </div>
            {viewingReview.MRRecord?.otherMrUrls && Object.keys(viewingReview.MRRecord.otherMrUrls).length > 0 && (
              <div className="review-detail-item full-width">
                <div className="review-detail-label">其他分支MR</div>
                <div className="review-detail-value">
                  {Object.entries(viewingReview.MRRecord.otherMrUrls).map(([branchId, url]) => {
                    const branch = branches.find(b => b.id === branchId)
                    return (
                      <div key={branchId} style={{ marginBottom: 8 }}>
                        <Tag color="blue">{branch?.name || branchId}</Tag>
                        <a href={url as string} target="_blank" rel="noopener noreferrer" className="review-detail-link" style={{ marginLeft: 8 }}>
                          {url as string}
                        </a>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="review-detail-item full-width">
              <div className="review-detail-label">自测结果</div>
              <div className="review-detail-value">
                <MarkdownPreview source={viewingReview.MRRecord?.selfTestResult} />
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">影响因素</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.impactFactors?.map(f => {
                  const option = IMPACT_FACTOR_OPTIONS.find(opt => opt.value === f)
                  return option?.label || f
                }).join(', ') || '-'}
              </div>
            </div>
            {viewingReview.MRRecord?.impactFactors?.includes('PERFORMANCE') && (
              <div className="review-detail-item">
                <div className="review-detail-label">性能影响</div>
                <div className="review-detail-value">{viewingReview.MRRecord?.performanceImpact || '-'}</div>
              </div>
            )}
            {viewingReview.MRRecord?.impactFactors?.includes('POWER') && (
              <div className="review-detail-item">
                <div className="review-detail-label">功耗影响</div>
                <div className="review-detail-value">{viewingReview.MRRecord?.powerImpact || '-'}</div>
              </div>
            )}
            {viewingReview.MRRecord?.impactFactors?.includes('SECURITY') && (
              <div className="review-detail-item">
                <div className="review-detail-label">安全性影响</div>
                <div className="review-detail-value">{viewingReview.MRRecord?.securityImpact || '-'}</div>
              </div>
            )}
            {viewingReview.MRRecord?.impactFactors?.includes('COMPATIBILITY') && (
              <div className="review-detail-item">
                <div className="review-detail-label">兼容性影响</div>
                <div className="review-detail-value">{viewingReview.MRRecord?.compatibilityImpact || '-'}</div>
              </div>
            )}
            {viewingReview.MRRecord?.impactFactors?.includes('CONSISTENCY') && (
              <div className="review-detail-item">
                <div className="review-detail-label">一致性影响</div>
                <div className="review-detail-value">{viewingReview.MRRecord?.consistencyImpact || '-'}</div>
              </div>
            )}

            {/* 主干评审信息（商分评审页面特有） */}
            {(viewingReview.mainBranchReview?.reviewers || viewingReview.mainBranchReview?.content) && (
              <>
                <div className="review-detail-section">主干评审信息</div>
                {viewingReview.mainBranchReview?.reviewers && (
                  <div className="review-detail-item">
                    <div className="review-detail-label">主干评审人</div>
                    <div className="review-detail-value">
                      {viewingReview.mainBranchReview.reviewers.map(r => r.reviewer ? `${r.reviewer.username} ${r.reviewer.id}` : r.reviewerId).join(', ') || '-'}
                    </div>
                  </div>
                )}
                {viewingReview.mainBranchReview?.content && (
                  <div className="review-detail-item full-width">
                    <div className="review-detail-label">主干评审意见</div>
                    <div className="review-detail-value">{viewingReview.mainBranchReview.content}</div>
                  </div>
                )}
              </>
            )}

            <div className="review-detail-section">商分评审信息</div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审分支</div>
              <div className="review-detail-value">{viewingReview.ReviewBranch?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审状态</div>
              <div className="review-detail-value"><Tag color={getStatusColor(viewingReview.status)}>{formatReviewStatus(viewingReview.status)}</Tag></div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审时间</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.reviewTime)}</div>
            </div>
            <div className="review-detail-item full-width">
              <div className="review-detail-label">评审人</div>
              <div className="review-detail-value">
                {viewingReview.reviewers && viewingReview.reviewers.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {viewingReview.reviewers.map((r, index) => {
                      const reviewer = r.reviewer
                      const text = reviewer ? `${reviewer.username} ${reviewer.id}（${getRoleLabel(reviewer.role)}）` : r.reviewerId
                      return <div key={index}>{text}</div>
                    })}
                  </div>
                ) : '-'}
              </div>
            </div>
            <div className="review-detail-item full-width">
              <div className="review-detail-label">评审意见</div>
              <div className="review-detail-value">{viewingReview.content || '-'}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* 评审提交模态框 */}
      <Modal
        className="commercial-reviews-modal"
        title={null}
        open={reviewModalVisible}
        onCancel={handleReviewModalCancel}
        width={560}
        closable={true}
        mask={{ closable: false }}
        footer={[
          // 取消按钮
          <Button key="cancel" onClick={handleReviewModalCancel}>
            取消
          </Button>,
          // 已评审过的商分评审记录才显示撤回评审按钮（红色，不校验表单）
          // 真正的终态（如 COMMERCIAL_MOUSE_RELEASE_*）已在 canReview 中被过滤，不会进入此模态框
          reviewingRecord?.status !== 'COMMERCIAL_PENDING' && (
            <Button
              key="withdraw"
              danger
              loading={withdrawLoading}
              onClick={handleWithdrawReview}
            >
              撤回评审
            </Button>
          ),
          // 提交按钮，触发表单校验和提交
          <Button
            key="submit"
            type="primary"
            loading={submitLoading}
            onClick={() => form.submit()}
          >
            提交
          </Button>,
        ]}
      >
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

      {/* [2026-04-20] 转他人评审模态框 */}
      <Modal
        title="转他人评审"
        open={transferModalVisible}
        onCancel={handleTransferCancel}
        onOk={() => transferForm.submit()}
        confirmLoading={transferLoading}
        okText="确定"
        cancelText="取消"
        keyboard={false}
      >
        <Form
          form={transferForm}
          layout="vertical"
          onFinish={handleTransferSubmit}
          autoComplete="off"
        >
          <Form.Item
            name="newReviewerId"
            label="请选择替代你的评审人"
            rules={[{ required: true, message: '请选择新评审人' }]}
          >
            <Select
              showSearch={{ filterOption: false, onSearch: handleTransferSearch }}
              placeholder="输入姓名、工号或邮箱搜索"
              notFoundContent={transferSearchLoading ? <Spin size="small" /> : '无匹配结果'}
              optionLabelProp="label"
            >
              {/* 禁用已有评审人（包括当前用户自己），避免重复 */}
              {transferCandidateUsers.map((u) => {
                const isExisting = transferringRecord?.reviewers?.some(
                  (r) => r.reviewerId === u.email
                )
                const label = `${u.username} ${u.id}`
                return (
                  <Select.Option
                    key={u.email}
                    value={u.email}
                    label={label}
                    disabled={isExisting}
                  >
                    {label} {isExisting ? '（已是评审人）' : ''}
                  </Select.Option>
                )
              })}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CommercialReviewsPage
