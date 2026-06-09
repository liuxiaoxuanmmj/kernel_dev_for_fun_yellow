import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  Table,
  Button,
  Tabs,
  Tag,
  Space,
  Alert,
  Spin,
  Empty,
  message,
  Divider,
  Tooltip,
  Descriptions,
  Collapse,
  Select,
  Input,
  Modal,
} from 'antd'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  BugOutlined,
  ThunderboltOutlined,
  SafetyOutlined,
  GlobalOutlined,
  ClockCircleOutlined,
  DownloadOutlined,
  ReloadOutlined,
  UserOutlined,
  MobileOutlined,
  FolderOutlined,
  AppstoreOutlined,
  CalendarOutlined,
  QuestionCircleOutlined,
  DashboardOutlined,
  ExperimentOutlined,
  ShakeOutlined,
  SecurityScanOutlined,
  HeartOutlined,
  RightOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { formatDate } from '../utils/formatters'
import testReportService from '../services/test-report.service'
import type {
  TestReport as TestReportData,
  TestQuality,
  QualityScore,
  TestDataOverview,
  StabilityStatistics,
  TestCaseItem,
  Issue,
  TestServiceItem,
} from '../services/test-report.service'
import './TestReport.css'

const { TabPane } = Tabs

const CATEGORY_CONFIG: Record<string, {
  label: string
  icon: React.ReactNode
  color: string
  qualityLabel: string
  qualityUnit: string
  radarDimension: string
}> = {
  FUNCTION: {
    label: '功能测试',
    icon: <CheckCircleOutlined />,
    color: '#1890ff',
    qualityLabel: '功能通过率',
    qualityUnit: '%',
    radarDimension: '功能性',
  },
  PERFORMANCE: {
    label: '性能测试',
    icon: <ThunderboltOutlined />,
    color: '#722ed1',
    qualityLabel: '性能通过率',
    qualityUnit: '%',
    radarDimension: '性能',
  },
  STABILITY: {
    label: '稳定性测试',
    icon: <ShakeOutlined />,
    color: '#fa8c16',
    qualityLabel: '稳定性问题',
    qualityUnit: '个',
    radarDimension: '稳定性',
  },
  COMPATIBILITY: {
    label: '兼容性测试',
    icon: <GlobalOutlined />,
    color: '#13c2c2',
    qualityLabel: '兼容性通过率',
    qualityUnit: '%',
    radarDimension: '兼容性',
  },
  RELIABILITY: {
    label: '可靠性测试',
    icon: <HeartOutlined />,
    color: '#eb2f96',
    qualityLabel: '可靠性通过率',
    qualityUnit: '%',
    radarDimension: '可靠性',
  },
  SECURITY: {
    label: '安全测试',
    icon: <SafetyOutlined />,
    color: '#f5222d',
    qualityLabel: '安全性通过率',
    qualityUnit: '%',
    radarDimension: '安全性',
  },
}

const DIMENSION_KEY_MAP: Record<string, keyof TestQuality> = {
  functional: 'functionalPassRate',
  performance: 'performancePassRate',
  stability: 'stabilityIssues',
  compatibility: 'compatibilityPassRate',
  security: 'securityPassRate',
  reliability: 'reliabilityPassRate',
}

const DIMENSION_LABEL_MAP: Record<string, string> = {
  functional: '功能性',
  performance: '性能',
  stability: '稳定性',
  compatibility: '兼容性',
  security: '安全性',
  reliability: '可靠性',
}

const TestReport: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<TestReportData | null>(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [testCasesPageSize, setTestCasesPageSize] = useState(10)
  const [issuesPageSize, setIssuesPageSize] = useState(10)
  const [collapseActiveKeys, setCollapseActiveKeys] = useState<string[]>([])
  const [testCaseModalVisible, setTestCaseModalVisible] = useState(false)
  const [selectedItemName, setSelectedItemName] = useState<string>('')
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'PASS' | 'FAIL'>('all')
  const [historyModalVisible, setHistoryModalVisible] = useState(false)
  const [selectedTestCase, setSelectedTestCase] = useState<any>(null)
  const [historyData, setHistoryData] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [remarkModalVisible, setRemarkModalVisible] = useState(false)
  const [selectedIssue, setSelectedIssue] = useState<any>(null)
  const [editRemark, setEditRemark] = useState('')
  const [stabilityStatistics, setStabilityStatistics] = useState<StabilityStatistics | null>(null)
  const statisticsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const formatDuration = (duration?: number) => {
    if (!duration || duration <= 0) return '--'
    const hours = Math.floor(duration / 3600)
    const minutes = Math.floor((duration % 3600) / 60)
    const seconds = Math.floor(duration % 60)
    if (hours > 0) {
      return `${hours}小时${minutes}分${seconds}秒`
    } else if (minutes > 0) {
      return `${minutes}分${seconds}秒`
    } else {
      return `${seconds}秒`
    }
  }

  // 根据开始时间和结束时间计算测试时长（秒）
  const calculateDuration = (createdAt?: string, completedAt?: string): number => {
    if (!createdAt) return 0
    const start = new Date(createdAt).getTime()
    const end = completedAt ? new Date(completedAt).getTime() : Date.now()
    const durationMs = end - start
    return Math.max(0, Math.floor(durationMs / 1000))
  }

  // 计算执行总时长（小时），优先使用后端返回的值，否则根据开始和结束时间计算
  const calculateExecutionDuration = (executionDuration?: number): number => {
    if (executionDuration && executionDuration > 0) {
      return executionDuration
    }
    if (report?.createdAt && report?.completedAt) {
      const start = new Date(report.createdAt).getTime()
      const end = new Date(report.completedAt).getTime()
      return Math.round(((end - start) / 1000 / 3600) * 100) / 100
    }
    if (report?.createdAt) {
      const start = new Date(report.createdAt).getTime()
      const now = Date.now()
      return Math.round(((now - start) / 1000 / 3600) * 100) / 100
    }
    return 0
  }

  useEffect(() => {
    fetchTestReport()
  }, [taskId])

  const fetchTestReport = async () => {
    try {
      setLoading(true)
      console.log('[TestReport] 开始获取测试报告, taskId:', taskId);
      const response = await testReportService.getReport(taskId || '')
      console.log('[TestReport] 获取测试报告响应:', response);
      if ((response as any).error) {
        message.error((response as any).message || '任务不存在')
        setReport(null)
      } else {
        setReport(response)
      }
    } catch (error) {
      console.error('[TestReport] 获取测试报告失败:', error)
      message.error('获取测试报告失败')
      setReport(null)
    } finally {
      setLoading(false)
    }
  }

  const fetchStabilityStatistics = useCallback(async () => {
    if (!taskId) return
    try {
      const response = await testReportService.getStabilityStatistics(taskId)
      if (response.success && response.data) {
        setStabilityStatistics(response.data)
      }
    } catch (err) {
      console.error('Error fetching stability statistics:', err)
    }
  }, [taskId])

  useEffect(() => {
    if (report && report.category === 'STABILITY') {
      // 检查任务是否已完成（有完成时间说明已完成）
      const isCompleted = !!report.completedAt
      
      if (!isCompleted) {
        fetchStabilityStatistics()
        statisticsIntervalRef.current = setInterval(fetchStabilityStatistics, 30000)
      }
      
      return () => {
        if (statisticsIntervalRef.current) {
          clearInterval(statisticsIntervalRef.current)
          statisticsIntervalRef.current = null
        }
      }
    }
  }, [report?.category, report?.completedAt, fetchStabilityStatistics])

  // 当 report 加载后，默认展开有失败用例的测试项
  useEffect(() => {
    if (!report) return
    const servicesByItem = report.testServicesByItem ?? {}
    const failedItems = Object.entries(servicesByItem)
      .filter(([_, service]) => {
        const serviceData = service as TestServiceItem
        return serviceData.failed > 0
      })
      .map(([name, _]) => name)
    setCollapseActiveKeys(failedItems)
  }, [report])

  const fetchHistoryData = async (testCaseName: string) => {
    try {
      setHistoryLoading(true)
      const response = await testReportService.getTestCaseHistory(testCaseName)
      setHistoryData(response || [])
    } catch (error) {
      console.error('获取历史数据失败:', error)
      message.error('获取历史数据失败')
      setHistoryData([])
    } finally {
      setHistoryLoading(false)
    }
  }

  const handleTestCaseClick = (record: any) => {
    setSelectedTestCase(record)
    setHistoryModalVisible(true)
    fetchHistoryData(record.name)
  }

  const getCategoryConfig = () => {
    const category = report?.category || 'FUNCTION'
    return CATEGORY_CONFIG[category] || CATEGORY_CONFIG.FUNCTION
  }

  const renderQualityOverview = () => {
    if (!report) return null

    const category = report.category || 'FUNCTION'
    const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.FUNCTION
    const activeDimensions = report.activeDimensions || [category.toLowerCase()]

    const items: Array<{
      title: string
      value: number | string | null
      suffix: string
      color: string
      icon: React.ReactNode
    }> = []

    const allDimensionKeys = ['functional', 'performance', 'stability', 'compatibility', 'security', 'reliability']

    for (const dimKey of allDimensionKeys) {
      const qualityKey = DIMENSION_KEY_MAP[dimKey]
      const dimLabel = DIMENSION_LABEL_MAP[dimKey]
      const dimConfig = CATEGORY_CONFIG[dimKey.toUpperCase()]
      const isActive = activeDimensions.includes(dimKey)
      const value = report.testQuality[qualityKey]

      if (isActive) {
        if (dimKey === 'stability') {
          items.push({
            title: `${dimLabel}问题`,
            value: value as number ?? 0,
            suffix: '个',
            color: (value as number) > 0 ? '#ff4d4f' : '#52c41a',
            icon: dimConfig?.icon || <ExclamationCircleOutlined />,
          })
        } else {
          const numVal = value as number | null
          items.push({
            title: `${dimLabel}通过率`,
            value: numVal ?? '未参与',
            suffix: numVal ? '%' : '',
            color: numVal && numVal >= 90 ? '#52c41a' : numVal && numVal >= 70 ? '#faad14' : '#ff4d4f',
            icon: dimConfig?.icon || <CheckCircleOutlined />,
          })
        }
      } else {
        if (dimKey === 'stability') {
          items.push({
            title: `${dimLabel}问题`,
            value: '未参与',
            suffix: '',
            color: '#8c8c8c',
            icon: dimConfig?.icon || <ExclamationCircleOutlined />,
          })
        } else {
          items.push({
            title: `${dimLabel}通过率`,
            value: '未参与',
            suffix: '',
            color: '#8c8c8c',
            icon: dimConfig?.icon || <CheckCircleOutlined />,
          })
        }
      }
    }

    return (
      <div className="quality-overview-merged">
        {items.map((item, index) => (
          <React.Fragment key={index}>
            <div className="quality-item">
              <div className="quality-item-title">{item.title}</div>
              <div className="quality-item-content" style={{ color: item.color }}>
                <span className="quality-item-icon">{item.icon}</span>
                <span className="quality-item-value">{item.value}</span>
                <span className="quality-item-suffix">{item.suffix}</span>
              </div>
            </div>
            {index < items.length - 1 && <div className="quality-divider"></div>}
          </React.Fragment>
        ))}
      </div>
    )
  }

  const renderQualityScore = () => {
    if (!report) return null

    const activeDimensions = report.activeDimensions || ['functional']
    const allDimensionKeys = ['functional', 'performance', 'stability', 'compatibility', 'security', 'reliability']

    const radarIndicators = allDimensionKeys.map((dimKey) => ({
      name: DIMENSION_LABEL_MAP[dimKey],
      max: 100,
    }))

    const radarValues = allDimensionKeys.map((dimKey) => {
      return (report.qualityScore.dimensions as any)[dimKey] || 0
    })

    const chartOption = {
      radar: {
        indicator: radarIndicators,
        center: ['50%', '50%'],
        radius: '70%',
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: radarValues,
              name: '质量评分',
              areaStyle: {
                color: 'rgba(24, 144, 255, 0.2)',
              },
              lineStyle: {
                color: '#1890ff',
              },
              itemStyle: {
                color: '#1890ff',
              },
            },
          ],
        },
      ],
    }

    const getScoreColor = (score: number) => {
      if (score === 0) return '#8c8c8c'
      if (score >= 1 && score <= 59) return '#ff4d4f'
      if (score >= 60 && score <= 79) return '#95de64'
      return '#52c41a'
    }

    const scoreColor = getScoreColor(report.qualityScore.overall)

    const getStarRating = (dimKey: string): { stars: number; label: string } => {
      const score = (report!.qualityScore.dimensions as any)[dimKey] || 0
      if (score === 0) {
        // 对于稳定性维度，score=0 可能是因为问题数太多，需要检查 testQuality 中的 stabilityIssues
        if (dimKey === 'stability' && report.testQuality?.stabilityIssues > 10) {
          return { stars: 0, label: '无星' }
        }
        return { stars: 0, label: '未参与' }
      }
      if (score >= 90) return { stars: 5, label: '五颗星' }
      if (score >= 80) return { stars: 4, label: '四颗星' }
      if (score >= 70) return { stars: 3, label: '三颗星' }
      if (score >= 60) return { stars: 2, label: '两颗星' }
      return { stars: 0, label: '无星' }
    }

    const getStarRule = (dimKey: string): string => {
      const rules: Record<string, string> = {
        functional: '功能测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
        performance: '性能测试通过率达到90%以上得五颗星，85%-90%得四颗星，75%-85%得三颗星，65%-75%得两颗星，55%-65%得一颗星，低于55%不得星',
        stability: '稳定性问题数量为0得五颗星，1个得四颗星，2-3个得三颗星，4-6个得两颗星，7-10个得一颗星，超过10个不得星',
        compatibility: '兼容性测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
        security: '安全性测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
        reliability: '可靠性测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
      }
      return rules[dimKey] || '未参与评分，不纳入整体评分计算'
    }

    const starTableData = allDimensionKeys.map((dimKey, index) => {
      const { stars, label } = getStarRating(dimKey)
      return {
        key: String(index + 1),
        type: '测试质量',
        indicator: DIMENSION_LABEL_MAP[dimKey],
        score: label,
        stars,
        rule: '查看',
        ruleContent: getStarRule(dimKey),
      }
    })

    return (
      <div className="quality-score-merged">
        <div className="quality-divider-vertical"></div>
        <div className="quality-score-left">
          <Progress
            type="circle"
            percent={report.qualityScore.overall}
            strokeColor={scoreColor}
            width={180}
            format={(percent) => (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '48px', fontWeight: 600, color: scoreColor, lineHeight: 1 }}>
                  {percent}
                </span>
                <span style={{ fontSize: '12px', color: '#8c8c8c', fontWeight: 500 }}>
                  整体评分
                </span>
                <Tooltip title="满分100分，每项指标根据评分规则扣分">
                  <QuestionCircleOutlined style={{ fontSize: '14px', color: '#8c8c8c', cursor: 'pointer' }} />
                </Tooltip>
              </div>
            )}
          />
        </div>
        <div className="quality-divider-vertical"></div>
        <div className="quality-score-center">
          <ReactECharts option={chartOption} style={{ height: 300, width: '100%' }} />
        </div>
        <div className="quality-divider-vertical"></div>
        <div className="quality-score-right">
          <Table
            size="small"
            pagination={false}
            dataSource={starTableData}
            columns={[
              {
                title: '类型',
                dataIndex: 'type',
                key: 'type',
                width: 80,
                render: (text: string, record: any, index: number) => {
                  if (index === 0) {
                    return { children: text, props: { rowSpan: 6 } }
                  }
                  return { children: text, props: { rowSpan: 0 } }
                },
              },
              {
                title: '指标',
                dataIndex: 'indicator',
                key: 'indicator',
                width: 120,
              },
              {
                title: '评分',
                dataIndex: 'score',
                key: 'score',
                width: 100,
                render: (text: string, record: any) => {
                  if (text === '未参与') {
                    return <span style={{ color: '#8c8c8c' }}>{text}</span>
                  }
                  return (
                    <span>
                      {[...Array(record.stars)].map((_, i) => (
                        <span key={i} style={{ color: '#52c41a', fontSize: '14px' }}>★</span>
                      ))}
                      {[...Array(5 - record.stars)].map((_, i) => (
                        <span key={i} style={{ color: '#d9d9d9', fontSize: '14px' }}>★</span>
                      ))}
                    </span>
                  )
                },
              },
              {
                title: '评分规则',
                dataIndex: 'rule',
                key: 'rule',
                width: 80,
                render: (text: string, record: any) => (
                  <Tooltip title={record.ruleContent}>
                    <a style={{ color: '#1890ff' }}>{text}</a>
                  </Tooltip>
                ),
              },
            ]}
          />
        </div>
      </div>
    )
  }

  const renderFunctionalDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    
    // 从testServicesByItem计算通过数、失败数、总计(只计算功能测试)
    const servicesByItem = report.testServicesByItem ?? {}
    let totalPassed = 0
    let totalFailed = 0
    
    Object.values(servicesByItem).forEach((service: any) => {
      if (service.level1 === '功能测试') {
        totalPassed += service.passed || 0
        totalFailed += service.failed || 0
      }
    })
    
    const total = totalPassed + totalFailed
    const passRate = total > 0 ? Math.round((totalPassed / total) * 10000) / 100 : 0
    const executionDuration = calculateExecutionDuration(overview.executionDuration)

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过数"
                value={totalPassed}
                suffix="个"
                styles={{ content: { color: '#52c41a' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="失败数"
                value={totalFailed}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="总计"
                value={total}
                suffix="个"
                prefix={<AppstoreOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过率"
                value={passRate}
                suffix="%"
                styles={{ content: { color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderPerformanceDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    
    // 从testServicesByItem计算通过数、失败数、总计(只计算性能测试)
    const servicesByItem = report.testServicesByItem ?? {}
    let totalPassed = 0
    let totalFailed = 0
    
    Object.values(servicesByItem).forEach((service: any) => {
      if (service.level1 === '性能测试') {
        totalPassed += service.passed || 0
        totalFailed += service.failed || 0
      }
    })
    
    const total = totalPassed + totalFailed
    const passRate = total > 0 ? Math.round((totalPassed / total) * 10000) / 100 : 0
    const executionDuration = calculateExecutionDuration(overview.executionDuration)

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过数"
                value={totalPassed}
                suffix="个"
                styles={{ content: { color: '#52c41a' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="失败数"
                value={totalFailed}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="总计"
                value={total}
                suffix="个"
                prefix={<AppstoreOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过率"
                value={passRate}
                suffix="%"
                styles={{ content: { color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderStabilityDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    const isCompleted = !!report.completedAt
    const panicCount = stabilityStatistics?.panicCount ?? overview.panicCount
    const fsckFailures = stabilityStatistics?.fsckCount ?? overview.fsckFailures
    const consistencyCount = stabilityStatistics?.consistencyCount ?? overview.consistencyCount
    const powerOffCount = stabilityStatistics?.powerOffCount ?? overview.powerOffCount
    const totalFailures = stabilityStatistics?.totalFailures ?? overview.totalFailures
    
    // 计算执行总时长（小时），稳定性测试优先使用实时运行时间
    let executionDuration: number
    if (stabilityStatistics?.runningTime && stabilityStatistics.runningTime > 0) {
      // 优先使用实时运行时间（转换为小时）
      executionDuration = Math.round((stabilityStatistics.runningTime / 3600) * 100) / 100
    } else {
      // 否则使用通用计算函数
      executionDuration = calculateExecutionDuration(overview.executionDuration)
    }

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="故障总数"
                value={totalFailures}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<BugOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="PANIC数"
                value={panicCount}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="FSCK失败数"
                value={fsckFailures}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="CONSISTENCY数"
                value={consistencyCount}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="掉电次数"
                value={powerOffCount}
                suffix="次"
                styles={{ content: { color: '#faad14' } }}
                prefix={<ThunderboltOutlined />}
              />
            </Card>
          </Col>
        </Row>
        {!isCompleted && stabilityStatistics?.lastUpdated && (
          <div style={{ textAlign: 'right', marginTop: 8, fontSize: 12, color: '#999' }}>
            数据实时更新 · 最后更新: {new Date(stabilityStatistics.lastUpdated).toLocaleString()}
          </div>
        )}
      </div>
    )
  }

  const renderCompatibilityDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    
    // 从testServicesByItem计算通过数、失败数、总计(只计算兼容性测试)
    const servicesByItem = report.testServicesByItem ?? {}
    let totalPassed = 0
    let totalFailed = 0
    
    Object.values(servicesByItem).forEach((service: any) => {
      if (service.level1 === '兼容性测试') {
        totalPassed += service.passed || 0
        totalFailed += service.failed || 0
      }
    })
    
    const total = totalPassed + totalFailed
    const passRate = total > 0 ? Math.round((totalPassed / total) * 10000) / 100 : 0
    const executionDuration = calculateExecutionDuration(overview.executionDuration)

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过数"
                value={totalPassed}
                suffix="个"
                styles={{ content: { color: '#52c41a' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="失败数"
                value={totalFailed}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="总计"
                value={total}
                suffix="个"
                prefix={<AppstoreOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过率"
                value={passRate}
                suffix="%"
                styles={{ content: { color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderSecurityDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    
    // 从testServicesByItem计算通过数、失败数、总计(只计算安全测试)
    const servicesByItem = report.testServicesByItem ?? {}
    let totalPassed = 0
    let totalFailed = 0
    
    Object.values(servicesByItem).forEach((service: any) => {
      if (service.level1 === '安全测试') {
        totalPassed += service.passed || 0
        totalFailed += service.failed || 0
      }
    })
    
    const total = totalPassed + totalFailed
    const passRate = total > 0 ? Math.round((totalPassed / total) * 10000) / 100 : 0
    const executionDuration = calculateExecutionDuration(overview.executionDuration)

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过数"
                value={totalPassed}
                suffix="个"
                styles={{ content: { color: '#52c41a' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="失败数"
                value={totalFailed}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="总计"
                value={total}
                suffix="个"
                prefix={<AppstoreOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过率"
                value={passRate}
                suffix="%"
                styles={{ content: { color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderReliabilityDataOverview = () => {
    if (!report) return null
    const overview = report.testDataOverview
    
    // 从testServicesByItem计算通过数、失败数、总计(只计算可靠性测试)
    const servicesByItem = report.testServicesByItem ?? {}
    let totalPassed = 0
    let totalFailed = 0
    
    Object.values(servicesByItem).forEach((service: any) => {
      if (service.level1 === '可靠性测试') {
        totalPassed += service.passed || 0
        totalFailed += service.failed || 0
      }
    })
    
    const total = totalPassed + totalFailed
    const passRate = total > 0 ? Math.round((totalPassed / total) * 10000) / 100 : 0
    const executionDuration = calculateExecutionDuration(overview.executionDuration)

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过数"
                value={totalPassed}
                suffix="个"
                styles={{ content: { color: '#52c41a' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="失败数"
                value={totalFailed}
                suffix="个"
                styles={{ content: { color: '#ff4d4f' } }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="总计"
                value={total}
                suffix="个"
                prefix={<AppstoreOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="通过率"
                value={passRate}
                suffix="%"
                styles={{ content: { color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f' } }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderTestDataOverview = () => {
    const category = report?.category || 'FUNCTION'
    switch (category) {
      case 'PERFORMANCE':
        return renderPerformanceDataOverview()
      case 'STABILITY':
        return renderStabilityDataOverview()
      case 'COMPATIBILITY':
        return renderCompatibilityDataOverview()
      case 'SECURITY':
        return renderSecurityDataOverview()
      case 'RELIABILITY':
        return renderReliabilityDataOverview()
      case 'FUNCTION':
      default:
        return renderFunctionalDataOverview()
    }
  }

  const renderTestCases = () => {
    if (!report) return null

    const hasBaseOrPerfResults = report.testCases.length > 0
    const hasTestServices = (report.testServicesByItem ?? {}) && Object.keys(report.testServicesByItem ?? {}).length > 0

    if (!hasBaseOrPerfResults && !hasTestServices) {
      return null
    }

    if (hasTestServices) {
      return renderTestServicesByItem()
    }

    const isPerformance = report.category === 'PERFORMANCE'

    const columns = isPerformance
      ? [
          { title: '用例ID', dataIndex: 'id', key: 'id', width: 100 },
          { title: '用例名称', dataIndex: 'name', key: 'name', width: 200 },
          {
            title: '基线值',
            dataIndex: 'baselineValue',
            key: 'baselineValue',
            width: 120,
            render: (baselineValue: number, record: any) => {
              if (baselineValue !== null && baselineValue !== undefined) {
                return `${baselineValue} ${record.unit || ''}`;
              }
              return '--';
            },
          },
          {
            title: '实测值',
            dataIndex: 'value',
            key: 'value',
            width: 120,
            render: (value: number, record: any) => {
              if (value !== null && value !== undefined) {
                return `${value} ${record.unit || ''}`;
              }
              return '--';
            },
          },
          {
            title: '执行结果',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
              const colorMap: Record<string, string> = { PASS: 'success', FAIL: 'error', SKIP: 'default', TIMEOUT: 'warning' }
              return <Tag color={colorMap[status]}>{status}</Tag>
            },
          },
          { title: '模块', dataIndex: 'module', key: 'module', width: 100 },
          {
            title: 'DTS',
            dataIndex: 'dts',
            key: 'dts',
            width: 100,
            render: (dts: string) => dts || '--',
          },
        ]
      : [
          { title: '用例ID', dataIndex: 'id', key: 'id', width: 100 },
          { title: '用例名称', dataIndex: 'name', key: 'name', width: 200 },
          {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
              const colorMap: Record<string, string> = { PASS: 'success', FAIL: 'error', SKIP: 'default', TIMEOUT: 'warning' }
              return <Tag color={colorMap[status]}>{status}</Tag>
            },
          },
          { title: '模块', dataIndex: 'module', key: 'module', width: 100 },
          {
            title: '执行时长',
            dataIndex: 'duration',
            key: 'duration',
            width: 100,
            render: (duration: number) => duration ? `${duration}s` : '--',
          },
          { title: '测试套', dataIndex: 'testsuite', key: 'testsuite', width: 150, render: (v: string) => v || '--' },
          {
            title: '问题类型',
            dataIndex: 'issueType',
            key: 'issueType',
            width: 100,
            render: (v: string) => v ? <Tag color="error">{v}</Tag> : '--',
          },
          {
            title: 'DTS',
            dataIndex: 'dts',
            key: 'dts',
            width: 100,
            render: (v: string) => v || '--',
          },
        ]

    return (
      <div className="test-cases">
        <Table
          columns={columns}
          dataSource={report.testCases}
          rowKey="id"
          pagination={{
            total: report.testCases.length,
            pageSize: testCasesPageSize,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (_page, pageSize) => {
              setTestCasesPageSize(pageSize)
            },
          }}
          scroll={{ x: 800 }}
        />
      </div>
    )
  }

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      FINISHED: { color: 'success', text: '已完成' },
      EXECUTING: { color: 'processing', text: '执行中' },
      WAITING: { color: 'warning', text: '等待中' },
      NOT_EXECUTED: { color: 'default', text: '未执行' },
      TERMINATED: { color: 'error', text: '已终止' },
      CANCELLED: { color: 'default', text: '已取消' },
      ERROR: { color: 'error', text: '错误' },
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color}>{config.text}</Tag>
  }

  // 稳定性测试项详情特殊渲染
  const renderStabilityTestServicesByItem = () => {
    if (!report) return null
    const servicesByItem = report.testServicesByItem ?? {}
    
    // 筛选稳定性测试项
    const filteredItems = Object.entries(servicesByItem).filter(([_, service]) => {
      const serviceData = service as TestServiceItem
      return serviceData.level1 === '稳定性测试'
    })
    
    const itemNames = filteredItems.map(([name, _]) => name)
    if (itemNames.length === 0) return null

    // 为每个测试项统计稳定性数据
    const stabilityData = itemNames.map(itemName => {
      const service = servicesByItem[itemName] as TestServiceItem
      
      let panicCount = 0
      let fsckCount = 0
      let consistencyCount = 0
      let poweroffCount = 0
      let totalTestTime = 0
      const snSet = new Set<string>()
      
      const baseResults = report.baseResults || []
      
      baseResults.forEach((r: any) => {
        if (r.issueType === 'PANIC') panicCount++
        if (r.issueType === 'FSCK') fsckCount++
        if (r.issueType === 'CONSISTENCY') consistencyCount++
        poweroffCount += r.poweroffTimes || 0
        if (r.sn) snSet.add(r.sn)
        totalTestTime += r.testTime || 0
      })

      // 判断 stabilityStatistics 是否有有效数据（非全0）
      const hasValidStatistics = stabilityStatistics && 
        (stabilityStatistics.panicCount > 0 || 
         stabilityStatistics.fsckCount > 0 || 
         stabilityStatistics.consistencyCount > 0 || 
         stabilityStatistics.totalFailures > 0)

      if (hasValidStatistics) {
        panicCount = stabilityStatistics.panicCount
        fsckCount = stabilityStatistics.fsckCount
        consistencyCount = stabilityStatistics.consistencyCount
        poweroffCount = stabilityStatistics.powerOffCount
      }

      return {
        itemName,
        level2: service.level2 || '未分类',
        sn: Array.from(snSet).join(', ') || '--',
        testcase: service.name || itemName,
        testTime: totalTestTime,
        panic: panicCount,
        fsck: fsckCount,
        consistency: consistencyCount,
        poweroff: poweroffCount,
        fsckMaxTime: hasValidStatistics ? stabilityStatistics.fsckMaxTime : 0,
      }
    })

    // 按照level2分组
    const groupedData = stabilityData.reduce((acc, item) => {
      const level2 = item.level2
      if (!acc[level2]) {
        acc[level2] = []
      }
      acc[level2].push(item)
      return acc
    }, {} as Record<string, typeof stabilityData>)

    // 渲染每个分组的表格
    return (
      <div>
        {Object.entries(groupedData).map(([level2, items]) => (
          <div key={level2} style={{ marginBottom: 24 }}>
            <h4 style={{ marginBottom: 12, color: '#1890ff' }}>{level2}</h4>
            <Table
              size="small"
              dataSource={items}
              rowKey="itemName"
              pagination={false}
              columns={[
                {
                  title: '设备SN',
                  dataIndex: 'sn',
                  key: 'sn',
                  width: 200,
                  ellipsis: true,
                },
                { 
                  title: '测试用例', 
                  dataIndex: 'testcase', 
                  key: 'testcase', 
                  width: 150,
                },
                { 
                  title: '当前测试时长', 
                  dataIndex: 'testTime', 
                  key: 'testTime', 
                  width: 120,
                  render: (time: number) => time ? `${Math.floor(time / 60)}分${time % 60}秒` : '--',
                },
                { 
                  title: 'PANIC', 
                  dataIndex: 'panic', 
                  key: 'panic', 
                  width: 80,
                  render: (count: number) => count > 0 ? <Tag color="error">{count}</Tag> : <Tag color="success">0</Tag>,
                },
                { 
                  title: 'FSCK', 
                  dataIndex: 'fsck', 
                  key: 'fsck', 
                  width: 80,
                  render: (count: number) => count > 0 ? <Tag color="error">{count}</Tag> : <Tag color="success">0</Tag>,
                },
                { 
                  title: 'CONSISTENCY', 
                  dataIndex: 'consistency', 
                  key: 'consistency', 
                  width: 100,
                  render: (count: number) => count > 0 ? <Tag color="error">{count}</Tag> : <Tag color="success">0</Tag>,
                },
                { 
                  title: '掉电次数', 
                  dataIndex: 'poweroff', 
                  key: 'poweroff', 
                  width: 100,
                  render: (count: number) => count > 0 ? <Tag color="warning">{count}</Tag> : <Tag color="success">0</Tag>,
                },
                { 
                  title: 'FSCK最长耗时', 
                  dataIndex: 'fsckMaxTime', 
                  key: 'fsckMaxTime', 
                  width: 120,
                  render: (time: number) => time ? `${time}s` : '--',
                },
              ]}
              scroll={{ x: 1000 }}
            />
          </div>
        ))}
      </div>
    )
  }

  const renderTestServicesByItem = (filterLevel1?: string) => {
    if (!report) return null
    const servicesByItem = report.testServicesByItem ?? {}
    
    // 根据一级分类筛选测试项
    let filteredItems = Object.entries(servicesByItem)
    if (filterLevel1) {
      filteredItems = filteredItems.filter(([_, service]) => {
        const serviceData = service as TestServiceItem
        return serviceData.level1 === filterLevel1
      })
    }
    
    const itemNames = filteredItems.map(([name, _]) => name)

    if (itemNames.length === 0) return null

    const handleExpandAll = () => {
      setCollapseActiveKeys(itemNames)
    }

    const handleCollapseAll = () => {
      setCollapseActiveKeys([])
    }

    // 判断是否全部展开
    const isAllExpanded = collapseActiveKeys.length === itemNames.length && itemNames.length > 0
    const handleToggleAll = () => {
      if (isAllExpanded) {
        handleCollapseAll()
      } else {
        handleExpandAll()
      }
    }

    const handleNumberClick = (itemName: string, status: 'all' | 'PASS' | 'FAIL') => {
      setSelectedItemName(itemName)
      setSelectedStatus(status)
      setTestCaseModalVisible(true)
    }

    const collapseItems = itemNames.map((itemName) => {
      const service = servicesByItem[itemName] as TestServiceItem
      const total = (service.passed || 0) + (service.failed || 0)
      const passRate = total > 0 ? Math.round((service.passed / total) * 10000) / 100 : 0

      const headerTitle = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
          <span style={{ fontWeight: 500, fontSize: 14, minWidth: 120 }}>{itemName}</span>
          <span style={{ color: '#8c8c8c', fontSize: 12 }}>
            通过{' '}
            <span 
              style={{ color: '#52c41a', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
              onClick={(e) => { e.stopPropagation(); handleNumberClick(itemName, 'PASS') }}
            >
              {service.passed || 0}
            </span>
            {' / '}
            失败{' '}
            <span 
              style={{ color: '#ff4d4f', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
              onClick={(e) => { e.stopPropagation(); handleNumberClick(itemName, 'FAIL') }}
            >
              {service.failed || 0}
            </span>
            {' / '}
            总计{' '}
            <span 
              style={{ fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
              onClick={(e) => { e.stopPropagation(); handleNumberClick(itemName, 'all') }}
            >
              {total}
            </span>
          </span>
          {total > 0 && (
            <span style={{ marginLeft: 'auto', fontSize: 12 }}>
              通过率:{' '}
              <span style={{ color: passRate >= 90 ? '#52c41a' : passRate >= 70 ? '#faad14' : '#ff4d4f', fontWeight: 500 }}>
                {passRate}%
              </span>
            </span>
          )}
        </div>
      )

      const detailContent = (
        <div style={{ padding: '8px 0' }}>
          {/* 失败用例表格 */}
          {(() => {
            // 从testServicesByItem获取失败数
            const service = servicesByItem[itemName] as TestServiceItem
            const failedCount = service?.failed || 0

            // 筛选失败用例 - 使用与getFilteredTestCases相同的逻辑
            let failedCases = report.testCases.filter(c => {
              if (c.status !== 'FAIL') return false

              // 优先使用testsuite字段匹配
              if (c.testsuite && c.testsuite === itemName) {
                return true
              }

              // 如果testsuite为空或不匹配，尝试用测试用例名称匹配
              if (!c.testsuite || c.testsuite === '') {
                const itemNameLower = itemName.toLowerCase()
                const testcaseLower = c.name.toLowerCase()

                if (testcaseLower.includes(itemNameLower) || itemNameLower.includes(testcaseLower)) {
                  return true
                }

                // 性能测试项名称映射
                const perfItemMapping: Record<string, string[]> = {
                  'micro_perf_hmbenchmark': ['hmbenchmark', 'hm-benchmark'],
                  'micro_perf_fio': ['fio'],
                  'micro_perf_lmbench': ['lmbench'],
                  'micro_perf_netperf': ['netperf'],
                  'micro_perf_iozone': ['iozone'],
                  'micro_perf_iperf': ['iperf'],
                  'micro_perf_libmicro': ['libmicro'],
                  'micro_perf_sysbench': ['sysbench'],
                  'micro_perf_rt_tests': ['rt-tests', 'rt-tests'],
                  'micro_perf_mimalloc_bench_master': ['mimalloc-bench-master', 'mimalloc'],
                  'micro_perf_libc_bench': ['libc-bench', 'libc-bench'],
                  'system_perf_storage_aging': ['存储老化', 'storage-aging'],
                  'system_perf_long_load': ['长时重载', 'long-load'],
                  'system_perf_dynamic': ['动态性能', 'dynamic-perf'],
                  'system_perf_static': ['静态性能', 'static-perf'],
                  'system_perf_memory_bottom': ['内存底噪', 'memory-bottom'],
                  'system_perf_downscale': ['降负载', 'downscale'],
                  'system_perf_dynamic_power': ['动态功耗', 'dynamic-power'],
                }

                const keywords = perfItemMapping[itemNameLower]
                if (keywords && keywords.some(keyword => testcaseLower.includes(keyword))) {
                  return true
                }
              }
              return false
            })
            
            // 如果通过名称匹配找不到失败用例，但有统计数据显示有失败，则显示所有失败用例
            if (failedCases.length === 0 && failedCount > 0) {
              failedCases = report.testCases.filter(c => c.status === 'FAIL')
            }
            
            if (failedCases.length === 0) {
              return (
                <div style={{ textAlign: 'center', padding: '20px 0', color: '#8c8c8c' }}>
                  <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a', marginBottom: 8 }} />
                  <div>无失败用例</div>
                </div>
              )
            }
            
            return (
              <Table
                size="small"
                dataSource={failedCases}
                rowKey="id"
                pagination={false}
                columns={[
                  { title: '用例ID', dataIndex: 'id', key: 'id', width: 100 },
                  {
                    title: '用例名称',
                    dataIndex: 'name',
                    key: 'name',
                    width: 200,
                    ellipsis: true,
                    render: (name: string, record: any) => (
                      <a onClick={() => handleTestCaseClick(record)} style={{ color: '#1890ff' }}>
                        {name}
                      </a>
                    ),
                  },
                  {
                    title: '模块',
                    dataIndex: 'module',
                    key: 'module',
                    width: 100,
                  },
                  {
                    title: '执行时长',
                    dataIndex: 'duration',
                    key: 'duration',
                    width: 100,
                    render: (duration: number) => duration ? `${duration}s` : '--',
                  },
                  { title: '测试套', dataIndex: 'testsuite', key: 'testsuite', width: 150, ellipsis: true, render: (v: string) => v || '--' },
                  {
                    title: '问题类型',
                    dataIndex: 'issueType',
                    key: 'issueType',
                    width: 100,
                    render: (v: string) => v ? <Tag color="error">{v}</Tag> : '--',
                  },
                  {
                    title: '日志',
                    dataIndex: 'log',
                    key: 'log',
                    width: 100,
                    render: (log: string) => {
                      if (log) {
                        return (
                          <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => window.open(log, '_blank')}>
                            查看日志
                          </Button>
                        )
                      }
                      return '--'
                    },
                  },
                  { title: 'DTS', dataIndex: 'dts', key: 'dts', width: 100, render: (v: string) => v || '--' },
                ]}
                scroll={{ x: 900 }}
              />
            )
          })()}
        </div>
      )

      return {
        key: itemName,
        label: headerTitle,
        children: detailContent,
      }
    })

    // 获取选中测试项的测试用例
    const getFilteredTestCases = () => {
      if (!report || !selectedItemName) return []

      // 从testServicesByItem获取通过数和失败数
      const service = servicesByItem[selectedItemName] as TestServiceItem
      const passedCount = service?.passed || 0
      const failedCount = service?.failed || 0

      // 根据测试项名称筛选测试用例
      let filteredCases = report.testCases.filter(c => {
        // 优先使用testsuite字段匹配
        if (c.testsuite && c.testsuite === selectedItemName) {
          return true
        }
        // 如果testsuite为空或不匹配，尝试用测试用例名称匹配
        // 因为性能测试结果没有testsuite字段，需要通过testcase名称来匹配
        if (!c.testsuite || c.testsuite === '') {
          // 检查testcase名称是否包含selectedItemName或与selectedItemName相关
          const itemNameLower = selectedItemName.toLowerCase()
          const testcaseLower = c.name.toLowerCase()

          // 匹配规则：
          // 1. 用例名称包含测试项名称
          // 2. 测试项名称包含用例名称的关键部分
          if (testcaseLower.includes(itemNameLower) || itemNameLower.includes(testcaseLower)) {
            return true
          }

          // 特殊处理：性能测试项名称映射
          const perfItemMapping: Record<string, string[]> = {
            'micro_perf_hmbenchmark': ['hmbenchmark', 'hm-benchmark'],
            'micro_perf_fio': ['fio'],
            'micro_perf_lmbench': ['lmbench'],
            'micro_perf_netperf': ['netperf'],
            'micro_perf_iozone': ['iozone'],
            'micro_perf_iperf': ['iperf'],
            'micro_perf_libmicro': ['libmicro'],
            'micro_perf_sysbench': ['sysbench'],
            'micro_perf_rt_tests': ['rt-tests', 'rt-tests'],
            'micro_perf_mimalloc_bench_master': ['mimalloc-bench-master', 'mimalloc'],
            'micro_perf_libc_bench': ['libc-bench', 'libc-bench'],
            'system_perf_storage_aging': ['存储老化', 'storage-aging'],
            'system_perf_long_load': ['长时重载', 'long-load'],
            'system_perf_dynamic': ['动态性能', 'dynamic-perf'],
            'system_perf_static': ['静态性能', 'static-perf'],
            'system_perf_memory_bottom': ['内存底噪', 'memory-bottom'],
            'system_perf_downscale': ['降负载', 'downscale'],
            'system_perf_dynamic_power': ['动态功耗', 'dynamic-power'],
          }

          const keywords = perfItemMapping[itemNameLower]
          if (keywords && keywords.some(keyword => testcaseLower.includes(keyword))) {
            return true
          }
        }
        return false
      })

      // 根据状态筛选
      if (selectedStatus !== 'all') {
        filteredCases = filteredCases.filter(c => c.status === selectedStatus)
      }

      // 如果通过名称匹配找不到用例，但有统计数据，则返回所有用例（按状态筛选）
      if (filteredCases.length === 0 && (passedCount > 0 || failedCount > 0)) {
        if (selectedStatus === 'all') {
          filteredCases = report.testCases
        } else {
          filteredCases = report.testCases.filter(c => c.status === selectedStatus)
        }
      }

      return filteredCases
    }

    return (
      <>
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <Button size="small" onClick={handleToggleAll}>
            {isAllExpanded ? '全部折叠' : '全部展开'}
          </Button>
        </div>
        <div className="test-cases-by-item">
          <Collapse
            items={collapseItems}
            activeKey={collapseActiveKeys}
            onChange={(keys) => setCollapseActiveKeys(keys as string[])}
            style={{ background: '#fff' }}
          />
        </div>
        
        {/* 测试用例详情弹窗 */}
        <Modal
          title={`${selectedItemName} - ${selectedStatus === 'all' ? '全部' : selectedStatus === 'PASS' ? '通过' : '失败'}用例`}
          open={testCaseModalVisible}
          onCancel={() => setTestCaseModalVisible(false)}
          width={1200}
          footer={null}
        >
          <Table
            size="small"
            dataSource={getFilteredTestCases()}
            rowKey="id"
            onRow={(record) => ({
              onClick: () => handleTestCaseClick(record),
              style: { cursor: 'pointer' },
            })}
            columns={[
              { title: '用例ID', dataIndex: 'id', key: 'id', width: 100 },
              { title: '用例名称', dataIndex: 'name', key: 'name', width: 200 },
              {
                title: '状态',
                dataIndex: 'status',
                key: 'status',
                width: 100,
                render: (status: string) => {
                  const colorMap: Record<string, string> = { PASS: 'success', FAIL: 'error', SKIP: 'default', TIMEOUT: 'warning' }
                  return <Tag color={colorMap[status]}>{status}</Tag>
                },
              },
              { title: '模块', dataIndex: 'module', key: 'module', width: 100 },
              {
                title: '执行时长',
                dataIndex: 'duration',
                key: 'duration',
                width: 100,
                render: (duration: number) => duration ? `${duration}s` : '--',
              },
              { title: '测试套', dataIndex: 'testsuite', key: 'testsuite', width: 150, render: (v: string) => v || '--' },
              {
                title: '问题类型',
                dataIndex: 'issueType',
                key: 'issueType',
                width: 100,
                render: (v: string) => v ? <Tag color="error">{v}</Tag> : '--',
              },
              {
                title: '日志',
                dataIndex: 'log',
                key: 'log',
                width: 100,
                render: (log: string, record: any) => {
                  if (record.status === 'FAIL' && log) {
                    return (
                      <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => window.open(log, '_blank')}>
                        查看日志
                      </Button>
                    )
                  }
                  return '--'
                },
              },
              { title: 'DTS', dataIndex: 'dts', key: 'dts', width: 100, render: (v: string) => v || '--' },
            ]}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
            }}
            scroll={{ x: 1000 }}
          />
        </Modal>

        {/* 历史趋势图Modal */}
        <Modal
          title={`测试用例历史趋势 - ${selectedTestCase?.name || ''}`}
          open={historyModalVisible}
          onCancel={() => {
            setHistoryModalVisible(false)
            setSelectedTestCase(null)
            setHistoryData([])
          }}
          width={1200}
          footer={null}
        >
          {historyLoading ? (
            <Spin />
          ) : (
            <>
              <div style={{ marginBottom: 16 }}>
                <Descriptions size="small" column={3}>
                  <Descriptions.Item label="用例ID">{selectedTestCase?.id}</Descriptions.Item>
                  <Descriptions.Item label="用例名称">{selectedTestCase?.name}</Descriptions.Item>
                  <Descriptions.Item label="当前状态">
                    <Tag color={selectedTestCase?.status === 'PASS' ? 'success' : 'error'}>
                      {selectedTestCase?.status}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>
              </div>

              <div style={{ marginBottom: 16 }}>
                <h4>多版本测试结果趋势</h4>
                <ReactECharts
                  option={{
                    tooltip: {
                      trigger: 'axis',
                      formatter: (params: any) => {
                        const dataIndex = params[0].dataIndex
                        const data = historyData[dataIndex]
                        const hasValue = data.value !== null && data.value !== undefined
                        return `
                          任务: ${data.taskName}<br/>
                          版本: ${data.ohosVersion}<br/>
                          结果: ${data.result}<br/>
                          ${hasValue ? `数值: ${data.value} ${data.unit || ''}<br/>` : ''}
                          执行时长: ${data.testTime || 0}s<br/>
                          时间: ${formatDate(data.createdAt)}
                        `
                      },
                    },
                    legend: {
                      data: historyData.some(d => d.value !== null && d.value !== undefined) 
                        ? ['执行时长', '性能数值'] 
                        : ['执行时长', '测试结果'],
                      top: 10,
                    },
                    grid: {
                      left: '3%',
                      right: '4%',
                      bottom: '15%',
                      containLabel: true,
                    },
                    xAxis: {
                      type: 'category',
                      data: historyData.map((d, i) => `${d.ohosVersion || '未知版本'}\n${i + 1}`),
                      axisLabel: {
                        rotate: 45,
                        interval: 0,
                        fontSize: 10,
                      },
                    },
                    yAxis: [
                      {
                        type: 'value',
                        name: '执行时长(s)',
                        position: 'left',
                      },
                      historyData.some(d => d.value !== null && d.value !== undefined)
                        ? {
                            type: 'value',
                            name: historyData[0]?.unit ? `性能数值(${historyData[0].unit})` : '性能数值',
                            position: 'right',
                          }
                        : {
                            type: 'value',
                            name: '测试结果(1=PASS/0=FAIL)',
                            position: 'right',
                            min: 0,
                            max: 1,
                            interval: 1,
                            axisLabel: {
                              formatter: (value: number) => {
                                if (value === 1) return '1 (PASS)'
                                if (value === 0) return '0 (FAIL)'
                                return ''
                              },
                            },
                          },
                    ],
                    series: [
                      {
                        name: '执行时长',
                        type: 'line',
                        data: historyData.map((d) => d.testTime || 0),
                        smooth: true,
                        itemStyle: {
                          color: '#1890ff',
                        },
                        lineStyle: {
                          width: 2,
                        },
                      },
                      historyData.some(d => d.value !== null && d.value !== undefined)
                        ? {
                            name: '性能数值',
                            type: 'line',
                            yAxisIndex: 1,
                            data: historyData.map((d) => d.value || 0),
                            smooth: true,
                            itemStyle: {
                              color: '#722ed1',
                            },
                            lineStyle: {
                              width: 2,
                            },
                          }
                        : {
                            name: '测试结果',
                            type: 'scatter',
                            yAxisIndex: 1,
                            data: historyData.map((d) => (d.result === 'PASS' ? 1 : 0)),
                            symbolSize: 12,
                            itemStyle: {
                              color: (params: any) => (params.value === 1 ? '#52c41a' : '#ff4d4f'),
                            },
                          },
                    ],
                  }}
                  style={{ height: 400 }}
                />
              </div>

              <div>
                <h4>历史执行记录</h4>
                <Table
                  size="small"
                  dataSource={historyData}
                  rowKey="taskId"
                  columns={[
                    { title: '任务ID', dataIndex: 'taskId', key: 'taskId', width: 200 },
                    { title: '任务名称', dataIndex: 'taskName', key: 'taskName', width: 150 },
                    { title: '版本', dataIndex: 'ohosVersion', key: 'ohosVersion', width: 120 },
                    {
                      title: '基线值',
                      dataIndex: 'baselineValue',
                      key: 'baselineValue',
                      width: 120,
                      render: (baselineValue: number, record: any) => {
                        if (baselineValue !== null && baselineValue !== undefined) {
                          return `${baselineValue} ${record.unit || ''}`;
                        }
                        return '--';
                      },
                    },
                    {
                      title: '实测值',
                      dataIndex: 'value',
                      key: 'value',
                      width: 120,
                      render: (value: number, record: any) => {
                        if (value !== null && value !== undefined) {
                          return `${value} ${record.unit || ''}`;
                        }
                        return '--';
                      },
                    },
                    {
                      title: '执行结果',
                      dataIndex: 'result',
                      key: 'result',
                      width: 100,
                      render: (result: string) => (
                        <Tag color={result === 'PASS' ? 'success' : 'error'}>{result}</Tag>
                      ),
                    },
                    {
                      title: '执行时长',
                      dataIndex: 'duration',
                      key: 'duration',
                      width: 100,
                      render: (duration: number) => `${duration}s`,
                    },
                    {
                      title: '执行时间',
                      dataIndex: 'timestamp',
                      key: 'timestamp',
                      width: 200,
                      render: (timestamp: string) => new Date(timestamp).toLocaleString(),
                    },
                  ]}
                  pagination={{
                    pageSize: 5,
                    showTotal: (total) => `共 ${total} 条`,
                  }}
                />
              </div>
            </>
          )}
        </Modal>
      </>
    )
  }

  const renderIssues = () => {
    if (!report) return null
    if (report.issues.length === 0) {
      return <Empty description="暂无问题数据" />
    }

    const columns = [
      { title: '问题特征', dataIndex: 'id', key: 'id', width: 100 },
      { title: '设备SN', dataIndex: 'deviceSN', key: 'deviceSN', width: 150, render: (sn: string) => sn || '--' },
      {
        title: '问题类型',
        dataIndex: 'issueType',
        key: 'issueType',
        width: 150,
        render: (type: string, record: any) => {
          // 稳定性测试的问题类型（PANIC/FSCK/CONSISTENCY）是自动识别的，不需要手动设置
          const isStabilityTest = report?.category === 'STABILITY';
          const isStabilityIssue = type === 'PANIC' || type === 'FSCK' || type === 'CONSISTENCY';

          // 如果是稳定性测试且是稳定性问题，直接显示标签，不允许修改
          if (isStabilityTest && isStabilityIssue) {
            const color = type === 'PANIC' ? 'error' : type === 'FSCK' ? 'error' : 'error';
            return <Tag color={color}>{type}</Tag>;
          }

          // 其他情况显示下拉选择框
          return (
            <Select
              value={type}
              style={{ width: '100%' }}
              size="small"
              onChange={async (value) => {
                try {
                  await testReportService.updateIssueType(taskId || '', record.id, value);
                  message.success('问题类型更新成功');
                  fetchTestReport(); // 刷新报告数据
                } catch (error: any) {
                  console.error('[TestReport] 更新问题类型失败:', error);
                  message.error(error.response?.data?.message || '问题类型更新失败');
                }
              }}
            >
              {isStabilityTest ? (
                // 稳定性测试：只显示 VERSION、TESTCASE、ENVIRONMENT 选项
                <>
                  <Select.OptGroup label="待确认">
                    <Select.Option value="VERSION"><Tag color="warning">VERSION</Tag></Select.Option>
                  </Select.OptGroup>
                  <Select.OptGroup label="已确认（非稳定性问题）">
                    <Select.Option value="TESTCASE"><Tag color="success">TESTCASE</Tag></Select.Option>
                    <Select.Option value="ENVIRONMENT"><Tag color="success">ENVIRONMENT</Tag></Select.Option>
                  </Select.OptGroup>
                </>
              ) : (
                // 其他测试类型：只显示 VERSION、TESTCASE、ENVIRONMENT 选项
                <>
                  <Select.OptGroup label="待确认">
                    <Select.Option value="VERSION"><Tag color="warning">VERSION</Tag></Select.Option>
                  </Select.OptGroup>
                  <Select.OptGroup label="已确认（非稳定性问题）">
                    <Select.Option value="TESTCASE"><Tag color="success">TESTCASE</Tag></Select.Option>
                    <Select.Option value="ENVIRONMENT"><Tag color="success">ENVIRONMENT</Tag></Select.Option>
                  </Select.OptGroup>
                </>
              )}
            </Select>
          );
        },
      },
      { title: '问题描述', dataIndex: 'description', key: 'description', width: 200, ellipsis: true },
      {
        title: '日志链接',
        dataIndex: 'logLink',
        key: 'logLink',
        width: 120,
        render: (link: string) =>
          link ? (
            <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => window.open(link, '_blank')}>
              查看日志
            </Button>
          ) : (
            '--'
          ),
      },
      { title: '模块', dataIndex: 'module', key: 'module', width: 100 },
      { title: 'DTS', dataIndex: 'dts', key: 'dts', width: 100, render: (v: string) => v || '--' },
      {
        title: '问题确认',
        dataIndex: 'confirmed',
        key: 'confirmed',
        width: 100,
        render: (confirmed: boolean, record: any) => {
          // 问题确认状态根据issueType自动判断，不支持手动选择
          // TESTCASE或ENVIRONMENT为已确认，其他为待确认
          return <Tag color={confirmed ? 'success' : 'warning'}>{confirmed ? '已确认' : '待确认'}</Tag>;
        },
      },
      { title: '责任领域', dataIndex: 'responsibleDomain', key: 'responsibleDomain', width: 100, render: (v: string) => v || '--' },
      { title: '责任人', dataIndex: 'owner', key: 'owner', width: 100, render: (v: string) => v || '--' },
      {
        title: '备注',
        dataIndex: 'remark',
        key: 'remark',
        width: 200,
        render: (remark: string, record: any) => {
          return (
            <div
              style={{ cursor: 'pointer', minHeight: '20px' }}
              onClick={() => {
                setSelectedIssue(record);
                setEditRemark(remark || '');
                setRemarkModalVisible(true);
              }}
              title="点击编辑"
            >
              {remark || '--'}
            </div>
          );
        },
      },
    ]

    return (
      <div className="issues">
        <Table
          columns={columns}
          dataSource={report.issues}
          rowKey="id"
          pagination={{
            total: report.issues.length,
            pageSize: issuesPageSize,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (_page, pageSize) => {
              setIssuesPageSize(pageSize)
            },
          }}
          scroll={{ x: 1200 }}
        />
      </div>
    )
  }

  const renderTestItems = () => {
    if (!report) return null
    if (report.testItems.length === 0) return null

    return (
      <div style={{ marginTop: 16 }}>
        <div className="section-title-with-line">
          <div className="title-left-line"></div>
          <h3>测试项列表</h3>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {report.testItems.map((item, index) => (
            <Tag key={index} color="blue" style={{ fontSize: 13, padding: '4px 12px' }}>
              {item}
            </Tag>
          ))}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="test-report-loading">
        <Spin size="large" description="加载测试报告..." />
      </div>
    )
  }

  if (!report) {
    return (
      <div className="test-report-empty">
        <Empty description="暂无测试报告数据" />
      </div>
    )
  }

  const config = getCategoryConfig()

  return (
    <div className="test-report">
      <div className="report-header">
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
            返回
          </Button>
          <Button type="primary" icon={<ReloadOutlined />} onClick={fetchTestReport}>
            刷新
          </Button>
          <Button icon={<DownloadOutlined />} onClick={() => message.info('下载功能开发中...')}>
            下载报告
          </Button>
          <Button type="primary" icon={<FileTextOutlined />} onClick={() => navigate(`/personal-task-detail/${report.taskId}`)}>
            查看日志
          </Button>
        </Space>
      </div>

      <Card title={`${report.taskId}测试报告`} className="report-title">
        {/* 任务信息容器 - 放在卡片标题下方 */}
        <div className="task-info-container" style={{ marginBottom: '24px' }}>
          <div className="info-block-item">
            <div className="info-block-icon">
              <AppstoreOutlined />
            </div>
            <div className="info-block-content">
              <div className="info-block-label">任务来源：{report.taskSource === 'PERSONAL' ? '个人' : report.taskSource || '--'}</div>
              <div className="info-block-sub">测试类型：{report.testTypeName}</div>
              <div className="info-block-sub">报告格式：{report.reportFormat}</div>
              <div className="info-block-sub">创建人：{report.creatorName || '--'}</div>
            </div>
          </div>
          <div className="info-block-divider"></div>
          <div className="info-block-item">
            <div className="info-block-icon">
              <MobileOutlined />
            </div>
            <div className="info-block-content">
              <div className="info-block-label">设备SN：{report.deviceSN || '--'}</div>
              <div className="info-block-sub">设备名称：{report.deviceName || '--'}</div>
              <div className="info-block-sub">设备版本：{report.deviceVersion || '--'}</div>
            </div>
          </div>
          <div className="info-block-divider"></div>
          <div className="info-block-item">
            <div className="info-block-icon">
              <FolderOutlined />
            </div>
            <div className="info-block-content">
              <div className="info-block-label">任务名称：{report.taskName}</div>
              <div className="info-block-sub">测试项数量：{report.testItems.length || '--'}</div>
              <div className="info-block-sub">用例总数：{report.testCases.length || '--'}</div>
            </div>
          </div>
          <div className="info-block-divider"></div>
          <div className="info-block-item">
            <div className="info-block-icon">
              <CalendarOutlined />
            </div>
            <div className="info-block-content">
              <div className="info-block-label">开始时间：{formatDate(report.createdAt)}</div>
              <div className="info-block-sub">结束时间：{report.completedAt ? formatDate(report.completedAt) : '--'}</div>
              <div className="info-block-sub">测试时长：{formatDuration(report.currentDuration || calculateDuration(report.createdAt, report.completedAt))}</div>
            </div>
          </div>
        </div>

        <Tabs activeKey={activeTab} onChange={setActiveTab} className="custom-tabs">
            <TabPane tab="整体概览" key="overview">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                <div>
                  <h3>测试质量</h3>
                  {renderQualityOverview()}
                </div>

                <Divider />

                <div>
                  <div className="section-title-with-line">
                    <div className="title-left-line"></div>
                    <h3>质量评分</h3>
                  </div>
                  {renderQualityScore()}
                </div>

                {report.issues.length > 0 && (
                  <>
                    <Divider />
                    <div style={{ textAlign: 'left' }}>
                      <div className="section-title-with-line">
                        <div className="title-left-line"></div>
                        <h3>问题详情</h3>
                      </div>
                      {renderIssues()}
                    </div>
                  </>
                )}
              </div>
            </TabPane>

            {/* 功能测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('functional') ? 'tab-inactive' : ''}>功能测试</span>} 
              key="functional"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('functional') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderFunctionalDataOverview()}
                    </div>
                    {Object.keys(report.testServicesByItem ?? {}).length > 0 && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderTestServicesByItem('功能测试')}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与功能测试" />
                )}
              </div>
            </TabPane>

            {/* 性能测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('performance') ? 'tab-inactive' : ''}>性能测试</span>} 
              key="performance"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('performance') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderPerformanceDataOverview()}
                    </div>
                    {renderTestServicesByItem('性能测试') && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderTestServicesByItem('性能测试')}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与性能测试" />
                )}
              </div>
            </TabPane>

            {/* 稳定性测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('stability') ? 'tab-inactive' : ''}>稳定性测试</span>} 
              key="stability"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('stability') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderStabilityDataOverview()}
                    </div>
                    {renderStabilityTestServicesByItem() && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderStabilityTestServicesByItem()}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与稳定性测试" />
                )}
              </div>
            </TabPane>

            {/* 兼容性测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('compatibility') ? 'tab-inactive' : ''}>兼容性测试</span>} 
              key="compatibility"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('compatibility') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderCompatibilityDataOverview()}
                    </div>
                    {renderTestServicesByItem('兼容性测试') && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderTestServicesByItem('兼容性测试')}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与兼容性测试" />
                )}
              </div>
            </TabPane>

            {/* 安全性测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('security') ? 'tab-inactive' : ''}>安全性测试</span>} 
              key="security"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('security') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderSecurityDataOverview()}
                    </div>
                    {renderTestServicesByItem('安全测试') && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderTestServicesByItem('安全测试')}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与安全性测试" />
                )}
              </div>
            </TabPane>

            {/* 可靠性测试 */}
            <TabPane 
              tab={<span className={!report.activeDimensions?.includes('reliability') ? 'tab-inactive' : ''}>可靠性测试</span>} 
              key="reliability"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {report.activeDimensions?.includes('reliability') ? (
                  <>
                    <div>
                      <h3>数据概览</h3>
                      {renderReliabilityDataOverview()}
                    </div>
                    {renderTestServicesByItem('可靠性测试') && (
                      <>
                        <Divider />
                        <div>
                          <h3>测试项详情</h3>
                          {renderTestServicesByItem('可靠性测试')}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Empty description="未参与可靠性测试" />
                )}
              </div>
            </TabPane>
          </Tabs>
      </Card>

      {/* 备注编辑Modal */}
      <Modal
        title="编辑备注"
        open={remarkModalVisible}
        onCancel={() => {
          setRemarkModalVisible(false);
          setSelectedIssue(null);
          setEditRemark('');
        }}
        onOk={async () => {
          if (!selectedIssue) return;
          try {
            await testReportService.updateIssueType(taskId || '', selectedIssue.id, selectedIssue.issueType, editRemark);
            message.success('备注更新成功');
            setRemarkModalVisible(false);
            setSelectedIssue(null);
            setEditRemark('');
            fetchTestReport();
          } catch (error: any) {
            console.error('[TestReport] 更新备注失败:', error);
            message.error(error.response?.data?.message || '备注更新失败');
          }
        }}
        okText="保存"
        cancelText="取消"
      >
        <Input.TextArea
          value={editRemark}
          onChange={(e) => setEditRemark(e.target.value)}
          rows={4}
          placeholder="请输入备注内容"
        />
      </Modal>
    </div>
  )
}

export default TestReport
