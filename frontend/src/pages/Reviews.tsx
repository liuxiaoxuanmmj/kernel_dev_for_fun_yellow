import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EyeOutlined } from '@ant-design/icons'
import { reviewsService } from '../services/reviews.service'
import { mrService } from '../services/mr.service'
import { branchesService } from '../services/branches.service'
import type { Review, MR, Branch } from '../types'
import { REVIEW_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatReviewStatus } from '../utils/formatters'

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
  const [form] = Form.useForm()

  useEffect(() => {
    fetchReviews()
    fetchMRs()
    fetchBranches()
  }, [])

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const data = await reviewsService.getAll()
      let filtered = data
      if (filterMR) {
        filtered = filtered.filter(r => r.mrRecordId === filterMR)
      }
      if (filterBranch) {
        filtered = filtered.filter(r => r.branchId === filterBranch)
      }
      if (filterStatus) {
        filtered = filtered.filter(r => r.status === filterStatus)
      }
      setReviews(filtered)
    } catch (error) {
      message.error('获取评审列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMRs = async () => {
    try {
      const data = await mrService.getAll()
      setMRs(data)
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

  const columns = [
    {
      title: 'MR',
      dataIndex: 'mrRecord',
      key: 'mrRecord',
      render: (mr: MR) => mr ? `MR-${mr.id.slice(-6)}` : '-',
    },
    {
      title: '分支',
      dataIndex: 'branch',
      key: 'branch',
      render: (branch: Branch) => branch?.name || '-',
    },
    {
      title: '评审人',
      dataIndex: 'reviewer',
      key: 'reviewer',
      render: (reviewer: any) => reviewer?.username || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatReviewStatus(status)}</Tag>,
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      key: 'reviewTime',
      render: (date: string) => formatDate(date),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Review) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>评审管理</h1>
        <Space>
          <Select placeholder="筛选MR" style={{ width: 200 }} allowClear onChange={setFilterMR}>
            {mrs.map(m => (
              <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选分支" style={{ width: 150 }} allowClear onChange={setFilterBranch}>
            {branches.map(b => (
              <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选状态" style={{ width: 150 }} allowClear onChange={setFilterStatus}>
            {REVIEW_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增评审
          </Button>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={reviews}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal title="新增评审" open={modalVisible} onCancel={() => setModalVisible(false)} footer={null} width={600}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="MR" name="mrRecordId" rules={[{ required: true, message: '请选择MR' }]}>
            <Select placeholder="请选择MR">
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
            <Input.TextArea placeholder="请输入评审意见" rows={4} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="评审详情" open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={600}>
        {viewingReview && (
          <div>
            <p><strong>MR：</strong>{viewingReview.mrRecord ? `MR-${viewingReview.mrRecord.id.slice(-6)}` : '-'}</p>
            <p><strong>分支：</strong>{viewingReview.branch?.name || '-'}</p>
            <p><strong>评审人：</strong>{viewingReview.reviewer?.username || '-'}</p>
            <p><strong>状态：</strong><Tag color={getStatusColor(viewingReview.status)}>{formatReviewStatus(viewingReview.status)}</Tag></p>
            <p><strong>评审意见：</strong>{viewingReview.content || '-'}</p>
            <p><strong>评审时间：</strong>{formatDate(viewingReview.reviewTime)}</p>
            <p><strong>创建时间：</strong>{formatDate(viewingReview.createdAt)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ReviewsPage
