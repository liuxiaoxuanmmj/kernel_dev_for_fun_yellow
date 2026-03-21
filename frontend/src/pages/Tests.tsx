import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, Form, Select, message, Space, Tag, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined, LinkOutlined, FilterOutlined } from '@ant-design/icons'
import { testsService } from '../services/tests.service'
import { mrService } from '../services/mr.service'
import type { Test, MR } from '../types'
import { TEST_STATUS_OPTIONS, BRANCH_TYPE_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatTestStatus, formatBranchType } from '../utils/formatters'
import './Tests.css'

function TestsPage() {
  const [tests, setTests] = useState<Test[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    fetchTests()
    fetchMRs()
  }, [])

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

  const fetchTests = async () => {
    try {
      setLoading(true)
      const data = await testsService.getAll()
      let filtered = data
      if (filterMR) {
        filtered = filtered.filter(t => t.mrRecordId === filterMR)
      }
      if (filterStatus) {
        filtered = filtered.filter(t => t.status === filterStatus)
      }
      setTests(filtered)
      setCurrentPage(1)
    } catch (error) {
      message.error('获取测试列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMRs = async () => {
    try {
      const result = await mrService.getAll({ pageSize: 1000 })
      setMRs(result.data)
    } catch (error) {
      message.error('获取MR列表失败')
    }
  }

  const handleAdd = () => {
    form.resetFields()
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await testsService.delete(id)
      message.success('删除成功')
      fetchTests()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      await testsService.create(values)
      message.success('创建成功')
      setModalVisible(false)
      fetchTests()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      setCurrentPage(1)
    } else {
      setCurrentPage(page)
    }
    setPageSize(size)
  }

  const getPaginatedData = () => {
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    return tests.slice(startIndex, endIndex)
  }

  const columns = [
    {
      title: 'MR',
      dataIndex: 'mrRecord',
      key: 'mrRecord',
      width: '12%',
      render: (mr: MR) => mr ? `MR-${mr.id.slice(-6)}` : '-',
    },
    {
      title: '测试类型',
      dataIndex: 'testType',
      key: 'testType',
      width: '12%',
      render: (type: string) => <Tag color="blue">{formatBranchType(type)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatTestStatus(status)}</Tag>,
    },
    {
      title: '测试URL',
      dataIndex: 'testUrl',
      key: 'testUrl',
      width: '15%',
      render: (url: string) => url ? <a href={url} target="_blank" rel="noopener noreferrer" className="test-link"><LinkOutlined /> 查看报告</a> : '-',
    },
    {
      title: '摘要',
      dataIndex: 'summary',
      key: 'summary',
      width: '18%',
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'creator',
      key: 'creator',
      width: '10%',
      render: (creator: any) => creator?.username || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '13%',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: '10%',
      render: (_: any, record: Test) => (
        <Space size="small">
          <Popconfirm title="确认删除" description="确定要删除这个测试任务吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger>
              <DeleteOutlined />
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '18%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '13%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
      </svg>
      <h3 className="empty-state-title">暂无测试记录</h3>
      <p className="empty-state-description">系统中还没有测试记录，点击下方按钮创建第一个测试任务</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增测试</span>
      </button>
    </div>
  )

  return (
    <div className={`tests-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="tests-header">
        <div className="tests-header-left">
          <svg className="tests-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
          </svg>
          <h1 className="tests-title">测试管理</h1>
        </div>
        <div className="tests-header-actions">
          <button className="add-test-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增测试</span>
          </button>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <Select placeholder="筛选MR" style={{ width: '100%' }} allowClear onChange={setFilterMR}>
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="筛选状态" style={{ width: '100%' }} allowClear onChange={setFilterStatus}>
              {TEST_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="tests-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : tests.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="tests-table"
            columns={columns}
            dataSource={getPaginatedData()}
            rowKey="id"
            loading={false}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: tests.length,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{
              x: '100%',
              y: 600,
            }}
          />
        )}
      </div>

      <Modal
        className="tests-modal"
        title="新增测试"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="MR" name="mrRecordId" rules={[{ required: true, message: '请选择MR' }]}>
            <Select placeholder="请选择MR" allowClear>
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)} - {m.description}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="测试类型" name="testType" rules={[{ required: true, message: '请选择测试类型' }]}>
            <Select placeholder="请选择测试类型" allowClear>
              {BRANCH_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default TestsPage
