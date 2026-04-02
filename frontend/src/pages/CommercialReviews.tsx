import { useState, useEffect, useRef } from 'react'
import { Table, Button, Modal, message, Space, Tag, Select, Tooltip, Form, Input, Radio } from 'antd'
import { EyeOutlined, FilterOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { reviewsService } from '../services/reviews.service'
import { mrService } from '../services/mr.service'
import { usersService } from '../services/users.service'
import { useAuth } from '../contexts/AuthContext'
import type { Review, MR, ReviewStatus } from '../types'
import { COMMERCIAL_REVIEW_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus } from '../utils/formatters'
import './CommercialReviews.css'

const { TextArea } = Input

// 商分评审结论选项
const COMMERCIAL_REVIEW_OPTIONS = [
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
]

interface CommercialReview extends Review {
  branchName?: string
}

function CommercialReviewsPage() {
  const { user } = useAuth()
  
  const [reviews, setReviews] = useState<CommercialReview[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [viewingReview, setViewingReview] = useState<CommercialReview | null>(null)
  const [reviewingRecord, setReviewingRecord] = useState<CommercialReview | null>(null)
  const [form] = Form.useForm()
  const [createForm] = Form.useForm()
  const [submitLoading, setSubmitLoading] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [darkMode, setDarkMode] = useState(false)
  const [availableMRs, setAvailableMRs] = useState<MR[]>([])
  const darkModeRef = useRef(false)

  useEffect(() => {
    fetchReviews()
  }, [filterMR, filterStatus, currentPage, pageSize])

  useEffect(() => {
    fetchMRs()
    fetchUsers()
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
        branchType: 'COMMERCIAL',
        mrRecordId: filterMR,
        status: filterStatus,
        page: currentPage,
        pageSize: pageSize,
      })
      
      // 后端已返回 ReviewBranch 信息，直接映射分支名称
      const reviewsWithBranch = result.data.map((review: any) => ({
        ...review,
        branchName: review.ReviewBranch?.name || '未知分支'
      }))
      
      setReviews(reviewsWithBranch)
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

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
    } catch (error) {
      console.error('获取用户列表失败', error)
    }
  }

  // 获取可创建商分评审的MR列表
  const fetchAvailableMRs = async (keyword?: string) => {
    try {
      // 获取所有处于COMMERCIAL_PENDING状态且没有商分评审的MR
      const result = await mrService.getAll({ 
        reviewStatus: 'COMMERCIAL_PENDING',
        excludeWithCommercialReview: true,
        keyword,
        pageSize: 100 
      })
      
      setAvailableMRs(result.data)
    } catch (error) {
      message.error('获取可用MR列表失败')
    }
  }

  // 处理MR搜索
  const handleMRSearch = async (value: string) => {
    if (value && value.trim()) {
      await fetchAvailableMRs(value.trim())
    }
  }

  const handleView = (review: CommercialReview) => {
    setViewingReview(review)
    setDetailVisible(true)
  }

  // 判断当前用户是否是评审人
  const isCurrentUserReviewer = (review: CommercialReview): boolean => {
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

  // 判断评审是否可以进行（当前用户是评审人即可）
  const canReview = (review: CommercialReview): boolean => {
    return isCurrentUserReviewer(review)
  }

  const handleReview = (review: CommercialReview) => {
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

  const handleOpenCreateModal = async () => {
    await fetchAvailableMRs()
    createForm.resetFields()
    setCreateModalVisible(true)
  }

  const handleCreateModalCancel = () => {
    setCreateModalVisible(false)
    createForm.resetFields()
  }

  const handleCreateCommercialReview = async (values: { mrRecordId: string; reviewerIds: string[] }) => {
    try {
      setCreateLoading(true)
      await reviewsService.createCommercialReview({
        mrRecordId: values.mrRecordId,
        reviewerIds: values.reviewerIds,
      })
      message.success('商分评审创建成功')
      setCreateModalVisible(false)
      createForm.resetFields()
      fetchReviews()
    } catch (error: any) {
      message.error(error.response?.data?.message || '创建失败')
    } finally {
      setCreateLoading(false)
    }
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

  const getReviewerNames = (review: CommercialReview) => {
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

  // 获取MR的商业分支列表
  const getMRCommercialBranches = (mr: MR | null) => {
    if (!mr || !mr.otherMrUrls) return []
    // 这里需要通过branchIds来获取分支信息
    // 简化处理：返回MR的branchIds中除hione_dev外的分支
    return mr.branchIds?.filter((id: string) => {
      // 排除hione_dev和hione_main
      return !['hione_dev', 'hione_main'].includes(id)
    }) || []
  }

  const columns = [
    {
      title: 'MR',
      key: 'mrRecord',
      width: '15%',
      render: (_: any, record: any) => renderMRDescription(record.MRRecord),
    },
    {
      title: '分支',
      key: 'branchName',
      width: '15%',
      render: (_: any, record: CommercialReview) => record.branchName || '-',
    },
    {
      title: '评审人',
      key: 'reviewers',
      width: '20%',
      render: (_: any, record: CommercialReview) => getReviewerNames(record),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '12%',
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
      render: (_: any, record: CommercialReview) => (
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
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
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
      <h3 className="empty-state-title">暂无需商分评审</h3>
      <p className="empty-state-description">当前没有处于商分评审阶段的MR记录</p>
    </div>
  )

  return (
    <div className={`reviews-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="reviews-header">
        <div className="reviews-header-left">
          <svg className="reviews-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="reviews-title">商分评审</h1>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          onClick={handleOpenCreateModal}
        >
          添加商分评审
        </Button>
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
          <div className="filter-item">
            <Select placeholder="筛选状态" style={{ width: '100%' }} allowClear onChange={handleFilterStatusChange}>
              {COMMERCIAL_REVIEW_STATUS_OPTIONS.map(opt => (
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
              <div className="review-detail-label">商业分支</div>
              <div className="review-detail-value">{viewingReview.branchName || '-'}</div>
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
              {COMMERCIAL_REVIEW_OPTIONS.map(option => (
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

      {/* 添加商分评审模态框 */}
      <Modal
        className="reviews-modal"
        title={null}
        open={createModalVisible}
        onCancel={handleCreateModalCancel}
        onOk={() => createForm.submit()}
        confirmLoading={createLoading}
        width={600}
        okText="创建"
        cancelText="取消"
        closable={true}
        maskClosable={false}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateCommercialReview}
          autoComplete="off"
        >
          <Form.Item
            name="mrRecordId"
            label="选择MR"
            rules={[{ required: true, message: '请选择MR' }]}
          >
            <Select 
              placeholder="输入关键词搜索MR"
              showSearch
              onSearch={handleMRSearch}
              filterOption={false}
            >
              {availableMRs.map(mr => (
                <Select.Option key={mr.id} value={mr.id}>
                  MR-{mr.id.slice(-6)} - {mr.description?.slice(0, 30) || '无描述'}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="reviewerIds"
            label="评审人"
            rules={[{ required: true, message: '请选择评审人' }]}
          >
            <Select 
              mode="multiple" 
              placeholder="请选择评审人"
              showSearch
              optionFilterProp="children"
            >
              {users.map(user => (
                <Select.Option key={user.email} value={user.email}>
                  {user.username} ({user.id})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CommercialReviewsPage
