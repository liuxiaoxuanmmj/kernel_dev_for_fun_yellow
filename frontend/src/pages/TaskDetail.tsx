import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Tag, Button, Spin, Alert, Table, message, Typography, Progress, Space, Tooltip } from 'antd'
import { ReloadOutlined, LinkOutlined, PauseCircleOutlined, PlayCircleOutlined, StopOutlined } from '@ant-design/icons'
import tasksService, { Task, TaskResult, TestCaseStatus } from '../services/tasks.service'
import { useParams, useNavigate } from 'react-router-dom'

const { Link } = Typography

function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<Task | null>(null)
  const [taskResult, setTaskResult] = useState<TaskResult | null>(null)
  const [testCaseStatuses, setTestCaseStatuses] = useState<TestCaseStatus[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<boolean>(false)
  const [progress, setProgress] = useState<number>(0)
  const pollingIntervalRef = useRef<number | null>(null)
  const isMountedRef = useRef<boolean>(true)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
      case 'COMPLETED':
      case 'passed':
        return 'green'
      case 'offline':
      case 'FAILED':
      case 'ERROR':
        return 'red'
      case 'busy':
      case 'RUNNING':
        return 'orange'
      case 'PAUSED':
        return 'blue'
      case 'PENDING':
      case 'CREATED':
      case 'QUEUED':
        return 'yellow'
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
      case 'PAUSED':
        return '已暂停'
      case 'PENDING':
      case 'CREATED':
      case 'QUEUED':
        return '待执行'
      case 'CANCELLED':
        return '已取消'
      default:
        return status
    }
  }

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
  }, [])

  const pollTaskStatus = useCallback(async () => {
    if (!taskId || !isMountedRef.current) return
    
    try {
      const statusResponse = await tasksService.getTaskStatus(taskId)
      if (!isMountedRef.current) return
      
      const taskDetail = await tasksService.getTaskDetail(taskId)
      if (!isMountedRef.current) return
      setTask(taskDetail)
      
      // 使用后端计算的进度
      if (taskDetail.progress !== undefined) {
        setProgress(taskDetail.progress)
      }
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])

      if (statusResponse.status === 'COMPLETED' || statusResponse.status === 'FAILED' || statusResponse.status === 'CANCELLED' || statusResponse.status === 'ERROR') {
        stopPolling()
        const result = await tasksService.getTaskResult(taskId)
        if (!isMountedRef.current) return
        setTaskResult(result)
        message.info(`任务 ${taskId} 已${statusResponse.status === 'COMPLETED' ? '完成' : statusResponse.status === 'FAILED' || statusResponse.status === 'ERROR' ? '失败' : '取消'}`)
      }
    } catch (err) {
      console.error('Error polling task status:', err)
    }
  }, [taskId, stopPolling])

  const startPolling = useCallback(() => {
    stopPolling()
    pollTaskStatus()
    pollingIntervalRef.current = setInterval(pollTaskStatus, 5000) // 缩短轮询间隔，提高实时性
  }, [pollTaskStatus, stopPolling])

  const fetchTaskDetail = useCallback(async () => {
    if (!taskId || !isMountedRef.current) return
    
    setLoading(true)
    setError(null)
    try {
      const taskDetail = await tasksService.getTaskDetail(taskId)
      if (!isMountedRef.current) return
      setTask(taskDetail)
      
      // 使用后端计算的进度
      if (taskDetail.progress !== undefined) {
        setProgress(taskDetail.progress)
      }
      
      const result = await tasksService.getTaskResult(taskId)
      if (!isMountedRef.current) return
      setTaskResult(result)
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])
      
      if (taskDetail && taskDetail.status !== 'COMPLETED' && taskDetail.status !== 'FAILED' && taskDetail.status !== 'CANCELLED' && taskDetail.status !== 'ERROR') {
        startPolling()
      }
    } catch (err) {
      if (!isMountedRef.current) return
      setError('获取任务详情失败，请重试')
      message.error('获取任务详情失败')
      console.error('Error fetching task detail:', err)
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [taskId, startPolling])

  const handlePauseTask = async () => {
    if (!taskId || !task) return
    
    setActionLoading(true)
    try {
      const result = await tasksService.pauseTask(taskId)
      if (result.success) {
        message.success('任务已暂停')
        fetchTaskDetail()
      } else {
        message.error(result.message || '暂停任务失败')
      }
    } catch (err) {
      message.error('暂停任务失败，请重试')
      console.error('Error pausing task:', err)
    } finally {
      setActionLoading(false)
    }
  }

  const handleResumeTask = async () => {
    if (!taskId || !task) return
    
    setActionLoading(true)
    try {
      const result = await tasksService.resumeTask(taskId)
      if (result.success) {
        message.success('任务已继续')
        fetchTaskDetail()
      } else {
        message.error(result.message || '继续任务失败')
      }
    } catch (err) {
      message.error('继续任务失败，请重试')
      console.error('Error resuming task:', err)
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancelTask = async () => {
    if (!taskId || !task) return
    
    setActionLoading(true)
    try {
      const result = await tasksService.cancelTask(taskId)
      if (result.success) {
        message.success('任务已取消')
        fetchTaskDetail()
      } else {
        message.error(result.message || '取消任务失败')
      }
    } catch (err) {
      message.error('取消任务失败，请重试')
      console.error('Error cancelling task:', err)
    } finally {
      setActionLoading(false)
    }
  }

  useEffect(() => {
    isMountedRef.current = true
    fetchTaskDetail()
    
    return () => {
      isMountedRef.current = false
      stopPolling()
    }
  }, [fetchTaskDetail, stopPolling])

  const handleBack = () => {
    navigate('/task-dispatch')
  }

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ marginBottom: 12 }}>任务详情</h1>
      
      <Card style={{ marginBottom: 12 }} styles={{ body: { padding: 12 } }}>
        {error && (
          <Alert 
            message="错误" 
            description={error} 
            type="error" 
            showIcon 
            style={{ marginBottom: 8 }}
          />
        )}

        <Spin spinning={loading}>
          {task ? (
            <>
              <div style={{ marginBottom: 16 }}>
                <h3 style={{ marginBottom: 8 }}>任务基本信息</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 13 }}>
                  <div><strong>任务ID:</strong> {task.task_id}</div>
                  <div><strong>设备ID:</strong> {task.device_id}</div>
                  {task.device_sn && <div><strong>设备SN:</strong> {task.device_sn}</div>}
                  {task.device_ip && <div><strong>设备IP:</strong> {task.device_ip}</div>}
                  {task.test_type && <div><strong>测试类型:</strong> {task.test_type}</div>}
                  <div><strong>用例数量:</strong> {taskResult?.test_cases?.length || testCaseStatuses.length || 0}</div>
                  <div><strong>任务状态:</strong> <Tag color={getStatusColor(task.status)}>{getStatusText(task.status)}</Tag></div>
                  <div><strong>创建时间:</strong> {task.created_at}</div>
                  {task.started_at && <div><strong>开始时间:</strong> {task.started_at}</div>}
                  {task.completed_at && <div><strong>完成时间:</strong> {task.completed_at}</div>}
                </div>
              </div>

              {/* 任务进度条 */}
              <div style={{ marginBottom: 16 }}>
                <h3 style={{ marginBottom: 8 }}>任务进度</h3>
                <Progress 
                  percent={progress} 
                  status={task.status === 'FAILED' || task.status === 'ERROR' ? 'exception' : task.status === 'COMPLETED' ? 'success' : undefined}
                  strokeColor={{
                    from: '#108ee9',
                    to: '#87d068',
                  }}
                />
                <div style={{ marginTop: 4, fontSize: 12, color: '#666' }}>
                  已完成 {testCaseStatuses.filter(tc => tc.status === 'passed' || tc.status === 'failed').length} / {testCaseStatuses.length} 个测试用例
                </div>
              </div>

              {taskResult?.log_link && (
                <div style={{ marginBottom: 16 }}>
                  <h3 style={{ marginBottom: 4 }}>执行日志</h3>
                  <Link href={taskResult.log_link} target="_blank">
                    <LinkOutlined /> 查看执行日志
                  </Link>
                </div>
              )}

              <div style={{ marginBottom: 16 }}>
                <h3 style={{ marginBottom: 8 }}>测试用例执行情况</h3>
                <Table 
                  columns={[
                    {
                      title: '测试用例',
                      dataIndex: 'name',
                      key: 'name',
                    },
                    {
                      title: '执行状态',
                      dataIndex: 'status',
                      key: 'status',
                      width: 100,
                      render: (status: string) => (
                        <Tag color={getStatusColor(status)}>{getStatusText(status)}</Tag>
                      ),
                    },
                    {
                      title: '执行信息',
                      dataIndex: 'message',
                      key: 'message',
                      render: (message: string) => (
                        <div style={{ maxWidth: 300, overflow: 'auto' }}>{message || '-'}</div>
                      ),
                    },
                  ]} 
                  dataSource={testCaseStatuses.map((tc, index) => ({
                    key: index,
                    name: tc.name,
                    status: tc.status,
                    message: tc.message,
                  }))} 
                  pagination={{ pageSize: 5, size: 'small' }}
                  size="small"
                />
              </div>


            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 32, color: '#999' }}>
              加载任务详情中...
            </div>
          )}
        </Spin>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
          <Button onClick={handleBack}>返回任务列表</Button>
          <Space>
            {/* 任务控制按钮 */}
            {task && task.status === 'RUNNING' && (
              <Tooltip title="暂停任务">
                <Button 
                  icon={<PauseCircleOutlined />} 
                  onClick={handlePauseTask}
                  loading={actionLoading}
                >
                  暂停
                </Button>
              </Tooltip>
            )}
            {task && task.status === 'PAUSED' && (
              <Tooltip title="继续任务">
                <Button 
                  icon={<PlayCircleOutlined />} 
                  onClick={handleResumeTask}
                  loading={actionLoading}
                >
                  继续
                </Button>
              </Tooltip>
            )}
            {task && (task.status === 'RUNNING' || task.status === 'PAUSED' || task.status === 'PENDING' || task.status === 'CREATED' || task.status === 'QUEUED') && (
              <Tooltip title="取消任务">
                <Button 
                  danger
                  icon={<StopOutlined />} 
                  onClick={handleCancelTask}
                  loading={actionLoading}
                >
                  取消
                </Button>
              </Tooltip>
            )}
            <Button 
              type="primary" 
              icon={<ReloadOutlined />} 
              onClick={fetchTaskDetail}
              loading={loading}
            >
              刷新任务详情
            </Button>
          </Space>
        </div>
      </Card>
    </div>
  )
}

export default TaskDetailPage
