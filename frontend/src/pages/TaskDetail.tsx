import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Tag, Button, Spin, Alert, Table, message, Typography } from 'antd'
import { ReloadOutlined, LinkOutlined } from '@ant-design/icons'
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
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const isMountedRef = useRef<boolean>(true)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
      case 'completed':
      case 'passed':
        return 'green'
      case 'offline':
      case 'failed':
        return 'red'
      case 'busy':
      case 'running':
        return 'orange'
      default:
        return 'default'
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
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])

      if (statusResponse.status === 'completed' || statusResponse.status === 'failed') {
        stopPolling()
        const result = await tasksService.getTaskResult(taskId)
        if (!isMountedRef.current) return
        setTaskResult(result)
        message.info(`任务 ${taskId} 已${statusResponse.status === 'completed' ? '完成' : '失败'}`)
      }
    } catch (err) {
      console.error('Error polling task status:', err)
    }
  }, [taskId, stopPolling])

  const startPolling = useCallback(() => {
    stopPolling()
    pollTaskStatus()
    pollingIntervalRef.current = setInterval(pollTaskStatus, 10000)
  }, [pollTaskStatus, stopPolling])

  const fetchTaskDetail = useCallback(async () => {
    if (!taskId || !isMountedRef.current) return
    
    setLoading(true)
    setError(null)
    try {
      const taskDetail = await tasksService.getTaskDetail(taskId)
      if (!isMountedRef.current) return
      setTask(taskDetail)
      
      const result = await tasksService.getTaskResult(taskId)
      if (!isMountedRef.current) return
      setTaskResult(result)
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])
      
      if (taskDetail && taskDetail.status !== 'completed' && taskDetail.status !== 'failed') {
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
      
      <Card style={{ marginBottom: 12 }} bodyStyle={{ padding: 12 }}>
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
              <div style={{ marginBottom: 8 }}>
                <h3 style={{ marginBottom: 4 }}>任务基本信息</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', fontSize: 13 }}>
                  <div><strong>任务ID:</strong> {task.task_id}</div>
                  <div><strong>设备ID:</strong> {task.device_id}</div>
                  {task.device_sn && <div><strong>设备SN:</strong> {task.device_sn}</div>}
                  {task.device_ip && <div><strong>设备IP:</strong> {task.device_ip}</div>}
                  {task.test_type && <div><strong>测试类型:</strong> {task.test_type}</div>}
                  <div><strong>用例数量:</strong> {taskResult?.test_cases?.length || testCaseStatuses.length || 0}</div>
                  <div><strong>任务状态:</strong> <Tag color={getStatusColor(task.status)}>{task.status}</Tag></div>
                  <div><strong>创建时间:</strong> {task.created_at}</div>
                  {task.started_at && <div><strong>开始时间:</strong> {task.started_at}</div>}
                  {task.completed_at && <div><strong>完成时间:</strong> {task.completed_at}</div>}
                </div>
              </div>

              {taskResult?.log_link && (
                <div style={{ marginBottom: 8 }}>
                  <h3 style={{ marginBottom: 4 }}>执行日志</h3>
                  <Link href={taskResult.log_link} target="_blank">
                    <LinkOutlined /> 查看执行日志
                  </Link>
                </div>
              )}

              <div style={{ marginBottom: 8 }}>
                <h3 style={{ marginBottom: 4 }}>测试用例执行情况</h3>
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
                        <Tag color={getStatusColor(status)}>{status}</Tag>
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

              {taskResult?.result && (
                <div style={{ marginBottom: 8 }}>
                  <h3 style={{ marginBottom: 4 }}>执行结果</h3>
                  <div style={{ padding: 8, backgroundColor: '#f5f5f5', borderRadius: 4, whiteSpace: 'pre-wrap', fontSize: 12 }}>
                    {taskResult.result}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 32, color: '#999' }}>
              加载任务详情中...
            </div>
          )}
        </Spin>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 8, borderTop: '1px solid #f0f0f0' }}>
          <Button onClick={handleBack}>返回任务列表</Button>
          <Button 
            type="primary" 
            icon={<ReloadOutlined />} 
            onClick={fetchTaskDetail}
            loading={loading}
          >
            刷新任务详情
          </Button>
        </div>
      </Card>
    </div>
  )
}

export default TaskDetailPage
