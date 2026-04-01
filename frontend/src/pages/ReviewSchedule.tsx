import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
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
  ReloadOutlined,
  InfoCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileExcelOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { reviewScheduleService } from '../services/reviewSchedule.service'
import { branchesService } from '../services/branches.service'
import { usersService } from '../services/users.service'
import { useAuth } from '../contexts/AuthContext'
import type {
  ReviewSchedule,
  Branch,
  User,
  CreateReviewScheduleDto,
  UpdateReviewScheduleDto,
  ImportResult,
  ReviewScheduleUser,
} from '../types'
import './ReviewSchedule.css'

const { RangePicker } = DatePicker

function ReviewSchedulePage() {
  const { user } = useAuth()
  const [schedules, setSchedules] = useState<ReviewSchedule[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [users, setUsers] = useState<User[]>([])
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

  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [filterIsRoutine, setFilterIsRoutine] = useState<boolean[]>([])
  const [filterBranchIds, setFilterBranchIds] = useState<string[]>([])
  const [filterProjectManager, setFilterProjectManager] = useState<string[]>([])
  const [filterPlatformPm, setFilterPlatformPm] = useState<string[]>([])
  const [filterSe, setFilterSe] = useState<string[]>([])
  const [filterSecuritySe, setFilterSecuritySe] = useState<string[]>([])
  const [filterTes, setFilterTes] = useState<string[]>([])

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })

  const [sorter, setSorter] = useState<{
    field: string;
    order: 'ascend' | 'descend' | null;
  }>({
    field: 'scheduleDate',
    order: 'descend',
  })

  const hasWritePermission = useMemo(() => {
    return user?.role === 'PRODUCT_PM' || user?.role === 'ADMINISTRATOR'
  }, [user?.role])

  useEffect(() => {
    fetchBranches()
    fetchUsers()
  }, [])

  useEffect(() => {
    fetchSchedules()
  }, [pagination.current, pagination.pageSize, sorter.field, sorter.order, dateRange, filterIsRoutine, filterBranchIds, filterProjectManager, filterPlatformPm, filterSe, filterSecuritySe, filterTes])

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

  const fetchSchedules = async () => {
    try {
      setLoading(true)
      const params: any = {
        page: pagination.current,
        pageSize: pagination.pageSize,
      }

      if (sorter.order) {
        params.sortBy = sorter.field || 'scheduleDate'
        params.sortOrder = sorter.order === 'ascend' ? 'asc' : 'desc'
      }

      if (dateRange && dateRange[0] && dateRange[1]) {
        params.startDate = dateRange[0].format('YYYY-MM-DD')
        params.endDate = dateRange[1].format('YYYY-MM-DD')
      }
      if (filterIsRoutine.length > 0) {
        params.isRoutineReview = filterIsRoutine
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
      setPagination(prev => ({ ...prev, total: response.total }))
    } catch (error) {
      message.error('获取排班列表失败')
    } finally {
      setLoading(false)
    }
  }

  /**
   * 获取分支列表
   * 注意：branchesService.getAll() 返回格式为 { data, total, page, pageSize }
   */
  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll()
      setBranches(result.data)
    } catch (error) {
      console.error('获取分支列表失败:', error)
    }
  }

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
    } catch (error) {
      console.error('获取用户列表失败:', error)
    }
  }

  const stats = useMemo(() => {
    const total = pagination.total
    const routineCount = schedules.filter(s => s.isRoutineReview).length
    const nonRoutineCount = schedules.filter(s => !s.isRoutineReview).length
    const currentMonth = dayjs()
    const thisMonthCount = schedules.filter(s =>
      dayjs(s.scheduleDate).month() === currentMonth.month() &&
      dayjs(s.scheduleDate).year() === currentMonth.year()
    ).length

    return { total, routineCount, nonRoutineCount, thisMonthCount }
  }, [schedules, pagination.total])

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
      isRoutineReview: schedule.isRoutineReview,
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
        isRoutineReview: values.isRoutineReview || false,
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
      if (filterIsRoutine.length > 0) {
        params.isRoutineReview = filterIsRoutine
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
    setFilterIsRoutine([])
    setFilterBranchIds([])
    setFilterProjectManager([])
    setFilterPlatformPm([])
    setFilterSe([])
    setFilterSecuritySe([])
    setFilterTes([])
    setSorter({ field: 'scheduleDate', order: 'descend' })
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  const handleTableChange = (
    _pagination: any,
    filters: any,
    tableSorter: any
  ) => {
    const { field, order } = tableSorter || {};
    
    const newField = field || 'scheduleDate';
    const sortChanged = newField !== sorter.field || order !== sorter.order;
    
    setSorter({
      field: newField,
      order: order,
    });
    
    let filterChanged = false;
    
    if (filters.scheduleDate && filters.scheduleDate.length === 2) {
      const newDateRange = filters.scheduleDate as [dayjs.Dayjs, dayjs.Dayjs];
      if (JSON.stringify(newDateRange) !== JSON.stringify(dateRange)) {
        setDateRange(newDateRange);
        filterChanged = true;
      }
    } else if (dateRange !== null) {
      setDateRange(null);
      filterChanged = true;
    }
    
    if (filters.isRoutineReview && filters.isRoutineReview.length > 0) {
      const newValues = filters.isRoutineReview as boolean[];
      if (JSON.stringify(newValues) !== JSON.stringify(filterIsRoutine)) {
        setFilterIsRoutine(newValues);
        filterChanged = true;
      }
    } else if (filterIsRoutine.length > 0) {
      setFilterIsRoutine([]);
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
      setPagination(prev => ({ ...prev, current: 1 }));
    }
  }

  const columns: any[] = [
    {
      title: '日期',
      dataIndex: 'scheduleDate',
      key: 'scheduleDate',
      width: 160,
      fixed: 'left' as const,
      sorter: true,
      sortOrder: sorter.field === 'scheduleDate' ? sorter.order : null,
      filteredValue: dateRange || null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <RangePicker
            value={selectedKeys || null}
            onChange={(dates) => setSelectedKeys(dates)}
            style={{ width: 220, marginBottom: 8, display: 'block' }}
            placeholder={['开始日期', '结束日期']}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => confirm()}
              size="small"
              style={{ width: 90 }}
            >
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <CalendarOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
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
      title: '是否例行评审',
      dataIndex: 'isRoutineReview',
      key: 'isRoutineReview',
      width: 130,
      filters: [
        { text: '是', value: true },
        { text: '否', value: false },
      ],
      filteredValue: filterIsRoutine.length > 0 ? filterIsRoutine : null,
      render: (isRoutine: boolean) => (
        <Tag color={isRoutine ? 'green' : 'default'} icon={isRoutine ? <CheckCircleOutlined /> : <CloseCircleOutlined />}>
          {isRoutine ? '是' : '否'}
        </Tag>
      ),
    },
    {
      title: '评审分支',
      dataIndex: 'branches',
      key: 'branches',
      width: 200,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择分支"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {branches.map(b => (
              <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
            ))}
          </Select>
          <Space>
            <Button
              type="primary"
              onClick={() => confirm()}
              size="small"
              style={{ width: 90 }}
            >
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterBranchIds.length > 0 ? filterBranchIds : null,
      render: (branches: Branch[]) => renderMultipleTags(branches),
    },
    {
      title: '项目经理',
      dataIndex: 'projectManager',
      key: 'projectManager',
      width: 180,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择项目经理"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {users.map(u => (
              <Select.Option key={u.email} value={u.email}>
                {u.username} ({u.id})
              </Select.Option>
            ))}
          </Select>
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterProjectManager.length > 0 ? filterProjectManager : null,
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '基础平台',
      dataIndex: 'platformPm',
      key: 'platformPm',
      width: 180,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择基础平台"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {users.map(u => (
              <Select.Option key={u.email} value={u.email}>
                {u.username} ({u.id})
              </Select.Option>
            ))}
          </Select>
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterPlatformPm.length > 0 ? filterPlatformPm : null,
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: 'SE',
      dataIndex: 'se',
      key: 'se',
      width: 180,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择SE"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {users.map(u => (
              <Select.Option key={u.email} value={u.email}>
                {u.username} ({u.id})
              </Select.Option>
            ))}
          </Select>
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterSe.length > 0 ? filterSe : null,
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '安全SE',
      dataIndex: 'securitySe',
      key: 'securitySe',
      width: 180,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择安全SE"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {users.map(u => (
              <Select.Option key={u.email} value={u.email}>
                {u.username} ({u.id})
              </Select.Option>
            ))}
          </Select>
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterSecuritySe.length > 0 ? filterSecuritySe : null,
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: 'TSE',
      dataIndex: 'tes',
      key: 'tes',
      width: 180,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 200 }}>
          <Select
            mode="multiple"
            placeholder="选择TSE"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            showSearch
            optionFilterProp="children"

            allowClear
          >
            {users.map(u => (
              <Select.Option key={u.email} value={u.email}>
                {u.username} ({u.id})
              </Select.Option>
            ))}
          </Select>
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
              筛选
            </Button>
            <Button
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filteredValue: filterTes.length > 0 ? filterTes : null,
      render: (users: ReviewScheduleUser[]) => renderUserTags(users),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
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

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="stats-card">
            <div className="stats-content">
              <div className="stats-icon total">
                <CalendarOutlined />
              </div>
              <div className="stats-info">
                <div className="stats-value">{stats.total}</div>
                <div className="stats-label">总排班数</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stats-card">
            <div className="stats-content">
              <div className="stats-icon routine">
                <CheckCircleOutlined />
              </div>
              <div className="stats-info">
                <div className="stats-value">{stats.routineCount}</div>
                <div className="stats-label">例行评审</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stats-card">
            <div className="stats-content">
              <div className="stats-icon non-routine">
                <CloseCircleOutlined />
              </div>
              <div className="stats-info">
                <div className="stats-value">{stats.nonRoutineCount}</div>
                <div className="stats-label">非例行评审</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stats-card">
            <div className="stats-content">
              <div className="stats-icon this-month">
                <CalendarOutlined />
              </div>
              <div className="stats-info">
                <div className="stats-value">{stats.thisMonthCount}</div>
                <div className="stats-label">本月排班</div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <div className="review-schedule-table-wrapper">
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
            scroll={{ x: 1800 }}
            onChange={handleTableChange}
            locale={{
              emptyText: (
                <div className="empty-state">
                  <CalendarOutlined className="empty-state-icon" />
                  <h3 className="empty-state-title">暂无排班数据</h3>
                  <p className="empty-state-description">
                    {pagination.total === 0 && !dateRange && filterIsRoutine.length === 0 && filterBranchIds.length === 0 && filterProjectManager.length === 0 && filterPlatformPm.length === 0 && filterSe.length === 0 && filterSecuritySe.length === 0 && filterTes.length === 0
                      ? '系统中还没有排班记录，点击上方按钮创建第一个排班'
                      : '没有找到符合条件的排班记录，请调整筛选条件'}
                  </p>
                </div>
              ),
            }}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: (page, pageSize) => {
                setPagination(prev => ({ ...prev, current: page, pageSize }))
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
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="排班日期"
                name="scheduleDate"
                rules={[{ required: true, message: '请选择排班日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择排班日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="是否例行评审" name="isRoutineReview">
                <Select placeholder="请选择">
                  <Select.Option value={true}>是</Select.Option>
                  <Select.Option value={false}>否</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="评审分支" name="branchIds">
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
              <Form.Item label="项目经理" name="projectManager">
                <Select
                  mode="multiple"
                  placeholder="请选择项目经理"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                >
                  {users.map(u => (
                    <Select.Option key={u.email} value={u.email}>
                      {u.username} ({u.id})
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="基础平台" name="platformPm">
                <Select
                  mode="multiple"
                  placeholder="请选择基础平台"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                >
                  {users.map(u => (
                    <Select.Option key={u.email} value={u.email}>
                      {u.username} ({u.id})
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="SE" name="se">
                <Select
                  mode="multiple"
                  placeholder="请选择SE"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                >
                  {users.map(u => (
                    <Select.Option key={u.email} value={u.email}>
                      {u.username} ({u.id})
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="安全SE" name="securitySe">
                <Select
                  mode="multiple"
                  placeholder="请选择安全SE"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                >
                  {users.map(u => (
                    <Select.Option key={u.email} value={u.email}>
                      {u.username} ({u.id})
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="TSE" name="tes">
            <Select
              mode="multiple"
              placeholder="请选择TSE"
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {users.map(u => (
                <Select.Option key={u.email} value={u.email}>
                  {u.username} ({u.id})
                </Select.Option>
              ))}
            </Select>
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
                <li><strong>B列：</strong>是否例行评审（是/否）</li>
                <li><strong>C列：</strong>评审分支名称</li>
                <li><strong>D列：</strong>项目经理（姓名 工号，多人换行分隔）</li>
                <li><strong>E列：</strong>基础平台（姓名 工号，多人换行分隔）</li>
                <li><strong>F列：</strong>SE（姓名 工号，多人换行分隔）</li>
                <li><strong>G列：</strong>安全SE（姓名 工号，多人换行分隔）</li>
                <li><strong>H列：</strong>TSE（姓名 工号，多人换行分隔）</li>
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
