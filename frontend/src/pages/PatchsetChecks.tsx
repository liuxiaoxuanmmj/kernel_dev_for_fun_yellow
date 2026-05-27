import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, message, Tag, Tooltip, Button, type TableColumnsType } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { FilterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { patchsetChecksService } from '../services/patchset-checks.service'
import { projectsService } from '../services/projects.service'
import type { PatchsetCheckRecord, Project } from '../types'
import { REVIEW_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus } from '../utils/formatters'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'
import { DateRangeFilterDropdown } from '../components/DateRangeFilterDropdown'
import { useAuth } from '../contexts/AuthContext'
import './PatchsetChecks.css'

/**
 * 将 dayjs 日期对象格式化为 YYYY-MM-DD 字符串
 */
const formatDateToString = (date: dayjs.Dayjs): string => date.format('YYYY-MM-DD')

/**
 * 补丁集校验结果选项（用于筛选下拉）
 */
const PATCHSET_CHECK_RESULT_OPTIONS = [
  { label: '通过', value: 'true' },
  { label: '失败', value: 'false' },
]

/**
 * 表头筛选状态类型
 */
interface ColumnFilters {
  mrRecordIds: string[]
  projectIds: string[]
  reviewStatuses: string[]
  createdByIds: string[]
  successValues: string[]
  createdAtRange: [dayjs.Dayjs, dayjs.Dayjs] | null
}

function PatchsetChecksPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<PatchsetCheckRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [projects, setProjects] = useState<Project[]>([])
  const [retryingId, setRetryingId] = useState<string | null>(null)

  // 排序状态
  const [sortField, setSortField] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>(null)

  // 表头筛选状态
  const [filters, setFilters] = useState<ColumnFilters>({
    mrRecordIds: [],
    projectIds: [],
    reviewStatuses: [],
    createdByIds: [],
    successValues: [],
    createdAtRange: null,
  })

  const isFetchingRef = useRef(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableKey, setTableKey] = useState(0)
  const [scrollY, setScrollY] = useState<number | string>('calc(100vh - 320px)')

  /**
   * 根据表格包装器实际高度动态计算 Table 的 scroll.y
   */
  const calculateScrollY = useCallback(() => {
    if (!tableRef.current) return
    const wrapperHeight = tableRef.current.clientHeight
    const reserved = 48 + 39 + 64 + 8
    const nextScrollY = Math.max(wrapperHeight - reserved, 200)
    setScrollY(nextScrollY)
  }, [])

  /**
   * 在多个时机执行滚动高度计算
   */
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

  // 数据加载
  useEffect(() => {
    fetchRecords()
  }, [filters, currentPage, pageSize, sortField, sortOrder])

  // 加载项目列表（用于项目筛选）
  useEffect(() => {
    fetchProjects()
  }, [])

  /**
   * 获取补丁集校验记录列表
   */
  const fetchRecords = async () => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    try {
      setLoading(true)
      const result = await patchsetChecksService.getAll({
        page: currentPage,
        pageSize: pageSize,
        mrRecordId: filters.mrRecordIds.length === 1 ? filters.mrRecordIds[0] : undefined,
        success: filters.successValues.length === 1 ? filters.successValues[0] : undefined,
        startDate: filters.createdAtRange?.[0]?.toISOString(),
        endDate: filters.createdAtRange?.[1]?.toISOString(),
        keyword: undefined, // MR 筛选通过 mrRecordIds 实现
        sortField: sortField || undefined,
        sortOrder: sortOrder ? (sortOrder === 'ascend' ? 'asc' : 'desc') : undefined,
      })
      // 前端二次过滤（项目、MR状态、创建人）—— 这些筛选条件需要在前端过滤
      // 因为后端接口目前只支持 mrRecordId、success、时间范围、keyword
      let filteredData = result.data

      if (filters.projectIds.length > 0) {
        filteredData = filteredData.filter(
          r => r.MRRecord?.Project && filters.projectIds.includes(String(r.MRRecord.Project.id))
        )
      }

      if (filters.reviewStatuses.length > 0) {
        filteredData = filteredData.filter(
          r => r.MRRecord?.reviewStatus && filters.reviewStatuses.includes(r.MRRecord.reviewStatus)
        )
      }

      if (filters.createdByIds.length > 0) {
        filteredData = filteredData.filter(
          r => r.MRRecord?.createdBy && filters.createdByIds.includes(r.MRRecord.createdBy)
        )
      }

      setRecords(filteredData)
      setTotal(result.total)
    } catch (error) {
      message.error('获取补丁集校验记录失败')
    } finally {
      setLoading(false)
      isFetchingRef.current = false
    }
  }

  /**
   * 手动重试触发指定记录的 Jenkins 补丁集校验
   *
   * 权限控制由后端校验，前端仅做展示层面的按钮显隐控制。
   * 触发成功后不自动刷新表格（Jenkins 回调产生新数据需要时间）。
   */
  const handleRetry = async (record: PatchsetCheckRecord) => {
    if (!record.MRRecord) return
    try {
      setRetryingId(record.id)
      await patchsetChecksService.retry(record.MRRecord.id)
      message.success('触发 Jenkins 校验成功')
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || '未知错误'
      message.error(`触发 Jenkins 校验失败：${msg}`)
    } finally {
      setRetryingId(null)
    }
  }

  /**
   * 加载项目列表
   */
  const fetchProjects = async () => {
    try {
      const result = await projectsService.getAll({ pageSize: 1000 })
      setProjects(result.data)
    } catch (error) {
      console.error('获取项目列表失败:', error)
    }
  }

  /**
   * 处理表格变化（排序、分页）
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
   * 渲染 MR 描述（带链接）
   */
  const renderMRDescription = (record: PatchsetCheckRecord) => {
    const mr = record.MRRecord
    if (!mr) return '-'
    const description = mr.description || ''
    const maxLength = 30
    const displayText = description.length > maxLength
      ? `${description.slice(0, maxLength)}...`
      : description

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

    return (
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {description.length > maxLength ? (
          <Tooltip title={description} placement="topLeft">
            {linkElement}
          </Tooltip>
        ) : (
          linkElement
        )}
      </span>
    )
  }

  // ==================== 受控筛选列配置 ====================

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

  const projectColumnFilter = useControlledFilterColumn({
    filteredValue: filters.projectIds.length > 0 ? filters.projectIds : null,
    filterIcon: <FilterOutlined style={{ color: filters.projectIds.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择项目"
        width={260}
        options={projects.map((p) => ({ label: p.name, value: String(p.id) }))}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, projectIds: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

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

  const resultColumnFilter = useControlledFilterColumn({
    filteredValue: filters.successValues.length > 0 ? filters.successValues : null,
    filterIcon: <FilterOutlined style={{ color: filters.successValues.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择校验结果"
        width={200}
        options={PATCHSET_CHECK_RESULT_OPTIONS}
        onChange={(values) => {
          setFilters(prev => ({ ...prev, successValues: values }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  const createdAtColumnFilter = useControlledFilterColumn({
    filteredValue: filters.createdAtRange
      ? [filters.createdAtRange[0].toISOString(), filters.createdAtRange[1].toISOString()]
      : null,
    filterIcon: <FilterOutlined style={{ color: filters.createdAtRange ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <DateRangeFilterDropdown
        {...props}
        placeholder={['开始日期(含)', '结束日期(含)']}
        width={260}
        onChange={(dates) => {
          setFilters(prev => ({
            ...prev,
            createdAtRange: dates
              ? ([dayjs(dates[0]), dayjs(dates[1])] as [dayjs.Dayjs, dayjs.Dayjs])
              : null,
          }))
          setCurrentPage(1)
        }}
      />
    ),
  })

  // ==================== 表格列定义 ====================

  const columns: TableColumnsType<PatchsetCheckRecord> = [
    {
      title: 'MR',
      key: 'mrRecord',
      width: 300,
      ellipsis: false,
      ...mrColumnFilter,
      render: (_: any, record: PatchsetCheckRecord) => renderMRDescription(record),
    },
    {
      title: '所属项目',
      key: 'project',
      width: 160,
      ellipsis: true,
      ...projectColumnFilter,
      render: (_: any, record: PatchsetCheckRecord) => {
        const projectName = record.MRRecord?.Project?.name
        return projectName ? <Tag color="blue">{projectName}</Tag> : '-'
      },
    },
    {
      title: 'MR状态',
      key: 'mrStatus',
      width: 160,
      ...mrStatusColumnFilter,
      render: (_: any, record: PatchsetCheckRecord) => {
        const status = record.MRRecord?.reviewStatus
        if (!status) return '-'
        return <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>
      },
    },
    {
      title: '创建人',
      key: 'creator',
      width: 160,
      ellipsis: true,
      ...creatorColumnFilter,
      render: (_: any, record: PatchsetCheckRecord) => {
        const user = record.MRRecord?.User
        if (user) {
          return `${user.username} ${user.id}`
        }
        return record.MRRecord?.createdBy || '-'
      },
    },
    {
      title: '校验时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      sorter: true,
      sortDirections: ['ascend', 'descend', null] as SortOrder[],
      sortOrder: sortField === 'createdAt' ? sortOrder : undefined,
      ...createdAtColumnFilter,
      render: (date: string) => formatDate(date),
    },
    {
      title: '校验结果',
      dataIndex: 'success',
      key: 'success',
      width: 120,
      ...resultColumnFilter,
      render: (success: boolean) => (
        <Tag color={success ? 'success' : 'error'}>
          {success ? '通过' : '失败'}
        </Tag>
      ),
    },
    {
      title: '失败原因',
      key: 'reason',
      width: 240,
      ellipsis: true,
      render: (_: any, record: PatchsetCheckRecord) => {
        if (record.success) return '-'
        const reason = record.reason || '-'
        return reason.length > 30 ? (
          <Tooltip title={reason} placement="topLeft">
            <span>{reason.slice(0, 30)}...</span>
          </Tooltip>
        ) : (
          <span>{reason}</span>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_: any, record: PatchsetCheckRecord) => {
        // 仅校验失败且当前用户有权限时显示重试按钮
        const canRetry =
          record.success === false &&
          user &&
          (user.role === 'ADMINISTRATOR' || record.MRRecord?.createdBy === user.email)

        if (!canRetry) return null

        return (
          <Button
            type="link"
            size="small"
            loading={retryingId === record.id}
            onClick={() => handleRetry(record)}
          >
            重试
          </Button>
        )
      },
    },

  ]

  const renderEmptyState = () => (
    <div className="patchset-checks-empty">
      <svg className="patchset-checks-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
      </svg>
      <h3 className="patchset-checks-empty-title">暂无补丁集校验记录</h3>
      <p className="patchset-checks-empty-desc">主干评审通过后自动触发 Jenkins 校验，结果将记录在此。若校验失败，有权限的用户可在操作列手动重试。</p>
    </div>
  )

  return (
    <div className="patchset-checks-container">
      <div className="patchset-checks-header">
        <div className="patchset-checks-header-left">
          <svg className="patchset-checks-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
          </svg>
          <h1 className="patchset-checks-title">补丁集校验</h1>
        </div>
      </div>

      <div className="patchset-checks-table-wrapper" ref={tableRef}>
        <Table
          key={tableKey}
          className="patchset-checks-table"
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          size="small"
          onChange={handleTableChange}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 条`,
          }}
          scroll={{
            y: scrollY,
          }}
          locale={{ emptyText: renderEmptyState() }}
        />
      </div>
    </div>
  )
}

export default PatchsetChecksPage
