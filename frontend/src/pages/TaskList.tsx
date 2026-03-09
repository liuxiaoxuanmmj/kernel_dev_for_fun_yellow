import { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Input, Select, DatePicker, Badge } from 'antd'
import { ReloadOutlined, EyeOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import tasksService, { Task } from '../services/tasks.service'
import type { ColumnsType } from 'antd/es/table'

const { RangePicker } = DatePicker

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
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [statusFilter])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success'
      case 'running':
        return 'processing'
      case 'failed':
        return 'error'
      case 'pending':
        return 'warning'
      default:
        return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return '已完成'
      case 'running':
        return '运行中'
      case 'failed':
        return '失败'
      case 'pending':
        return '待执行'
      default:
        return status
    }
  }

  const getTestTypeText = (testType: string) => {
    const testTypeMap: Record<string, string> = {
      'hm-test': '底层功能测试',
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

  const columns: ColumnsType<Task> = [
    {
      title: '任务ID',
      dataIndex: 'task_id',
      key: 'task_id',
      width: 100,
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    {
      title: '设备ID',
      dataIndex: 'device_id',
      key: 'device_id',
      width: 100
    },
    {
      title: '测试类型',
      dataIndex: 'test_type',
      key: 'test_type',
      width: 140,
      render: (testType: string) => getTestTypeText(testType)
    },
    {
      title: '用例数',
      dataIndex: 'test_cases',
      key: 'test_cases_count',
      width: 70,
      render: (testCases: string[]) => (
        <Badge count={testCases?.length || 0} showZero style={{ backgroundColor: '#1890ff' }} />
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 140,
      render: (time: string) => time ? new Date(time).toLocaleString('zh-CN') : '-'
    },
    {
      title: '开始时间',
      dataIndex: 'started_at',
      key: 'started_at',
      width: 140,
      render: (time: string) => time ? new Date(time).toLocaleString('zh-CN') : '-'
    },
    {
      title: '完成时间',
      dataIndex: 'completed_at',
      key: 'completed_at',
      width: 140,
      render: (time: string) => time ? new Date(time).toLocaleString('zh-CN') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 70,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/task-detail/${record.task_id}`)}
        >
          详情
        </Button>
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

  return (
    <div style={{ padding: 12 }}>
      <Card
        title="任务列表"
        bodyStyle={{ padding: 12 }}
        extra={
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
            loading={loading}
          >
            刷新
          </Button>
        }
      >
        <div style={{ marginBottom: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Input
            placeholder="搜索任务ID或设备ID"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 250 }}
          />
          <Select
            placeholder="选择状态"
            value={statusFilter}
            onChange={setStatusFilter}
            allowClear
            style={{ width: 150 }}
          >
            <Select.Option value="pending">待执行</Select.Option>
            <Select.Option value="running">运行中</Select.Option>
            <Select.Option value="completed">已完成</Select.Option>
            <Select.Option value="failed">失败</Select.Option>
          </Select>
        </div>

        <Table
          columns={columns}
          dataSource={tasks.filter(task => 
            searchText === '' || 
            task.task_id.includes(searchText) || 
            task.device_id.includes(searchText)
          )}
          rowKey="task_id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          size="small"
        />
      </Card>
    </div>
  )
}

export default TaskListPage
