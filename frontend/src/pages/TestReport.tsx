import React, { useState, useEffect } from 'react'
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
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import './TestReport.css'

const { TabPane } = Tabs

interface TestQuality {
  functionalPassRate: number | null
  performancePassRate: number | null
  stabilityIssues: number
  compatibilityPassRate: number | null
  securityPassRate: number | null
  reliabilityPassRate: number | null
}

interface QualityScore {
  overall: number
  dimensions: {
    functional: number
    performance: number
    stability: number
    compatibility: number
    security: number
    reliability: number
  }
}

interface TestDataOverview {
  executionDuration: number
  totalFailures: number
  functionalFailures: number
  panicCount: number
  fsckFailures: number
  consistencyCount: number
  powerOffCount: number
}

interface TestCase {
  id: string
  name: string
  status: 'PASS' | 'FAIL' | 'SKIP' | 'TIMEOUT'
  duration: number
  module: string
  timestamp: string
}

interface Issue {
  id: string
  deviceSN: string
  issueType: string
  description: string
  logLink: string
  module: string
  dts: string
  confirmed: boolean
  responsibleDomain: string
  owner: string
  remark: string
}

interface TestReport {
  taskId: string
  taskName: string
  testType: string
  createdAt: string
  creatorName?: string
  taskSource?: string
  deviceSN?: string
  deviceName?: string
  deviceVersion?: string
  completedAt?: string
  currentDuration?: number
  testQuality: TestQuality
  qualityScore: QualityScore
  testDataOverview: TestDataOverview
  testCases: TestCase[]
  issues: Issue[]
}

const TestReport: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<TestReport | null>(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [testCasesPageSize, setTestCasesPageSize] = useState(10)
  const [issuesPageSize, setIssuesPageSize] = useState(10)

  const formatDuration = (duration?: number) => {
    if (!duration) return '--'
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

  useEffect(() => {
    fetchTestReport()
  }, [taskId])

  const fetchTestReport = async () => {
    try {
      setLoading(true)
      // TODO: 替换为实际的 API 调用
      // const response = await testReportService.getReport(taskId)
      // setReport(response)

      // 模拟数据
      setTimeout(() => {
        setReport({
          taskId: taskId || '',
          taskName: '内核版本 5.10.0 测试报告',
          testType: 'CIDA',
          createdAt: '2024-01-15 10:30:00',
          testQuality: {
            functionalPassRate: 95.5,
            performancePassRate: 88.2,
            stabilityIssues: 3,
            compatibilityPassRate: 92.0,
            securityPassRate: null,
            reliabilityPassRate: 90.5,
          },
          qualityScore: {
            overall: 91,
            dimensions: {
              functional: 95,
              performance: 88,
              stability: 85,
              compatibility: 92,
              security: 0,
              reliability: 91,
            },
          },
          testDataOverview: {
            executionDuration: 12.5,
            totalFailures: 15,
            functionalFailures: 8,
            panicCount: 2,
            fsckFailures: 1,
            consistencyCount: 3,
            powerOffCount: 1,
          },
          testCases: Array.from({ length: 50 }, (_, i) => ({
            id: `TC-${String(i + 1).padStart(3, '0')}`,
            name: `测试用例 ${i + 1}`,
            status: Math.random() > 0.1 ? 'PASS' : Math.random() > 0.5 ? 'FAIL' : 'SKIP',
            duration: Math.random() * 10,
            module: ['内核', '驱动', '文件系统', '网络'][Math.floor(Math.random() * 4)],
            timestamp: '2024-01-15 10:30:00',
          })),
          issues: [
            {
              id: 'ISSUE-001',
              deviceSN: '0123456789ABCDEF',
              issueType: 'PANIC',
              description: '内核崩溃，堆栈信息...',
              logLink: 'http://example.com/log1',
              module: '内核',
              dts: 'DTS-001',
              confirmed: true,
              responsibleDomain: '内核组',
              owner: '张三',
              remark: '已定位到代码行',
            },
            {
              id: 'ISSUE-002',
              deviceSN: '0123456789ABCDEF',
              issueType: 'FSCK',
              description: '文件系统检查失败',
              logLink: 'http://example.com/log2',
              module: '文件系统',
              dts: 'DTS-002',
              confirmed: false,
              responsibleDomain: '存储组',
              owner: '李四',
              remark: '待排查',
            },
          ],
        })
        setLoading(false)
      }, 1000)
    } catch (error) {
      console.error('获取测试报告失败:', error)
      message.error('获取测试报告失败')
      setLoading(false)
    }
  }

  const renderQualityOverview = () => {
    if (!report) return null

    const items = [
      {
        title: '功能通过率',
        value: report.testQuality.functionalPassRate ?? '未参与',
        suffix: report.testQuality.functionalPassRate ? '%' : '',
        color: report.testQuality.functionalPassRate && report.testQuality.functionalPassRate >= 90 ? '#52c41a' : '#faad14',
        icon: <CheckCircleOutlined />,
      },
      {
        title: '性能通过率',
        value: report.testQuality.performancePassRate ?? '未参与',
        suffix: report.testQuality.performancePassRate ? '%' : '',
        color: report.testQuality.performancePassRate && report.testQuality.performancePassRate >= 90 ? '#52c41a' : '#faad14',
        icon: <ThunderboltOutlined />,
      },
      {
        title: '稳定性问题',
        value: report.testQuality.stabilityIssues,
        suffix: '个',
        color: report.testQuality.stabilityIssues > 0 ? '#ff4d4f' : '#52c41a',
        icon: <ExclamationCircleOutlined />,
      },
      {
        title: '兼容性通过率',
        value: report.testQuality.compatibilityPassRate ?? '未参与',
        suffix: report.testQuality.compatibilityPassRate ? '%' : '',
        color: report.testQuality.compatibilityPassRate && report.testQuality.compatibilityPassRate >= 90 ? '#52c41a' : '#faad14',
        icon: <GlobalOutlined />,
      },
      {
        title: '安全性通过率',
        value: report.testQuality.securityPassRate ?? '未参与',
        suffix: report.testQuality.securityPassRate ? '%' : '',
        color: report.testQuality.securityPassRate && report.testQuality.securityPassRate >= 90 ? '#52c41a' : '#faad14',
        icon: <SafetyOutlined />,
      },
      {
        title: '可靠性通过率',
        value: report.testQuality.reliabilityPassRate ?? '未参与',
        suffix: report.testQuality.reliabilityPassRate ? '%' : '',
        color: report.testQuality.reliabilityPassRate && report.testQuality.reliabilityPassRate >= 90 ? '#52c41a' : '#faad14',
        icon: <CheckCircleOutlined />,
      },
    ]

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

    const chartOption = {
      radar: {
        indicator: [
          { name: '功能性', max: 100 },
          { name: '性能', max: 100 },
          { name: '稳定性', max: 100 },
          { name: '兼容性', max: 100 },
          { name: '安全性', max: 100 },
          { name: '可靠性', max: 100 },
        ],
        center: ['50%', '50%'],
        radius: '70%',
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: Object.values(report.qualityScore.dimensions),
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

    // 根据分数设置颜色
    const getScoreColor = (score: number) => {
      if (score === 0) return '#8c8c8c' // 灰色
      if (score >= 1 && score <= 59) return '#ff4d4f' // 红色
      if (score >= 60 && score <= 79) return '#95de64' // 浅绿色
      return '#52c41a' // 深绿色
    }

    const scoreColor = getScoreColor(report.qualityScore.overall)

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
            dataSource={[
              {
                key: '1',
                type: '测试质量',
                indicator: '功能通过率',
                score: '四颗星',
                rule: '查看',
                ruleContent: '功能测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
              },
              {
                key: '2',
                type: '测试质量',
                indicator: '性能通过率',
                score: '三颗星',
                rule: '查看',
                ruleContent: '性能测试通过率达到90%以上得五颗星，85%-90%得四颗星，75%-85%得三颗星，65%-75%得两颗星，55%-65%得一颗星，低于55%不得星',
              },
              {
                key: '3',
                type: '测试质量',
                indicator: '稳定性问题',
                score: '三颗星',
                rule: '查看',
                ruleContent: '稳定性问题数量为0得五颗星，1个得四颗星，2-3个得三颗星，4-6个得两颗星，7-10个得一颗星，超过10个不得星',
              },
              {
                key: '4',
                type: '测试质量',
                indicator: '兼容性通过率',
                score: '四颗星',
                rule: '查看',
                ruleContent: '兼容性测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
              },
              {
                key: '5',
                type: '测试质量',
                indicator: '安全性通过率',
                score: '未参与',
                rule: '查看',
                ruleContent: '安全性测试未参与评分，不纳入整体评分计算',
              },
              {
                key: '6',
                type: '测试质量',
                indicator: '可靠性通过率',
                score: '四颗星',
                rule: '查看',
                ruleContent: '可靠性测试通过率达到95%以上得五颗星，90%-95%得四颗星，80%-90%得三颗星，70%-80%得两颗星，60%-70%得一颗星，低于60%不得星',
              },
            ]}
            columns={[
              {
                title: '类型',
                dataIndex: 'type',
                key: 'type',
                width: 80,
                render: (text: string, record: any, index: number) => {
                  if (index === 0) {
                    return {
                      children: text,
                      props: {
                        rowSpan: 6,
                      },
                    }
                  }
                  return {
                    children: text,
                    props: {
                      rowSpan: 0,
                    },
                  }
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
                render: (text: string) => {
                  if (text === '未参与') {
                    return <span style={{ color: '#8c8c8c' }}>{text}</span>
                  }
                  const starCount = text === '五颗星' ? 5 : text === '四颗星' ? 4 : text === '三颗星' ? 3 : text === '两颗星' ? 2 : 1
                  return (
                    <span>
                      {[...Array(starCount)].map((_, i) => (
                        <span key={i} style={{ color: '#52c41a', fontSize: '14px' }}>★</span>
                      ))}
                      {[...Array(5 - starCount)].map((_, i) => (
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

  const renderTestDataOverview = () => {
    if (!report) return null

    return (
      <div className="test-data-overview">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="执行总时长"
                value={report.testDataOverview.executionDuration}
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="故障总数"
                value={report.testDataOverview.totalFailures}
                suffix="个"
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<BugOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="功能失败"
                value={report.testDataOverview.functionalFailures}
                suffix="个"
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="PANIC数"
                value={report.testDataOverview.panicCount}
                suffix="个"
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="FSCK失败数"
                value={report.testDataOverview.fsckFailures}
                suffix="个"
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="CONSISTENCY数"
                value={report.testDataOverview.consistencyCount}
                suffix="个"
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} md={6} lg={4}>
            <Card size="small">
              <Statistic
                title="掉电次数"
                value={report.testDataOverview.powerOffCount}
                suffix="次"
                valueStyle={{ color: '#faad14' }}
                prefix={<ThunderboltOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>
    )
  }

  const renderTestCases = () => {
    if (!report) return null

    const columns = [
      {
        title: '用例ID',
        dataIndex: 'id',
        key: 'id',
        width: 100,
      },
      {
        title: '用例名称',
        dataIndex: 'name',
        key: 'name',
        width: 200,
      },
      {
        title: '状态',
        dataIndex: 'status',
        key: 'status',
        width: 100,
        render: (status: string) => {
          const colorMap = {
            PASS: 'success',
            FAIL: 'error',
            SKIP: 'default',
            TIMEOUT: 'warning',
          }
          return <Tag color={colorMap[status as keyof typeof colorMap]}>{status}</Tag>
        },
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
        render: (duration: number) => `${duration.toFixed(2)}s`,
      },
      {
        title: '执行时间',
        dataIndex: 'timestamp',
        key: 'timestamp',
        width: 180,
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
            onChange: (page, pageSize) => {
              setTestCasesPageSize(pageSize)
            },
          }}
          scroll={{ x: 800 }}
        />
      </div>
    )
  }

  const renderIssues = () => {
    if (!report) return null

    const columns = [
      {
        title: '问题特征',
        dataIndex: 'id',
        key: 'id',
        width: 100,
      },
      {
        title: '设备SN',
        dataIndex: 'deviceSN',
        key: 'deviceSN',
        width: 150,
      },
      {
        title: '问题类型',
        dataIndex: 'issueType',
        key: 'issueType',
        width: 100,
        render: (type: string) => <Tag color="error">{type}</Tag>,
      },
      {
        title: '问题描述',
        dataIndex: 'description',
        key: 'description',
        width: 200,
        ellipsis: true,
      },
      {
        title: '日志链接',
        dataIndex: 'logLink',
        key: 'logLink',
        width: 120,
        render: (link: string) => (
          <Button
            type="link"
            size="small"
            icon={<FileTextOutlined />}
            onClick={() => window.open(link, '_blank')}
          >
            查看日志
          </Button>
        ),
      },
      {
        title: '模块',
        dataIndex: 'module',
        key: 'module',
        width: 100,
      },
      {
        title: 'DTS',
        dataIndex: 'dts',
        key: 'dts',
        width: 100,
      },
      {
        title: '问题确认',
        dataIndex: 'confirmed',
        key: 'confirmed',
        width: 100,
        render: (confirmed: boolean) => (
          <Tag color={confirmed ? 'success' : 'warning'}>
            {confirmed ? '已确认' : '待确认'}
          </Tag>
        ),
      },
      {
        title: '责任领域',
        dataIndex: 'responsibleDomain',
        key: 'responsibleDomain',
        width: 100,
      },
      {
        title: '责任人',
        dataIndex: 'owner',
        key: 'owner',
        width: 100,
      },
      {
        title: '备注',
        dataIndex: 'remark',
        key: 'remark',
        width: 150,
        ellipsis: true,
      },
      {
        title: '操作',
        key: 'action',
        width: 120,
        fixed: 'right' as const,
        render: (_: any, record: Issue) => (
          <Space size="small">
            <Button
              type="link"
              size="small"
              onClick={() => message.info('编辑功能开发中...')}
            >
              编辑
            </Button>
            <Button
              type="link"
              size="small"
              danger
              onClick={() => message.info('删除功能开发中...')}
            >
              删除
            </Button>
          </Space>
        ),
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
            onChange: (page, pageSize) => {
              setIssuesPageSize(pageSize)
            },
          }}
          scroll={{ x: 1200 }}
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="test-report-loading">
        <Spin size="large" tip="加载测试报告..." />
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

  return (
    <div className="test-report">
      <div className="report-header">
        <Space>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(-1)}
          >
            返回
          </Button>
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            onClick={fetchTestReport}
          >
            刷新
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => message.info('下载功能开发中...')}
          >
            下载报告
          </Button>
        </Space>
      </div>

      <Card title={report.taskName} className="report-title">
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          {/* 任务信息头部 */}
          <div className="task-info-container">
            <div className="info-block-item">
              <div className="info-block-icon">
                <AppstoreOutlined />
              </div>
              <div className="info-block-content">
                <div className="info-block-label">任务来源：{report.taskSource || '个人'}</div>
                <div className="info-block-sub">测试类型：白盒功能</div>
                <div className="info-block-sub">创建人：{report.creatorName || '--'}</div>
              </div>
            </div>
            <div className="info-block-divider"></div>
            <div className="info-block-item">
              <div className="info-block-icon">
                <MobileOutlined />
              </div>
              <div className="info-block-content">
                <div className="info-block-label">设备SN：{report.deviceSN || '0123456789ABCDEF'}</div>
                <div className="info-block-sub">设备名称：{report.deviceName || 'XXX-ALXX'}</div>
                <div className="info-block-sub">设备版本：{report.deviceVersion || 'XXXX'}</div>
              </div>
            </div>
            <div className="info-block-divider"></div>
            <div className="info-block-item">
              <div className="info-block-icon">
                <FolderOutlined />
              </div>
              <div className="info-block-content">
                <div className="info-block-label">任务名称：{report.taskName}</div>
                <div className="info-block-sub">子模块：--</div>
                <div className="info-block-sub">测试套：--</div>
              </div>
            </div>
            <div className="info-block-divider"></div>
            <div className="info-block-item">
              <div className="info-block-icon">
                <CalendarOutlined />
              </div>
              <div className="info-block-content">
                <div className="info-block-label">开始时间：{report.createdAt}</div>
                <div className="info-block-sub">结束时间：{report.completedAt || '--'}</div>
                <div className="info-block-sub">测试时长：{formatDuration(report.currentDuration)}</div>
              </div>
            </div>
            <div className="info-block-divider"></div>
            <div className="info-block-action">
              <Button
                type="primary"
                icon={<FileTextOutlined />}
                onClick={() => navigate(`/personal-task-detail/${report.taskId}`)}
              >
                查看日志
              </Button>
            </div>
          </div>

          <Tabs activeKey={activeTab} onChange={setActiveTab} className="custom-tabs">
            <TabPane tab="整体概览" key="overview">
              <Space direction="vertical" style={{ width: '100%' }} size="large">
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
              </Space>
            </TabPane>

            <TabPane tab={`${report.testType}测试`} key="test">
              <Space direction="vertical" style={{ width: '100%' }} size="large">
                <div>
                  <h3>数据概览</h3>
                  {renderTestDataOverview()}
                </div>

                <Divider />

                <div>
                  <h3>用例列表</h3>
                  {renderTestCases()}
                </div>

                <Divider />

                <div>
                  <h3>问题详情</h3>
                  {renderIssues()}
                </div>
              </Space>
            </TabPane>
          </Tabs>
        </Space>
      </Card>
    </div>
  )
}

export default TestReport
