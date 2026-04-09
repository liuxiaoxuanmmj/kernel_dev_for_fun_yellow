import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  message,
  Space,
  Tag,
  Popconfirm,
  Tooltip,
  DatePicker,
  Upload,
  Card,
  Row,
  Col,
  Alert,
  Divider,
} from 'antd'

import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  UploadOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  FilterOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { reviewScheduleService } from '../services/reviewSchedule.service'
import { branchesService } from '../services/branches.service'
import { useAuth } from '../contexts/AuthContext'
import type {
  ReviewSchedule,
  Branch,
  CreateReviewScheduleDto,
  UpdateReviewScheduleDto,
  ImportResult,
  ReviewScheduleUser,
} from '../types'
import './ReviewSchedule.css'
import SearchUserMultiSelect from '../components/SearchUserMultiSelect'
// 【2026-04-09】引入用户筛选下拉框组件，用于表头人员筛选，保持与commercial-reviews页面一致
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'

const { RangePicker } = DatePicker

function ReviewSchedulePage() {
  const { user } = useAuth()
  const [schedules, setSchedules] = useState<ReviewSchedule[]>([])
  // 【2026-04-09】保留branches用于分支筛选下拉框
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<ReviewSchedule | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  // 【2026-04-09】使用ref防止重复请求，参考MainBranchReviews实现
  const isFetchingRef = useRef(false)
  const dataFetchedRef = useRef(false)

  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [filterBranchIds, setFilterBranchIds] = useState<string[]>([])
  const [filterProjectManager, setFilterProjectManager] = useState<string[]>([])
  const [filterPlatformPm, setFilterPlatformPm] = useState<string[]>([])
  const [filterSe, setFilterSe] = useState<string[]>([])
  const [filterSecuritySe, setFilterSecuritySe] = useState<string[]>([])
  const [filterTes, setFilterTes] = useState<string[]>([])

  // 【2026-04-09】将pagination扁平化，避免对象引用变化导致重复请求
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(0)

  // 【2026-04-09】将sorter扁平化为独立的state，避免对象引用变化导致重复请求
  const [sortField, setSortField] = useState<string>('scheduleDate')
  const [sortOrder, setSortOrder] = useState<'ascend' | 'descend' | null>('descend')

  const hasWritePermission = useMemo(() => {
    return user?.role === 'PRODUCT_PM' || user?.role === 'ADMINISTRATOR'
  }, [user?.role])

  // 【2026-04-09】fetchSchedules不使用useCallback，直接依赖状态
  // 参考MainBranchReviews实现，使用isFetchingRef防止并发请求
  const fetchSchedules = async () => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    try {
      setLoading(true)
      const params: any = {
        page: currentPage,
        pageSize: pageSize,
      }

      if (sortOrder) {
        params.sortBy = sortField || 'scheduleDate'
        params.sortOrder = sortOrder === 'ascend' ? 'asc' : 'desc'
      }

      if (dateRange && dateRange[0] && dateRange[1]) {
        params.startDate = dateRange[0].format('YYYY-MM-DD')
        params.endDate = dateRange[1].format('YYYY-MM-DD')
      }
      if (filterBranchIds.length > 0) {
        params.branchId = filterBranchIds
      }
      if (filterProjectManager.length > 0) {
        params.projectManager = filterProjectManager
      }
      if (filterPlatformPm.length > 0) {
        params.platformPm = filterPlatformPm
      }
      if (filterSe.length > 0) {
        params.se = filterSe
      }
      if (filterSecuritySe.length > 0) {
        params.securitySe = filterSecuritySe
      }
      if (filterTes.length > 0) {
        params.tes = filterTes
      }

      const response = await reviewScheduleService.getAll(params)
      setSchedules(response.data)
      setTotalCount(response.total)
    } catch (error) {
      message.error('获取排班列表失败')
    } finally {
      setLoading(false)
      isFetchingRef.current = false
    }
  }

  // 【2026-04-09】fetchBranches不使用useCallback
  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll()
      setBranches(result.data)
    } catch (error) {
      console.error('获取分支列表失败:', error)
    }
  }

  // 【2026-04-09】初始加载数据，使用dataFetchedRef防止重复
  useEffect(() => {
    if (dataFetchedRef.current) return
    dataFetchedRef.current = true
    fetchBranches()
  }, [])

  // 【2026-04-09】监听分页、排序、筛选变化时获取数据
  useEffect(() => {
    if (!dataFetchedRef.current) return
    fetchSchedules()
  }, [currentPage, pageSize, sortField, sortOrder, dateRange, filterBranchIds, filterProjectManager, filterPlatformPm, filterSe, filterSecuritySe, filterTes])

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





  const getWeekday = (date: string) => {
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    return weekdays[dayjs(date).day()]
  }

  const renderMultipleTags = (
    items: Array<{ id: string; name?: string; username?: string }>,
    maxVisible?: number
  ) => {
    if (!items || items.length === 0) {
      return <span style={{ color: '#94a3b8' }}>-</span>
    }

    const visibleItems = maxVisible ? items.slice(0, maxVisible) : items
    const hiddenItems = maxVisible ? items.slice(maxVisible) : []

    return (
      <Space size={[0, 4]} wrap>
        {visibleItems.map((item, index) => (
          <Tag key={index} color="blue" style={{ margin: 0 }}>
            {item.name || item.username}
          </Tag>
        ))}
        {hiddenItems.length > 0 && (
          <Tooltip
            title={
              <div>
                {hiddenItems.map((item, index) => (
                  <div key={index}>{item.name || item.username}</div>
                ))}
              </div>
            }
          >
            <Tag color="blue" style={{ margin: 0, cursor: 'pointer' }}>
              +{hiddenItems.length}
            </Tag>
          </Tooltip>
        )}
      </Space>
    )
  }

  const renderUserTags = (
    users: ReviewScheduleUser[]
  ) => {
    if (!users || users.length === 0) {
      return <span style={{ color: '#94a3b8' }}>-</span>
    }

    return (
      <Space size={[0, 4]} wrap>
        {users.map((u, index) => (
          <Tag key={index} color="geekblue" style={{ margin: 0 }}>
            {u.username} {u.id}
          </Tag>
        ))}
      </Space>
    )
  }

  const handleAdd = () => {
    setEditingSchedule(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (schedule: ReviewSchedule) => {
    setEditingSchedule(schedule)
    form.setFieldsValue({
      scheduleDate: dayjs(schedule.scheduleDate),
      branchIds: schedule.branchIds,
      projectManager: schedule.projectManager.map(u => u.email),
      platformPm: schedule.platformPm.map(u => u.email),
      se: schedule.se.map(u => u.email),
      securitySe: schedule.securitySe.map(u => u.email),
      tes: schedule.tes.map(u => u.email),
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await reviewScheduleService.delete(id)
      message.success('删除成功')
      fetchSchedules()
    } catch (error: any) {
      message.error(error.response?.data?.message || '删除失败')
    }
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的排班')
      return
    }
    try {
      await reviewScheduleService.batchDelete(selectedRowKeys as string[])
      message.success(`成功删除 ${selectedRowKeys.length} 条排班`)
      setSelectedRowKeys([])
      fetchSchedules()
    } catch (error: any) {
      message.error(error.response?.data?.message || '批量删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const data: CreateReviewScheduleDto | UpdateReviewScheduleDto = {
        scheduleDate: values.scheduleDate.format('YYYY-MM-DD'),
        branchIds: values.branchIds || [],
        projectManager: values.projectManager || [],
        platformPm: values.platformPm || [],
        se: values.se || [],
        securitySe: values.securitySe || [],
        tes: values.tes || [],
      }

      if (editingSchedule) {
        await reviewScheduleService.update(editingSchedule.id, data)
        message.success('更新成功')
      } else {
        await reviewScheduleService.create(data as CreateReviewScheduleDto)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchSchedules()
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const result = await reviewScheduleService.importExcel(file)
      setImportResult(result)
      if (result.success) {
        message.success(result.message)
        fetchSchedules()
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败')
    } finally {
      setImportLoading(false)
    }
  }

  const handleExport = async () => {
    try {
      const params: any = {}
      if (dateRange && dateRange[0] && dateRange[1]) {
        params.startDate = dateRange[0].format('YYYY-MM-DD')
        params.endDate = dateRange[1].format('YYYY-MM-DD')
      }
      if (filterBranchIds.length > 0) {
        params.branchId = filterBranchIds
      }

      const blob = await reviewScheduleService.exportExcel(params)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `评审排班_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const blob = await reviewScheduleService.downloadTemplate()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = '评审排班导入模板.xlsx'
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('模板下载成功')
    } catch (error) {
      message.error('模板下载失败')
    }
  }

  const handleReset = () => {
    setDateRange(null)
    setFilterBranchIds([])
    setFilterProjectManager([])
    setFilterPlatformPm([])
    setFilterSe([])
    setFilterSecuritySe([])
    setFilterTes([])
    // 【2026-04-09】重置排序
    setSortField('scheduleDate')
    setSortOrder('descend')
    // 【2026-04-09】重置分页
    setCurrentPage(1)
  }

  const handleTableChange = (
    _pagination: any,
    filters: any,
    tableSorter: any
  ) => {
    const { field, order } = tableSorter || {};
    
    const newField = field || 'scheduleDate';
    const sortChanged = newField !== sortField || order !== sortOrder
    
    // 【2026-04-09】更新排序状态
    setSortField(newField)
    setSortOrder(order)
    
    let filterChanged = false;
    
    if (filters.scheduleDate && filters.scheduleDate.length === 2) {
      const newDateRange: [dayjs.Dayjs, dayjs.Dayjs] = [dayjs(filters.scheduleDate[0]), dayjs(filters.scheduleDate[1])];
      if (JSON.stringify(newDateRange) !== JSON.stringify(dateRange)) {
        setDateRange(newDateRange);
        filterChanged = true;
      }
    } else if (dateRange !== null) {
      setDateRange(null);
      filterChanged = true;
    }
    
    if (filters.branches && filters.branches.length > 0) {
      const newBranchIds = filters.branches as string[];
      if (JSON.stringify(newBranchIds) !== JSON.stringify(filterBranchIds)) {
        setFilterBranchIds(newBranchIds);
        filterChanged = true;
      }
    } else if (filterBranchIds.length > 0) {
      setFilterBranchIds([]);
      filterChanged = true;
    }
    
    if (filters.projectManager && filters.projectManager.length > 0) {
      const newValues = filters.projectManager as string[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterProjectManager)) {
        setFilterProjectManager(newValues);
        filterChanged = true;
      }
    } else if (filterProjectManager.length > 0) {
      setFilterProjectManager([]);
      filterChanged = true;
    }
    
    if (filters.platformPm && filters.platformPm.length > 0) {
      const newValues = filters.platformPm as string[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterPlatformPm)) {
        setFilterPlatformPm(newValues);
        filterChanged = true;
      }
    } else if (filterPlatformPm.length > 0) {
      setFilterPlatformPm([]);
      filterChanged = true;
    }
    
    if (filters.se && filters.se.length > 0) {
      const newValues = filters.se as string[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterSe)) {
        setFilterSe(newValues);
        filterChanged = true;
      }
    } else if (filterSe.length > 0) {
      setFilterSe([]);
      filterChanged = true;
    }
    
    if (filters.securitySe && filters.securitySe.length > 0) {
      const newValues = filters.securitySe as string[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterSecuritySe)) {
        setFilterSecuritySe(newValues);
        filterChanged = true;
      }
    } else if (filterSecuritySe.length > 0) {
      setFilterSecuritySe([]);
      filterChanged = true;
    }
    
    if (filters.tes && filters.tes.length > 0) {
      const newValues = filters.tes as string[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterTes)) {
        setFilterTes(newValues);
        filterChanged = true;
      }
    } else if (filterTes.length > 0) {
      setFilterTes([]);
      filterChanged = true;
    }
    
    if (sortChanged || filterChanged) {
      // 【2026-04-09】重置分页
    setCurrentPage(1);
    }
  }

  // 分支选项
  const branchFilterOptions = useMemo(
    () => branches.map(b => ({ label: b.name, value: b.id })),
    [branches]
  )

  const columns: any[] = [
    {
      title: '日期',
      dataIndex: 'scheduleDate',
      key: 'scheduleDate',
      width: 160,
      fixed: 'left' as const,
      sorter: true,
      sortOrder: sortField === 'scheduleDate' ? sortOrder : null,
      filteredValue: dateRange ? [dateRange[0]?.toISOString(), dateRange[1]?.toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <RangePicker
            value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : dateRange}
            onChange={(dates) => {
              if (!dates) {
                setSelectedKeys([])
                return
              }
              setSelectedKeys([dates[0].toISOString(), dates[1].toISOString()])
            }}
            style={{ width: 260, marginBottom: 8 }}
            placeholder={['开始日期(含)', '结束日期(含)']}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters?.()
                confirm()
                setDateRange(null)
                // 【2026-04-09】重置分页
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
                confirm()
                setDateRange(selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : null)
                // 【2026-04-09】重置分页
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
      filterIcon: () => <FilterOutlined style={{ color: dateRange ? '#2563eb' : undefined }} />,
      render: (date: string) => (
        <Space>
          <CalendarOutlined style={{ color: '#2563eb' }} />
          <span style={{ fontWeight: 500 }}>{dayjs(date).format('YYYY-MM-DD')}</span>
        </Space>
      ),
    },
    {
      title: '星期',
      key: 'weekday',
      width: 90,
      render: (_: any, record: ReviewSchedule) => getWeekday(record.scheduleDate),
    },
    {
      title: '评审分支',
      dataIndex: 'branches',
      key: 'branches',
      width: 200,
      // 【2026-04-09】修复分支筛选下拉框太宽的问题，使用固定宽度200px
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            placeholder="选择分支"
            options={branchFilterOptions}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            showSearch
            optionFilterProp="label"
            allowClear
            // 【2026-04-09】限制下拉框宽度，避免超出屏幕
            style={{ width: 200, marginBottom: 8 }}
            // 【2026-04-09】限制下拉面板宽度，避免选项过长导致显示异常
            dropdownStyle={{ maxWidth: 200 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters?.()
                confirm()
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              确定
            </Button>
          </div>
        </div>
      ),
      filteredValue: filterBranchIds.length > 0 ? filterBranchIds : null,
      filterIcon: () => <FilterOutlined style={{ color: filterBranchIds.length > 0 ? '#2563eb' : undefined }} />,
      render: (branches: Branch[]) => renderMultipleTags(branches),
    },
    {
      title: '项目经理',
      dataIndex: 'projectManager',
      key: 'projectManager',
      width: 180,
      // 【2026-04-09】使用UserFilterDropdown组件替代自定义筛选，保持与commercial-reviews页面一致
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filterProjectManager}
          onChange={(values) => {
            setFilterProjectManager(values)
            // 【2026-04-09】重置分页
    setCurrentPage(1)
          }}
          placeholder="搜索姓名或工号"
          width={200}
        />
      ),
      filteredValue: filterProjectManager.length > 0 ? filterProjectManager : null,
      filterIcon: () => getUserFilterIcon(filterProjectManager.length > 0),
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '基础平台',
      dataIndex: 'platformPm',
      key: 'platformPm',
      width: 180,
      // 【2026-04-09】使用UserFilterDropdown组件替代自定义筛选
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filterPlatformPm}
          onChange={(values) => {
            setFilterPlatformPm(values)
            // 【2026-04-09】重置分页
    setCurrentPage(1)
          }}
          placeholder="搜索姓名或工号"
          width={200}
        />
      ),
      filteredValue: filterPlatformPm.length > 0 ? filterPlatformPm : null,
      filterIcon: () => getUserFilterIcon(filterPlatformPm.length > 0),
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: 'SE',
      dataIndex: 'se',
      key: 'se',
      width: 180,
      // 【2026-04-09】使用UserFilterDropdown组件替代自定义筛选
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filterSe}
          onChange={(values) => {
            setFilterSe(values)
            // 【2026-04-09】重置分页
    setCurrentPage(1)
          }}
          placeholder="搜索姓名或工号"
          width={200}
        />
      ),
      filteredValue: filterSe.length > 0 ? filterSe : null,
      filterIcon: () => getUserFilterIcon(filterSe.length > 0),
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '安全SE',
      dataIndex: 'securitySe',
      key: 'securitySe',
      width: 180,
      // 【2026-04-09】使用UserFilterDropdown组件替代自定义筛选
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filterSecuritySe}
          onChange={(values) => {
            setFilterSecuritySe(values)
            // 【2026-04-09】重置分页
    setCurrentPage(1)
          }}
          placeholder="搜索姓名或工号"
          width={200}
        />
      ),
      filteredValue: filterSecuritySe.length > 0 ? filterSecuritySe : null,
      filterIcon: () => getUserFilterIcon(filterSecuritySe.length > 0),
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: 'TSE',
      dataIndex: 'tes',
      key: 'tes',
      width: 180,
      // 【2026-04-09】使用UserFilterDropdown组件替代自定义筛选
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filterTes}
          onChange={(values) => {
            setFilterTes(values)
            // 【2026-04-09】重置分页
    setCurrentPage(1)
          }}
          placeholder="搜索姓名或工号"
          width={200}
        />
      ),
      filteredValue: filterTes.length > 0 ? filterTes : null,
      filterIcon: () => getUserFilterIcon(filterTes.length > 0),
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      // 【2026-04-09】恢复fixed: 'right'，通过tableKey强制重新渲染解决错位
      fixed: 'right' as const,
      render: (_: any, record: ReviewSchedule) => {
        if (!hasWritePermission) return null
        return (
          <Space size="small">
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              style={{ padding: '0 4px' }}
            >
              编辑
            </Button>
            <Popconfirm
              title="确认删除"
              description="确定要删除这个排班吗？此操作不可恢复。"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="link"
                danger
                size="small"
                icon={<DeleteOutlined />}
                style={{ padding: '0 4px' }}
              >
                删除
              </Button>
            </Popconfirm>
          </Space>
        )
      },
    },
  ]

  return (
    <div className={`review-schedule-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="review-schedule-header">
        <div className="review-schedule-header-left">
          <CalendarOutlined className="review-schedule-header-icon" />
          <h1 className="review-schedule-title">评审排班管理</h1>
        </div>
        <div className="review-schedule-header-actions">
          {hasWritePermission && selectedRowKeys.length > 0 && (
            <Popconfirm
              title="批量删除确认"
              description={`确定要删除选中的 ${selectedRowKeys.length} 条排班吗？此操作不可恢复。`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <button className="action-btn" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)' }}>
                <DeleteOutlined />
                <span>批量删除 ({selectedRowKeys.length})</span>
              </button>
            </Popconfirm>
          )}
          <button className="action-btn" onClick={handleExport} disabled={schedules.length === 0}>
            <DownloadOutlined />
            <span>导出Excel</span>
          </button>
          {hasWritePermission && (
            <>
              <button className="action-btn" onClick={() => setImportModalVisible(true)}>
                <UploadOutlined />
                <span>导入Excel</span>
              </button>
              <button className="action-btn primary" onClick={handleAdd}>
                <PlusOutlined />
                <span>新增排班</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="review-schedule-table-wrapper" style={{ marginTop: 24 }}>
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <Table
            className="review-schedule-table"
            columns={columns}
            dataSource={schedules}
            rowKey="id"
            loading={loading}
            // 【2026-04-09】scroll.x需要大于列宽总和，预留空间防止错位
            // 列宽总和: 160+90+200+180*5+150 = 1500，设置为1600确保足够
            scroll={{ x: 1600, y: 'calc(100vh - 380px)' }}
            sticky={true}
            onChange={handleTableChange}
            locale={{
              emptyText: (
                <div className="empty-state">
                  <CalendarOutlined className="empty-state-icon" />
                  <h3 className="empty-state-title">暂无排班数据</h3>
                  <p className="empty-state-description">
                    {totalCount === 0 && !dateRange && filterBranchIds.length === 0 && filterProjectManager.length === 0 && filterPlatformPm.length === 0 && filterSe.length === 0 && filterSecuritySe.length === 0 && filterTes.length === 0
                      ? '系统中还没有排班记录，点击上方按钮创建第一个排班'
                      : '没有找到符合条件的排班记录，请调整筛选条件'}
                  </p>
                </div>
              ),
            }}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: totalCount,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
              position: ['bottomRight'],
              onChange: (page, pageSize) => {
                // 【2026-04-09】更新分页状态
                setCurrentPage(page)
                setPageSize(pageSize)
              },
            }}
            rowSelection={
              hasWritePermission
                ? {
                    selectedRowKeys,
                    onChange: setSelectedRowKeys,
                  }
                : undefined
            }
          />
        )}
      </div>

      <Modal
        className="review-schedule-modal"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={800}
        destroyOnHidden
        styles={{
          header: { display: 'none' },
          body: { paddingTop: 16 },
        }}
        closable
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="排班日期"
            name="scheduleDate"
            rules={[{ required: true, message: '请选择排班日期' }]}
          >
            <DatePicker style={{ width: '100%' }} placeholder="请选择排班日期" />
          </Form.Item>

          <Form.Item
            label="评审分支"
            name="branchIds"
            rules={[{ required: true, message: '请选择评审分支' }]}
          >
            <Select
              mode="multiple"
              placeholder="请选择评审分支"
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {branches.map(b => (
                <Select.Option key={b.id} value={b.id}>
                  {b.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="项目经理"
                name="projectManager"
                rules={[{ required: true, message: '请选择项目经理' }]}
              >
                <SearchUserMultiSelect placeholder="请输入工号、姓名或邮箱搜索" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="基础平台"
                name="platformPm"
                rules={[{ required: true, message: '请选择基础平台' }]}
              >
                <SearchUserMultiSelect placeholder="请输入工号、姓名或邮箱搜索" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="SE"
                name="se"
                rules={[{ required: true, message: '请选择SE' }]}
              >
                <SearchUserMultiSelect placeholder="请输入工号、姓名或邮箱搜索" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="安全SE"
                name="securitySe"
                rules={[{ required: true, message: '请选择安全SE' }]}
              >
                <SearchUserMultiSelect placeholder="请输入工号、姓名或邮箱搜索" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="TSE"
            name="tes"
            rules={[{ required: true, message: '请选择TSE' }]}
          >
            <SearchUserMultiSelect placeholder="请输入工号、姓名或邮箱搜索" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                {editingSchedule ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="review-schedule-modal"
        open={importModalVisible}
        onCancel={() => {
          setImportModalVisible(false)
          setImportResult(null)
        }}
        footer={null}
        width={600}
        destroyOnHidden
        styles={{
          header: { display: 'none' },
          body: { paddingTop: 16 },
        }}
        closable
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="导入说明"
          description={
            <div style={{ fontSize: 13 }}>
              <p style={{ marginBottom: 8 }}>
                <strong>Excel格式要求：</strong>
              </p>
              <ul style={{ paddingLeft: 20, marginBottom: 8 }}>
                <li><strong>A列：</strong>日期（格式：20260316），不能为空</li>
                <li><strong>B列：</strong>评审分支名称</li>
                <li><strong>C列：</strong>项目经理（姓名 工号，多人换行分隔）</li>
                <li><strong>D列：</strong>基础平台（姓名 工号，多人换行分隔）</li>
                <li><strong>E列：</strong>SE（姓名 工号，多人换行分隔）</li>
                <li><strong>F列：</strong>安全SE（姓名 工号，多人换行分隔）</li>
                <li><strong>G列：</strong>TSE（姓名 工号，多人换行分隔）</li>
              </ul>
              <p style={{ marginBottom: 0, color: '#2563eb' }}>
                <strong>提示：</strong>导出的Excel文件可直接导入，系统会自动跳过"星期"列
              </p>
            </div>
          }
        />

        <Upload.Dragger
          accept=".xlsx,.xls"
          beforeUpload={(file) => {
            handleImport(file)
            return false
          }}
          showUploadList={false}
        >
          <p className="ant-upload-drag-icon">
            <FileExcelOutlined style={{ fontSize: 48, color: '#2563eb' }} />
          </p>
          <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
          <p className="ant-upload-hint">支持 .xlsx 或 .xls 格式</p>
        </Upload.Dragger>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={importResult.success ? 'success' : 'warning'}
              showIcon
              message={importResult.message}
              description={
                <div>
                  <p>
                    成功：<strong>{importResult.data.successCount}</strong> 条，失败：
                    <strong>{importResult.data.failedCount}</strong> 条
                  </p>
                  {importResult.data.errors.length > 0 && (
                    <>
                      <Divider style={{ margin: '12px 0' }} />
                      <p style={{ marginBottom: 8 }}>
                        <strong>错误详情：</strong>
                      </p>
                      {importResult.data.errors.map((error, index) => (
                        <p key={index} style={{ marginBottom: 4, color: '#ef4444' }}>
                          第{error.row}行：{error.reason}
                          {error.date && ` (日期: ${error.date})`}
                        </p>
                      ))}
                    </>
                  )}
                </div>
              }
            />
          </div>
        )}

        <div style={{ marginTop: 24, textAlign: 'right' }}>
          <Space>
            <Button onClick={handleDownloadTemplate}>
              <DownloadOutlined />
              下载模板
            </Button>
            <Button
              onClick={() => {
                setImportModalVisible(false)
                setImportResult(null)
              }}
            >
              关闭
            </Button>
          </Space>
        </div>
      </Modal>
    </div>
  )
}

export default ReviewSchedulePage
