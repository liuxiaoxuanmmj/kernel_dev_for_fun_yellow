import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio, type TableColumnsType } from 'antd'
import { EyeOutlined, FilterOutlined, EditOutlined } from '@ant-design/icons'
import { reviewsService } from '../services/reviews.service'
import { mrService } from '../services/mr.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, ReviewStatus } from '../types'
import { REVIEW_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus, formatMRTypes, formatDateOnly } from '../utils/formatters'
import './MainBranchReviews.css'

const { TextArea } = Input

// 评审结论选项（主干评审可用）
const REVIEW_CONCLUSION_OPTIONS = [
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
]

function MainBranchReviewsPage() {
  const { user } = useAuth()
  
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
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)

  useEffect(() => {
    fetchReviews()
  }, [filterMR, filterStatus, currentPage, pageSize])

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
        branchType: 'HIONE_MAIN',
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

  const handleFilterStatusChange = (value: string | undefined) => {
    setFilterStatus(value)
    setCurrentPage(1)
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

  // 主干评审页面专用表格列
  const columns: TableColumnsType<Review> = [
    {
      title: '项目',
      key: 'project',
      width: 100,
      ellipsis: true,
      render: (_: any, record: Review) => record.MRRecord?.Project?.name || '-',
    },
    {
      title: 'MR',
      key: 'mrRecord',
      ellipsis: true,
      render: (_: any, record: Review) => renderMRDescription(record.MRRecord),
    },
    {
      title: 'MR类型',
      key: 'mrTypes',
      width: 120,
      render: (_: any, record: Review) => formatMRTypes(record.MRRecord?.mrTypes),
    },
    {
      title: 'MR状态',
      key: 'mrStatus',
      width: 100,
      render: (_: any, record: Review) => (
        <Tag color={getStatusColor(record.MRRecord?.reviewStatus)}>
          {formatReviewStatus(record.MRRecord?.reviewStatus)}
        </Tag>
      ),
    },
    {
      title: '创建人',
      key: 'mrCreator',
      width: 140,
      ellipsis: true,
      render: (_: any, record: Review) => {
        const user = record.MRRecord?.User
        if (user) {
          return `${user.username} ${user.id}`
        }
        return record.MRRecord?.createdBy || '-'
      },
    },
    {
      title: '规划主干评审日期',
      key: 'plannedMainReviewDate',
      width: 130,
      render: (_: any, record: Review) => formatDateOnly(record.MRRecord?.plannedMainReviewDate),
    },
    {
      title: '评审分支',
      key: 'reviewBranch',
      width: 120,
      ellipsis: true,
      render: (_: any, record: Review) => record.ReviewBranch?.name || '-',
    },
    {
      title: '评审状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>,
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: 140,
      render: (_: any, record: Review) => {
        if (!record.reviewers || record.reviewers.length === 0) {
          return '-'
        }
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {record.reviewers.map((r, index) => {
              const reviewer = r.reviewer
              const text = reviewer ? `${reviewer.username} ${reviewer.id}` : r.reviewerId
              return (
                <div key={index} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {text}
                </div>
              )
            })}
          </div>
        )
      },
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      width: 150,
      render: (date: string) => formatDate(date),
    },
      {
      title: '操作',
      key: 'action',
      width: 180,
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
          <div className="skeleton-cell" style={{ width: 100 }} />
          <div className="skeleton-cell" style={{ width: 180 }} />
          <div className="skeleton-cell" style={{ width: 120 }} />
          <div className="skeleton-cell" style={{ width: 100 }} />
          <div className="skeleton-cell" style={{ width: 140 }} />
          <div className="skeleton-cell" style={{ width: 130 }} />
          <div className="skeleton-cell" style={{ width: 120 }} />
          <div className="skeleton-cell" style={{ width: 100 }} />
          <div className="skeleton-cell" style={{ width: 160 }} />
          <div className="skeleton-cell" style={{ width: 150 }} />
          <div className="skeleton-cell" style={{ width: 180 }} />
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
          <h1 className="reviews-title">主干评审</h1>
        </div>
      </div>

      <div className="reviews-table-wrapper" style={{ marginTop: 0 }}>
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            className="reviews-table"
            columns={columns}
            dataSource={reviews}
            rowKey="id"
            loading={false}
            size="small"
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
              x: 'max-content',
              y: 'calc(100vh - 380px)',
            }}
            locale={{ emptyText: renderEmptyState() }}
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
              <div className="review-detail-label">项目</div>
              <div className="review-detail-value">{viewingReview.MRRecord?.Project?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR</div>
              <div className="review-detail-value">{viewingReview.MRRecord ? renderMRDescription(viewingReview.MRRecord) : '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR类型</div>
              <div className="review-detail-value">{formatMRTypes(viewingReview.MRRecord?.mrTypes)}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">MR状态</div>
              <div className="review-detail-value">
                <Tag color={getStatusColor(viewingReview.MRRecord?.reviewStatus)}>
                  {formatReviewStatus(viewingReview.MRRecord?.reviewStatus)}
                </Tag>
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审分支</div>
              <div className="review-detail-value">{viewingReview.ReviewBranch?.name || '-'}</div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">创建人</div>
              <div className="review-detail-value">
                {viewingReview.MRRecord?.User 
                  ? `${viewingReview.MRRecord.User.username} ${viewingReview.MRRecord.User.id}`
                  : viewingReview.MRRecord?.createdBy || '-'}
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审人</div>
              <div className="review-detail-value">
                {viewingReview.reviewers && viewingReview.reviewers.length > 0
                  ? viewingReview.reviewers.map(r => {
                      const reviewer = r.reviewer
                      if (reviewer) {
                        return `${reviewer.username} ${reviewer.id}`
                      }
                      return r.reviewerId
                    }).join(', ')
                  : '-'}
              </div>
            </div>
            <div className="review-detail-item">
              <div className="review-detail-label">评审状态</div>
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

export default MainBranchReviewsPage
