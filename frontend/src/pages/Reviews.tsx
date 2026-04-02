import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio } from 'antd'
import { EyeOutlined, FilterOutlined, EditOutlined } from '@ant-design/icons'
import { useLocation } from 'react-router-dom'
import { reviewsService } from '../services/reviews.service'
import { mrService } from '../services/mr.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, BranchType, ReviewStatus } from '../types'
import { REVIEW_STATUS_OPTIONS, BRANCH_TYPE_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus, formatMRTypes, formatDateOnly, formatBranchType } from '../utils/formatters'
import './Reviews.css'

const { TextArea } = Input

// 评审结论选项（主干评审可用）
const REVIEW_CONCLUSION_OPTIONS = [
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
]

function ReviewsPage() {
  const { user } = useAuth()
  const location = useLocation()
  
  // 根据路由确定固定的分支类型（仅 mainbranch-reviews 页面固定为 HIONE_MAIN）
  const isMainBranchReviews = location.pathname === '/mainbranch-reviews'
  const fixedBranchType = isMainBranchReviews ? 'HIONE_MAIN' : undefined
  
  const [reviews, setReviews] = useState<Review[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [loading, setLoading] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [viewingReview, setViewingReview] = useState<Review | null>(null)
  const [reviewingRecord, setReviewingRecord] = useState<Review | null>(null)
  const [form] = Form.useForm()
  const [submitLoading, setSubmitLoading] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterBranchType, setFilterBranchType] = useState<string | undefined>(fixedBranchType)
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)

  useEffect(() => {
    fetchReviews()
  }, [filterMR, filterBranchType, filterStatus, currentPage, pageSize])

  useEffect(() => {
    fetchMRs()
  }, [])

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      const mode = savedMode === 'true'
      setDarkMode(mode)
      darkModeRef.current = mode
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        const newMode = mode === 'true'
        if (newMode !== darkModeRef.current) {
          darkModeRef.current = newMode
          setDarkMode(newMode)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const result = await reviewsService.getAll({
        mrRecordId: filterMR,
        branchType: filterBranchType,
        status: filterStatus,
        page: currentPage,
        pageSize: pageSize,
      })
      setReviews(result.data)
      setTotal(result.total)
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

  const handleView = (review: Review) => {
    setViewingReview(review)
    setDetailVisible(true)
  }

  // 判断当前用户是否是评审人
  // 注意：reviewerId可能是邮箱格式或用户ID，需要同时比较
  const isCurrentUserReviewer = (review: Review): boolean => {
    if (!user || !review.reviewers || review.reviewers.length === 0) {
      return false
    }
    return review.reviewers.some(
      (r) => r.reviewerId === user.id || 
             r.reviewerId === user.email ||
             r.reviewer?.id === user.id ||
             r.reviewer?.email === user.email
    )
  }

  // 判断评审是否可以进行（当前用户是评审人）
  const canReview = (review: Review): boolean => {
    if (!isCurrentUserReviewer(review)) {
      return false
    }
    // 已归档、商分评审通过/拒绝、小白鼠准出等最终状态不能再评审
    const finalStatuses = ['ARCHIVED', 'COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_REJECTED', 'MOUSE_READY_TO_EXIT']
    return !finalStatuses.includes(review.status)
  }

  const handleReview = (review: Review) => {
    setReviewingRecord(review)
    form.resetFields()
    setReviewModalVisible(true)
  }

  const handleReviewSubmit = async (values: { conclusion: ReviewStatus; comment: string }) => {
    if (!reviewingRecord) return

    try {
      setSubmitLoading(true)
      await reviewsService.submitReview(reviewingRecord.id, {
        status: values.conclusion,
        content: values.comment,
      })
      message.success('评审提交成功')
      setReviewModalVisible(false)
      setReviewingRecord(null)
      form.resetFields()
      // 刷新列表
      fetchReviews()
    } catch (error: any) {
      message.error(error.response?.data?.message || '评审提交失败')
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleReviewModalCancel = () => {
    setReviewModalVisible(false)
    setReviewingRecord(null)
    form.resetFields()
  }

  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      setCurrentPage(1)
      setPageSize(size)
    } else {
      setCurrentPage(page)
    }
  }

  const handleFilterMRChange = (value: string | undefined) => {
    setFilterMR(value)
    setCurrentPage(1)
  }

  const handleFilterBranchTypeChange = (value: string | undefined) => {
    setFilterBranchType(value)
    setCurrentPage(1)
  }

  const handleFilterStatusChange = (value: string | undefined) => {
    setFilterStatus(value)
    setCurrentPage(1)
  }

  const formatBranchType = (branchType: BranchType) => {
    const option = BRANCH_TYPE_OPTIONS.find(opt => opt.value === branchType)
    return option?.label || branchType
  }

  const getReviewerNames = (review: Review) => {
    if (!review.reviewers || review.reviewers.length === 0) {
      return '-'
    }
    return review.reviewers
      .map(r => r.reviewer?.username || r.reviewerId)
      .join(', ')
  }

  const renderMRDescription = (mr: MR | undefined) => {
    if (!mr) return '-'
    const description = mr.description || ''
    const maxLength = 30
    const displayText = description.length > maxLength 
      ? `${description.slice(0, maxLength)}...` 
      : description
    
    const linkElement = (
      <a 
        href={mr.mrUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{ color: '#1890ff' }}
      >
        {displayText || `MR-${mr.id.slice(-6)}`}
      </a>
    )
    
    if (description.length > maxLength) {
      return (
        <Tooltip title={description} placement="topLeft">
          {linkElement}
        </Tooltip>
      )
    }
    
    return linkElement
  }

  const columns = [
    {
      title: 'MR',
      key: 'mrRecord',
      width: '12%',
      render: (_: any, record: any) => renderMRDescription(record.MRRecord),
    },
    {
      title: '分支类型',
      dataIndex: 'branchType',
      key: 'branchType',
      width: '12%',
      render: (branchType: BranchType) => formatBranchType(branchType),
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: '15%',
      render: (_: any, record: Review) => getReviewerNames(record),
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
      width: '15%',
      render: (_: any, record: Review) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {canReview(record) && (
            <Button 
              type="link" 
              icon={<EditOutlined />} 
              onClick={() => handleReview(record)}
            >
              评审
            </Button>
          )}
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
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '14%' }} />
          <div className="skeleton-cell" style={{ width: '14%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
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
      <p className="empty-state-description">评审记录在创建MR时自动生成，请先创建MR</p>
    </div>
  )

  return (
    <div className={`reviews-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="reviews-header">
        <div className="reviews-header-left">
          <svg className="reviews-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="reviews-title">评审管理</h1>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-title">
          <FilterOutlined className="filter-icon" />
          <span>筛选条件</span>
        </div>
        <div className="filter-row">
          <div className="filter-item">
            <Select placeholder="筛选MR" style={{ width: '100%' }} allowClear onChange={handleFilterMRChange}>
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
              ))}
            </Select>
          </div>
          {!isMainBranchReviews && (
            <div className="filter-item">
              <Select placeholder="筛选分支类型" style={{ width: '100%' }} allowClear onChange={handleFilterBranchTypeChange}>
                {BRANCH_TYPE_OPTIONS.map(opt => (
                  <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                ))}
              </Select>
            </div>
          )}
          <div className="filter-item">
            <Select placeholder="筛选状态" style={{ width: '100%' }} allowClear onChange={handleFilterStatusChange}>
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
            dataSource={reviews}
            rowKey="id"
            loading={loading}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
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

      {/* 评审详情模态框 */}
      <Modal
        className="reviews-modal"
        title={null}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
        closable={true}
      >
        {viewingReview && (
          <div className="review-detail">
            <div className="review-detail-item">
              <div className="review-detail-label">MR</div>
              <div className="review-detail-value">{viewingReview.MRRecord ? `MR-${viewingReview.MRRecord.id.slice(-6)}` : '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">分支类型</div>
              <div className="review-detail-value">{formatBranchType(viewingReview.branchType)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审人</div>
              <div className="review-detail-value">{getReviewerNames(viewingReview)}</div>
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

      {/* 评审提交模态框 */}
      <Modal
        className="reviews-modal"
        title={null}
        open={reviewModalVisible}
        onCancel={handleReviewModalCancel}
        onOk={() => form.submit()}
        confirmLoading={submitLoading}
        width={560}
        okText="提交"
        cancelText="取消"
        closable={true}
        maskClosable={false}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleReviewSubmit}
          autoComplete="off"
        >
          <Form.Item
            name="conclusion"
            label="评审结论"
            rules={[{ required: true, message: '请选择评审结论' }]}
          >
            <Radio.Group>
              {REVIEW_CONCLUSION_OPTIONS.map(option => (
                <Radio key={option.value} value={option.value}>
                  {option.label}
                </Radio>
              ))}
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="comment"
            label="评审意见"
            rules={[
              { required: true, message: '请输入评审意见' },
              { min: 1, message: '评审意见不能为空' },
              { max: 2000, message: '评审意见最多2000字符' }
            ]}
          >
            <TextArea
              rows={4}
              placeholder="请输入评审意见..."
              showCount
              maxLength={2000}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ReviewsPage
