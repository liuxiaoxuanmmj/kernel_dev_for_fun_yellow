import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Descriptions, Tag, Button, Spin, Alert, Progress, Tabs, Table, message, Space, Row, Col, Statistic, Divider } from 'antd'
import {
  ReloadOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  FolderOutlined,
  MobileOutlined,
  UserOutlined,
  CalendarOutlined,
  ThunderboltOutlined,
  SettingOutlined,
  AppstoreOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  MinusCircleOutlined,
  StopOutlined,
  ExclamationCircleOutlined,
  DownloadOutlined,
  FileSearchOutlined,
} from '@ant-design/icons'
import personalTasksService from '../services/personal-tasks.service'
import './PersonalTaskDetail.css'

const { TabPane } = Tabs

interface TestService {
  status: string
  passed?: number
  failed?: number
}

interface PersonalTask {
  taskId: string
  taskName: string
  creatorName: string
  taskSource: string
  testType?: string
  createdAt: string
  currentDuration?: number
  testServices: Record<string, TestService>
  status: string
  completedAt?: string
  cancelledAt?: string
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
  error?: string
  statusCode?: number
  deviceSn?: string
  deviceId?: string
  deviceIp?: string
  deviceName?: string
  deviceModel?: string
  ohosVersion?: string
  submittedAt?: string
  testCaseCount?: number
  testCases?: any[]
  result?: {
    passed: number
    failed: number
    skipped?: number
    total: number
    duration?: number
  }
}

interface LogEntry {
  timestamp: string
  service: string
  message: string
}

const PersonalTaskDetailPage = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<PersonalTask | null>(null)
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [selectedService, setSelectedService] = useState<string>('')
  const [serviceLogs, setServiceLogs] = useState<Record<string, LogEntry[]>>({})

  useEffect(() => {
    fetchTaskDetail()
    
    const interval = setInterval(() => {
      fetchTaskDetail(true)
    }, 60000)
    
    return () => clearInterval(interval)
  }, [taskId])

  const generateServiceLogs = (serviceName: string, status: string): LogEntry[] => {
    const baseTime = new Date('2026-03-24 08:00:00')
    const logs: LogEntry[] = []
    
    logs.push({
      timestamp: formatTime(baseTime, 0),
      service: '调度服务',
      message: `[${serviceName}] 开始执行`
    })
    
    if (status === 'NOT_EXECUTED') {
      return logs
    }
    
    logs.push({
      timestamp: formatTime(baseTime, 5),
      service: '调度服务',
      message: `[${serviceName}] 初始化测试环境`
    })
    
    logs.push({
      timestamp: formatTime(baseTime, 10),
      service: '调度服务',
      message: `[${serviceName}] 获取测试资源 完成`
    })
    
    if (status === 'WAITING') {
      logs.push({
        timestamp: formatTime(baseTime, 15),
        service: '调度服务',
        message: `[${serviceName}] 等待执行中...`
      })
      return logs
    }
    
    logs.push({
      timestamp: formatTime(baseTime, 20),
      service: '设备服务',
      message: `[${serviceName}] 设备连接成功`
    })
    
    logs.push({
      timestamp: formatTime(baseTime, 30),
      service: '测试服务',
      message: `[${serviceName}] 开始运行测试用例`
    })
    
    if (status === 'EXECUTING') {
      logs.push({
        timestamp: formatTime(baseTime, 60),
        service: '测试服务',
        message: `[${serviceName}] 测试执行中...`
      })
      return logs
    }
    
    logs.push({
      timestamp: formatTime(baseTime, 120),
      service: '测试服务',
      message: `[${serviceName}] 测试用例执行完成`
    })
    
    if (status === 'FINISHED') {
      logs.push({
        timestamp: formatTime(baseTime, 125),
        service: '调度服务',
        message: `[${serviceName}] 执行结束，生成测试报告`
      })
    } else if (status === 'ERROR') {
      logs.push({
        timestamp: formatTime(baseTime, 125),
        service: '调度服务',
        message: `[${serviceName}] 执行异常：测试过程中发生错误`
      })
    } else if (status === 'TERMINATED') {
      logs.push({
        timestamp: formatTime(baseTime, 125),
        service: '调度服务',
        message: `[${serviceName}] 执行终止：用户手动终止`
      })
    } else if (status === 'CANCELLED') {
      logs.push({
        timestamp: formatTime(baseTime, 125),
        service: '调度服务',
        message: `[${serviceName}] 取消执行`
      })
    }
    
    return logs
  }

  const formatTime = (base: Date, seconds: number): string => {
    const date = new Date(base.getTime() + seconds * 1000)
    return date.toISOString().replace('T', ' ').substring(0, 19)
  }

  const fetchTaskDetail = async (isAutoRefresh = false) => {
    console.log('========== [fetchTaskDetail] 开始获取任务详情 ==========')
    console.log('[fetchTaskDetail] taskId:', taskId)
    console.log('[fetchTaskDetail] isAutoRefresh:', isAutoRefresh)
    
    if (!isAutoRefresh) {
      setLoading(true)
    }
    try {
      const response = await personalTasksService.getTaskDetail(taskId || '')
      console.log('[fetchTaskDetail] API返回完整数据:', JSON.stringify(response, null, 2))
      
      if ((response as any).error) {
        console.error('[fetchTaskDetail] API返回错误:', (response as any).error)
        if (!isAutoRefresh) {
          message.error('任务不存在')
        }
        setTask(null)
        return
      }
      
      console.log('[fetchTaskDetail] 解析设备信息:')
      console.log('  - deviceSn:', response.deviceSn)
      console.log('  - deviceId:', response.deviceId)
      console.log('  - deviceIp:', response.deviceIp)
      console.log('  - deviceName:', response.deviceName)
      console.log('  - deviceModel:', response.deviceModel)
      console.log('  - ohosVersion:', response.ohosVersion)
      
      console.log('[fetchTaskDetail] 解析测试信息:')
      console.log('  - testCaseCount:', response.testCaseCount)
      console.log('  - submittedAt:', response.submittedAt)
      console.log('  - testCases:', response.testCases)
      console.log('  - result:', response.result)
      
      const rawTestServices = response.testServices || {}
      const testServices: Record<string, TestService> = {}
      
      Object.entries(rawTestServices).forEach(([key, value]) => {
        if (typeof value === 'object' && value !== null && 'status' in value) {
          testServices[key] = value as TestService
        } else if (Array.isArray(value)) {
          testServices[key] = { status: value[0] || 'NOT_EXECUTED' }
        } else {
          testServices[key] = { status: String(value) }
        }
      })
      
      const taskData: PersonalTask = {
        taskId: response.taskId,
        taskName: response.taskName,
        creatorName: response.creatorName || '--',
        taskSource: response.taskSource,
        testType: response.testType,
        createdAt: response.createdAt,
        currentDuration: response.currentDuration ? Number(response.currentDuration) : undefined,
        testServices,
        status: response.status,
        completedAt: response.completedAt,
        cancelledAt: response.cancelledAt,
        logLinks: response.logLinks,
        reportLinks: response.reportLinks,
        deviceSn: response.deviceSn,
        deviceId: response.deviceId,
        deviceIp: response.deviceIp,
        deviceName: response.deviceName,
        deviceModel: response.deviceModel,
        ohosVersion: response.ohosVersion,
        submittedAt: response.submittedAt,
        testCaseCount: response.testCaseCount,
        testCases: response.testCases,
        result: response.result,
      }
      
      console.log('[fetchTaskDetail] 构建的taskData:', JSON.stringify(taskData, null, 2))
      setTask(taskData)

      const mockLogs: LogEntry[] = [
        { timestamp: '2026-03-24 08:00:11', service: '调度服务', message: '开始' },
        { timestamp: '2026-03-24 08:00:12', service: '调度服务', message: '主任务初始化 完成' },
        { timestamp: '2026-03-24 08:00:15', service: '调度服务', message: '获取用例资源 完成' },
        { timestamp: '2026-03-24 08:00:20', service: '调度服务', message: '功能测试远程设备申请锁定设备： 第1次尝试' },
        { timestamp: '2026-03-24 08:00:25', service: '调度服务', message: '功能测试远程设备申请锁定设备 完成 开始刷机' },
        { timestamp: '2026-03-24 08:00:30', service: '设备服务', message: 'SN-0123456789ABCDEF 刷机前hdc连接检测成功' },
        { timestamp: '2026-03-24 08:00:35', service: '设备服务', message: 'SN-0123456789ABCDEF 电量高于30%，可以刷机' },
        { timestamp: '2026-03-24 08:00:40', service: '设备服务', message: 'SN-0123456789ABCDEF 同box机已有相同镜像文件，并下载和解压缩完成' },
        { timestamp: '2026-03-24 08:01:00', service: '设备服务', message: 'SN-0123456789ABCDEF 刷机&版本号写入成功' },
        { timestamp: '2026-03-24 08:01:10', service: '设备服务', message: 'SN-0123456789ABCDEF 刷机后hdc连接检测成功' },
        { timestamp: '2026-03-24 08:01:20', service: '设备服务', message: 'SN-0123456789ABCDEF 跳过OOBE成功 完成' },
        { timestamp: '2026-03-24 08:01:30', service: '调度服务', message: '拉起测试服务[功能测试] 完成' },
      ]
      setLogs(mockLogs)
      
      const allServiceLogs: Record<string, LogEntry[]> = {}
      Object.entries(testServices).forEach(([serviceName, serviceData]) => {
        allServiceLogs[serviceName] = generateServiceLogs(serviceName, serviceData.status)
      })
      setServiceLogs(allServiceLogs)
      
      const firstExecutedService = Object.entries(testServices).find(
        ([_, service]) => service.status !== 'NOT_EXECUTED'
      )
      if (firstExecutedService) {
        setSelectedService(firstExecutedService[0])
        setLogs(allServiceLogs[firstExecutedService[0]] || mockLogs)
      } else if (Object.keys(testServices).length > 0) {
        setSelectedService(Object.keys(testServices)[0])
      }
      
      console.log('[fetchTaskDetail] 任务详情获取完成')
    } catch (error) {
      console.error('[fetchTaskDetail] 获取任务详情失败:', error)
      if (!isAutoRefresh) {
        message.error('获取任务详情失败')
      }
    } finally {
      if (!isAutoRefresh) {
        setLoading(false)
      }
    }
  }

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '-'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}分${minutes}秒`
    } else if (minutes > 0) {
      return `${minutes}分${secs}秒`
    } else {
      return `${secs}秒`
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'FINISHED':
        return <CheckCircleOutlined />
      case 'EXECUTING':
        return <LoadingOutlined />
      case 'WAITING':
        return <ClockCircleOutlined />
      case 'TERMINATED':
        return <StopOutlined />
      case 'ERROR':
        return <ExclamationCircleOutlined />
      case 'NOT_EXECUTED':
        return <MinusCircleOutlined />
      case 'CANCELLED':
        return <CloseCircleOutlined />
      default:
        return <MinusCircleOutlined />
    }
  }

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'FINISHED':
        return '执行结束'
      case 'EXECUTING':
        return '执行中'
      case 'WAITING':
        return '等待执行'
      case 'TERMINATED':
        return '执行终止'
      case 'ERROR':
        return '执行异常'
      case 'NOT_EXECUTED':
        return '未执行'
      case 'CANCELLED':
        return '取消执行'
      default:
        return status
    }
  }

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'FINISHED':
        return '#1890ff'
      case 'EXECUTING':
        return '#1890ff'
      case 'WAITING':
        return '#faad14'
      case 'TERMINATED':
        return '#ff7a45'
      case 'ERROR':
        return '#f5222d'
      case 'NOT_EXECUTED':
        return '#8c8c8c'
      case 'CANCELLED':
        return '#d9d9d9'
      default:
        return '#8c8c8c'
    }
  }

  const renderTaskInfo = () => (
    <div className="task-info-container">
      <div className="info-block-item">
        <div className="info-block-icon">
          <AppstoreOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">任务来源：{task?.taskSource === 'PERSONAL' ? '个人' : task?.taskSource || '--'}</div>
          <div className="info-block-sub">测试类型：{task?.testType || '白盒功能'}</div>
          <div className="info-block-sub">创建人：{task?.creatorName || '--'}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-item">
        <div className="info-block-icon">
          <MobileOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">设备SN：{task?.deviceSn || '--'}</div>
          <div className="info-block-sub">设备ID：{task?.deviceId || '--'}</div>
          <div className="info-block-sub">设备IP：{task?.deviceIp || '--'}</div>
          <div className="info-block-sub">设备型号：{task?.deviceModel || '--'}</div>
          <div className="info-block-sub">系统版本：{task?.ohosVersion || '--'}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-item">
        <div className="info-block-icon">
          <FolderOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">任务名称：{task?.taskName || '--'}</div>
          <div className="info-block-sub">用例数量：{task?.testCaseCount || task?.result?.total || '--'}</div>
          <div className="info-block-sub">通过/失败：{task?.result ? `${task.result.passed}/${task.result.failed}` : '--'}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-item">
        <div className="info-block-icon">
          <CalendarOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">开始时间：{task?.submittedAt || task?.createdAt || '--'}</div>
          <div className="info-block-sub">结束时间：{task?.completedAt || '--'}</div>
          <div className="info-block-sub">测试时长：{formatDuration(task?.currentDuration)}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-action">
        <Button
          type="primary"
          icon={<FileSearchOutlined />}
          onClick={() => {
            navigate(`/test-report/${taskId}`)
          }}
        >
          查看报告
        </Button>
      </div>
    </div>
  )

  const allTestServices = [
    'hm-test白盒功能',
    '整机功能',
    'hmbenchmark',
    'muslbenchmark',
    '底层白盒长稳',
    'device_test一致性',
    '整机稳定性压测',
    '存储模块压测',
    '内存模块压测',
    '快照模块压测',
    '7*24h长稳压测',
    'XTS',
    '应用兼容性',
    'hm-kcts',
    'rHongmeng',
    'hm-fuzz',
    'hm-syzkaller',
    'hm-dt-fuzz',
    'hm-trinity',
  ]

  const renderTestTaskList = () => (
    <Card title="测试任务列表" bordered={false} className="test-task-list-card">
      {/* 任务状态示意 */}
      <div className="task-status-legend">
        <div className="task-status-legend-title">任务状态</div>
        <div className="task-status-legend-items">
          {[
            { status: 'NOT_EXECUTED', icon: getStatusIcon('NOT_EXECUTED'), text: '未执行' },
            { status: 'WAITING', icon: getStatusIcon('WAITING'), text: '等待执行' },
            { status: 'EXECUTING', icon: getStatusIcon('EXECUTING'), text: '执行中' },
            { status: 'FINISHED', icon: getStatusIcon('FINISHED'), text: '执行结束' },
            { status: 'ERROR', icon: getStatusIcon('ERROR'), text: '执行异常' },
            { status: 'TERMINATED', icon: getStatusIcon('TERMINATED'), text: '执行终止' },
            { status: 'CANCELLED', icon: getStatusIcon('CANCELLED'), text: '取消执行' },
          ].map((item) => (
            <div key={item.status} className="task-status-legend-item">
              <div className="task-status-legend-icon">{item.icon}</div>
              <div className="task-status-legend-text">{item.text}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="test-flow-container">
        <div className="test-flow-start">
          <div className="test-flow-start-content">
            <span className="test-flow-text">任务开始</span>
            {task?.status && (
              <div className="test-flow-status-icon">
                {getStatusIcon(task.status)}
              </div>
            )}
          </div>
          <div className="test-flow-line"></div>
        </div>
        <div className="test-items-grid">
          {allTestServices.map((serviceName) => {
            const serviceData = task?.testServices?.[serviceName] || { status: 'NOT_EXECUTED' }
            const statusClass = serviceData.status.toLowerCase().replace(/_/g, '-')
            const isNotExecuted = serviceData.status === 'NOT_EXECUTED'
            return (
              <div
                key={serviceName}
                className={`test-item ${statusClass} ${selectedService === serviceName ? 'selected' : ''} ${isNotExecuted ? 'disabled' : ''}`}
                onClick={() => {
                  if (isNotExecuted) {
                    message.warning(`${serviceName}未参与`)
                  } else {
                    setSelectedService(serviceName)
                    const serviceLog = serviceLogs[serviceName]
                    if (serviceLog && serviceLog.length > 0) {
                      setLogs(serviceLog)
                    }
                  }
                }}
              >
                <div className="test-item-name">{serviceName}</div>
                <div className="test-item-status-icon">
                  <div className="test-item-icon-wrapper" title={getStatusText(serviceData.status)}>
                    {getStatusIcon(serviceData.status)}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="test-flow-end">
          <div className="test-flow-line"></div>
          <div className="test-flow-end-content">
            <span className="test-flow-text">生成报告</span>
            {task?.status && (
              <div className="test-flow-status-icon">
                {getStatusIcon(task.status)}
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  )

  const renderExecutionSteps = () => {
    const selectedServiceData = selectedService ? task?.testServices?.[selectedService] : null
    const isFinished = selectedServiceData?.status === 'FINISHED'
    
    return (
      <Card
        title={
          <Space>
            <FileTextOutlined />
            <span>执行步骤</span>
            {selectedService && (
              <span style={{ fontSize: 12, color: '#1890ff', fontWeight: 500 }}>
                [{selectedService}]
              </span>
            )}
            {logs.length > 0 && (
              <span style={{ fontSize: 12, color: '#666' }}>
                开始时间：{logs[0]?.timestamp}
              </span>
            )}
          </Space>
        }
        bordered={false}
        className="execution-steps-card"
        extra={
          <Button type="primary" icon={<ReloadOutlined />} onClick={() => message.success('刷新成功')}>
            刷新
          </Button>
        }
      >
        <div className="execution-logs">
          {logs.map((log, index) => (
            <div key={index} className="log-entry">
              <span className="log-timestamp">[{log.timestamp}]</span>
              <span className="log-service">[{log.service}]</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))}
        </div>
      </Card>
    )
  }

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" />
      </div>
    )
  }

  if (!task) {
    return (
      <div className="error-container">
        <Alert message="任务不存在" type="error" />
      </div>
    )
  }

  return (
    <div className="personal-task-detail-container">
      <div className="page-header">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/tasks?tab=personal')}>
          返回
        </Button>
        <h1 className="page-title">个人任务详情</h1>
        <Button type="primary" icon={<ReloadOutlined />} onClick={() => message.success('刷新成功')}>
          刷新
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          {renderTaskInfo()}
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={16}>
          {renderTestTaskList()}
        </Col>
        <Col span={8}>
          {renderExecutionSteps()}
        </Col>
      </Row>
    </div>
  )
}

export default PersonalTaskDetailPage
