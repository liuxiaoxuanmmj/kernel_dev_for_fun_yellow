import { useState, useEffect } from 'react'
import { Table, Tag, Select, DatePicker, Modal, Tooltip, Button, Input } from 'antd'
import { ReloadOutlined, FilterOutlined, UnorderedListOutlined, CloseCircleOutlined, CheckCircleOutlined, ExclamationCircleOutlined, LinkOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import './VersionRelease.css'

const { RangePicker } = DatePicker

// 不同分支对应的测试类型
const branchTestTypes: Record<string, string[]> = {
  'HMCC': ['微观性能测试', '底层功能测试', '数据一致性测试', '模块专项测试', '整机功能测试', '兼容性测试', '整机稳定性测试'],
  'HIONE主线分支': ['整机压力测试', '数据一致性测试', '模块专项测试', '整机功能测试', '兼容性测试'],
  '商业版分支': ['整机压力测试', '数据一致性测试', '模块专项测试', '兼容性测试']
}

interface TestDetail {
  name: string
  status: 'Pass' | 'Fail'
}

interface UnfinishedTest {
  name: string
  responsible: string
}

interface UnfinishedAnalysis {
  name: string
  responsible: string
  groupNumber: string
}

interface VersionRecord {
  id: string
  versionBranch: string
  versionDate: string
  versionLink: string
  testStatus: string
  releaseStatus: string
  newIssues: string[]
  testDetails: TestDetail[]
  unfinishedTests?: UnfinishedTest[]
  unfinishedAnalysis?: UnfinishedAnalysis[]
}

// 生成测试详情数据
const generateTestDetails = (branch: string, passedCount: number, totalCount: number): TestDetail[] => {
  const testTypes = branchTestTypes[branch] || []
  const details: TestDetail[] = []
  let passCount = passedCount
  
  testTypes.forEach((testName, index) => {
    // 最后一个测试项根据剩余的pass数量决定状态
    if (index === testTypes.length - 1) {
      details.push({
        name: testName,
        status: passCount > 0 ? 'Pass' : 'Fail'
      })
    } else {
      // 随机分配pass/fail，但确保总数正确
      const shouldPass = passCount > 0 && (testTypes.length - index - 1) <= passCount
      if (shouldPass) {
        details.push({ name: testName, status: 'Pass' })
        passCount--
      } else {
        details.push({ name: testName, status: 'Fail' })
      }
    }
  })
  
  return details
}

// Mock数据
const mockData: VersionRecord[] = [
  { 
    id: '1', 
    versionBranch: 'HMCC', 
    versionDate: '2026-03-10', 
    versionLink: 'https://hmcc-version-001.example.com', 
    testStatus: '5/7', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0001', 'DTS0002'],
    testDetails: [
      { name: '微观性能测试', status: 'Pass' },
      { name: '底层功能测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Fail' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' },
      { name: '整机稳定性测试', status: 'Fail' }
    ],
    // 情况1：仅未完成测试
    unfinishedTests: [
      { name: '数据一致性测试', responsible: '张三' },
      { name: '整机稳定性测试', responsible: '李四' }
    ]
  },
  { 
    id: '2', 
    versionBranch: 'HMCC', 
    versionDate: '2026-03-08', 
    versionLink: 'https://hmcc-version-002.example.com', 
    testStatus: '7/7', 
    releaseStatus: '已准出', 
    newIssues: [],
    testDetails: [
      { name: '微观性能测试', status: 'Pass' },
      { name: '底层功能测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' },
      { name: '整机稳定性测试', status: 'Pass' }
    ]
  },
  { 
    id: '3', 
    versionBranch: 'HIONE主线分支', 
    versionDate: '2026-03-09', 
    versionLink: 'https://trunk-mouse-001.example.com', 
    testStatus: '3/5', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0003'],
    testDetails: [
      { name: '整机压力测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Fail' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Fail' }
    ],
    // 情况2：仅未完成分析
    unfinishedAnalysis: [
      { name: '数据一致性测试', responsible: '王五', groupNumber: '0131312312' },
      { name: '兼容性测试', responsible: '赵六', groupNumber: '31231545324' }
    ]
  },
  { 
    id: '4', 
    versionBranch: 'HIONE主线分支', 
    versionDate: '2026-03-07', 
    versionLink: 'https://trunk-mouse-002.example.com', 
    testStatus: '5/5', 
    releaseStatus: '已准出', 
    newIssues: ['DTS0004'],
    testDetails: [
      { name: '整机压力测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' }
    ]
  },
  { 
    id: '5', 
    versionBranch: '商业版分支', 
    versionDate: '2026-03-11', 
    versionLink: 'https://business-mouse-001.example.com', 
    testStatus: '2/4', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0005', 'DTS0006'],
    testDetails: [
      { name: '整机压力测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Fail' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Fail' }
    ],
    // 情况3：两者都有
    unfinishedTests: [
      { name: '数据一致性测试', responsible: '孙七' },
      { name: '兼容性测试', responsible: '周八' }
    ],
    unfinishedAnalysis: [
      { name: '数据一致性测试', responsible: '吴九', groupNumber: '0131312312' },
      { name: '模块专项测试', responsible: '郑十', groupNumber: '31231545324' }
    ]
  },
  { 
    id: '6', 
    versionBranch: '商业版分支', 
    versionDate: '2026-03-06', 
    versionLink: 'https://business-mouse-002.example.com', 
    testStatus: '4/4', 
    releaseStatus: '已准出', 
    newIssues: [],
    testDetails: [
      { name: '整机压力测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' }
    ]
  },
  { 
    id: '7', 
    versionBranch: 'HMCC', 
    versionDate: '2026-03-05', 
    versionLink: 'https://hmcc-version-003.example.com', 
    testStatus: '4/7', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0007'],
    testDetails: [
      { name: '微观性能测试', status: 'Pass' },
      { name: '底层功能测试', status: 'Fail' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Fail' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' },
      { name: '整机稳定性测试', status: 'Pass' }
    ],
    // 情况1：仅未完成测试
    unfinishedTests: [
      { name: '底层功能测试', responsible: '冯一' },
      { name: '模块专项测试', responsible: '陈二' }
    ]
  },
  { 
    id: '8', 
    versionBranch: 'HIONE主线分支', 
    versionDate: '2026-03-04', 
    versionLink: 'https://trunk-mouse-003.example.com', 
    testStatus: '2/5', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0008', 'DTS0009'],
    testDetails: [
      { name: '整机压力测试', status: 'Fail' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Fail' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Fail' }
    ],
    // 情况3：两者都有
    unfinishedTests: [
      { name: '整机压力测试', responsible: '褚三' },
      { name: '模块专项测试', responsible: '卫四' },
      { name: '兼容性测试', responsible: '蒋五' }
    ],
    unfinishedAnalysis: [
      { name: '模块专项测试', responsible: '沈六', groupNumber: '0131312312' },
      { name: '兼容性测试', responsible: '韩七', groupNumber: '31231545324' }
    ]
  },
  { 
    id: '9', 
    versionBranch: '商业版分支', 
    versionDate: '2026-03-03', 
    versionLink: 'https://business-mouse-003.example.com', 
    testStatus: '2/4', 
    releaseStatus: '未准出', 
    newIssues: ['DTS0010'],
    testDetails: [
      { name: '整机压力测试', status: 'Fail' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Fail' },
      { name: '兼容性测试', status: 'Pass' }
    ],
    // 情况2：仅未完成分析
    unfinishedAnalysis: [
      { name: '整机压力测试', responsible: '杨八', groupNumber: '0131312312' },
      { name: '模块专项测试', responsible: '朱九', groupNumber: '31231545324' }
    ]
  },
  { 
    id: '10', 
    versionBranch: 'HMCC', 
    versionDate: '2026-03-02', 
    versionLink: 'https://hmcc-version-004.example.com', 
    testStatus: '7/7', 
    releaseStatus: '已准出', 
    newIssues: [],
    testDetails: [
      { name: '微观性能测试', status: 'Pass' },
      { name: '底层功能测试', status: 'Pass' },
      { name: '数据一致性测试', status: 'Pass' },
      { name: '模块专项测试', status: 'Pass' },
      { name: '整机功能测试', status: 'Pass' },
      { name: '兼容性测试', status: 'Pass' },
      { name: '整机稳定性测试', status: 'Pass' }
    ]
  },
]

const VersionReleasePage = () => {
  const [data, setData] = useState<VersionRecord[]>(mockData)
  const [loading, setLoading] = useState<boolean>(false)
  const [branchFilter, setBranchFilter] = useState<string | undefined>(undefined)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [testDetailModalVisible, setTestDetailModalVisible] = useState(false)
  const [selectedTestDetails, setSelectedTestDetails] = useState<TestDetail[]>([])
  const [selectedBranch, setSelectedBranch] = useState<string>('')
  const [unfinishedModalVisible, setUnfinishedModalVisible] = useState(false)
  const [selectedUnfinishedTests, setSelectedUnfinishedTests] = useState<UnfinishedTest[]>([])
  const [selectedUnfinishedAnalysis, setSelectedUnfinishedAnalysis] = useState<UnfinishedAnalysis[]>([])
  const [editingTests, setEditingTests] = useState<UnfinishedTest[]>([])
  const [editingAnalysis, setEditingAnalysis] = useState<UnfinishedAnalysis[]>([])
  const [selectedRecord, setSelectedRecord] = useState<VersionRecord | null>(null)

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

  // 统计数据
  const stats = {
    totalNotReleased: mockData.filter(d => d.releaseStatus === '未准出').length,
    hmccNotReleased: mockData.filter(d => d.versionBranch === 'HMCC' && d.releaseStatus === '未准出').length,
    trunkMouseNotReleased: mockData.filter(d => d.versionBranch === 'HIONE主线分支' && d.releaseStatus === '未准出').length,
    businessMouseNotReleased: mockData.filter(d => d.versionBranch === '商业版分支' && d.releaseStatus === '未准出').length,
  }

  // 获取未准出数据
  const getNotReleasedData = (type: string) => {
    let filteredData: VersionRecord[] = []
    switch (type) {
      case 'total':
        filteredData = mockData.filter(d => d.releaseStatus === '未准出')
        break
      case 'hmcc':
        filteredData = mockData.filter(d => d.versionBranch === 'HMCC' && d.releaseStatus === '未准出')
        break
      case 'trunk':
        filteredData = mockData.filter(d => d.versionBranch === 'HIONE主线分支' && d.releaseStatus === '未准出')
        break
      case 'business':
        filteredData = mockData.filter(d => d.versionBranch === '商业版分支' && d.releaseStatus === '未准出')
        break
    }
    // 按时间从新到旧排序
    return filteredData.sort((a, b) => new Date(b.versionDate).getTime() - new Date(a.versionDate).getTime())
  }

  // 渲染悬浮框内容
  const renderTooltipContent = (type: string) => {
    const data = getNotReleasedData(type)
    if (data.length === 0) {
      return <div className="tooltip-empty">暂无数据</div>
    }
    return (
      <div className="stat-tooltip-content">
        {data.map((item, index) => (
          <div key={index} className="tooltip-item">
            <span className="tooltip-branch">{item.versionBranch}</span>
            <span className="tooltip-date">【{item.versionDate}】</span>
            <span className="tooltip-test-status">【{item.testStatus}】</span>
          </div>
        ))}
      </div>
    )
  }

  // 筛选数据
  const filteredData = data.filter(item => {
    if (branchFilter && item.versionBranch !== branchFilter) return false
    if (statusFilter && item.releaseStatus !== statusFilter) return false
    if (dateRange && dateRange[0] && dateRange[1]) {
      const itemDate = dayjs(item.versionDate)
      if (itemDate.isBefore(dateRange[0]) || itemDate.isAfter(dateRange[1])) return false
    }
    return true
  })

  const handleRefresh = () => {
    setLoading(true)
    setTimeout(() => {
      setData([...mockData])
      setLoading(false)
    }, 500)
  }

  const handleTestStatusClick = (record: VersionRecord) => {
    setSelectedTestDetails(record.testDetails)
    setSelectedBranch(record.versionBranch)
    setTestDetailModalVisible(true)
  }

  const handleReleaseStatusClick = (record: VersionRecord) => {
    const unfinishedTests = record.unfinishedTests || []
    const unfinishedAnalysis = record.unfinishedAnalysis || []
    
    // 当没有未完成项目时，不显示弹窗
    if (unfinishedTests.length === 0 && unfinishedAnalysis.length === 0) {
      return
    }
    
    setSelectedUnfinishedTests(unfinishedTests)
    setSelectedUnfinishedAnalysis(unfinishedAnalysis)
    setEditingTests([...unfinishedTests])
    setEditingAnalysis([...unfinishedAnalysis])
    setSelectedRecord(record)
    setSelectedBranch(record.versionBranch)
    setUnfinishedModalVisible(true)
  }

  const handleSaveUnfinished = () => {
    if (!selectedRecord) return
    
    // 更新mock数据
    const updatedData = data.map(item => {
      if (item.id === selectedRecord.id) {
        return {
          ...item,
          unfinishedTests: editingTests,
          unfinishedAnalysis: editingAnalysis
        }
      }
      return item
    })
    
    setData(updatedData)
    setUnfinishedModalVisible(false)
  }

  const handleTestResponsibleChange = (index: number, value: string) => {
    const updatedTests = [...editingTests]
    updatedTests[index] = { ...updatedTests[index], responsible: value }
    setEditingTests(updatedTests)
  }

  const handleAnalysisResponsibleChange = (index: number, value: string) => {
    const updatedAnalysis = [...editingAnalysis]
    updatedAnalysis[index] = { ...updatedAnalysis[index], responsible: value }
    setEditingAnalysis(updatedAnalysis)
  }

  const handleAnalysisGroupChange = (index: number, value: string) => {
    const updatedAnalysis = [...editingAnalysis]
    updatedAnalysis[index] = { ...updatedAnalysis[index], groupNumber: value }
    setEditingAnalysis(updatedAnalysis)
  }

  const columns: ColumnsType<VersionRecord> = [
    {
      title: '版本分支',
      dataIndex: 'versionBranch',
      key: 'versionBranch',
      width: 120,
      render: (branch: string) => {
        const colorMap: Record<string, string> = {
          'HMCC': 'blue',
          'HIONE主线分支': 'green',
          '商业版分支': 'orange'
        }
        return <Tag color={colorMap[branch] || 'default'}>{branch}</Tag>
      }
    },
    {
      title: '版本日期',
      dataIndex: 'versionDate',
      key: 'versionDate',
      width: 120,
      render: (date: string) => <span className="date-cell">{date}</span>
    },
    {
      title: '版本链接',
      dataIndex: 'versionLink',
      key: 'versionLink',
      width: 250,
      render: (link: string) => (
        <a href={link} target="_blank" rel="noopener noreferrer" className="version-link">
          <LinkOutlined /> {link}
        </a>
      )
    },
    {
      title: '测试情况',
      dataIndex: 'testStatus',
      key: 'testStatus',
      width: 100,
      render: (status: string, record: VersionRecord) => {
        const [passed, total] = status.split('/').map(Number)
        const isComplete = passed === total
        return (
          <span 
            className={`test-status clickable ${isComplete ? 'complete' : 'incomplete'}`}
            onClick={() => handleTestStatusClick(record)}
          >
            {status}
          </span>
        )
      }
    },
    {
      title: '准出状态',
      dataIndex: 'releaseStatus',
      key: 'releaseStatus',
      width: 100,
      render: (status: string, record: VersionRecord) => {
        if (status === '未准出') {
          return (
            <Button 
              type="primary" 
              danger 
              size="small"
              onClick={() => handleReleaseStatusClick(record)}
            >
              {status}
            </Button>
          )
        } else {
          return (
            <Tag color="success">
              {status}
            </Tag>
          )
        }
      }
    },
    {
      title: '新增问题',
      dataIndex: 'newIssues',
      key: 'newIssues',
      width: 120,
      render: (issues: string[]) => {
        if (issues.length === 0) {
          return <span className="no-issues">无新增问题</span>
        }
        return (
          <div className="issues-list">
            {issues.map((issue, index) => (
              <div key={index} className="issue-item">{issue}</div>
            ))}
          </div>
        )
      }
    }
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '25%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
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
      <h3 className="empty-state-title">暂无版本记录</h3>
      <p className="empty-state-description">没有找到符合条件的版本记录</p>
    </div>
  )

  return (
    <div className={`version-release-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="version-release-header">
        <div className="version-release-header-left">
          <svg className="version-release-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <h1 className="version-release-title">版本准出</h1>
        </div>
        <div className="version-release-header-actions">
          <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
            <ReloadOutlined spin={loading} />
            <span>刷新</span>
          </button>
        </div>
      </div>

      {/* 统计仪表盘 */}
      <div className="stats-row">
        <Tooltip 
          title={renderTooltipContent('total')} 
          placement="rightTop"
          overlayClassName="stat-tooltip"
        >
          <div className="stat-card">
            <div className="stat-icon total">
              <UnorderedListOutlined />
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.totalNotReleased}</span>
              <span className="stat-label">未准出总数</span>
            </div>
          </div>
        </Tooltip>
        <Tooltip 
          title={renderTooltipContent('hmcc')} 
          placement="rightTop"
          overlayClassName="stat-tooltip"
        >
          <div className="stat-card">
            <div className="stat-icon hmcc">
              <ExclamationCircleOutlined />
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.hmccNotReleased}</span>
              <span className="stat-label">HMCC未准出</span>
            </div>
          </div>
        </Tooltip>
        <Tooltip 
          title={renderTooltipContent('trunk')} 
          placement="rightTop"
          overlayClassName="stat-tooltip"
        >
          <div className="stat-card">
            <div className="stat-icon trunk">
              <ExclamationCircleOutlined />
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.trunkMouseNotReleased}</span>
              <span className="stat-label">HIONE主线分支未准出</span>
            </div>
          </div>
        </Tooltip>
        <Tooltip 
          title={renderTooltipContent('business')} 
          placement="leftTop"
          overlayClassName="stat-tooltip"
        >
          <div className="stat-card">
            <div className="stat-icon business">
              <ExclamationCircleOutlined />
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.businessMouseNotReleased}</span>
              <span className="stat-label">商业版分支未准出</span>
            </div>
          </div>
        </Tooltip>
      </div>

      {/* 筛选条件 */}
      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <Select
              placeholder="选择版本分支"
              value={branchFilter}
              onChange={setBranchFilter}
              allowClear
              style={{ width: '100%' }}
            >
              <Select.Option value="HMCC">HMCC</Select.Option>
              <Select.Option value="HIONE主线分支">HIONE主线分支</Select.Option>
              <Select.Option value="商业版分支">商业版分支</Select.Option>
            </Select>
          </div>
          <div className="filter-item">
            <RangePicker
              style={{ width: '100%' }}
              placeholder={['开始日期', '结束日期']}
              value={dateRange}
              onChange={(dates) => setDateRange(dates)}
            />
          </div>
          <div className="filter-item">
            <Select
              placeholder="选择准出状态"
              value={statusFilter}
              onChange={setStatusFilter}
              allowClear
              style={{ width: '100%' }}
            >
              <Select.Option value="已准出">已准出</Select.Option>
              <Select.Option value="未准出">未准出</Select.Option>
            </Select>
          </div>
        </div>
      </div>

      {/* 表格 */}
      <div className="version-release-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : filteredData.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="version-release-table"
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            loading={loading}
            pagination={{
              current: 1,
              pageSize: 10,
              total: filteredData.length,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
            }}
            scroll={{
              x: '100%',
              y: 500,
            }}
          />
        )}
      </div>

      {/* 测试详情弹窗 */}
      <Modal
        className={`test-detail-modal ${darkMode ? 'dark' : 'light'}`}
        title={`${selectedBranch} - 测试详情`}
        open={testDetailModalVisible}
        onCancel={() => setTestDetailModalVisible(false)}
        footer={null}
        width={500}
      >
        <div className="test-detail-list">
          {selectedTestDetails.map((detail, index) => (
            <div key={index} className="test-detail-item">
              <span className="test-detail-name">{detail.name}</span>
              <Tag 
                color={detail.status === 'Pass' ? 'success' : 'error'}
                className="test-detail-status"
              >
                {detail.status}
              </Tag>
            </div>
          ))}
        </div>
        <div className="test-detail-summary">
          <span>
            通过: {selectedTestDetails.filter(d => d.status === 'Pass').length} / 
            总数: {selectedTestDetails.length}
          </span>
        </div>
      </Modal>

      {/* 未完成项目弹窗 */}
      <Modal
        className={`unfinished-modal ${darkMode ? 'dark' : 'light'}`}
        title={null}
        open={unfinishedModalVisible}
        onCancel={() => setUnfinishedModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setUnfinishedModalVisible(false)}>
            取消
          </Button>,
          <Button key="save" type="primary" onClick={handleSaveUnfinished}>
            保存
          </Button>
        ]}
        width={600}
      >
        {editingTests.length > 0 && (
          <div className="unfinished-section">
            <h3 className="unfinished-section-title">未完成测试项目</h3>
            <Table
              dataSource={editingTests}
              rowKey={(record, index) => `test-${index}`}
              pagination={false}
              columns={[
                {
                  title: '测试模块',
                  dataIndex: 'name',
                  key: 'name'
                },
                {
                  title: '测试责任人',
                  dataIndex: 'responsible',
                  key: 'responsible',
                  render: (text, record, index) => (
                    <Input
                      value={text}
                      onChange={(e) => handleTestResponsibleChange(index, e.target.value)}
                    />
                  )
                }
              ]}
            />
          </div>
        )}

        {editingAnalysis.length > 0 && (
          <div className="unfinished-section">
            <h3 className="unfinished-section-title">未完成分析项目</h3>
            <Table
              dataSource={editingAnalysis}
              rowKey={(record, index) => `analysis-${index}`}
              pagination={false}
              columns={[
                {
                  title: '测试模块',
                  dataIndex: 'name',
                  key: 'name'
                },
                {
                  title: '责任田',
                  dataIndex: 'responsible',
                  key: 'responsible',
                  render: (text, record, index) => (
                    <Input
                      value={text}
                      onChange={(e) => handleAnalysisResponsibleChange(index, e.target.value)}
                    />
                  )
                },
                {
                  title: '群号',
                  dataIndex: 'groupNumber',
                  key: 'groupNumber',
                  render: (text, record, index) => (
                    <Input
                      value={text}
                      onChange={(e) => handleAnalysisGroupChange(index, e.target.value)}
                    />
                  )
                }
              ]}
            />
          </div>
        )}

        {editingTests.length === 0 && editingAnalysis.length === 0 && (
          <div className="unfinished-empty">
            <p>暂无未完成项目</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default VersionReleasePage