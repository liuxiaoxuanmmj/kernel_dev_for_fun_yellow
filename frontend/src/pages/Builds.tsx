import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Table, Button, Modal, Form, Select, Input, message, Tag, Space, Spin, Checkbox, DatePicker } from 'antd'
import { PlusOutlined, LinkOutlined, FilterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { buildsService } from '../services/builds.service'
import { mrService } from '../services/mr.service'
import { branchesService } from '../services/branches.service'
import { getExportStatusLabel, getExportStatusColor } from '../services/export-version.service'
import type { Build, MR } from '../types'
import { computeExportStatus, extractChangeId, type MrTransferItem } from '../utils/buildExport.js'
import { BUILD_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, getStatusColor, formatBuildStatus } from '../utils/formatters'
import { MRFilterDropdown, getMRFilterIcon } from '../components/MRFilterDropdown'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'
import { TextFilterDropdown } from '../components/TextFilterDropdown'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import { DateRangeFilterDropdown } from '../components/DateRangeFilterDropdown'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import './Builds.css'
import { useAuth } from '@/contexts/AuthContext'
import { FeatureGuard } from '../components/FeatureGuard'
import { useUserFeatures } from '../hooks/useUserFeatures'

function BuildsPage() {
  const [builds, setBuilds] = useState<Build[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [filterBranchId, setFilterBranchId] = useState<string | undefined>()
  const [filterRemark, setFilterRemark] = useState<string | undefined>()
  const [filterBuildUrl, setFilterBuildUrl] = useState<string | undefined>()
  const [filterCreatedBy, setFilterCreatedBy] = useState<string | undefined>()
  const [filterCreatedAt, setFilterCreatedAt] = useState<[string, string] | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  const [form] = Form.useForm()
  const [editRemarkForm] = Form.useForm()
  const { user } = useAuth()
  const { hasFeature } = useUserFeatures()

  const [fixedMRs, setFixedMRs] = useState<MR[]>([])
  const [optionalMROptions, setOptionalMROptions] = useState<MR[]>([])
  const [selectedOptionalMRMap, setSelectedOptionalMRMap] = useState<Map<string, MR>>(new Map())
  const [modalLoading, setModalLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [branchOptions, setBranchOptions] = useState<any[]>([])

  // ========== 重试模态框状态 ==========
  /** 重试模态框显隐状态 */
  const [retryModalVisible, setRetryModalVisible] = useState(false)
  /** 当前弹框要展示的 MR 列表 */
  const [retryMRList, setRetryMRList] = useState<MR[]>([])
  /** 用户勾选的 MRRecord id 列表（默认全选） */
  const [retryMRIds, setRetryMRIds] = useState<string[]>([])
  /** 重试提交 loading 状态 */
  const [retrySubmitLoading, setRetrySubmitLoading] = useState(false)
  const optionalMRSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ========== 编辑备注模态框状态 ==========
  /** 编辑备注模态框显隐状态 */
  const [editModalVisible, setEditModalVisible] = useState(false)
  /** 编辑备注提交 loading 状态 */
  const [editModalLoading, setEditModalLoading] = useState(false)
  /** 当前正在编辑的构建记录 */
  const [editingRecord, setEditingRecord] = useState<Build | null>(null)

  // ========== 准出模态框状态 ==========
  /** 准出模态框显隐状态 */
  const [exportModalVisible, setExportModalVisible] = useState(false)
  /** 准出提交 loading 状态 */
  const [exportSubmitLoading, setExportSubmitLoading] = useState(false)
  /** 当前正在准出的构建记录 */
  const [exportingRecord, setExportingRecord] = useState<Build | null>(null)
  /** 准出表单 */
  const [exportForm] = Form.useForm()
  /** MR 穿梭框数据列表 */
  const [mrTransferList, setMrTransferList] = useState<MrTransferItem[]>([])
  /** 当前正在拖拽的 MR key */
  const [draggingKey, setDraggingKey] = useState<string | null>(null)

  useEffect(() => {
    fetchBuilds()
    fetchBranches()
  }, [currentPage, pageSize, filterMR, filterStatus, filterBranchId, filterRemark, filterBuildUrl, filterCreatedBy, filterCreatedAt])

  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll({ pageSize: 100 })
      setBranchOptions(result.data)
    } catch (error) {
      console.error('获取分支列表失败:', error)
    }
  }

  const fetchBuilds = async () => {
    try {
      setLoading(true)
      const result = await buildsService.getAll({
        mrRecordId: filterMR,
        status: filterStatus,
        branchId: filterBranchId,
        createdBy: filterCreatedBy,
        remark: filterRemark,
        buildUrl: filterBuildUrl,
        createdAtStart: filterCreatedAt?.[0],
        createdAtEnd: filterCreatedAt?.[1],
        page: currentPage,
        pageSize: pageSize,
      })
      setBuilds(result.data)
      setTotal(result.total)
    } catch (error) {
      message.error('获取构建列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    form.resetFields()
    setFixedMRs([])
    setOptionalMROptions([])
    setSelectedOptionalMRMap(new Map())
    setModalVisible(true)
    setModalLoading(true)
    try {
      const result = await mrService.getBuildAvailable()
      setFixedMRs(result.fixedMRs)
    } catch (error) {
      message.error('获取可用MR列表失败')
    } finally {
      setModalLoading(false)
    }
  }

  const handleSearchOptionalMRs = useCallback((keyword: string) => {
    if (optionalMRSearchTimerRef.current) {
      clearTimeout(optionalMRSearchTimerRef.current)
    }

    if (!keyword || keyword.trim().length < 2) {
      setOptionalMROptions([])
      return
    }

    optionalMRSearchTimerRef.current = setTimeout(async () => {
      try {
        const result = await mrService.getBuildAvailable({ keyword: keyword.trim() })
        setOptionalMROptions(result.optionalMRs)
      } catch (error) {
        console.error('搜索可选MR失败:', error)
      }
    }, 300)
  }, [])

  const handleSubmit = async (values: any) => {
    try {
      setSubmitLoading(true)
      const optionalIds: string[] = values.optionalMRIds || []
      const allMrIds = [...fixedMRs.map((m) => m.id), ...optionalIds]
      await buildsService.create({ mrRecordIds: allMrIds })
      message.success('创建成功')
      setModalVisible(false)
      fetchBuilds()
    } catch (error: any) {
      message.error(error?.response?.data?.message || '操作失败')
      throw error
    } finally {
      setSubmitLoading(false)
    }
  }

  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      setCurrentPage(1)
      setPageSize(size)
    } else {
      setCurrentPage(page)
    }
  }

  // ========== 编辑备注相关逻辑 ==========

  /**
   * 打开编辑备注模态框
   * 初始化表单值为当前记录的备注内容
   * @param record - 当前构建记录
   */
  const openEditModal = (record: Build) => {
    setEditingRecord(record)
    editRemarkForm.setFieldsValue({ remark: record.remark || '' })
    setEditModalVisible(true)
  }

  /**
   * 提交编辑备注
   * 校验表单 → 调用专用 PATCH 接口 → 刷新表格
   */
  const handleEditRemarkSubmit = async () => {
    if (!editingRecord) return

    try {
      const values = await editRemarkForm.validateFields()
      setEditModalLoading(true)
      await buildsService.updateRemark(editingRecord.id, values.remark)
      message.success('备注更新成功')
      setEditModalVisible(false)
      fetchBuilds()
    } catch (error: any) {
      if (error?.response?.data?.message) {
        message.error(error.response.data.message)
      } else if (!error?.errorFields) {
        message.error('更新备注失败')
      }
    } finally {
      setEditModalLoading(false)
    }
  }

  // ========== 重试相关逻辑 ==========

  /**
   * 打开重试模态框
   * 从构建记录中提取关联的 MR 列表，默认全部勾选
   * @param record - 当前构建记录
   */
  const openRetryModal = (record: Build) => {
    const mrRecords = (record as any).mrRecords || []
    const mrList: MR[] = mrRecords
      .map((item: any) => item.MRRecord)
      .filter(Boolean)

    setRetryMRList(mrList)
    setRetryMRIds(mrList.map((mr) => mr.id))
    setRetryModalVisible(true)
  }

  /**
   * 提交重试构建
   * 与"主干小白鼠构建"共用同一个 create API，保持创建逻辑一致
   */
  const handleRetrySubmit = async () => {
    // 前端非空校验：至少选择一个 MR
    if (!retryMRIds || retryMRIds.length === 0) {
      message.error('请至少选择一个 MR')
      throw new Error('请至少选择一个 MR')
    }

    setRetrySubmitLoading(true)
    try {
      await buildsService.retry({ mrRecordIds: retryMRIds })
      message.success('重新构建任务已创建')
      setRetryModalVisible(false)
      fetchBuilds()
    } catch (error: any) {
      message.error(error?.response?.data?.message || '操作失败')
      throw error
    } finally {
      setRetrySubmitLoading(false)
    }
  }

  // ========== 准出相关工具函数 ==========

  /**
   * 从版本归档URL解析版本日期
   * URL 格式示例：.../20260608183256.txt → 2026-06-08
   * @param url 版本归档URL
   * @returns 解析成功的 dayjs 对象，失败返回 null
   */
  const parseVersionTimeFromUrl = (url?: string): dayjs.Dayjs | null => {
    if (!url) return null
    const fileName = url.split('/').pop() || ''
    const match = fileName.match(/^(\d{8})\d*\.txt$/)
    if (match) {
      const d = match[1]
      return dayjs(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, 'YYYY-MM-DD')
    }
    return null
  }

  /**
   * 打开准出模态框
   * 预填充分支类型、版本日期（从 buildUrl 解析，失败则用 createdAt）、版本链接，
   * 并初始化 MR 三栏穿梭框数据（所有 MR 默认置于左侧未分配区域）。
   * @param record 当前构建记录
   */
  const openExportModal = (record: Build) => {
    setExportingRecord(record)

    // 初始化 MR 穿梭框数据：所有 MR 默认在 left 区域
    const allMrs = (record as any).mrRecords || []
    const initialTransferList: MrTransferItem[] = allMrs.map((item: any) => ({
      key: String(item.MRRecord?.id || ''),
      description: item.MRRecord?.description || '-',
      mrUrl: item.MRRecord?.mrUrl || '',
      username: item.MRRecord?.User?.username || '-',
      userId: item.MRRecord?.User?.id || '',
      zone: 'left' as const,
    }))
    setMrTransferList(initialTransferList)
    setDraggingKey(null)

    const versionTime = parseVersionTimeFromUrl(record.buildUrl) || dayjs(record.createdAt)

    exportForm.setFieldsValue({
      branchType: (record as any).ReviewBranch?.type,
      versionTime,
      versionLink: record.buildUrl || '',
      remark: undefined,
      reviewComments: undefined,
    })

    setExportModalVisible(true)
  }

  /**
   * 拖拽开始回调
   * 记录当前被拖拽的 MR key，用于后续视觉反馈。
   * @param e 拖拽事件
   * @param key MR 唯一标识
   */
  const handleDragStart = (e: React.DragEvent, key: string) => {
    e.dataTransfer.setData('text/plain', key)
    e.dataTransfer.effectAllowed = 'move'
    setDraggingKey(key)
  }

  /**
   * 拖拽结束回调
   * 清除拖拽状态。
   */
  const handleDragEnd = () => {
    setDraggingKey(null)
  }

  /**
   * 拖拽经过投放区域时阻止默认行为，允许投放。
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  /**
   * 投放回调
   * 将拖拽的 MR 移动到目标区域（left / allowed / rejected）。
   * @param e 拖拽事件
   * @param targetZone 目标区域
   */
  const handleDrop = (e: React.DragEvent, targetZone: 'left' | 'allowed' | 'rejected') => {
    e.preventDefault()
    const key = e.dataTransfer.getData('text/plain')
    if (!key) return

    setMrTransferList((prev) =>
      prev.map((item) => (item.key === key ? { ...item, zone: targetZone } : item)),
    )
    setDraggingKey(null)
  }

  /**
   * 将指定 MR 批量移动到目标区域。
   * @param keys 要移动的 MR key 列表
   * @param targetZone 目标区域
   */
  const moveToZone = (keys: string[], targetZone: 'left' | 'allowed' | 'rejected') => {
    setMrTransferList((prev) =>
      prev.map((item) => (keys.includes(item.key) ? { ...item, zone: targetZone } : item)),
    )
  }

  /**
   * 渲染单个 MR 穿梭项
   * @param item MR 数据
   */
  const renderMrTransferItem = (item: MrTransferItem) => (
    <div
      key={item.key}
      draggable
      onDragStart={(e) => handleDragStart(e, item.key)}
      onDragEnd={handleDragEnd}
      style={{
        padding: '8px 12px',
        marginBottom: 8,
        background: draggingKey === item.key ? '#e6f7ff' : '#fff',
        border: '1px solid #f0f0f0',
        borderRadius: 6,
        cursor: 'move',
        opacity: draggingKey === item.key ? 0.7 : 1,
        transition: 'all 0.2s',
      }}
      title={item.description}
    >
      <div
        style={{
          fontWeight: 500,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          marginBottom: 4,
        }}
      >
        {item.description}
      </div>
      <div style={{ fontSize: 12, color: '#666', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <a
          href={item.mrUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ color: '#2563eb' }}
        >
          {extractChangeId(item.mrUrl) || (item.mrUrl.length > 40 ? item.mrUrl.slice(0, 40) + '...' : item.mrUrl)}
        </a>
        <span>{item.username} {item.userId}</span>
      </div>
    </div>
  )

  /**
   * 渲染投放区域（Card 容器）
   * @param title 区域标题
   * @param zone 区域标识
   * @param items 区域内 MR 列表
   * @param badgeColor 统计徽章颜色
   */
  const renderDropZone = (
    title: string,
    zone: 'left' | 'allowed' | 'rejected',
    items: MrTransferItem[],
    badgeColor: string,
    height: number,
  ) => (
    <div
      onDragOver={handleDragOver}
      onDrop={(e) => handleDrop(e, zone)}
      style={{
        flex: 1,
        minWidth: 280,
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid #d9d9d9',
        borderRadius: 8,
        background: '#fafafa',
        overflow: 'hidden',
        height,
      }}
    >
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid #f0f0f0',
          background: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        <span style={{ fontWeight: 600 }}>{title}</span>
        <Tag color={badgeColor}>{items.length}</Tag>
      </div>
      <div
        style={{
          flex: 1,
          padding: 12,
          overflowY: 'auto',
        }}
      >
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '40px 0' }}>拖拽 MR 到此处</div>
        ) : (
          items.map(renderMrTransferItem)
        )}
      </div>
    </div>
  )

  /**
   * 提交准出
   * 根据三栏穿梭框的 MR 分布自动判断准出结果，组装 allowedMrUrls / rejectedMrUrls。
   */
  const handleExportSubmit = async () => {
    if (!exportingRecord) return

    const exportStatus = computeExportStatus(mrTransferList)
    if (!exportStatus) {
      message.error('请至少将一个 MR 分配到"允许准出"或"拒绝准出"区域')
      return
    }

    try {
      const values = await exportForm.validateFields()
      const record = exportingRecord

      const allowedMrUrls = mrTransferList
        .filter((m) => m.zone === 'allowed')
        .map((m) => m.mrUrl)
        .filter(Boolean)
      const rejectedMrUrls = mrTransferList
        .filter((m) => m.zone === 'rejected')
        .map((m) => m.mrUrl)
        .filter(Boolean)

      const payload = {
        branchType: values.branchType,
        exportStatus,
        versionTime: values.versionTime ? dayjs(values.versionTime).format('YYYY-MM-DD') : '',
        versionLink: values.versionLink,
        remark: values.remark,
        reviewComments: exportStatus !== 'ALL_ALLOWED' ? values.reviewComments : undefined,
        allowedMrUrls,
        rejectedMrUrls,
      }

      setExportSubmitLoading(true)
      await buildsService.exportBuild(record.id, payload)
      message.success('准出提交成功')
      setExportModalVisible(false)
      fetchBuilds()
    } catch (error: any) {
      if (error?.response?.data?.message) {
        message.error(error.response.data.message)
      } else if (!error?.errorFields) {
        message.error('准出提交失败')
      }
    } finally {
      setExportSubmitLoading(false)
    }
  }

  // ========== 公共过滤组件配置 ==========

  const mrColumnFilter = useControlledFilterColumn({
    filteredValue: filterMR ? [filterMR] : null,
    filterIcon: getMRFilterIcon(!!filterMR),
    renderContent: (props) => (
      <MRFilterDropdown
        {...props}
        value={filterMR ? [filterMR] : []}
        onChange={(values) => {
          setFilterMR(values[0])
          setCurrentPage(1)
        }}
      />
    ),
  })

  const branchColumnFilter = useControlledFilterColumn({
    filteredValue: filterBranchId ? [filterBranchId] : null,
    filterIcon: <FilterOutlined style={{ color: filterBranchId ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择分支"
        width={240}
        options={branchOptions.map((b) => ({ label: b.name, value: b.id }))}
        onChange={(values) => {
          setFilterBranchId(values[0])
          setCurrentPage(1)
        }}
      />
    ),
  })

  const statusColumnFilter = useControlledFilterColumn({
    filteredValue: filterStatus ? [filterStatus] : null,
    filterIcon: <FilterOutlined style={{ color: filterStatus ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择状态"
        width={200}
        options={BUILD_STATUS_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
        onChange={(values) => {
          setFilterStatus(values[0])
          setCurrentPage(1)
        }}
      />
    ),
  })

  const remarkColumnFilter = useControlledFilterColumn({
    filteredValue: filterRemark ? [filterRemark] : null,
    filterIcon: <FilterOutlined style={{ color: filterRemark ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown
        {...props}
        placeholder="搜索备注关键词"
        width={200}
        onChange={(value) => {
          setFilterRemark(value || undefined)
          setCurrentPage(1)
        }}
      />
    ),
  })

  const buildUrlColumnFilter = useControlledFilterColumn({
    filteredValue: filterBuildUrl ? [filterBuildUrl] : null,
    filterIcon: <FilterOutlined style={{ color: filterBuildUrl ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown
        {...props}
        placeholder="搜索构建URL"
        width={200}
        onChange={(value) => {
          setFilterBuildUrl(value || undefined)
          setCurrentPage(1)
        }}
      />
    ),
  })

  const createdByColumnFilter = useControlledFilterColumn({
    filteredValue: filterCreatedBy ? [filterCreatedBy] : null,
    filterIcon: getUserFilterIcon(!!filterCreatedBy),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={filterCreatedBy ? [filterCreatedBy] : []}
        onChange={(values) => {
          setFilterCreatedBy(values[0])
          setCurrentPage(1)
        }}
      />
    ),
  })

  const createdAtColumnFilter = useControlledFilterColumn({
    filteredValue: filterCreatedAt ? [filterCreatedAt[0], filterCreatedAt[1]] : null,
    filterIcon: <FilterOutlined style={{ color: filterCreatedAt ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <DateRangeFilterDropdown
        {...props}
        placeholder={['开始时间', '结束时间']}
        width={260}
        onChange={(dates) => {
          setFilterCreatedAt(dates)
          setCurrentPage(1)
        }}
      />
    ),
  })

  const columns = [
    {
      title: '关联MR',
      dataIndex: 'mrRecords',
      key: 'mrRecords',
      width: 280,
      ...mrColumnFilter,
      render: (mrRecords: any[]) => {
        if (!mrRecords || mrRecords.length === 0) return '-'
        const first = mrRecords[0].MRRecord
        const firstDesc = first?.description || `MR-${String(first?.id).slice(-6)}`
        if (mrRecords.length === 1) {
          return <span title={firstDesc}>{firstDesc}</span>
        }
        return (
          <span title={firstDesc}>
            {firstDesc}
            <Tag color="blue" style={{ marginLeft: 8 }}>等{mrRecords.length}个MR</Tag>
          </span>
        )
      },
    },
    {
      title: '关联分支',
      dataIndex: 'ReviewBranch',
      key: 'ReviewBranch',
      width: 150,
      ...branchColumnFilter,
      render: (branch: any) => <Tag color="blue">{branch?.name || '-'}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      ...statusColumnFilter,
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatBuildStatus(status)}</Tag>,
    },
    {
      title: '构建URL',
      dataIndex: 'jenkinsTaskUrl',
      key: 'jenkinsTaskUrl',
      width: 150,
      render: (url: string) => url ? <a href={url} target="_blank" rel="noopener noreferrer" className="build-link"><LinkOutlined /> 查看Jenkins</a> : '-',
    },
    {
      title: '版本归档URL',
      dataIndex: 'buildUrl',
      key: 'buildUrl',
      width: 150,
      ...buildUrlColumnFilter,
      render: (url: string) => {
        if (!url) return '-'
        const fileName = url.split('/').pop() || url
        return (
          <a href={url} target="_blank" rel="noopener noreferrer" className="build-link" title={url}>
            <LinkOutlined /> {fileName}
          </a>
        )
      },
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      width: 200,
      ...remarkColumnFilter,
      render: (remark: string) =>
        remark ? (
          <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {remark}
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: '创建人',
      dataIndex: 'User',
      key: 'User',
      width: 120,
      ...createdByColumnFilter,
      render: (user: any) => user ? `${user.username || ''} ${user.id || ''}`.trim() || '-' : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      ...createdAtColumnFilter,
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right' as const,
      render: (_: any, record: Build) => {
        const canRetry = record.status === 'FAILED' || record.status === 'TERMINATED'
        const canEdit = hasFeature('build:edit')
        const canShowRetry = canRetry && hasFeature('build:retry')
        const canExport = hasFeature('build:export')

        if (!canEdit && !canShowRetry && !canExport) {
          return '-'
        }

        return (
          <Space size="small">
            {canEdit && (
              <Button
                type="link"
                size="small"
                onClick={() => openEditModal(record)}
              >
                编辑
              </Button>
            )}
            {canExport && (
              <Button type="link" size="small" onClick={() => openExportModal(record)}>
                准出
              </Button>
            )}
            {canShowRetry && (
              <Button type="link" size="small" onClick={() => openRetryModal(record)}>
                重试
              </Button>
            )}
          </Space>
        )
      },
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
      </svg>
      <h3 className="empty-state-title">暂无构建记录</h3>
      <p className="empty-state-description">系统中还没有构建记录，点击下方按钮创建第一个构建任务</p>
      <FeatureGuard featureKey="build:create">
        <div className="empty-state-btn" role="button" tabIndex={0} onClick={handleAdd}>
          <PlusOutlined />
          <span>主干小白鼠构建</span>
        </div>
      </FeatureGuard>
    </div>
  )

  const hasFilters = filterMR || filterStatus || filterBranchId || filterRemark || filterBuildUrl || filterCreatedBy || filterCreatedAt

  return (
    <div className="builds-container">
      <div className="builds-header">
        <div className="builds-header-left">
          <svg className="builds-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
          </svg>
          <h1 className="builds-title">构建管理</h1>
        </div>
        <div className="builds-header-actions">
          <FeatureGuard featureKey="build:create">
            <div className="add-build-btn" role="button" tabIndex={0} onClick={handleAdd}>
              <PlusOutlined />
              <span>主干小白鼠构建</span>
            </div>
          </FeatureGuard>
        </div>
      </div>

      <div className="builds-table-wrapper">
        {loading && (
          <div className="table-skeleton-overlay">
            {renderSkeleton()}
          </div>
        )}
        <Table
          className="builds-table"
          columns={columns}
          dataSource={builds}
          rowKey="id"
          size="small"
          loading={false}
          locale={{
              emptyText:
                !loading && builds.length === 0 && !hasFilters ? (
                  renderEmptyState()
                ) : hasFilters ? (
                  '没有找到符合条件的数据，请尝试调整筛选条件'
                ) : (
                  '暂无数据'
                ),
            }}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{
              x: 1200,
              y: 'calc(100vh - 380px)',
            }}
            expandable={{
              expandedRowKeys,
              onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as string[]),
              expandedRowRender: (record: Build) => {
                const mrRecords = (record as any).mrRecords || []
                if (mrRecords.length === 0) {
                  return <div style={{ padding: '12px 24px', color: '#999' }}>无关联MR</div>
                }
                return (
                  <div style={{ padding: '12px 24px', background: '#fafafa', borderRadius: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>关联MR列表（共{mrRecords.length}个）</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                      {mrRecords.map((mrRecord: any) => {
                        const mr = mrRecord.MRRecord
                        if (!mr) return null
                        return (
                          <div
                            key={mrRecord.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12,
                              padding: '8px 12px',
                              background: '#fff',
                              borderRadius: 6,
                              border: '1px solid #f0f0f0',
                            }}
                          >
                            <a
                              href={mr.mrUrl || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#2563eb' }}
                              title={mr.description || '无描述'}
                            >
                              {mr.description || '无描述'}
                            </a>
                            <span style={{ color: '#666', fontSize: 12, whiteSpace: 'nowrap' }}>
                              {mr.User?.username || '-'} {mr.User?.id || ''}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              },
              rowExpandable: (record: Build) => {
                const mrRecords = (record as any).mrRecords
                return mrRecords && mrRecords.length > 0
              },

            }}
          />
      </div>

      {/* 主干小白鼠构建模态框 */}
      <Modal
        title="主干小白鼠构建"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={async () => {
          const values = await form.validateFields()
          return handleSubmit(values)
        }}
        okText="提交构建"
        cancelText="取消"
        width={1200}
        style={{ top: 20 }}
        confirmLoading={submitLoading}
      >
        <Spin spinning={modalLoading}>
          <Form form={form} layout="vertical">
            {/* 固定带入MR：只读展示 */}
            <Form.Item label="固定带入MR">
              {fixedMRs.length === 0 ? (
                <div style={{ color: '#999', padding: '8px 0' }}>无固定带入MR</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                  {fixedMRs.map((mr) => (
                    <div
                      key={mr.id}
                      style={{
                        padding: '8px 12px',
                        background: '#f5f5f5',
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ fontWeight: 500 }}>{mr.description || '-'}</div>
                      <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                        {mr.User?.username || '-'} {mr.User?.id || ''}
                        {(mr as any).reviewInfo && (
                          <>
                            {'    '}
                            评审日期: {formatDateOnly((mr as any).reviewInfo.reviewTime)}
                            {'    '}
                            结论: {' '}
                            {(mr as any).reviewInfo.status === 'MOUSE_REVIEW_APPROVED'
                              ? '主干评审通过'
                              : (mr as any).reviewInfo.status === 'REVIEW_WITH_MOUSE_ONLY'
                                ? '仅带小白鼠'
                                : (mr as any).reviewInfo.status}
                            {(mr as any).reviewInfo.status === 'REVIEW_WITH_MOUSE_ONLY' &&
                              (mr as any).reviewInfo.mouseDays && (
                                <>{'    '}带入天数: {(mr as any).reviewInfo.mouseDays}天</>
                              )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Form.Item>

            {/* 可选MR：多选，非必填，远程搜索 */}
            <Form.Item label="可选MR" name="optionalMRIds">
              <Select
                mode="multiple"
                placeholder="请输入关键词搜索MR描述（至少2个字符）"
                allowClear
                showSearch
                filterOption={false}
                onSearch={handleSearchOptionalMRs}
                onChange={(values: string[]) => {
                  const newMap = new Map(selectedOptionalMRMap)
                  // 删除取消选中的
                  for (const [id] of newMap) {
                    if (!values.includes(id)) {
                      newMap.delete(id)
                    }
                  }
                  // 添加新选中的
                  for (const id of values) {
                    if (!newMap.has(id)) {
                      const mr = optionalMROptions.find((m) => m.id === id)
                      if (mr) newMap.set(id, mr)
                    }
                  }
                  setSelectedOptionalMRMap(newMap)
                }}
                options={[
                  ...Array.from(selectedOptionalMRMap.values()),
                  ...optionalMROptions,
                ]
                  .filter((mr, index, self) => self.findIndex((m) => m.id === mr.id) === index)
                  .map((m) => ({
                    label: `${m.description || '-'} - ${m.User?.username || '-'} ${m.User?.id || ''}`,
                    value: m.id,
                  }))}
              />
            </Form.Item>
          </Form>
        </Spin>
      </Modal>

      {/* 编辑备注模态框 */}
      <Modal
        title="编辑备注"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        onOk={handleEditRemarkSubmit}
        okText="保存"
        cancelText="取消"
        width={480}
        style={{ top: 20 }}
        confirmLoading={editModalLoading}
      >
        <Form form={editRemarkForm} layout="vertical">
          <Form.Item
            label="备注"
            name="remark"
            rules={[{ max: 500, message: '备注长度不能超过 500 个字符' }]}
          >
            <Input.TextArea
              rows={4}
              placeholder="请输入构建备注"
              showCount
              maxLength={500}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* 重试构建模态框 */}
      <Modal
        title="重新构建"
        open={retryModalVisible}
        onCancel={() => setRetryModalVisible(false)}
        onOk={handleRetrySubmit}
        okText="提交构建"
        cancelText="取消"
        width={1200}
        style={{ top: 20 }}
        confirmLoading={retrySubmitLoading}
      >
        <Form layout="vertical">
          <Form.Item label="选择要带入的 MR" required>
            <Checkbox.Group
              value={retryMRIds}
              onChange={(values) => setRetryMRIds(values as string[])}
            >
              <Space vertical style={{ width: '100%' }}>
                {retryMRList.map((mr) => (
                  <Checkbox key={mr.id} value={mr.id}>
                    {mr.description || '-'} — {mr.User?.username || '-'} {mr.User?.id || ''}
                  </Checkbox>
                ))}
              </Space>
            </Checkbox.Group>
          </Form.Item>
        </Form>
      </Modal>

      {/* 构建准出模态框 */}
      <Modal
        title="构建准出"
        open={exportModalVisible}
        onCancel={() => setExportModalVisible(false)}
        onOk={handleExportSubmit}
        okText="提交准出"
        cancelText="取消"
        width={1440}
        style={{ top: 20 }}
        confirmLoading={exportSubmitLoading}
      >
        <Form form={exportForm} layout="vertical">
          {/* 第一行：分支类型 + 版本日期 + 准出结果 */}
          <div style={{ display: 'flex', gap: 16 }}>
            <Form.Item
              label="分支类型"
              name="branchType"
              rules={[{ required: true, message: '分支类型不能为空' }]}
              style={{ flex: 1 }}
            >
              <Select disabled options={[
                { value: 'HIONE_DEV', label: 'HIONE开发分支' },
                { value: 'HIONE_MAIN', label: 'HIONE主线分支' },
                { value: 'COMMERCIAL', label: '商业版分支' },
                { value: 'INTERNAL', label: '内部分支' },
              ]} />
            </Form.Item>

            <Form.Item
              label="版本日期"
              name="versionTime"
              rules={[{ required: true, message: '请选择版本日期' }]}
              style={{ flex: 1 }}
            >
              <DatePicker style={{ width: '100%' }} placeholder="请选择版本日期" />
            </Form.Item>

            <Form.Item label="准出结果" style={{ flex: 1 }}>
              {(() => {
                const status = computeExportStatus(mrTransferList)
                if (!status) {
                  return <Tag color="default">请分配 MR 后自动推断</Tag>
                }
                return <Tag color={getExportStatusColor(status)}>{getExportStatusLabel(status)}</Tag>
              })()}
            </Form.Item>
          </div>

          {/* 版本链接 */}
          <Form.Item
            label="版本链接"
            name="versionLink"
            rules={[
              { required: true, message: '请输入版本链接' },
              { type: 'url', message: '请输入有效的URL格式' },
            ]}
          >
            <Input placeholder="请输入版本归档链接" />
          </Form.Item>

          {/* 第二行：备注 + 评审意见 */}
          <div style={{ display: 'flex', gap: 16 }}>
            <Form.Item
              label="备注"
              name="remark"
              rules={[{ max: 500, message: '备注长度不能超过 500 个字符' }]}
              style={{ flex: 1 }}
            >
              <Input.TextArea
                rows={3}
                placeholder="请输入备注（选填）"
                showCount
                maxLength={500}
              />
            </Form.Item>

            {(() => {
              const status = computeExportStatus(mrTransferList)
              return status && status !== 'ALL_ALLOWED' ? (
                <Form.Item
                  label="评审意见"
                  name="reviewComments"
                  rules={[{ required: true, message: '请输入评审意见' }]}
                  style={{ flex: 1 }}
                >
                  <Input.TextArea
                    rows={3}
                    placeholder="请输入评审意见"
                    showCount
                    maxLength={500}
                  />
                </Form.Item>
              ) : (
                <div style={{ flex: 1 }} />
              )
            })()}
          </div>

          {/* 准出MR：三栏拖拽穿梭框 */}
          <Form.Item label="准出MR" required>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', height: 520 }}>
              {/* 左侧：未分配 MR */}
              {renderDropZone(
                '未分配 MR',
                'left',
                mrTransferList.filter((m) => m.zone === 'left'),
                'default',
                520,
              )}

              {/* 右侧容器：允许准出 + 拒绝准出 */}
              <div
                style={{
                  flex: 1,
                  minWidth: 280,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  height: 520,
                }}
              >
                {/* 允许准出 */}
                {renderDropZone(
                  '允许准出',
                  'allowed',
                  mrTransferList.filter((m) => m.zone === 'allowed'),
                  'success',
                  254,
                )}

                {/* 拒绝准出 */}
                {renderDropZone(
                  '拒绝准出',
                  'rejected',
                  mrTransferList.filter((m) => m.zone === 'rejected'),
                  'error',
                  254,
                )}
              </div>
            </div>

            {/* 快捷操作按钮 */}
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button
                size="small"
                disabled={mrTransferList.filter((m) => m.zone === 'left').length === 0}
                onClick={() => {
                  const keys = mrTransferList.filter((m) => m.zone === 'left').map((m) => m.key)
                  moveToZone(keys, 'allowed')
                }}
              >
                全部允许
              </Button>
              <Button
                size="small"
                disabled={mrTransferList.filter((m) => m.zone === 'left').length === 0}
                onClick={() => {
                  const keys = mrTransferList.filter((m) => m.zone === 'left').map((m) => m.key)
                  moveToZone(keys, 'rejected')
                }}
              >
                全部拒绝
              </Button>
              <Button
                size="small"
                disabled={mrTransferList.filter((m) => m.zone !== 'left').length === 0}
                onClick={() => {
                  const keys = mrTransferList.filter((m) => m.zone !== 'left').map((m) => m.key)
                  moveToZone(keys, 'left')
                }}
              >
                全部撤回
              </Button>
            </div>

            <div style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
              提示：拖拽 MR 卡片到目标区域即可分配；留在"未分配"区域的 MR 不参与本次准出。
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default BuildsPage
