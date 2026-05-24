import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Tag, Button, Spin, Alert, Table, message, Typography, Progress, Space, Tooltip, Row, Col, Statistic, Divider, Descriptions } from 'antd'
import { ReloadOutlined, LinkOutlined, PauseCircleOutlined, PlayCircleOutlined, StopOutlined, ClockCircleOutlined, WarningOutlined, CheckCircleOutlined, ThunderboltOutlined, DashboardOutlined, SyncOutlined, CopyOutlined, BugOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import tasksService, { Task, TaskResult, TestCaseStatus, ConsistStatistics } from '../services/tasks.service'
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
  const [statistics, setStatistics] = useState<ConsistStatistics | null>(null)
  const [statisticsLoading, setStatisticsLoading] = useState<boolean>(false)
  const [logContent, setLogContent] = useState<string>('')
  const [logLoading, setLogLoading] = useState<boolean>(false)
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const statisticsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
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
      case 'passed':
        return '通过'
      case 'failed':
        return '失败'
      case 'running':
        return '执行中'
      case 'pending':
        return '待执行'
      default:
        return status
    }
  }

  const formatRunningTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getConsistencyStatusColor = (status: string): string => {
    switch (status) {
      case '正常':
      case '一致':
        return '#52c41a'
      case '异常':
      case '不一致':
        return '#ff4d4f'
      case '检测中':
        return '#faad14'
      default:
        return '#8c8c8c'
    }
  }

  const getTestCaseStatusColor = (status: string): string => {
    switch (status) {
      case 'passed':
        return '#52c41a'
      case 'failed':
        return '#f5222d'
      case 'running':
        return '#faad14'
      case 'pending':
        return '#d9d9d9'
      default:
        return '#d9d9d9'
    }
  }

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
    if (statisticsIntervalRef.current) {
      clearInterval(statisticsIntervalRef.current)
      statisticsIntervalRef.current = null
    }
  }, [])

  const fetchStatistics = useCallback(async () => {
    if (!taskId) return
    
    setStatisticsLoading(true)
    try {
      const response = await tasksService.getKernelStabilityStatistics(taskId)
      if (response.success && response.data) {
        setStatistics(response.data)
      }
    } catch (err) {
      console.error('Error fetching statistics:', err)
    } finally {
      if (isMountedRef.current) {
        setStatisticsLoading(false)
      }
    }
  }, [taskId])

  const pollTaskStatus = useCallback(async () => {
    if (!taskId || !isMountedRef.current) return
    
    try {
      const statusResponse = await tasksService.getTaskStatus(taskId)
      if (!isMountedRef.current) return
      
      const taskDetail = await tasksService.getTaskDetail(taskId)
      if (!isMountedRef.current) return
      setTask(taskDetail)
      
      if (taskDetail.progress !== undefined) {
        setProgress(taskDetail.progress)
      }
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])

      const result = await tasksService.getTaskResult(taskId)
      if (!isMountedRef.current) return
      setTaskResult(result)

      if (statusResponse.status === 'COMPLETED' || statusResponse.status === 'FAILED' || statusResponse.status === 'CANCELLED' || statusResponse.status === 'ERROR') {
        stopPolling()
        message.info(`任务 ${taskId} 已${statusResponse.status === 'COMPLETED' ? '完成' : statusResponse.status === 'FAILED' || statusResponse.status === 'ERROR' ? '失败' : '取消'}`)
      }
    } catch (err) {
      console.error('Error polling task status:', err)
    }
  }, [taskId, stopPolling])

  const startPolling = useCallback(() => {
    stopPolling()
    pollTaskStatus()
    pollingIntervalRef.current = setInterval(pollTaskStatus, 60000)
  }, [pollTaskStatus, stopPolling])

  const startStatisticsPolling = useCallback(() => {
    if (statisticsIntervalRef.current) {
      clearInterval(statisticsIntervalRef.current)
      statisticsIntervalRef.current = null
    }
    fetchStatistics()
    statisticsIntervalRef.current = setInterval(fetchStatistics, 60000)
  }, [fetchStatistics])

  const fetchTaskDetail = useCallback(async () => {
    if (!taskId || !isMountedRef.current) return
    
    setLoading(true)
    setError(null)
    try {
      const taskDetail = await tasksService.getTaskDetail(taskId)
      if (!isMountedRef.current) return
      setTask(taskDetail)
      
      if (taskDetail.progress !== undefined) {
        setProgress(taskDetail.progress)
      }
      
      const result = await tasksService.getTaskResult(taskId)
      if (!isMountedRef.current) return
      setTaskResult(result)
      
      const testCases = await tasksService.getTaskTestCases(taskId)
      if (!isMountedRef.current) return
      setTestCaseStatuses(testCases.test_cases || [])
      
      if (taskDetail.test_type?.startsWith('KERNEL_STABILITY')) {
        const statsResponse = await tasksService.getKernelStabilityStatistics(taskId)
        if (statsResponse.success && statsResponse.data) {
          setStatistics(statsResponse.data)
        }
      }
      
      if (taskDetail && taskDetail.status !== 'COMPLETED' && taskDetail.status !== 'FAILED' && taskDetail.status !== 'CANCELLED' && taskDetail.status !== 'ERROR') {
        startPolling()
        if (taskDetail.test_type?.startsWith('KERNEL_STABILITY')) {
          startStatisticsPolling()
        }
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
  }, [taskId, startPolling, startStatisticsPolling])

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

  const handleRefreshStatistics = async () => {
    await fetchStatistics()
  }

  const fetchLogContent = async () => {
    if (!taskId) return
    setLogLoading(true)
    try {
      const result = await tasksService.getTaskLog(taskId)
      setLogContent(result.log_content || '')
    } catch (err) {
      console.error('Error fetching log content:', err)
    } finally {
      setLogLoading(false)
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

  const isKernelStabilityTest = task?.test_type?.startsWith('KERNEL_STABILITY')

  useEffect(() => {
    if (isKernelStabilityTest) {
      fetchLogContent()
      if (task?.status === 'RUNNING') {
        const logInterval = setInterval(() => {
          fetchLogContent()
        }, 5000)
        return () => clearInterval(logInterval)
      }
    }
  }, [isKernelStabilityTest, task?.status])

  const handleBack = () => {
    navigate('/task-dispatch')
  }

  const renderBasicInfo = () => {
    const deviceSn = task?.forwarder?.deviceSn || task?.device_sn || '-'
    const deviceIp = task?.forwarder?.deviceIp || task?.device_ip || '-'
    
    return (
      <Descriptions 
        title="任务基本信息" 
        bordered 
        size="small" 
        column={2}
        styles={{ label: { width: 120, fontWeight: 'bold' } }}
      >
        <Descriptions.Item label="任务ID">{task?.task_id}</Descriptions.Item>
        <Descriptions.Item label="设备SN">{deviceSn}</Descriptions.Item>
        <Descriptions.Item label="设备IP">{deviceIp}</Descriptions.Item>
        <Descriptions.Item label="测试类型">
          <Tag color={isKernelStabilityTest ? 'purple' : 'blue'}>{isKernelStabilityTest ? '内核压测' : task?.test_type}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="任务状态">
          <Tag color={getStatusColor(task?.status || '')}>{getStatusText(task?.status || '')}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="创建时间">{task?.created_at}</Descriptions.Item>
        <Descriptions.Item label="完成时间">{task?.completed_at || '-'}</Descriptions.Item>
      </Descriptions>
    )
  }

  const renderConsistBasicInfo = () => {
    const deviceSn = task?.forwarder?.deviceSn || task?.device_sn || '-'
    const deviceIp = task?.forwarder?.deviceIp || task?.device_ip || '-'
    const logLinks = task?.log_links || task?.logLinks || {}
    const logLinkValues = Object.values(logLinks).filter(Boolean) as string[]
    // 从多个来源获取测试用例：taskResult、task.testResults、task.test_cases
    const testCases: string[] = taskResult?.test_cases || task?.testResults?.testCases || task?.test_cases || []

    const handleCopyLink = (link: string) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
          message.success('链接已复制到剪贴板')
        }).catch(() => {
          fallbackCopyText(link)
        })
      } else {
        fallbackCopyText(link)
      }
    }

    const fallbackCopyText = (text: string) => {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.left = '-999999px'
      textArea.style.top = '-999999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      try {
        document.execCommand('copy')
        message.success('链接已复制到剪贴板')
      } catch (err) {
        message.error('复制失败，请手动复制')
      }
      document.body.removeChild(textArea)
    }
    
    return (
      <>
        <Descriptions 
          title="任务基本信息" 
          bordered 
          size="small" 
          column={2}
          styles={{ label: { width: 120, fontWeight: 'bold' } }}
        >
          <Descriptions.Item label="任务ID">{task?.task_id}</Descriptions.Item>
          <Descriptions.Item label="设备SN">{deviceSn}</Descriptions.Item>
          <Descriptions.Item label="设备IP">{deviceIp}</Descriptions.Item>
          <Descriptions.Item label="测试类型">
            <Tag color="purple">内核压测</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="任务状态">
            <Tag color={getStatusColor(task?.status || '')}>{getStatusText(task?.status || '')}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">{task?.created_at}</Descriptions.Item>
          <Descriptions.Item label="完成时间">{task?.completed_at || '-'}</Descriptions.Item>
          {logLinkValues.length > 0 && (
            <Descriptions.Item label="日志链接" span={2}>
              <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                {logLinkValues.map((link, index) => (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Typography.Text code style={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis' }}>{link}</Typography.Text>
                    <Button 
                      size="small"
                      icon={<CopyOutlined />}
                      onClick={() => handleCopyLink(link)}
                    >
                      复制
                    </Button>
                  </div>
                ))}
              </div>
            </Descriptions.Item>
          )}
          <Descriptions.Item label="测试用例" span={2}>
            {testCases.length === 0 && testCaseStatuses.length === 0 ? (
              <span style={{ color: '#999' }}>暂无测试用例</span>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  {(testCases.length > 0 ? testCases : testCaseStatuses.map(tc => tc.name)).map((tc, index) => (
                    <Tooltip key={index} title={tc}>
                      <div
                        style={{
                          backgroundColor: '#1890ff',
                          color: '#fff',
                          padding: '2px 8px',
                          borderRadius: '2px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tc}
                      </div>
                    </Tooltip>
                  ))}
                </div>
                {testCaseStatuses.length > 0 && (
                  <div style={{ fontSize: 12, color: '#666' }}>
                    通过: <span style={{ color: '#52c41a' }}>{testCaseStatuses.filter(tc => tc.status === 'passed').length}</span>
                    {' | '}
                    失败: <span style={{ color: '#ff4d4f' }}>{testCaseStatuses.filter(tc => tc.status === 'failed').length}</span>
                    {' | '}
                    执行中: <span style={{ color: '#faad14' }}>{testCaseStatuses.filter(tc => tc.status === 'running').length}</span>
                    {' | '}
                    待执行: <span style={{ color: '#8c8c8c' }}>{testCaseStatuses.filter(tc => tc.status === 'pending').length}</span>
                  </div>
                )}
              </>
            )}
          </Descriptions.Item>
        </Descriptions>
      </>
    )
  }

  const renderProgress = () => (
    <div style={{ marginBottom: 16 }}>
      <h3 style={{ marginBottom: 8 }}>任务进度</h3>
      <Progress 
        percent={progress} 
        status={task?.status === 'FAILED' || task?.status === 'ERROR' ? 'exception' : task?.status === 'COMPLETED' ? 'success' : undefined}
        strokeColor={{
          from: '#108ee9',
          to: '#87d068',
        }}
      />
      <div style={{ marginTop: 4, fontSize: 12, color: '#666' }}>
        已完成 {testCaseStatuses.filter(tc => tc.status === 'passed' || tc.status === 'failed').length} / {testCaseStatuses.length} 个测试用例
      </div>
    </div>
  )

  const renderTestCasesInline = () => (
    <div style={{ marginBottom: 16 }}>
      <h3 style={{ marginBottom: 8 }}>测试用例执行情况</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {testCaseStatuses.length === 0 ? (
          <span style={{ color: '#999' }}>暂无测试用例</span>
        ) : (
          testCaseStatuses.map((tc, index) => (
            <Tooltip key={index} title={`${tc.name}: ${tc.status}`}>
              <div
                style={{
                  backgroundColor: getTestCaseStatusColor(tc.status),
                  color: '#fff',
                  padding: '2px 8px',
                  borderRadius: '2px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {tc.name}
              </div>
            </Tooltip>
          ))
        )}
      </div>
      <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
        通过: <span style={{ color: '#52c41a' }}>{testCaseStatuses.filter(tc => tc.status === 'passed').length}</span>
        {' | '}
        失败: <span style={{ color: '#ff4d4f' }}>{testCaseStatuses.filter(tc => tc.status === 'failed').length}</span>
        {' | '}
        执行中: <span style={{ color: '#faad14' }}>{testCaseStatuses.filter(tc => tc.status === 'running').length}</span>
        {' | '}
        待执行: <span style={{ color: '#8c8c8c' }}>{testCaseStatuses.filter(tc => tc.status === 'pending').length}</span>
      </div>
    </div>
  )

  const renderTestCasesTable = () => (
    <div style={{ marginBottom: 16 }}>
      <h3 style={{ marginBottom: 8 }}>测试用例执行详情</h3>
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
  )

  const renderConsistStatistics = () => {
    if (!isKernelStabilityTest) return null

    return (
      <Card 
        title={
          <Space>
            <DashboardOutlined />
            <span>数据监控面板</span>
            {statisticsLoading && <Spin size="small" />}
          </Space>
        }
        extra={
          <Button 
            type="link" 
            icon={<SyncOutlined spin={statisticsLoading} />} 
            onClick={handleRefreshStatistics}
            loading={statisticsLoading}
          >
            刷新数据
          </Button>
        }
        style={{ 
          marginBottom: 16, 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          border: 'none',
          borderRadius: 8
        }}
        styles={{ 
          body: { padding: 16 },
          header: { 
            background: 'transparent',
            borderBottom: '1px solid rgba(255,255,255,0.2)',
            color: '#fff'
          }
        }}
      >
        <Row gutter={[16, 16]}>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><ClockCircleOutlined /> 运行时长</span>}
                value={statistics?.runningTime || 0}
                suffix="秒"
                styles={{ content: { color: '#1890ff', fontSize: 20 } }}
              />
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#1890ff', marginTop: 4 }}>
                {formatRunningTime(statistics?.runningTime || 0)}
              </div>
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><WarningOutlined style={{ color: '#ff4d4f' }} /> Panic错误</span>}
                value={statistics?.panicCount || 0}
                styles={{ content: { color: statistics?.panicCount ? '#ff4d4f' : '#52c41a', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><WarningOutlined style={{ color: '#faad14' }} /> Anomaly异常</span>}
                value={statistics?.anomalyCount || 0}
                styles={{ content: { color: statistics?.anomalyCount ? '#faad14' : '#52c41a', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><ThunderboltOutlined style={{ color: '#722ed1' }} /> Fsck执行</span>}
                value={statistics?.fsckCount || 0}
                styles={{ content: { color: '#722ed1', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
        </Row>

        <Divider style={{ margin: '16px 0', borderColor: 'rgba(255,255,255,0.2)' }} />

        <Row gutter={[16, 16]}>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><BugOutlined style={{ color: '#ff4d4f' }} /> 故障总数</span>}
                value={statistics?.totalFailures || 0}
                styles={{ content: { color: statistics?.totalFailures ? '#ff4d4f' : '#52c41a', fontSize: 24 } }}
                suffix="个"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><ExclamationCircleOutlined style={{ color: '#ff4d4f' }} /> 数据一致性</span>}
                value={statistics?.consistencyCount || 0}
                styles={{ content: { color: statistics?.consistencyCount ? '#ff4d4f' : '#52c41a', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><CheckCircleOutlined /> 内核压测状态</span>}
                value={statistics?.dataConsistencyStatus || '未知'}
                styles={{ content: { 
                  color: getConsistencyStatusColor(statistics?.dataConsistencyStatus || ''), 
                  fontSize: 20 
                } }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><ClockCircleOutlined style={{ color: '#13c2c2' }} /> Fsck最长耗时</span>}
                value={statistics?.fsckMaxTime || 0}
                suffix="秒"
                styles={{ content: { color: '#13c2c2', fontSize: 20 } }}
              />
            </Card>
          </Col>
        </Row>

        <Divider style={{ margin: '16px 0', borderColor: 'rgba(255,255,255,0.2)' }} />

        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><ThunderboltOutlined style={{ color: '#faad14' }} /> 掉电次数</span>}
                value={statistics?.powerOffCount || 0}
                styles={{ content: { color: statistics?.powerOffCount ? '#faad14' : '#52c41a', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
          <Col span={12}>
            <Card 
              size="small" 
              style={{ textAlign: 'center', background: 'rgba(255,255,255,0.95)', borderRadius: 6 }}
              styles={{ body: { padding: '12px 8px' } }}
            >
              <Statistic 
                title={<span style={{ color: '#666' }}><WarningOutlined style={{ color: '#faad14' }} /> Anomaly异常</span>}
                value={statistics?.anomalyCount || 0}
                styles={{ content: { color: statistics?.anomalyCount ? '#faad14' : '#52c41a', fontSize: 24 } }}
                suffix="次"
              />
            </Card>
          </Col>
        </Row>

        {statistics?.lastUpdated && (
          <div style={{ textAlign: 'right', marginTop: 8, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
            最后更新: {new Date(statistics.lastUpdated).toLocaleString()}
          </div>
        )}
      </Card>
    )
  }

  const renderCidaContent = () => {
    const logLinks = task?.log_links || task?.logLinks || {}
    const logLinkValues = Object.values(logLinks).filter(Boolean) as string[]
    const hasLogLinks = logLinkValues.length > 0 || taskResult?.log_link
    
    return (
      <>
        {renderProgress()}
        {hasLogLinks && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ marginBottom: 8 }}>日志链接</h3>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {taskResult?.log_link && (
                <Link href={taskResult.log_link} target="_blank">
                  <LinkOutlined /> 查看执行日志
                </Link>
              )}
              {logLinkValues.map((link, index) => (
                <Link key={index} href={link} target="_blank">
                  <LinkOutlined /> 日志链接 {index + 1}
                </Link>
              ))}
            </div>
          </div>
        )}
        {renderTestCasesTable()}
        <Card 
          title="执行日志"
          style={{ marginTop: 16 }}
        >
          <div style={{ 
            maxHeight: 400, 
            overflowY: 'auto',
            backgroundColor: '#f5f5f5',
            color: '#999',
            padding: 16,
            borderRadius: 4,
            textAlign: 'center',
            fontSize: 14
          }}>
            日志功能开发中
          </div>
        </Card>
      </>
    )
  }

  const renderConsistContent = () => {
    const logLinks = task?.log_links || task?.logLinks || {}
    const logLinkValues = Object.values(logLinks).filter(Boolean) as string[]
    const hasLogLinks = logLinkValues.length > 0 || taskResult?.log_link

    return (
      <>
        {renderConsistStatistics()}
        {hasLogLinks && (
          <div style={{ marginTop: 16 }}>
            <h3 style={{ marginBottom: 8 }}>日志链接</h3>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {taskResult?.log_link && (
                <Link href={taskResult.log_link} target="_blank">
                  <LinkOutlined /> 查看执行日志
                </Link>
              )}
              {logLinkValues.map((link, index) => (
                <Link key={index} href={link} target="_blank">
                  <LinkOutlined /> 日志链接 {index + 1}
                </Link>
              ))}
            </div>
          </div>
        )}
        <Card 
          title={
            <Space>
              <span>执行日志</span>
              {logLoading && <Spin size="small" />}
            </Space>
          }
          style={{ marginTop: 16 }}
          extra={
            <Button 
              type="link" 
              icon={<ReloadOutlined spin={logLoading} />} 
              onClick={fetchLogContent}
              loading={logLoading}
              size="small"
            >
              刷新日志
            </Button>
          }
        >
          <div style={{ 
            maxHeight: 400, 
            overflowY: 'auto',
            backgroundColor: '#1f1f1f',
            color: '#d4d4d4',
            padding: 16,
            borderRadius: 4,
            fontFamily: 'Monaco, Menlo, "Courier New", monospace',
            fontSize: 12,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all'
          }}>
            {logContent || '暂无日志内容'}
          </div>
        </Card>
      </>
    )
  }

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ marginBottom: 12 }}>
        {isKernelStabilityTest ? '内核压测任务详情' : '任务详情'}
      </h1>
      
      <Card style={{ marginBottom: 12 }} styles={{ body: { padding: 12 } }}>
        {error && (
          <Alert 
            title="错误" 
            description={error} 
            type="error" 
            showIcon 
            style={{ marginBottom: 8 }}
          />
        )}

        <Spin spinning={loading}>
          {task ? (
            <>
              {isKernelStabilityTest ? renderConsistBasicInfo() : renderBasicInfo()}
              <Divider style={{ margin: '16px 0' }} />
              {isKernelStabilityTest ? renderConsistContent() : renderCidaContent()}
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
