import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Card, Descriptions, Tag, Button, Spin, Alert, Progress, Tabs, Table, message, Space, Row, Col, Statistic, Divider, Modal, Typography } from 'antd'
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
  LinkOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { formatDate, formatDateTime } from '../utils/formatters'
import personalTasksService from '../services/personal-tasks.service'
import './PersonalTaskDetail.css'

const { TabPane } = Tabs
const { Text, Paragraph } = Typography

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
  testCase?: {
    name: string
    suiteName: string
    startTime?: string
  }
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

const TEST_TYPE_NAMES: Record<string, string> = {
  KERNEL_FUNC_MEMORY: '内核功能-内存',
  KERNEL_FUNC_STORAGE: '内核功能-存储',
  KERNEL_FUNC_NETWORK: '内核功能-网络',
  KERNEL_FUNC_DRIVER: '内核功能-驱动&驱动框架',
  KERNEL_FUNC_SCHEDULE: '内核功能-调度',
  KERNEL_FUNC_POWER: '内核功能-功耗',
  KERNEL_FUNC_DFX: '内核功能-DFX',
  KERNEL_FUNC_SECURITY: '内核功能-安全',
  KERNEL_FUNC_MICROKERNEL: '内核功能-微核',
  SYSTEM_FUNC: '整机功能',
  MICRO_PERF: '微观性能',
  SYSTEM_PERF: '整机性能',
  KERNEL_STABILITY: '内核压测',
  SYSTEM_STABILITY: '整机压测',
  COMPAT_OPEN_SOURCE: '开源兼容测试',
  HMKCTS: 'HM-KCTS',
  APP_COMPAT: '应用兼容性',
  RHONGMENG: 'rHongmeng',
  SYZKALLER: 'syzkaller',
  DT_FUZZ: 'dt-fuzz',
  TRINITY: 'trinity',
  COCCINELLE: 'coccinelle',
}

const testTypeToName = (testType: string): string => {
  return TEST_TYPE_NAMES[testType] || testType
}

const SERVICE_TO_CATEGORY: Record<string, string> = {
  '内存': '功能测试', '存储': '功能测试', '网络': '功能测试', '驱动&驱动框架': '功能测试',
  '调度': '功能测试', '功耗': '功能测试', 'DFX': '功能测试', '安全': '功能测试', '微核': '功能测试',
  '整机功能': '功能测试',
  'hmbenchmark': '性能测试', 'musl-benchmark': '性能测试', 'muslbenchmark': '性能测试',
  'lmbench': '性能测试', 'netperf': '性能测试', 'fio': '性能测试', 'fs-mark': '性能测试',
  'iozone': '性能测试', 'iperf': '性能测试', 'libmicro': '性能测试', 'sysbench': '性能测试',
  'rt-tests': '性能测试', 'mimalloc-bench-master': '性能测试', 'libc-bench': '性能测试',
  '虚拟化微观性能': '性能测试',
  '存储老化模型': '性能测试', '长时重载模型': '性能测试', '动态性能模型': '性能测试',
  '静态性能模型': '性能测试', '内存底噪模型': '性能测试', '降负载模型': '性能测试',
  '动态功耗模型': '性能测试',
  '存储一致性压测': '稳定性测试', '全量白盒压测': '稳定性测试', '底层白盒长稳': '稳定性测试',
  '内存专项压测': '稳定性测试', '内存模块压测': '稳定性测试', '网络专项压测': '稳定性测试',
  '驱动&驱动框架压测': '稳定性测试', '调度专项压测': '稳定性测试', '文件系统压测': '稳定性测试',
  '快照模块压测': '稳定性测试', '7*24h长稳压测': '稳定性测试',
  'kingkong': '稳定性测试', 'MTBF': '稳定性测试', '开关机': '稳定性测试', '休眠唤醒': '稳定性测试',
  '整机稳定性压测': '稳定性测试',
  'XTS': '兼容性测试', 'libc-test': '兼容性测试', 'VTS-ltp': '兼容性测试',
  'HM-KCTS-内存': '兼容性测试', 'HM-KCTS-存储': '兼容性测试', 'HM-KCTS-网络': '兼容性测试',
  'HM-KCTS-驱动&驱动框架': '兼容性测试', 'HM-KCTS-调度': '兼容性测试', 'HM-KCTS-功耗': '兼容性测试',
  'HM-KCTS-DFX': '兼容性测试', 'HM-KCTS-安全': '兼容性测试', 'HM-KCTS-微核': '兼容性测试',
  'hm-kcts': '兼容性测试', '应用兼容性': '兼容性测试', '东湖黑花闪测试': '兼容性测试',
  'rHongmeng': '可靠性测试',
  'hm-fuzz': '安全测试', 'hm-fuzz-test': '安全测试', 'hm-syzkaller': '安全测试', 'syzkaller': '安全测试',
  'hm-dt-fuzz': '安全测试', 'dt-fuzz': '安全测试', 'hm-trinity': '安全测试', 'trinity': '安全测试',
  'coccinelle': '安全测试', 'hm-test白盒功能': '安全测试', 'device_test一致性': '安全测试',
}

const CATEGORY_ORDER = ['功能测试', '性能测试', '稳定性测试', '兼容性测试', '可靠性测试', '安全测试']

const TEST_TYPE_REPORT_CONFIG: Record<string, { format: string; modules: string[] }> = {
  KERNEL_FUNC_MEMORY: { format: '功能测试报告', modules: ['内存'] },
  KERNEL_FUNC_STORAGE: { format: '功能测试报告', modules: ['存储'] },
  KERNEL_FUNC_NETWORK: { format: '功能测试报告', modules: ['网络'] },
  KERNEL_FUNC_DRIVER: { format: '功能测试报告', modules: ['驱动&驱动框架'] },
  KERNEL_FUNC_SCHEDULE: { format: '功能测试报告', modules: ['调度'] },
  KERNEL_FUNC_POWER: { format: '功能测试报告', modules: ['功耗'] },
  KERNEL_FUNC_DFX: { format: '功能测试报告', modules: ['DFX'] },
  KERNEL_FUNC_SECURITY: { format: '功能测试报告', modules: ['安全'] },
  KERNEL_FUNC_MICROKERNEL: { format: '功能测试报告', modules: ['微核'] },
  SYSTEM_FUNC: { format: '功能测试报告', modules: ['整机功能'] },
  MICRO_PERF: { format: '性能测试报告', modules: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能'] },
  SYSTEM_PERF: { format: '性能测试报告', modules: ['存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
  KERNEL_STABILITY: { format: '稳定性测试报告', modules: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测'] },
  SYSTEM_STABILITY: { format: '稳定性测试报告', modules: ['kingkong', 'MTBF', '开关机', '休眠唤醒'] },
  COMPAT_OPEN_SOURCE: { format: '兼容性测试报告', modules: ['XTS', 'libc-test', 'VTS-ltp'] },
  HMKCTS: { format: '兼容性测试报告', modules: ['HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核'] },
  APP_COMPAT: { format: '兼容性测试报告', modules: ['东湖黑花闪测试'] },
  RHONGMENG: { format: '可靠性测试报告', modules: ['rHongmeng'] },
  SYZKALLER: { format: '安全测试报告', modules: ['hm-fuzz-test', 'hm-syzkaller'] },
  DT_FUZZ: { format: '安全测试报告', modules: ['dt-fuzz'] },
  TRINITY: { format: '安全测试报告', modules: ['trinity'] },
  COCCINELLE: { format: '安全测试报告', modules: ['coccinelle'] },
}

const PersonalTaskDetailPage = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [task, setTask] = useState<PersonalTask | null>(null)
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [selectedService, setSelectedService] = useState<string>('')
  const [serviceLogs, setServiceLogs] = useState<Record<string, LogEntry[]>>({})
  
  const [selectedLogService, setSelectedLogService] = useState<string>('')
  const [selectedLogPath, setSelectedLogPath] = useState<string>('')
  const [logContent, setLogContent] = useState<string>('')
  const [logLoading, setLogLoading] = useState(false)
  const [logAutoRefresh, setLogAutoRefresh] = useState(false)
  const logRefreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    fetchTaskDetail()
    
    const interval = setInterval(() => {
      fetchTaskDetail(true)
    }, 60000)
    
    return () => clearInterval(interval)
  }, [taskId])

  useEffect(() => {
    return () => {
      if (logRefreshIntervalRef.current) {
        clearInterval(logRefreshIntervalRef.current)
      }
    }
  }, [])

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
    if (!isAutoRefresh) {
      setLoading(true)
    }
    try {
      const response = await personalTasksService.getTaskDetail(taskId || '')
      
      if ((response as any).error) {
        if (!isAutoRefresh) {
          message.error('任务不存在')
        }
        setTask(null)
        return
      }
      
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
        testCase: response.testCase,
        result: response.result,
      }
      
      setTask(taskData)
      console.log('[fetchTaskDetail] taskData已设置, logLinks:', JSON.stringify(taskData.logLinks, null, 2))
      console.log('[fetchTaskDetail] taskData完整数据:', JSON.stringify(taskData, null, 2))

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

      if (response.logLinks && Object.keys(response.logLinks).length > 0) {
        const firstServiceName = Object.keys(testServices).find(
          name => testServices[name].status !== 'NOT_EXECUTED'
        ) || Object.keys(testServices)[0]
        const logLinks = response.logLinks
        let logPath = logLinks[firstServiceName] || logLinks.main || Object.values(logLinks)[0]
        if (logPath) {
          setSelectedLogService(firstServiceName)
          setSelectedLogPath(logPath)
          fetchLogContent(logPath)
        }
      }
    } catch (error) {
      if (!isAutoRefresh) {
        message.error('获取任务详情失败')
      }
    } finally {
      if (!isAutoRefresh) {
        setLoading(false)
      }
    }
  }

  const getTestServicesByCategory = (): { category: string; services: string[] }[] => {
    if (!task?.testServices) return []
    const categoryMap = new Map<string, string[]>()
    Object.keys(task.testServices).forEach((serviceName) => {
      const serviceData = task.testServices?.[serviceName] as any
      // 优先使用level1字段确定分类
      let category = '功能测试'
      if (serviceData?.level1) {
        category = serviceData.level1
      } else {
        // 如果没有level1，使用SERVICE_TO_CATEGORY映射
        category = SERVICE_TO_CATEGORY[serviceName] || '功能测试'
      }
      if (!categoryMap.has(category)) {
        categoryMap.set(category, [])
      }
      categoryMap.get(category)!.push(serviceName)
    })
    return CATEGORY_ORDER
      .filter((cat) => categoryMap.has(cat))
      .map((cat) => ({ category: cat, services: categoryMap.get(cat)! }))
  }

  const getAggregatedStats = (): { totalPassed: number; totalFailed: number; totalServices: number } => {
    if (!task?.testServices) return { totalPassed: 0, totalFailed: 0, totalServices: 0 }
    let totalPassed = 0
    let totalFailed = 0
    Object.values(task.testServices).forEach((service) => {
      totalPassed += service.passed || 0
      totalFailed += service.failed || 0
    })
    return { totalPassed, totalFailed, totalServices: Object.keys(task.testServices).length }
  }

  const formatDuration = (seconds?: number | bigint): string => {
    if (!seconds) return '-'
    const totalSeconds = Number(seconds)
    if (isNaN(totalSeconds) || totalSeconds < 0) return '-'
    
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const secs = Math.floor(totalSeconds % 60)

    if (hours > 0) {
      return `${hours}时${minutes}分${secs}秒`
    } else if (minutes > 0) {
      return `${minutes}分${secs}秒`
    } else {
      return `${secs}秒`
    }
  }

  const calculateFinalDuration = (): string => {
    if (!task) return '-'
    
    const completedStatuses = ['FINISHED', 'COMPLETED', 'TERMINATED', 'CANCELLED', 'ERROR', 'FAILED']
    
    if (completedStatuses.includes(task.status) && task.submittedAt && task.completedAt) {
      const startTime = dayjs.utc(task.submittedAt).utcOffset(8)
      const endTime = dayjs.utc(task.completedAt).utcOffset(8)
      const diffSeconds = endTime.diff(startTime, 'second')
      if (diffSeconds > 0) {
        return formatDuration(diffSeconds)
      }
    }
    
    return formatDuration(task.currentDuration)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'FINISHED':
      case 'COMPLETED':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'EXECUTING':
      case 'RUNNING':
        return <LoadingOutlined style={{ color: '#1890ff' }} />
      case 'WAITING':
      case 'CREATED':
      case 'PENDING':
      case 'SCHEDULED':
        return <ClockCircleOutlined style={{ color: '#faad14' }} />
      case 'TERMINATED':
        return <StopOutlined style={{ color: '#ff7a45' }} />
      case 'ERROR':
      case 'FAILED':
        return <ExclamationCircleOutlined style={{ color: '#f5222d' }} />
      case 'NOT_EXECUTED':
        return <MinusCircleOutlined style={{ color: '#8c8c8c' }} />
      case 'CANCELLED':
        return <CloseCircleOutlined style={{ color: '#8c8c8c' }} />
      default:
        return <MinusCircleOutlined style={{ color: '#8c8c8c' }} />
    }
  }

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'FINISHED':
      case 'COMPLETED':
        return '执行结束'
      case 'EXECUTING':
      case 'RUNNING':
        return '执行中'
      case 'WAITING':
      case 'CREATED':
      case 'PENDING':
      case 'SCHEDULED':
        return '等待执行'
      case 'TERMINATED':
        return '执行终止'
      case 'ERROR':
      case 'FAILED':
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
      case 'COMPLETED':
        return '#52c41a'
      case 'EXECUTING':
      case 'RUNNING':
        return '#1890ff'
      case 'WAITING':
      case 'CREATED':
      case 'PENDING':
      case 'SCHEDULED':
        return '#faad14'
      case 'TERMINATED':
        return '#ff7a45'
      case 'ERROR':
      case 'FAILED':
        return '#f5222d'
      case 'NOT_EXECUTED':
        return '#8c8c8c'
      case 'CANCELLED':
        return '#8c8c8c'
      default:
        return '#8c8c8c'
    }
  }

  const handleViewReport = () => {
    if (!task?.testType) {
      navigate(`/test-report/${taskId}`)
      return
    }
    const reportConfig = TEST_TYPE_REPORT_CONFIG[task.testType]
    if (reportConfig) {
      navigate(`/test-report/${taskId}?testType=${task.testType}&format=${encodeURIComponent(reportConfig.format)}`)
    } else {
      navigate(`/test-report/${taskId}`)
    }
  }

  const fetchLogContent = async (logPath: string) => {
    console.log('[fetchLogContent] 开始获取日志内容, logPath:', logPath)
    setLogLoading(true)
    try {
      const result = await personalTasksService.readLogFile(logPath, 500)
      console.log('[fetchLogContent] readLogFile返回结果:', JSON.stringify(result, null, 2))
      if (result.success) {
        setLogContent(result.content || '')
      } else {
        console.error('[fetchLogContent] 读取日志失败:', result.error)
        setLogContent(`读取日志失败: ${result.error || '未知错误'}`)
      }
    } catch (error: any) {
      console.error('[fetchLogContent] 读取日志异常:', error)
      setLogContent(`读取日志失败: ${error.message || '未知错误'}`)
    } finally {
      setLogLoading(false)
    }
  }

  const handleViewLog = (serviceName: string) => {
    console.log('[handleViewLog] 尝试查看日志, serviceName:', serviceName)
    console.log('[handleViewLog] task对象:', task ? '存在' : '不存在')
    console.log('[handleViewLog] task.logLinks:', JSON.stringify(task?.logLinks, null, 2))
    const logLinks = task?.logLinks
    let logPath = logLinks?.[serviceName]
    console.log('[handleViewLog] logLinks[serviceName]:', logPath)
    if (!logPath && logLinks) {
      logPath = logLinks.main || Object.values(logLinks)[0]
      console.log('[handleViewLog] 回退到main或第一个日志链接:', logPath)
    }
    if (!logPath) {
      console.warn('[handleViewLog] 没有可用的日志链接')
      message.warning('该服务暂无日志链接')
      return
    }
    console.log('[handleViewLog] 最终使用的日志路径:', logPath)
    setSelectedLogService(serviceName)
    setSelectedLogPath(logPath)
    setLogAutoRefresh(false)
    fetchLogContent(logPath)
  }

  const handleClearLog = () => {
    setSelectedLogService('')
    setSelectedLogPath('')
    setLogContent('')
    setLogAutoRefresh(false)
    if (logRefreshIntervalRef.current) {
      clearInterval(logRefreshIntervalRef.current)
      logRefreshIntervalRef.current = null
    }
  }

  const handleToggleAutoRefresh = () => {
    if (logAutoRefresh) {
      setLogAutoRefresh(false)
      if (logRefreshIntervalRef.current) {
        clearInterval(logRefreshIntervalRef.current)
        logRefreshIntervalRef.current = null
      }
    } else {
      setLogAutoRefresh(true)
      logRefreshIntervalRef.current = setInterval(() => {
        if (selectedLogPath) {
          fetchLogContent(selectedLogPath)
        }
      }, 5000)
    }
  }

  const handleRefreshLog = () => {
    if (selectedLogPath) {
      fetchLogContent(selectedLogPath)
    }
  }

  const renderLogPanel = () => {
    const logLinks = task?.logLinks
    const logLinkEntries = logLinks ? Object.entries(logLinks) : []
    const currentLogKey = logLinkEntries.find(([_, path]) => path === selectedLogPath)?.[0] || 'main'

    if (!selectedLogService) {
      return (
        <Card
          title={
            <Space>
              <FileTextOutlined />
              <span>执行日志</span>
              {task?.testType?.startsWith('KERNEL_STABILITY') && task?.testCase?.name && (
                <Tag color="blue">
                  <FileTextOutlined style={{ marginRight: 4 }} />
                  {task.testCase.name}
                </Tag>
              )}
            </Space>
          }
          variant="borderless"
          className="log-panel-card"
        >
          <div 
            style={{ 
              backgroundColor: '#f5f5f5', 
              color: '#999', 
              padding: 32, 
              borderRadius: 4, 
              textAlign: 'center',
            }}
          >
            该任务暂无日志
          </div>
        </Card>
      )
    }

    const isConsistencyTest = task?.testType?.startsWith('KERNEL_STABILITY') && 
                           selectedLogService?.includes('一致性')

    const extractCurrentTestCase = (logText: string): string | null => {
      if (!logText) return null
      const patterns = [
        /Executing test case:\s*([^\n]+)/,
        /Running:\s*([^\n]+)/,
        /Test:\s*([^\n]+)/,
        /当前用例:\s*([^\n]+)/,
        /case:\s*([^\n]+)/i
      ]
      for (const pattern of patterns) {
        const match = logText.match(pattern)
        if (match) return match[1].trim()
      }
      return null
    }

    return (
      <Card
        title={
          <Space>
            <FileTextOutlined />
            <span>执行日志 - {selectedLogService}</span>
            {task?.testType?.startsWith('KERNEL_STABILITY') && task?.testCase?.name && (
              <Tag color="blue">
                <FileTextOutlined style={{ marginRight: 4 }} />
                {task.testCase.name}
              </Tag>
            )}
          </Space>
        }
        variant="borderless"
        className="log-panel-card"
        extra={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button 
              size="small" 
              onClick={handleToggleAutoRefresh} 
              type={logAutoRefresh ? 'primary' : 'default'}
            >
              {logAutoRefresh ? '停止自动刷新' : '自动刷新'}
            </Button>
            <Button 
              size="small" 
              icon={<ReloadOutlined />} 
              onClick={handleRefreshLog} 
              loading={logLoading}
            >
              刷新
            </Button>
          </div>
        }
      >
        {logLinkEntries.length > 1 && (
          <div style={{ marginBottom: 12 }}>
            <Space wrap>
              {logLinkEntries.map(([key, path]) => (
                <Button
                  key={key}
                  size="small"
                  type={path === selectedLogPath ? 'primary' : 'default'}
                  onClick={() => {
                    setSelectedLogPath(path)
                    fetchLogContent(path)
                  }}
                >
                  {key}
                </Button>
              ))}
            </Space>
          </div>
        )}
        <div style={{ marginBottom: 12 }}>
          <Space>
            <LinkOutlined />
            <Text type="secondary">日志路径:</Text>
            <Paragraph 
              copyable 
              style={{ margin: 0, maxWidth: 800, wordBreak: 'break-all' }}
            >
              {selectedLogPath}
            </Paragraph>
          </Space>
        </div>
        <Divider style={{ margin: '12px 0' }} />
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <Spin spinning={logLoading}>
              <div 
                style={{ 
                  maxHeight: 400, 
                  overflow: 'auto',
                  fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                  fontSize: 13,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {logContent || '暂无日志内容'}
              </div>
            </Spin>
          </div>
          {isConsistencyTest && (
            <div style={{ width: 300 }}>
              <Card 
                title="当前执行用例" 
                variant="borderless"
                style={{ height: '100%' }}
              >
                <div style={{ 
                  backgroundColor: '#f5f5f5', 
                  padding: 12, 
                  borderRadius: 4, 
                  minHeight: 80
                }}>
                  <div style={{ color: '#1890ff', fontWeight: 'bold', marginBottom: 8 }}>
                    {extractCurrentTestCase(logContent) || '解析中...'}
                  </div>
                  <div style={{ color: '#999', fontSize: 12 }}>
                    从日志中提取当前执行的用例名称
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </Card>
    )
  }

  const renderTaskInfo = () => {
    const stats = getAggregatedStats()
    const isConsistencyTest = task?.testType?.startsWith('KERNEL_STABILITY')
    
    return (
    <div className="task-info-container">
      <div className="info-block-item">
        <div className="info-block-icon">
          <AppstoreOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">任务来源：{task?.taskSource === 'PERSONAL' ? '个人' : task?.taskSource || '--'}</div>
          <div className="info-block-sub">测试类型：{task?.testType ? testTypeToName(task.testType) : '--'}</div>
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
      {(task?.testCase?.name || task?.testCase?.suiteName) && (
        <>
          <div className="info-block-divider"></div>
          <div className="info-block-item">
            <div className="info-block-icon">
              <FileTextOutlined />
            </div>
            <div className="info-block-content">
              <div className="info-block-label">测试用例：{task?.testCase?.name || '--'}</div>
              <div className="info-block-sub">测试套件：{task?.testCase?.suiteName || '--'}</div>
              <div className="info-block-sub">开始时间：{task?.testCase?.startTime ? formatDate(task.testCase.startTime) : '--'}</div>
            </div>
          </div>
        </>
      )}
      <div className="info-block-divider"></div>
      <div className="info-block-item">
        <div className="info-block-icon">
          <FolderOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">任务名称：{task?.taskName || '--'}</div>
          <div className="info-block-sub">测试项数量：{stats.totalServices || '--'}</div>
          <div className="info-block-sub">通过/失败：{stats.totalPassed || stats.totalFailed ? `${stats.totalPassed}/${stats.totalFailed}` : '--'}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-item">
        <div className="info-block-icon">
          <CalendarOutlined />
        </div>
        <div className="info-block-content">
          <div className="info-block-label">开始时间：{task?.submittedAt ? formatDate(task.submittedAt) : task?.createdAt ? formatDate(task.createdAt) : '--'}</div>
          <div className="info-block-sub">结束时间：{task?.completedAt ? formatDate(task.completedAt) : '--'}</div>
          <div className="info-block-sub">测试时长：{calculateFinalDuration()}</div>
        </div>
      </div>
      <div className="info-block-divider"></div>
      <div className="info-block-action">
        <Button
          type="primary"
          icon={<FileSearchOutlined />}
          onClick={handleViewReport}
          disabled={!['FINISHED', 'COMPLETED', 'TERMINATED', 'ERROR', 'FAILED'].includes(task?.status || '')}
        >
          查看报告
        </Button>
      </div>
    </div>
    )
  }

  const renderTestTaskList = () => {
    const categorizedServices = getTestServicesByCategory()
    return (
    <Card 
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>测试任务列表</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', fontWeight: 'normal' }}>
            {[
              { status: 'NOT_EXECUTED', icon: getStatusIcon('NOT_EXECUTED'), text: '未执行' },
              { status: 'WAITING', icon: getStatusIcon('WAITING'), text: '等待执行' },
              { status: 'EXECUTING', icon: getStatusIcon('EXECUTING'), text: '执行中' },
              { status: 'FINISHED', icon: getStatusIcon('FINISHED'), text: '执行结束' },
              { status: 'ERROR', icon: getStatusIcon('ERROR'), text: '执行异常' },
              { status: 'TERMINATED', icon: getStatusIcon('TERMINATED'), text: '执行终止' },
              { status: 'CANCELLED', icon: getStatusIcon('CANCELLED'), text: '取消执行' },
            ].map((item) => (
              <div key={item.status} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {item.icon}
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      }
      variant="borderless" 
      className="test-task-list-card"
    >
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
          {categorizedServices.map((cat) => (
            <div key={cat.category} className="test-category-group">
              <div className="test-category-title">{cat.category}</div>
              <div className="test-category-services">
                {cat.services.map((serviceName) => {
                  const serviceData = task?.testServices?.[serviceName] || { status: 'NOT_EXECUTED' }
                  const statusClass = serviceData.status.toLowerCase().replace(/_/g, '-')
                  const isNotExecuted = serviceData.status === 'NOT_EXECUTED'
                  const hasLogLink = task?.logLinks && Object.keys(task.logLinks).length > 0
                  return (
                    <div
                      key={serviceName}
                      className={`test-item ${statusClass} ${selectedService === serviceName ? 'selected' : ''} ${isNotExecuted ? 'disabled' : ''}`}
                      onClick={() => {
                        console.log('[test-item onClick] 点击测试项:', serviceName, 'isNotExecuted:', isNotExecuted, 'hasLogLink:', hasLogLink, 'logLinks:', JSON.stringify(task?.logLinks))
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
            </div>
          ))}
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
        <Alert title="任务不存在" type="error" />
      </div>
    )
  }

  return (
    <div className="personal-task-detail-container">
      <div className="page-header">
        <Button icon={<ArrowLeftOutlined />} onClick={() => {
          const tab = searchParams.get('tab')
          const page = searchParams.get('page')
          const pageSize = searchParams.get('pageSize')
          if (tab && page && pageSize) {
            navigate(`/tasks?tab=${tab}&page=${page}&pageSize=${pageSize}`)
          } else {
            navigate(-1)
          }
        }}>
          返回
        </Button>
        <h1 className="page-title">{task?.taskId ? `${task.taskId}任务详情` : '个人任务详情'}</h1>
        <Button type="primary" icon={<ReloadOutlined />} onClick={() => fetchTaskDetail()}>
          刷新
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          {renderTaskInfo()}
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          {renderTestTaskList()}
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          {renderLogPanel()}
        </Col>
      </Row>
    </div>
  )
}

export default PersonalTaskDetailPage
