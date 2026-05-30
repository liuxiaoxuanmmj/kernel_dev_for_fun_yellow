import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio, DatePicker, Spin, type TableColumnsType } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { EyeOutlined, FilterOutlined, EditOutlined, RightOutlined, DownOutlined, DownloadOutlined, UserSwitchOutlined, LinkOutlined } from '@ant-design/icons'
import * as XLSX from 'xlsx'
import dayjs from 'dayjs'
import { reviewsService } from '../services/reviews.service'
import { configService } from '../services/config.service'
// [2026-04-20] 导入用户服务，用于转他人功能搜索用户
import { usersService } from '../services/users.service'
// [2026-04-08] 移除项目筛选功能，不再需要导入 projectsService
// import { projectsService } from '../services/projects.service'
// 注意：用户筛选使用 UserFilterDropdown 组件，该组件内部已实现远程搜索
// 不需要在页面级别预加载用户列表
import { branchesService } from '../services/branches.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, ReviewStatus, Project, User, Branch } from '../types'
import { REVIEW_STATUS_OPTIONS, MR_TYPE_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus, formatMRTypes, formatDateOnly, formatArOrDtsNumbers } from '../utils/formatters'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'
import { DateRangeFilterDropdown } from '../components/DateRangeFilterDropdown'
import { TextFilterDropdown } from '../components/TextFilterDropdown'
import { buildMainBranchReviewExportRows } from './mainBranchReviews.utils'
import { problemTagService, type ProblemTag } from '../services/problemTag.service'
import { MarkdownPreview } from '../components/MarkdownEditor'
import ArOrDtsNumbersRenderer from '../components/ArOrDtsNumbersRenderer'

/**
 * 将 dayjs 日期对象格式化为 YYYY-MM-DD 字符串
 * 用于评审时间筛选，确保只比较日期部分
 * @param date - dayjs 日期对象
 * @returns 格式化的日期字符串，如 '2024-02-17'
 */
const formatDateToString = (date: dayjs.Dayjs): string => date.format('YYYY-MM-DD')
import './MainBranchReviews.css'
// [2026-04-24] 导入评审截止时间提示组件（醒目但不影响美观的每日提醒）
import ReviewDeadlineHint from '../components/ReviewDeadlineHint/index'
import '../components/ReviewDeadlineHint/ReviewDeadlineHint.css'

const { TextArea } = Input
const { RangePicker } = DatePicker

// 允许撤回评审的 MR 状态列表
const ALLOWED_WITHDRAW_MR_STATUSES = [
  'MOUSE_REVIEW_APPROVED',
  'MOUSE_REVIEW_REJECTED',
  'REVIEW_WITH_MOUSE_ONLY',
]

// 评审结论选项（主干评审可用）
const REVIEW_CONCLUSION_OPTIONS = [
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
]

// 主干评审页面-评审状态筛选项
const MAIN_BRANCH_REVIEW_STATUS_FILTER_OPTIONS = [
  { label: '主干待评审', value: 'PENDING' },
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
]

// [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
// 表头筛选状态类型
interface ColumnFilters {
  mrRecordIds: string[]
  mrTypes: string[]
  reviewStatuses: string[]
  createdByIds: string[]
  plannedMainReviewDateRange: [dayjs.Dayjs, dayjs.Dayjs] | null
  branchIds: string[]
  reviewStatuses2: string[]  // 评审状态（ReviewRecord）
  reviewerIds: string[]
  reviewTimeRange: [dayjs.Dayjs, dayjs.Dayjs] | null
  arOrDtsNumber: string
}

function MainBranchReviewsPage() {
  const { user } = useAuth()
  
  // 主干评审列表数据，包含 historyCount 字段用于判断是否有历史记录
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
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  // 当前展开的行 key 列表
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  // 历史记录缓存 Map：key 为 review.id，value 为该 MR 的历史评审记录列表
  const [historyMap, setHistoryMap] = useState<Record<string, Review[]>>({})
  // 历史记录加载状态 Map：key 为 review.id，value 为是否正在加载
  const [historyLoadingMap, setHistoryLoadingMap] = useState<Record<string, boolean>>({})
  // 问题标签列表，用于在查看详情中显示问题标签名称
  const [problemTags, setProblemTags] = useState<ProblemTag[]>([])
  
  // 排序状态：字段和方向（参考 Branches 页面实现）
  const [sortField, setSortField] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)
  
  // [2026-04-08] 移除项目筛选功能：删除 projectIds 初始值
  // 表头筛选状态
  const [filters, setFilters] = useState<ColumnFilters>({
    mrRecordIds: [],
    mrTypes: [],
    reviewStatuses: [],
    createdByIds: [],
    plannedMainReviewDateRange: null,
    branchIds: [],
    reviewStatuses2: [],
    reviewerIds: [],
    reviewTimeRange: null,
    arOrDtsNumber: '',
  })
  
  // [2026-04-08] 移除项目筛选功能：删除 projects state
  // 注意：用户数据由 UserFilterDropdown 组件内部管理，不需要全局加载
  const [branches, setBranches] = useState<Branch[]>([])

  const isFetchingRef = useRef(false)
  const dataFetchedRef = useRef(false)
  // 表格容器 ref，用于获取表格 DOM 以辅助处理固定列对齐及动态计算滚动高度
  const tableRef = useRef<HTMLDivElement>(null)
  // 表格 key，通过改变 key 强制 Table 重新渲染，解决窗口缩放后固定列错位问题
  const [tableKey, setTableKey] = useState(0)
  // 表格内部纵向滚动高度，根据容器剩余空间动态计算，避免页面整体出现滚动条
  const [scrollY, setScrollY] = useState<number | string>('calc(100vh - 380px)')
  // Excel 导出按钮的 loading 状态
  const [exporting, setExporting] = useState(false)
  // 主干TAG链接，从后端公共配置接口获取
  const [mainbranchTagUrl, setMainbranchTagUrl] = useState<string>('')

  // [2026-04-20] 转他人评审相关状态
  const [transferModalVisible, setTransferModalVisible] = useState(false)
  const [transferringRecord, setTransferringRecord] = useState<Review | null>(null)
  const [transferLoading, setTransferLoading] = useState(false)
  const [transferCandidateUsers, setTransferCandidateUsers] = useState<User[]>([])
  const [transferSearchLoading, setTransferSearchLoading] = useState(false)
  const [transferForm] = Form.useForm()
  const transferSearchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /**
   * 根据表格包装器的实际高度动态计算 Table 的 scroll.y。
   * 用 wrapper 高度减去 padding、表头、分页（含 margin）等占用空间，
   * 确保表格恰好填满剩余区域，页面本身不产生滚动条。
   */
  const calculateScrollY = useCallback(() => {
    if (!tableRef.current) return
    const wrapperHeight = tableRef.current.clientHeight
    // 预留空间：wrapper padding 上下 48px(24*2) + 表头约 39px + 分页及 margin 约 64px + 安全间隙 8px
    const reserved = 48 + 39 + 64 + 8
    const nextScrollY = Math.max(wrapperHeight - reserved, 200)
    setScrollY(nextScrollY)
  }, [])

  /**
   * 在多个时机执行滚动高度计算，确保 flex 布局稳定后得到正确值。
   * 使用递增延迟覆盖首次挂载、HMR 热更新、数据加载完成等场景。
   */
  const scheduleCalculateScrollY = useCallback(() => {
    // 立即执行一次，覆盖已有布局
    calculateScrollY()
    // 100ms 后执行，覆盖 Table 初次渲染
    const t1 = setTimeout(calculateScrollY, 100)
    // 300ms 后执行，覆盖固定列对齐完成后的最终高度
    const t2 = setTimeout(calculateScrollY, 300)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [calculateScrollY])

  /**
   * 监听浏览器窗口缩放，防抖后强制重新渲染表格并重新计算滚动高度。
   * AntD 的固定列在容器宽度变化后可能出现表头与内容错位，
   * 通过更新 tableKey 触发 Table 重新挂载可恢复对齐。
   */
  useEffect(() => {
    const handleResize = () => {
      setTimeout(() => {
        calculateScrollY()
        setTableKey(prev => prev + 1)
      }, 100)
    }

    // 初始化时先计算一次，避免首次加载表格高度不对
    scheduleCalculateScrollY()

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [calculateScrollY, scheduleCalculateScrollY])

  /**
   * 数据加载完成后重新计算滚动高度。
   * 因为 skeleton 阶段与 Table 实际渲染后的 DOM 结构不同，
   * 需要在 loading 结束后再执行一次计算，确保 scroll.y 精确适配。
   */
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
    // 注意：用户数据由 UserFilterDropdown 组件内部按需搜索加载
    fetchBranches()
    fetchProblemTags()
    fetchPublicConfig()
  }, [])

  /**
   * 获取公共运行时配置
   * 从后端 /api/config/public 接口读取主干TAG链接等公共配置
   * 遵循单一职责原则：页面组件负责调用，配置逻辑封装在 configService 中
   */
  const fetchPublicConfig = async () => {
    try {
      const config = await configService.getPublicConfig()
      if (config.mainbranchTag) {
        setMainbranchTagUrl(config.mainbranchTag)
      }
    } catch (error) {
      // 配置获取失败不影响主业务流程，静默处理
      console.error('获取公共配置失败:', error)
    }
  }

  /**
   * 获取主干评审列表
   * 调用专用接口，返回按 MR 聚合后的最新评审记录
   */
  const fetchReviews = async () => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    try {
      setLoading(true)
      // 切换页码或筛选时，重置展开状态
      setExpandedRowKeys([])
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
      const result = await reviewsService.getMainBranchReviews({
        mrRecordIds: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : undefined,
        mrTypes: filters.mrTypes.length > 0 ? filters.mrTypes : undefined,
        reviewStatuses: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : undefined,
        createdByIds: filters.createdByIds.length > 0 ? filters.createdByIds : undefined,
        startDate: filters.plannedMainReviewDateRange?.[0]?.toISOString(),
        endDate: filters.plannedMainReviewDateRange?.[1]?.toISOString(),
        branchIds: filters.branchIds.length > 0 ? filters.branchIds : undefined,
        status: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2.join(',') : undefined,
        reviewerIds: filters.reviewerIds.length > 0 ? filters.reviewerIds : undefined,
        // 评审时间筛选：只发送日期部分（YYYY-MM-DD），后端按日期比较
        reviewTimeStart: filters.reviewTimeRange?.[0] ? formatDateToString(filters.reviewTimeRange[0]) : undefined,
        reviewTimeEnd: filters.reviewTimeRange?.[1] ? formatDateToString(filters.reviewTimeRange[1]) : undefined,
        arOrDtsNumber: filters.arOrDtsNumber || undefined,
        page: currentPage,
        pageSize: pageSize,
        // 新增：排序参数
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
      setBranches(result.data)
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
      if (!historyMap[key] && (record.historyCount || 0) > 0) {
        setHistoryLoadingMap({ ...historyLoadingMap, [key]: true })
        try {
          const history = await reviewsService.getMainBranchReviewHistory(record.mrRecordId)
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
  // [2026-04-23] 先看 MR 全流程状态，冻结状态下主干评审不允许操作；
  // 非冻结状态下，评审人始终可以操作（PENDING 显示"评审"，已评审显示"修改结论"）
  const canReview = (review: Review): boolean => {
    if (!isCurrentUserReviewer(review)) {
      return false
    }
    // 以下 MR 状态进入后续流程，完全冻结评审/修改结论操作
    const frozenMRStatuses = [
      'COMMERCIAL_REVIEW_APPROVED',
      'COMMERCIAL_REVIEW_REJECTED',
      'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
      'COMMERCIAL_MOUSE_WAIT_RELEASE',
      'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      'COMMERCIAL_MOUSE_RELEASE_REJECTED',
      'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
      'ARCHIVED',
    ]
    if (frozenMRStatuses.includes(review.MRRecord?.reviewStatus || '')) {
      return false
    }
    // [2026-04-23] 非冻结状态下，PENDING 和已评审状态都允许操作
    // PENDING → 显示"评审"按钮；已评审 → 显示"修改结论"按钮
    return true
  }

  // 判断评审记录是否已经评审过（status 不是 PENDING 即视为已评审）
  const isReviewed = (review: Review): boolean => {
    return review.status !== 'PENDING'
  }

  const handleReview = (review: Review) => {
    setReviewingRecord(review)
    if (isReviewed(review)) {
      form.setFieldsValue({
        conclusion: review.status,
        comment: review.content || '',
        mouseDays: review.mouseDays ?? 1,
      })
    } else {
      form.resetFields()
    }
    setReviewModalVisible(true)
  }

  const handleReviewSubmit = async (values: { conclusion: ReviewStatus; comment: string; mouseDays?: number }) => {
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
        // 仅当结论为"仅带小白鼠"时传递带入天数
        mouseDays: values.conclusion === 'REVIEW_WITH_MOUSE_ONLY' ? values.mouseDays : undefined,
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
   * 将 ReviewRecord 和 MRRecord 的 status 重置为 PENDING，清空 reviewTime 和 content
   */
  const handleWithdrawReview = () => {
    if (!reviewingRecord) return

    Modal.confirm({
      title: '提示',
      content: '撤回评审后将流转回主干待评审状态，清空结论和评审意见，是否继续',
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
    // 只有待评审状态（主干为 PENDING）才能转移评审
    return review.status === 'PENDING'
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
   * 导出主干评审列表为 Excel
   * 携带当前页面所有表头过滤条件，后端不分页返回完整数据，前端用 xlsx 组装并触发下载
   *
   * [2026-04-15] 新增导出功能
   */
  const handleExportExcel = async () => {
    setExporting(true)
    try {
      // 调用导出接口，携带与列表查询完全一致的过滤条件
      const data = await reviewsService.exportMainBranchReviews({
        mrRecordIds: filters.mrRecordIds.length > 0 ? filters.mrRecordIds : undefined,
        mrTypes: filters.mrTypes.length > 0 ? filters.mrTypes : undefined,
        reviewStatuses: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : undefined,
        createdByIds: filters.createdByIds.length > 0 ? filters.createdByIds : undefined,
        startDate: filters.plannedMainReviewDateRange?.[0]?.toISOString(),
        endDate: filters.plannedMainReviewDateRange?.[1]?.toISOString(),
        branchIds: filters.branchIds.length > 0 ? filters.branchIds : undefined,
        status: filters.reviewStatuses2.length > 0 ? filters.reviewStatuses2.join(',') : undefined,
        reviewerIds: filters.reviewerIds.length > 0 ? filters.reviewerIds : undefined,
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

      const aoa = buildMainBranchReviewExportRows(data)
      const worksheet = XLSX.utils.aoa_to_sheet(aoa)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, '主干评审')
      const fileName = `主干评审_${dayjs().format('YYYYMMDD')}.xlsx`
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
   * 参考 Branches 页面实现
   * @param pagination - 分页信息
   * @param _filters - 筛选信息（未使用，各列独立处理筛选）
   * @param sorter - 排序信息，order 为 null 时表示取消排序
   * @param extra - 额外信息，包含 action 字段表示触发来源
   */
  const handleTableChange = (pagination: any, _filters: any, sorter: any, extra: any) => {
    // 根据触发来源判断是排序还是分页变化
    // extra.action: 'sort' | 'paginate' | 'filter'
    const action = extra?.action || ''
    
    if (action === 'sort') {
      // 排序变化：更新排序状态并重置到第一页
      // 注意：sorter.order 可能是 'ascend' | 'descend' | null（第三次点击取消排序）
      const newSortOrder: SortOrder = sorter?.order || null
      // sorter.field 在取消排序时可能为 undefined，此时清空排序字段
      const newSortField = sorter?.field || ''
      
      setSortField(newSortField)
      setSortOrder(newSortOrder)
      setCurrentPage(1)
    } else if (action === 'paginate' && pagination) {
      // 分页变化：只更新分页状态，保持当前排序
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
        {/* 展开/收起箭头：当 MR 有多个主干评审记录时显示，点击可查看历史记录 */}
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

  // 规划主干评审日期列：日期范围型受控筛选
  const mainDateColumnFilter = useControlledFilterColumn({
    filteredValue: filters.plannedMainReviewDateRange
      ? [filters.plannedMainReviewDateRange[0].toISOString(), filters.plannedMainReviewDateRange[1].toISOString()]
      : null,
    filterIcon: <FilterOutlined style={{ color: filters.plannedMainReviewDateRange ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <DateRangeFilterDropdown
        {...props}
        placeholder={['开始日期(含)', '结束日期(含)']}
        width={260}
        onChange={(dates) => {
          setFilters(prev => ({
            ...prev,
            plannedMainReviewDateRange: dates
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
        options={MAIN_BRANCH_REVIEW_STATUS_FILTER_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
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

  // 主干评审页面专用表格列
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
      width: 320,  // 增加列宽以适应展开箭头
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
      title: 'MR状态',
      key: 'mrStatus',
      width: 160,
      // 展开受控筛选项
      ...mrStatusColumnFilter,
      render: (_: any, record: Review) => {
        const status = record.MRRecord?.reviewStatus
        return (
          <Tag color={getStatusColor(status)}>
            {formatReviewStatus(status)}
          </Tag>
        )
      },
    },
    {
      title: '创建人',
      key: 'mrCreator',
      width: 160,
      ellipsis: true,
      // 展开受控筛选项
      ...creatorColumnFilter,
      render: (_: any, record: Review) => {
        const user = record.MRRecord?.User
        if (user) {
          return `${user.username} ${user.id}`
        }
        return record.MRRecord?.createdBy || '-'
      },
    },
    {
      title: '规划主干评审日期',
      // dataIndex 设置为 key 值，用于 Ant Design 排序时识别字段
      // 实际数据从 record.MRRecord?.plannedMainReviewDate 获取（见 render 函数）
      dataIndex: 'plannedMainReviewDate',
      key: 'plannedMainReviewDate',
      width: 170,
      // 启用排序：点击表头循环切换 ascend -> descend -> null（第三次点击取消排序）
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      // 当前排序状态：只有该列是当前排序列时才显示排序图标状态
      sortOrder: sortField === 'plannedMainReviewDate' ? sortOrder : undefined,
      // 展开受控筛选项
      ...mainDateColumnFilter,
      render: (_: any, record: Review) => formatDateOnly(record.MRRecord?.plannedMainReviewDate),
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
      // 【修复】增加列宽从120到160，避免评审状态文字较长时与其他列重叠
      // 评审状态包括：'主干待评审'、'小白鼠评审通过'、'小白鼠评审拒绝'等较长文本
      width: 160,
      // 展开受控筛选项
      ...reviewStatusColumnFilter,
      render: (status: string, record: Review) => (
        <Space>
          <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>
          {status === 'REVIEW_WITH_MOUSE_ONLY' && record.mouseDays != null && (
            <Tag color="orange">{record.mouseDays}天</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: 160,
      // 展开受控筛选项
      ...reviewerColumnFilter,
      render: (_: any, record: Review) => {
        if (!record.reviewers || record.reviewers.length === 0) {
          return '-'
        }
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {record.reviewers.map((r, index) => {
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
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: 180,
      // 启用排序：点击表头循环切换 ascend -> descend -> null
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      // 当前排序状态：只有该列是当前排序列时才显示排序图标状态
      sortOrder: sortField === 'reviewTime' ? sortOrder : undefined,
      // 展开受控筛选项
      ...reviewTimeColumnFilter,
      // 评审时间只显示日期部分（年月日），不显示时分秒
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      // 将操作列固定在右侧，横向滚动时始终可见
      fixed: 'right' as const,
      render: (_: any, record: Review) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {canReview(record) && (
            <Button 
              type="link" 
              icon={<EditOutlined />} 
              onClick={() => handleReview(record)}
            >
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

  // 历史记录表格列配置（精简版，用于展开显示）
  const historyColumns: TableColumnsType<Review> = [
    {
      title: '评审状态',
      dataIndex: 'status',
      key: 'status',
      // 【修复】增加列宽从120到160，与主表格保持一致，避免文字重叠
      width: 160,
      render: (status: string, record: Review) => (
        <Space>
          <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>
          {status === 'REVIEW_WITH_MOUSE_ONLY' && record.mouseDays != null && (
            <Tag color="orange">{record.mouseDays}天</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: 150,
      render: (_: any, record: Review) => {
        if (!record.reviewers || record.reviewers.length === 0) {
          return '-'
        }
        return record.reviewers.map(r => r.reviewer?.username || r.reviewerId).join(', ')
      },
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: 150,
      // 历史记录中的评审时间也仅显示日期部分
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '评审意见',
      dataIndex: 'content',
      key: 'content',
      width: 300,
      ellipsis: true,
      render: (content: string) => content || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: Review) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
          查看
        </Button>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: 180 }} />
          <div className="skeleton-cell" style={{ width: 120 }} />
          <div className="skeleton-cell" style={{ width: 100 }} />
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
      <h3 className="empty-state-title">暂无评审记录</h3>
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
          <h1 className="reviews-title">主干评审</h1>
        </div>
        <div className="reviews-header-actions">
          {/* [2026-05-25] 主干TAG链接：从后端公共配置读取，点击在新标签页打开 */}
          {mainbranchTagUrl && (
            <Button
              type="primary"
              icon={<LinkOutlined />}
              href={mainbranchTagUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              主干TAG
            </Button>
          )}
          {/* [2026-04-24] 评审截止时间提示：每日下午6点截止，当日可手动关闭 */}
          <ReviewDeadlineHint />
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

      {/* 表格包装器，绑定 ref 用于辅助定位固定列相关问题 */}
      <div className="reviews-table-wrapper" style={{ marginTop: 0 }} ref={tableRef}>
        {/* Table 始终挂载，避免 skeleton ↔ Table 条件切换导致卸载/重新挂载，
         * 从而保持横向滚动位置不丢失。 */}
        <Table
          // 利用 tableKey 在窗口缩放等场景下强制重渲染，修复固定列对齐
          key={tableKey}
          className="reviews-table"
          columns={columns}
          dataSource={reviews}
          rowKey="id"
          loading={false}
          size="small"
          // 统一处理排序与分页变化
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
                <div style={{ 
                  padding: '12px 16px', 
                  background: '#f0f5ff', 
                  borderRadius: '8px',
                  margin: '8px 0',
                  overflow: 'hidden',
                  width: '100%',
                  boxSizing: 'border-box'
                }}>
                  <div style={{ 
                    fontWeight: 600, 
                    fontSize: '14px', 
                    marginBottom: '12px', 
                    color: '#1d39c4'
                  }}>
                    历史评审记录 ({history.length}条)
                  </div>
                  <Table
                    columns={historyColumns}
                    dataSource={history}
                    rowKey="id"
                    loading={loading}
                    pagination={false}
                    size="small"
                    bordered={false}
                    style={{ background: 'transparent' }}
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              )
            },
          }}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 条`,
            // 分页变化现在由 Table 的 onChange 统一处理（handleTableChange）
          }}
          scroll={{
            // x 必须设置为固定数值（而非 max-content），
            // 否则 AntD 固定列无法正确计算偏移量，会导致表头与内容错位
            x: 1900,
            // y 根据容器剩余高度动态计算，保证页面本身不出现滚动条
            y: scrollY,
          }}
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
      <Modal
        className="main-branch-modal"
        title={null}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={1400}
        closable={true}
      >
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
                <Tag color={getStatusColor(viewingReview.MRRecord?.reviewStatus)}>
                  {formatReviewStatus(viewingReview.MRRecord?.reviewStatus)}
                </Tag>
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
              <div className="review-detail-label">规划主干评审日期</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.MRRecord?.plannedMainReviewDate)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">规划商评日期</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.MRRecord?.plannedCommercialReviewDate)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">创建人</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.User
                  ? `${viewingReview.MRRecord.User.username} ${viewingReview.MRRecord.User.id}`
                  : viewingReview.MRRecord?.createdBy || '-'}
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

            <div className="review-detail-section">评审信息</div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审分支</div>
              <div className="review-detail-value">{viewingReview.ReviewBranch?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审人</div>
              <div className="review-detail-value">
                {viewingReview.reviewers && viewingReview.reviewers.length > 0
                  ? viewingReview.reviewers.map(r => {
                      const reviewer = r.reviewer
                      if (reviewer) {
                        return `${reviewer.username} ${reviewer.id}`
                      }
                      return r.reviewerId
                    }).join(', ')
                  : '-'}
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审状态</div>
              <div className="review-detail-value">
                <Space>
                  <Tag color={getStatusColor(viewingReview.status)}>{formatReviewStatus(viewingReview.status)}</Tag>
                  {viewingReview.status === 'REVIEW_WITH_MOUSE_ONLY' && viewingReview.mouseDays != null && (
                    <Tag color="orange">{viewingReview.mouseDays}天</Tag>
                  )}
                </Space>
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审时间</div>
              <div className="review-detail-value">{formatDateOnly(viewingReview.reviewTime)}</div>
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
        className="main-branch-modal"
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
          // [2026-04-23] 撤回评审按钮显示条件：
          // 1. 主干评审已评审过（非 PENDING）
          // 2. MR 未进入冻结状态（商分终态/准出/归档）
          // 3. MR 处于允许撤回的主干终态（通过/拒绝/仅带小白鼠）
          reviewingRecord?.status !== 'PENDING' &&
            ![
              'COMMERCIAL_REVIEW_APPROVED',
              'COMMERCIAL_REVIEW_REJECTED',
              'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
              'COMMERCIAL_MOUSE_WAIT_RELEASE',
              'COMMERCIAL_MOUSE_RELEASE_APPROVED',
              'COMMERCIAL_MOUSE_RELEASE_REJECTED',
              'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
              'ARCHIVED',
            ].includes(reviewingRecord?.MRRecord?.reviewStatus || '') &&
            ALLOWED_WITHDRAW_MR_STATUSES.includes(reviewingRecord?.MRRecord?.reviewStatus || '') && (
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
        <Form
          form={form}
          layout="vertical"
          onFinish={handleReviewSubmit}
          autoComplete="off"
        >
          <Form.Item
            name="conclusion"
            label="评审结论"
            rules={[{ required: true, message: '请选择评审结论' }]}
          >
            <Radio.Group>
              {REVIEW_CONCLUSION_OPTIONS.map(option => (
                <Radio key={option.value} value={option.value}>
                  {option.label}
                </Radio>
              ))}
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="comment"
            label="评审意见"
            rules={[
              { required: true, message: '请输入评审意见' },
              { min: 1, message: '评审意见不能为空' },
              { max: 2000, message: '评审意见最多2000字符' }
            ]}
          >
            <TextArea
              rows={4}
              placeholder="请输入评审意见..."
              showCount
              maxLength={2000}
            />
          </Form.Item>
          {/* [2026-05-28] 仅带小白鼠时显示带入天数字段 */}
          <Form.Item
            noStyle
            shouldUpdate={(prev, curr) => prev.conclusion !== curr.conclusion}
          >
            {({ getFieldValue }) =>
              getFieldValue('conclusion') === 'REVIEW_WITH_MOUSE_ONLY' ? (
                <Form.Item
                  name="mouseDays"
                  label="带入天数"
                  initialValue={1}
                  rules={[{ required: false }]}
                >
                  <Select placeholder="请选择带入天数">
                    <Select.Option value={1}>1天</Select.Option>
                    <Select.Option value={3}>3天</Select.Option>
                    <Select.Option value={5}>5天</Select.Option>
                    <Select.Option value={7}>7天</Select.Option>
                  </Select>
                </Form.Item>
              ) : null
            }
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

export default MainBranchReviewsPage
