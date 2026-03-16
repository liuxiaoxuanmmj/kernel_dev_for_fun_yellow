import { useState, useEffect } from 'react'
import { Table, Tag, Select, Badge, Input, message } from 'antd'
import { ReloadOutlined, EyeOutlined, SearchOutlined, FilterOutlined, UnorderedListOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import tasksService, { Task } from '../services/tasks.service'
import type { ColumnsType } from 'antd/es/table'
import './TaskList.css'

const TaskListPage = () => {
  const navigate = useNavigate()
  
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [searchText, setSearchText] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      setDarkMode(savedMode === 'true')
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        setDarkMode(mode === 'true')
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    const interval = setInterval(() => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode && (mode === 'true') !== darkMode) {
        setDarkMode(mode === 'true')
      }
    }, 500)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [darkMode])

  const fetchTasks = async (page: number = 1, pageSize: number = 10) => {
    setLoading(true)
    try {
      const response = await tasksService.getTasks({
        page,
        page_size: pageSize,
        status: statusFilter
      })
      setTasks(response.tasks || [])
      setPagination(prev => ({
        ...prev,
        current: page,
        pageSize: pageSize,
        total: response.total || 0
      }))
    } catch (err) {
      console.error('Error fetching tasks:', err)
      message.error('获取任务列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [statusFilter])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'success'
      case 'RUNNING':
        return 'processing'
      case 'FAILED':
      case 'ERROR':
        return 'error'
      case 'PENDING':
      case 'CREATED':
      case 'QUEUED':
        return 'warning'
      default:
        return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return '已完成'
      case 'RUNNING':
        return '运行中'
      case 'FAILED':
      case 'ERROR':
        return '失败'
      case 'PENDING':
      case 'CREATED':
      case 'QUEUED':
        return '待执行'
      case 'CANCELLED':
        return '已取消'
      case 'PAUSED':
        return '已暂停'
      default:
        return status
    }
  }

  const getTestTypeText = (testType: string) => {
    const testTypeMap: Record<string, string> = {
      'CIDA': '底层功能测试',
      'hulk': '数据一致性压测',
      'long-run': '底层长稳压测',
      'micro-perf': '微观性能测试',
      'system-func': '整机功能测试',
      'system-stability': '整机稳定性压测',
      'system-perf': '整机性能测试',
      'compatibility': '兼容性测试',
      'fuzzing': '模糊测试',
      'module-specific': '模块专项测试'
    }
    return testTypeMap[testType] || testType || '-'
  }

  const formatTime = (time: string) => {
    if (!time) return '-'
    return new Date(time).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const columns: ColumnsType<Task> = [
    {
      title: '任务ID',
      dataIndex: 'task_id',
      key: 'task_id',
      width: 120,
      render: (text: string) => <span className="task-id-cell">{text}</span>
    },
    {
      title: '设备ID',
      dataIndex: 'device_id',
      key: 'device_id',
      width: 120,
      render: (text: string) => <span className="device-id-cell">{text}</span>
    },
    {
      title: '测试类型',
      dataIndex: 'test_type',
      key: 'test_type',
      width: 140,
      render: (testType: string) => (
        <Tag className="test-type-tag" color="blue">{getTestTypeText(testType)}</Tag>
      )
    },
    {
      title: '用例数',
      dataIndex: 'test_cases',
      key: 'test_cases_count',
      width: 80,
      render: (testCases: string[]) => (
        <span className="case-count-badge">{testCases?.length || 0}</span>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: string) => (
        <Tag className="status-tag" color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 130,
      render: (time: string) => <span className="time-cell">{formatTime(time)}</span>
    },
    {
      title: '开始时间',
      dataIndex: 'started_at',
      key: 'started_at',
      width: 130,
      render: (time: string) => <span className="time-cell">{formatTime(time)}</span>
    },
    {
      title: '完成时间',
      dataIndex: 'completed_at',
      key: 'completed_at',
      width: 130,
      render: (time: string) => <span className="time-cell">{formatTime(time)}</span>
    },
    {
      title: '操作',
      key: 'action',
      width: 90,
      fixed: 'right',
      render: (_, record) => (
        <button className="detail-btn" onClick={() => navigate(`/task-detail/${record.task_id}`)}>
          <EyeOutlined />
          <span>详情</span>
        </button>
      )
    }
  ]

  const handleTableChange = (newPagination: any) => {
    fetchTasks(newPagination.current, newPagination.pageSize)
  }

  const handleRefresh = () => {
    fetchTasks(pagination.current, pagination.pageSize)
  }

  const handleSearch = () => {
    fetchTasks(1, pagination.pageSize)
  }

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '14%' }} />
          <div className="skeleton-cell" style={{ width: '8%' }} />
          <div className="skeleton-cell" style={{ width: '9%' }} />
          <div className="skeleton-cell" style={{ width: '13%' }} />
          <div className="skeleton-cell" style={{ width: '13%' }} />
          <div className="skeleton-cell" style={{ width: '13%' }} />
          <div className="skeleton-cell" style={{ width: '9%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
      </svg>
      <h3 className="empty-state-title">暂无任务记录</h3>
      <p className="empty-state-description">系统中还没有任务记录</p>
    </div>
  )

  const filteredTasks = tasks.filter(task => 
    searchText === '' || 
    task.task_id.includes(searchText) || 
    task.device_id.includes(searchText)
  )

  const taskStats = {
    total: tasks.length,
    running: tasks.filter(t => t.status === 'RUNNING').length,
    completed: tasks.filter(t => t.status === 'COMPLETED').length,
    failed: tasks.filter(t => t.status === 'FAILED' || t.status === 'ERROR').length
  }

  return (
    <div className={`task-list-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="task-list-header">
        <div className="task-list-header-left">
          <svg className="task-list-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
          </svg>
          <h1 className="task-list-title">任务列表</h1>
        </div>
        <div className="task-list-header-actions">
          <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
            <ReloadOutlined spin={loading} />
            <span>刷新</span>
          </button>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon total">
            <UnorderedListOutlined />
          </div>
          <div className="stat-content">
            <span className="stat-value">{taskStats.total}</span>
            <span className="stat-label">总任务数</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon running">
            <LoadingOutlined />
          </div>
          <div className="stat-content">
            <span className="stat-value">{taskStats.running}</span>
            <span className="stat-label">运行中</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon completed">
            <CheckCircleOutlined />
          </div>
          <div className="stat-content">
            <span className="stat-value">{taskStats.completed}</span>
            <span className="stat-label">已完成</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon failed">
            <CloseCircleOutlined />
          </div>
          <div className="stat-content">
            <span className="stat-value">{taskStats.failed}</span>
            <span className="stat-label">失败</span>
          </div>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <Input
              placeholder="搜索任务ID或设备ID"
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={handleSearch}
            />
          </div>
          <div className="filter-item">
            <Select
              placeholder="选择状态"
              value={statusFilter}
              onChange={setStatusFilter}
              allowClear
              style={{ width: '100%' }}
            >
              <Select.Option value="PENDING">待执行</Select.Option>
              <Select.Option value="RUNNING">运行中</Select.Option>
              <Select.Option value="COMPLETED">已完成</Select.Option>
              <Select.Option value="FAILED">失败</Select.Option>
              <Select.Option value="CANCELLED">已取消</Select.Option>
              <Select.Option value="PAUSED">已暂停</Select.Option>
            </Select>
          </div>
        </div>
      </div>

      <div className="task-list-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : filteredTasks.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="task-list-table"
            columns={columns}
            dataSource={filteredTasks}
            rowKey="task_id"
            loading={false}
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: (page, pageSize) => handleTableChange({ current: page, pageSize })
            }}
            scroll={{ x: 1200 }}
          />
        )}
      </div>
    </div>
  )
}

export default TaskListPage
