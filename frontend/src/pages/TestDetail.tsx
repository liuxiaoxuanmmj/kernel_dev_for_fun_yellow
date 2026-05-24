import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Tabs, Table, Button, Tag, Progress, Card, DatePicker, Select, Space, message, Row, Col, Statistic, Modal } from 'antd'
import {
  ArrowLeftOutlined,
  DownloadOutlined,
  EyeOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
  FileTextOutlined,
  LineChartOutlined,
} from '@ant-design/icons'
import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import dayjs from 'dayjs'
import './TestDetail.css'

const { RangePicker } = DatePicker

// 测试类型配置
interface TestTypeConfig {
  name: string
  totalCases: { min: number; max: number }
  testSuites: { min: number; max: number }
  passRate: { min: number; max: number }
  failureRate: { min: number; max: number }
  timeoutRate: { min: number; max: number }
  unavailableRate: { min: number; max: number }
  domains: Array<{
    name: string
    responsibilities: string[]
    owners: string[]
  }>
  duration: { min: number; max: number } // 运行时长（分钟）
}

const TEST_TYPE_CONFIGS: Record<string, TestTypeConfig> = {
  fio: {
    name: 'fio',
    totalCases: { min: 5000, max: 15000 },
    testSuites: { min: 50, max: 150 },
    passRate: { min: 95, max: 99 },
    failureRate: { min: 0.5, max: 2 },
    timeoutRate: { min: 0.1, max: 0.5 },
    unavailableRate: { min: 0, max: 0.2 },
    domains: [
      {
        name: '存储',
        responsibilities: ['顺序读写', '随机读写', '混合读写', '队列深度测试'],
        owners: ['张三', '李四', '王五', '赵六'],
      },
      {
        name: '性能',
        responsibilities: ['IOPS测试', '带宽测试', '延迟测试'],
        owners: ['钱七', '孙八', '周九'],
      },
      {
        name: '稳定性',
        responsibilities: ['长时间测试', '压力测试'],
        owners: ['吴十', '郑十一'],
      },
    ],
    duration: { min: 30, max: 120 },
  },
  iozone: {
    name: 'iozone',
    totalCases: { min: 30000, max: 50000 },
    testSuites: { min: 800, max: 1200 },
    passRate: { min: 98, max: 99.8 },
    failureRate: { min: 0.1, max: 0.5 },
    timeoutRate: { min: 0.05, max: 0.2 },
    unavailableRate: { min: 0, max: 0.1 },
    domains: [
      {
        name: '存储',
        responsibilities: ['文件系统', 'HMFS', 'HMDFS', 'EROFS'],
        owners: ['张三', '李四', '王五', '马六'],
      },
      {
        name: '性能',
        responsibilities: ['元数据操作', '目录操作', '文件操作'],
        owners: ['陈七', '林八', '黄九'],
      },
      {
        name: '兼容性',
        responsibilities: ['大规模测试', '并发测试'],
        owners: ['杨十', '朱十一'],
      },
    ],
    duration: { min: 120, max: 480 },
  },
  cida: {
    name: 'cida',
    totalCases: { min: 2000, max: 8000 },
    testSuites: { min: 30, max: 80 },
    passRate: { min: 92, max: 97 },
    failureRate: { min: 1, max: 4 },
    timeoutRate: { min: 0.5, max: 2 },
    unavailableRate: { min: 0.5, max: 1 },
    domains: [
      {
        name: '功能',
        responsibilities: ['内核功能', '整机功能', '模块功能'],
        owners: ['韩十二', '冯十三'],
      },
      {
        name: '性能',
        responsibilities: ['性能测试', '资源测试'],
        owners: ['卫十四', '蒋十五'],
      },
    ],
    duration: { min: 60, max: 240 },
  },
  longstress: {
    name: 'longstress',
    totalCases: { min: 100, max: 500 },
    testSuites: { min: 5, max: 20 },
    passRate: { min: 85, max: 95 },
    failureRate: { min: 2, max: 8 },
    timeoutRate: { min: 1, max: 5 },
    unavailableRate: { min: 1, max: 3 },
    domains: [
      {
        name: '稳定性',
        responsibilities: ['长时间运行', '极限压力', '边界测试'],
        owners: ['沈十六', '韩十七'],
      },
      {
        name: '可靠性',
        responsibilities: ['故障恢复', '容错测试'],
        owners: ['杨十八', '朱十九'],
      },
    ],
    duration: { min: 1440, max: 4320 }, // 1-3天
  },
  xts: {
    name: 'xts',
    totalCases: { min: 10000, max: 30000 },
    testSuites: { min: 200, max: 500 },
    passRate: { min: 96, max: 99 },
    failureRate: { min: 0.3, max: 1.5 },
    timeoutRate: { min: 0.2, max: 0.8 },
    unavailableRate: { min: 0.1, max: 0.5 },
    domains: [
      {
        name: '兼容性',
        responsibilities: ['XTS测试', '应用兼容性', '兼容性测试'],
        owners: ['秦二十', '尤二十一'],
      },
      {
        name: '标准',
        responsibilities: ['标准测试', '规范测试'],
        owners: ['许二十二', '何二十三'],
      },
    ],
    duration: { min: 180, max: 360 },
  },
  default: {
    name: 'default',
    totalCases: { min: 1000, max: 5000 },
    testSuites: { min: 20, max: 100 },
    passRate: { min: 90, max: 98 },
    failureRate: { min: 0.5, max: 3 },
    timeoutRate: { min: 0.2, max: 1 },
    unavailableRate: { min: 0.1, max: 0.5 },
    domains: [
      {
        name: '通用',
        responsibilities: ['功能测试', '性能测试', '兼容性测试'],
        owners: ['吕二十四', '施二十五'],
      },
    ],
    duration: { min: 60, max: 180 },
  },
}

// 工具函数：生成随机数
const randomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// 工具函数：生成带小数的随机数
const randomFloat = (min: number, max: number, decimals: number = 2): number => {
  const factor = Math.pow(10, decimals)
  return Math.floor((Math.random() * (max - min) + min) * factor) / factor
}

// 生成测试统计数据
const generateStatistics = (testType: string): TestStatistics => {
  const config = TEST_TYPE_CONFIGS[testType.toLowerCase()] || TEST_TYPE_CONFIGS.default
  
  const totalCases = randomInt(config.totalCases.min, config.totalCases.max)
  const testSuites = randomInt(config.testSuites.min, config.testSuites.max)
  const passRate = randomFloat(config.passRate.min, config.passRate.max, 2)
  const failureRate = randomFloat(config.failureRate.min, config.failureRate.min, 2)
  const timeoutRate = randomFloat(config.timeoutRate.min, config.timeoutRate.max, 2)
  const unavailableRate = randomFloat(config.unavailableRate.min, config.unavailableRate.max, 2)
  
  const passed = Math.floor(totalCases * (passRate / 100))
  const failed = Math.floor(totalCases * (failureRate / 100))
  const timeout = Math.floor(totalCases * (timeoutRate / 100))
  const unavailable = Math.floor(totalCases * (unavailableRate / 100))
  const executedCases = passed + failed + timeout + unavailable
  
  return {
    totalCases,
    testSuites,
    executedCases,
    passed,
    failed,
    timeout,
    unavailable,
    passRate,
  }
}

// 生成领域概览数据
const generateDomainSummaries = (testType: string): DomainSummary[] => {
  const config = TEST_TYPE_CONFIGS[testType.toLowerCase()] || TEST_TYPE_CONFIGS.default
  const summaries: DomainSummary[] = []
  
  config.domains.forEach(domain => {
    domain.responsibilities.forEach(responsibility => {
      const ownerIndex = randomInt(0, domain.owners.length - 1)
      const owner = domain.owners[ownerIndex]
      
      // 为每个责任田生成不同的统计数据
      const total = randomInt(50, 200)
      const basePassRate = randomFloat(config.passRate.min - 2, config.passRate.max, 2)
      const passRate = Math.max(70, Math.min(100, basePassRate))
      
      const passed = Math.floor(total * (passRate / 100))
      const remaining = total - passed
      
      // 分配失败、超时和不可用
      const failed = Math.floor(remaining * randomFloat(0.5, 0.8))
      const timeout = Math.floor((remaining - failed) * randomFloat(0.3, 0.7))
      const unavailable = remaining - failed - timeout
      
      summaries.push({
        domain: domain.name,
        responsibility,
        owner,
        total,
        passed,
        failed,
        timeout,
        unavailable,
        passRate: parseFloat(passRate.toFixed(2)),
      })
    })
  })
  
  return summaries
}

// 生成测试时间
const generateTestTime = (testType: string) => {
  const config = TEST_TYPE_CONFIGS[testType.toLowerCase()] || TEST_TYPE_CONFIGS.default
  const durationMinutes = randomInt(config.duration.min, config.duration.max)
  
  const startTime = dayjs().subtract(randomInt(1, 7), 'day').hour(randomInt(8, 10)).minute(0)
  const endTime = startTime.add(durationMinutes, 'minute')
  
  const hours = Math.floor(durationMinutes / 60)
  const minutes = durationMinutes % 60
  
  return {
    startTime: startTime.format('YYYY-MM-DD HH:mm:ss'),
    endTime: endTime.format('YYYY-MM-DD HH:mm:ss'),
    duration: `${hours}h${minutes}m0s`,
  }
}

interface TestCase {
  id: string
  name: string
  pipeline: string
  status: 'passed' | 'failed' | 'timeout' | 'unavailable'
  log: string
  help: string
}

interface DomainSummary {
  domain: string
  responsibility: string
  owner: string
  total: number
  passed: number
  failed: number
  timeout: number
  unavailable: number
  passRate: number
}

interface TestStatistics {
  totalCases: number
  testSuites: number
  executedCases: number
  passed: number
  failed: number
  timeout: number
  unavailable: number
  passRate: number
}

interface CaseListItem {
  id: string
  testSuite: string
  testCase: string
  testResult: 'PASSED' | 'FAILED' | 'TIMEOUT' | 'UNAVAILABLE'
  logUrl: string
  expanded?: boolean
  children?: CaseListItem[]
}

interface TrendData {
  date: string
  failedCount: number
}

const TestDetailPage = () => {
  const { taskId, testItem } = useParams()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('results')
  const [loading, setLoading] = useState(false)
  
  // 根据 testItem 确定测试类型
  const testType = testItem?.toLowerCase() || 'default'

  // 弹窗相关状态
  const [caseListModalVisible, setCaseListModalVisible] = useState(false)
  const [currentDomain, setCurrentDomain] = useState<DomainSummary | null>(null)
  const [caseListType, setCaseListType] = useState<'all' | 'passed' | 'failed' | 'timeout' | 'unavailable'>('all')
  const [caseListData, setCaseListData] = useState<CaseListItem[]>([])

  // 趋势图弹窗相关状态
  const [trendModalVisible, setTrendModalVisible] = useState(false)
  const [trendDomain, setTrendDomain] = useState<DomainSummary | null>(null)
  const [trendData, setTrendData] = useState<TrendData[]>([])

  // 使用差异化数据生成
  const [statistics, setStatistics] = useState<TestStatistics>(() => generateStatistics(testType))
  const [testTime, setTestTime] = useState(() => generateTestTime(testType))
  const [domainSummaries, setDomainSummaries] = useState<DomainSummary[]>(() => generateDomainSummaries(testType))

  // 当测试类型变化时重新生成数据
  useEffect(() => {
    if (testItem) {
      setStatistics(generateStatistics(testType))
      setTestTime(generateTestTime(testType))
      setDomainSummaries(generateDomainSummaries(testType))
    }
  }, [testItem])

  // 模拟测试用例详情
  const [testCases, setTestCases] = useState<TestCase[]>([
    {
      id: '1',
      name: `${testType}_功能_底层功能-XXX白盒-xx版本镜像/用例下载`,
      pipeline: '流水线详情',
      status: 'passed',
      log: 'log日志',
      help: '-',
    },
  ])

  // 计算合计行
  const calculateTotal = () => {
    const total = {
      domain: '合计',
      responsibility: '-',
      owner: '-',
      total: domainSummaries.reduce((sum, item) => sum + item.total, 0),
      passed: domainSummaries.reduce((sum, item) => sum + item.passed, 0),
      failed: domainSummaries.reduce((sum, item) => sum + item.failed, 0),
      timeout: domainSummaries.reduce((sum, item) => sum + item.timeout, 0),
      unavailable: domainSummaries.reduce((sum, item) => sum + item.unavailable, 0),
      passRate: 0,
    }
    total.passRate = (total.passed / total.total) * 100
    return total
  }

  // 数据概览列定义
  const domainColumns = [
    {
      title: '领域',
      dataIndex: 'domain',
      key: 'domain',
      width: 100,
      fixed: 'left' as const,
    },
    {
      title: '责任田',
      dataIndex: 'responsibility',
      key: 'responsibility',
      width: 120,
    },
    {
      title: 'Owner',
      dataIndex: 'owner',
      key: 'owner',
      width: 100,
    },
    {
      title: '用例数',
      dataIndex: 'total',
      key: 'total',
      width: 100,
      align: 'center' as const,
      render: (text: number, record: DomainSummary) => {
        if (record.domain === '合计') return text
        return (
          <span 
            className="clickable-number" 
            onClick={() => handleOpenCaseList(record, 'all')}
            title="点击查看用例列表"
          >
            {text}
          </span>
        )
      },
    },
    {
      title: 'Passed',
      dataIndex: 'passed',
      key: 'passed',
      width: 100,
      align: 'center' as const,
      render: (text: number, record: DomainSummary) => {
        if (record.domain === '合计') return <span style={{ color: '#52c41a', fontWeight: 600 }}>{text}</span>
        return (
          <span 
            className="clickable-number clickable-passed" 
            onClick={() => handleOpenCaseList(record, 'passed')}
            title="点击查看Passed用例列表"
          >
            {text}
          </span>
        )
      },
    },
    {
      title: 'Failed',
      dataIndex: 'failed',
      key: 'failed',
      width: 100,
      align: 'center' as const,
      render: (text: number, record: DomainSummary) => {
        if (record.domain === '合计' || text === 0) return <span style={{ color: '#f5222d', fontWeight: 600 }}>{text}</span>
        return (
          <span 
            className="clickable-number clickable-failed" 
            onClick={() => handleOpenCaseList(record, 'failed')}
            title="点击查看Failed用例列表"
          >
            {text}
          </span>
        )
      },
    },
    {
      title: 'Timeout',
      dataIndex: 'timeout',
      key: 'timeout',
      width: 100,
      align: 'center' as const,
      render: (text: number, record: DomainSummary) => {
        if (record.domain === '合计' || text === 0) return <span style={{ color: '#faad14', fontWeight: 600 }}>{text}</span>
        return (
          <span 
            className="clickable-number clickable-timeout" 
            onClick={() => handleOpenCaseList(record, 'timeout')}
            title="点击查看Timeout用例列表"
          >
            {text}
          </span>
        )
      },
    },
    {
      title: 'Unavailable',
      dataIndex: 'unavailable',
      key: 'unavailable',
      width: 120,
      align: 'center' as const,
      render: (text: number, record: DomainSummary) => {
        if (record.domain === '合计' || text === 0) return <span style={{ color: '#8c8c8c', fontWeight: 600 }}>{text}</span>
        return (
          <span 
            className="clickable-number clickable-unavailable" 
            onClick={() => handleOpenCaseList(record, 'unavailable')}
            title="点击查看Unavailable用例列表"
          >
            {text}
          </span>
        )
      },
    },
    {
      title: '通过率',
      dataIndex: 'passRate',
      key: 'passRate',
      width: 120,
      align: 'center' as const,
      render: (text: number) => (
        <span style={{ fontWeight: 600, color: text >= 90 ? '#52c41a' : text >= 70 ? '#faad14' : '#f5222d' }}>
          {text.toFixed(2)}%
        </span>
      ),
    },
    {
      title: '失败用例趋势图',
      key: 'trend',
      width: 100,
      align: 'center' as const,
      render: (_: any, record: DomainSummary) => {
        if (record.domain === '合计') return '-'
        return <Button type="link" size="small" icon={<LineChartOutlined />} onClick={() => handleOpenTrendChart(record)}>查看</Button>
      },
    },
  ]

  // 详情页签列定义
  const detailColumns = [
    {
      title: '流程项',
      dataIndex: 'name',
      key: 'name',
      width: 400,
    },
    {
      title: '流水线',
      dataIndex: 'pipeline',
      key: 'pipeline',
      width: 150,
      render: (text: string) => <Button type="link" size="small">{text}</Button>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const config = {
          passed: { color: 'success', text: '通过', icon: <CheckCircleOutlined /> },
          failed: { color: 'error', text: '失败', icon: <CloseCircleOutlined /> },
          timeout: { color: 'warning', text: '超时', icon: <WarningOutlined /> },
          unavailable: { color: 'default', text: '不可用', icon: <CloseCircleOutlined /> },
        }
        const { color, text, icon } = config[status as keyof typeof config]
        return <Tag color={color} icon={icon}>{text}</Tag>
      },
    },
    {
      title: '日志',
      dataIndex: 'log',
      key: 'log',
      width: 100,
      render: (text: string) => <Button type="link" size="small" icon={<FileTextOutlined />}>{text}</Button>,
    },
    {
      title: '需求帮助',
      dataIndex: 'help',
      key: 'help',
      width: 120,
      render: (text: string) => <span style={{ color: '#8c8c8c' }}>{text}</span>,
    },
  ]

  // 用例列表弹窗表格列定义
  const caseListColumns = [
    {
      title: '测试套',
      dataIndex: 'testSuite',
      key: 'testSuite',
      width: 200,
    },
    {
      title: '测试用例',
      dataIndex: 'testCase',
      key: 'testCase',
      width: 400,
    },
    {
      title: '测试结果',
      dataIndex: 'testResult',
      key: 'testResult',
      width: 120,
      render: (result: string) => {
        const config = {
          'PASSED': { color: 'success', text: result },
          'FAILED': { color: 'error', text: result },
          'TIMEOUT': { color: 'warning', text: result },
          'UNAVAILABLE': { color: 'default', text: result },
        }
        const { color, text } = config[result as keyof typeof config]
        return <Tag color={color}>{text}</Tag>
      },
    },
    {
      title: '用例日志',
      dataIndex: 'logUrl',
      key: 'logUrl',
      width: 120,
      render: (_: any, record: CaseListItem) => (
        <Button type="link" size="small" icon={<FileTextOutlined />}>日志链接</Button>
      ),
    },
  ]

  const handleBack = () => {
    navigate('/tasks?tab=version')
  }

  const handleDownload = () => {
    message.success('下载测试报告')
  }

  // 刷新数据
  const handleRefreshData = () => {
    setLoading(true)
    setTimeout(() => {
      setStatistics(generateStatistics(testType))
      setTestTime(generateTestTime(testType))
      setDomainSummaries(generateDomainSummaries(testType))
      setLoading(false)
      message.success('数据已刷新')
    }, 500)
  }

  // 打开用例列表弹窗
  const handleOpenCaseList = (domain: DomainSummary, type: 'all' | 'passed' | 'failed' | 'timeout' | 'unavailable') => {
    // 先关闭可能存在的其他模态框
    setTrendModalVisible(false)
    setTrendDomain(null)
    setTrendData([])

    // 重置当前模态框状态
    setCurrentDomain(domain)
    setCaseListType(type)
    setCaseListData(generateCaseListData(domain, type))
    setCaseListModalVisible(true)
  }

  // 关闭用例列表弹窗
  const handleCloseCaseList = () => {
    setCaseListModalVisible(false)
    // 使用setTimeout确保模态框动画完成后再清理数据
    setTimeout(() => {
      setCurrentDomain(null)
      setCaseListData([])
    }, 100)
  }

  // 生成模拟用例列表数据
  const generateCaseListData = (domain: DomainSummary, type: 'all' | 'passed' | 'failed' | 'timeout' | 'unavailable'): CaseListItem[] => {
    const data: CaseListItem[] = []
    let count = 0

    // 根据类型确定数量
    if (type === 'all') {
      count = domain.total
    } else if (type === 'passed') {
      count = domain.passed
    } else if (type === 'failed') {
      count = domain.failed
    } else if (type === 'timeout') {
      count = domain.timeout
    } else if (type === 'unavailable') {
      count = domain.unavailable
    }

    // 生成测试套数据
    const suiteCount = Math.ceil(count / 5)
    for (let i = 1; i <= suiteCount && data.length < count; i++) {
      const suiteName = `test suite${i}`
      const remainingCount = Math.min(count - data.length, 5)

      // 生成测试用例
      for (let j = 1; j <= remainingCount; j++) {
        const resultMap = {
          'all': ['PASSED', 'FAILED', 'TIMEOUT', 'UNAVAILABLE'][Math.floor(Math.random() * 4)],
          'passed': 'PASSED',
          'failed': 'FAILED',
          'timeout': 'TIMEOUT',
          'unavailable': 'UNAVAILABLE',
        }

        const result = resultMap[type] as 'PASSED' | 'FAILED' | 'TIMEOUT' | 'UNAVAILABLE'

        data.push({
          id: `case-${data.length + 1}`,
          testSuite: suiteName,
          testCase: `testcase${i}-${j}`,
          testResult: result,
          logUrl: '#',
        })
      }
    }

    return data
  }

  // 打开趋势图弹窗
  const handleOpenTrendChart = (domain: DomainSummary) => {
    // 先关闭可能存在的其他模态框
    setCaseListModalVisible(false)
    setCurrentDomain(null)
    setCaseListData([])

    // 重置当前模态框状态
    setTrendDomain(domain)
    setTrendData(generateTrendData(domain))
    setTrendModalVisible(true)
  }

  // 关闭趋势图弹窗
  const handleCloseTrendChart = () => {
    setTrendModalVisible(false)
    // 使用setTimeout确保模态框动画完成后再清理数据
    setTimeout(() => {
      setTrendDomain(null)
      setTrendData([])
    }, 100)
  }

  // 生成趋势图数据
  const generateTrendData = (domain: DomainSummary): TrendData[] => {
    const data: TrendData[] = []
    const today = dayjs()

    // 生成最近7天的数据
    for (let i = 6; i >= 0; i--) {
      const date = today.subtract(i, 'day')
      // 失败用例数量在当前失败数量的基础上波动
      const baseFailed = domain.failed
      const variance = Math.floor(Math.random() * 10) - 5 // -5 到 +5 的波动
      const failedCount = Math.max(0, baseFailed + variance)

      data.push({
        date: date.format('YYYY-MM-DD'),
        failedCount,
      })
    }

    return data
  }

  return (
    <div className="test-detail-container">
      {/* 头部 */}
      <div className="test-detail-header">
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={handleBack}
          className="back-button"
        >
          返回
        </Button>
        <h1 className="test-detail-title">{testItem}测试详情</h1>
      </div>

      {/* 测试时间信息 */}
      <Card className="test-info-card">
        <Row gutter={24}>
          <Col span={6}>
            <div className="test-info-item">
              <span className="test-info-label">开始时间</span>
              <span className="test-info-value">{testTime.startTime}</span>
            </div>
          </Col>
          <Col span={6}>
            <div className="test-info-item">
              <span className="test-info-label">结束时间</span>
              <span className="test-info-value">{testTime.endTime}</span>
            </div>
          </Col>
          <Col span={6}>
            <div className="test-info-item">
              <span className="test-info-label">运行时长</span>
              <span className="test-info-value">{testTime.duration}</span>
            </div>
          </Col>
          <Col span={6}>
            <div className="test-info-item">
              <span className="test-info-label">任务ID</span>
              <span className="test-info-value">{taskId}</span>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Tabs */}
      <Card className="test-detail-tabs-card">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'results',
              label: 'Results',
              children: (
                <>
                  {/* 统计卡片 */}
                  <Row gutter={16} className="statistics-cards">
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="总用例数"
                          value={statistics.totalCases}
                          suffix="个"
                          styles={{ content: { color: '#1890ff', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="测试套数"
                          value={statistics.testSuites}
                          suffix="个"
                          styles={{ content: { color: '#722ed1', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="执行用例数"
                          value={statistics.executedCases}
                          suffix="个"
                          styles={{ content: { color: '#13c2c2', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="Passed"
                          value={statistics.passed}
                          suffix="个"
                          styles={{ content: { color: '#52c41a', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="Failed"
                          value={statistics.failed}
                          suffix="个"
                          styles={{ content: { color: '#f5222d', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="Timeout"
                          value={statistics.timeout}
                          suffix="个"
                          styles={{ content: { color: '#faad14', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="Unavailable"
                          value={statistics.unavailable}
                          suffix="个"
                          styles={{ content: { color: '#8c8c8c', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                    <Col span={3}>
                      <Card className="stat-card">
                        <Statistic
                          title="通过率"
                          value={statistics.passRate}
                          suffix="%"
                          precision={2}
                          styles={{ content: { color: '#52c41a', fontSize: '24px', fontWeight: 700 } }}
                        />
                      </Card>
                    </Col>
                  </Row>

                  {/* 数据概览 */}
                  <div className="data-overview-section">
                    <div className="section-header">
                      <h2 className="section-title">数据概览</h2>
                      <Space>
                        <Button 
                          icon={<DownloadOutlined />}
                          onClick={handleDownload}
                        >
                          下载
                        </Button>
                        <Button 
                          icon={<LineChartOutlined />}
                          onClick={handleRefreshData}
                          loading={loading}
                        >
                          刷新数据
                        </Button>
                      </Space>
                    </div>
                    <Table
                      columns={domainColumns}
                      dataSource={[...domainSummaries, calculateTotal()]}
                      rowKey={(record) => `${record.domain}-${record.responsibility}`}
                      pagination={false}
                      scroll={{ x: 1200 }}
                      size="middle"
                      className="domain-table"
                    />
                  </div>
                </>
              ),
            },
            {
              key: 'details',
              label: 'Details',
              children: (
                <>
                  <Table
                    columns={detailColumns}
                    dataSource={testCases}
                    rowKey="id"
                    pagination={{
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total) => `共 ${total} 条记录`,
                      pageSizeOptions: ['10', '20', '50', '100'],
                    }}
                    scroll={{ x: 1200 }}
                    size="middle"
                    className="detail-table"
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 用例列表弹窗 */}
      <Modal
        key={`case-list-${currentDomain?.domain}-${caseListType}`}
        title={
          <div style={{ textAlign: 'center', fontSize: '18px', fontWeight: 700 }}>
            {currentDomain && `${caseListType === 'all' ? '' : `${caseListType.charAt(0).toUpperCase() + caseListType.slice(1)} `}${currentDomain.responsibility}用例列表`}
          </div>
        }
        open={caseListModalVisible}
        onCancel={handleCloseCaseList}
        width={1000}
        footer={null}
        centered
        className="case-list-modal"
      >
        <Table
          columns={caseListColumns}
          dataSource={caseListData}
          rowKey="id"
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
          scroll={{ x: 800 }}
          size="middle"
        />
      </Modal>

      {/* 失败用例趋势图弹窗 */}
      <Modal
        key={`trend-${trendDomain?.domain}`}
        title={
          <div style={{
            textAlign: 'center',
            fontSize: '20px',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '0.5px',
          }}>
            {trendDomain && `${trendDomain.responsibility} 失败用例趋势图`}
          </div>
        }
        open={trendModalVisible}
        onCancel={handleCloseTrendChart}
        width={960}
        footer={null}
        centered
        className="trend-modal"
      >
        <div style={{
          padding: '24px',
          background: 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%)',
          borderRadius: '12px',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        }}>
          <ResponsiveContainer width="100%" height={420}>
            <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <defs>
                <linearGradient id="failedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f5222d" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f5222d" stopOpacity={0}/>
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid
                stroke-dasharray="3 3"
                stroke="#e8e8e8"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{
                  fontSize: 13,
                  fill: '#6b7280',
                  fontWeight: 500,
                }}
                tickLine={{ stroke: '#e8e8e8' }}
                axisLine={{ stroke: '#e8e8e8' }}
                label={{
                  value: '执行日期',
                  position: 'insideBottom',
                  offset: -10,
                  fontSize: 13,
                  fill: '#6b7280',
                  fontWeight: 600,
                }}
              />
              <YAxis
                tick={{
                  fontSize: 13,
                  fill: '#6b7280',
                  fontWeight: 500,
                }}
                tickLine={{ stroke: '#e8e8e8' }}
                axisLine={{ stroke: '#e8e8e8' }}
                label={{
                  value: '失败用例个数',
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 13,
                  fill: '#6b7280',
                  fontWeight: 600,
                  offset: -15,
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.98)',
                  border: '1px solid #e8e8e8',
                  borderRadius: '12px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
                  backdropFilter: 'blur(10px)',
                  padding: '12px 16px',
                }}
                labelStyle={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#1f2937',
                  marginBottom: '8px',
                }}
                itemStyle={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#4b5563',
                }}
                formatter={(value, name) => [value, name]}
              />
              <Legend
                verticalAlign="top"
                height={36}
                iconType="circle"
                wrapperStyle={{
                  paddingBottom: '12px',
                  paddingTop: '8px',
                }}
              />
              <Area
                type="monotone"
                dataKey="failedCount"
                stroke="none"
                fillOpacity={1}
                fill="url(#failedGradient)"
              />
              <Line
                type="monotone"
                dataKey="failedCount"
                stroke="#f5222d"
                strokeWidth={3}
                dot={{
                  fill: '#f5222d',
                  strokeWidth: 2,
                  r: 5,
                  filter: 'url(#glow)',
                }}
                activeDot={{
                  r: 8,
                  fill: '#f5222d',
                  strokeWidth: 3,
                  stroke: '#fff',
                  filter: 'url(#glow)',
                }}
                name="失败用例数"
                animationDuration={800}
                animationEasing="ease-in-out"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Modal>
    </div>
  )
}

export default TestDetailPage
