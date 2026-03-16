import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, DatePicker, Row, Col } from 'antd'
import { PlusOutlined, EyeOutlined, FilterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { reviewsService } from '../services/reviews.service'
import { mrService } from '../services/mr.service'
import { branchesService } from '../services/branches.service'
import type { Review, MR, Branch, MRType } from '../types'
import { REVIEW_STATUS_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus } from '../utils/formatters'
import './Reviews.css'

function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [viewingReview, setViewingReview] = useState<Review | null>(null)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterBranch, setFilterBranch] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    fetchReviews()
  }, [filterMR, filterBranch, filterStatus])

  useEffect(() => {
    fetchMRs()
    fetchBranches()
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

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const data = await reviewsService.getAll({
        mrRecordId: filterMR,
        branchId: filterBranch,
        status: filterStatus,
      })
      setReviews(data)
      setCurrentPage(1)
    } catch (error) {
      message.error('获取评审列表失败')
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

  const fetchBranches = async () => {
    try {
      const data = await branchesService.getAll()
      setBranches(data)
    } catch (error) {
      message.error('获取分支列表失败')
    }
  }

  const handleAdd = () => {
    form.resetFields()
    setModalVisible(true)
  }

  const handleView = (review: Review) => {
    setViewingReview(review)
    setDetailVisible(true)
  }

  const handleSubmit = async (values: any) => {
    try {
      await reviewsService.create(values)
      message.success('创建成功')
      setModalVisible(false)
      fetchReviews()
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
    return reviews.slice(startIndex, endIndex)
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
      title: '分支',
      dataIndex: 'branch',
      key: 'branch',
      width: '12%',
      render: (branch: Branch) => branch?.name || '-',
    },
    {
      title: '评审人',
      dataIndex: 'reviewer',
      key: 'reviewer',
      width: '12%',
      render: (user: any) => user?.username || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>,
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: '14%',
      render: (date: string) => formatDate(date),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '14%',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: '10%',
      render: (_: any, record: Review) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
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
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '14%' }} />
          <div className="skeleton-cell" style={{ width: '14%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
      </svg>
      <h3 className="empty-state-title">暂无评审记录</h3>
      <p className="empty-state-description">系统中还没有评审记录，点击下方按钮创建第一个评审</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增评审</span>
      </button>
    </div>
  )

  return (
    <div className={`reviews-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="reviews-header">
        <div className="reviews-header-left">
          <svg className="reviews-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="reviews-title">主干评审</h1>
        </div>
        <div className="reviews-header-actions">
          <button className="add-review-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增评审</span>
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
            <Select placeholder="筛选分支" style={{ width: '100%' }} allowClear onChange={setFilterBranch}>
              {branches.map(b => (
                <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="筛选状态" style={{ width: '100%' }} allowClear onChange={setFilterStatus}>
              {REVIEW_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="reviews-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : reviews.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="reviews-table"
            columns={columns}
            dataSource={getPaginatedData()}
            rowKey="id"
            loading={false}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: reviews.length,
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
        className="reviews-modal"
        title="新增评审"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="MR" name="mrRecordId" rules={[{ required: true, message: '请选择MR' }]}>
            <Select placeholder="请选择MR" allowClear>
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)} - {m.description}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="分支" name="branchId">
            <Select placeholder="请选择分支" allowClear>
              {branches.map(b => (
                <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="评审意见" name="content">
            <Input.TextArea placeholder="请输入评审意见" rows={4} allowClear />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="reviews-modal"
        title="评审详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {viewingReview && (
          <div className="review-detail">
            <div className="review-detail-item">
              <div className="review-detail-label">MR</div>
              <div className="review-detail-value">{viewingReview.mrRecord ? `MR-${viewingReview.mrRecord.id.slice(-6)}` : '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">分支</div>
              <div className="review-detail-value">{viewingReview.branch?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审人</div>
              <div className="review-detail-value">{viewingReview.reviewer?.username || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">状态</div>
              <div className="review-detail-value">
                <Tag color={getStatusColor(viewingReview.status)}>{formatReviewStatus(viewingReview.status)}</Tag>
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审意见</div>
              <div className="review-detail-value">{viewingReview.content || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审时间</div>
              <div className="review-detail-value">{formatDate(viewingReview.reviewTime)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">创建时间</div>
              <div className="review-detail-value">{formatDate(viewingReview.createdAt)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ReviewsPage
