import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, DatePicker, Checkbox } from 'antd'
import { PlusOutlined, DeleteOutlined, EyeOutlined, LinkOutlined } from '@ant-design/icons'
import { mrService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'
import type { MR, Project } from '../types'
import { BRANCH_TYPE_OPTIONS, REVIEW_STATUS_OPTIONS, PROBLEM_TYPE_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, getStatusColor, formatBranchType, formatProblemType, formatImpactFactors, formatArOrDtsNumbers } from '../utils/formatters'

function MRPage() {
  const [mrs, setMRs] = useState<MR[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [viewingMR, setViewingMR] = useState<MR | null>(null)
  const [filterProject, setFilterProject] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [form] = Form.useForm()

  useEffect(() => {
    fetchMRs()
    fetchProjects()
  }, [])

  const fetchMRs = async () => {
    try {
      setLoading(true)
      const data = await mrService.getAll()
      let filtered = data
      if (filterProject) {
        filtered = filtered.filter(m => m.projectId === filterProject)
      }
      if (filterStatus) {
        filtered = filtered.filter(m => m.reviewStatus === filterStatus)
      }
      setMRs(filtered)
    } catch (error) {
      message.error('获取MR列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchProjects = async () => {
    try {
      const data = await projectsService.getAll()
      setProjects(data)
    } catch (error) {
      message.error('获取项目列表失败')
    }
  }

  const handleAdd = () => {
    (form as any).resetFields()
    setModalVisible(true)
  }

  const handleView = (mr: MR) => {
    setViewingMR(mr)
    setDetailVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await mrService.delete(id)
      message.success('删除成功')
      fetchMRs()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        arOrDtsNumbers: values.arOrDtsNumbers?.split(',').map((s: string) => s.trim()).filter((s: string) => s) || [],
        mrType: values.mrType || [],
        impactFactors: values.impactFactors || [],
      }
      await mrService.create(submitData)
      message.success('创建成功')
      setModalVisible(false)
      fetchMRs()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    {
      title: 'MR编号',
      dataIndex: 'id',
      key: 'id',
      render: (id: string) => `MR-${id.slice(-6)}`,
    },
    {
      title: '项目',
      dataIndex: 'project',
      key: 'project',
      render: (project: Project) => project?.name || '-',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: 'MR类型',
      dataIndex: 'mrType',
      key: 'mrType',
      render: (types: string[]) => types?.map(t => <Tag key={t} color="blue">{formatBranchType(t)}</Tag>) || '-',
    },
    {
      title: '问题类型',
      dataIndex: 'problemType',
      key: 'problemType',
      render: (type: string) => <Tag color="orange">{formatProblemType(type)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'reviewStatus',
      key: 'reviewStatus',
      render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag>,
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
      render: (_: any, record: MR) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          <Button type="link" icon={<LinkOutlined />} href={record.mrUrl} target="_blank" rel="noopener noreferrer">
            MR链接
          </Button>
          <Popconfirm title="确认删除" description="确定要删除这个MR吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>MR管理</h1>
        <Space>
          <Select placeholder="筛选项目" style={{ width: 200 }} allowClear onChange={setFilterProject}>
            {projects.map(p => (
              <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选状态" style={{ width: 150 }} allowClear onChange={setFilterStatus}>
            {REVIEW_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增MR
          </Button>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={mrs}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal title="新增MR" open={modalVisible} onCancel={() => setModalVisible(false)} footer={null} width={800}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
            <Select placeholder="请选择项目">
              {projects.map(p => (
                <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="AR/DTS编号" name="arOrDtsNumbers" rules={[{ required: true, message: '请输入AR/DTS编号' }]}>
            <Input placeholder="请输入AR/DTS编号，多个用逗号分隔" />
          </Form.Item>
          <Form.Item label="描述" name="description" rules={[{ required: true, message: '请输入描述' }]}>
            <Input.TextArea placeholder="请输入MR描述" rows={3} />
          </Form.Item>
          <Form.Item label="MR URL" name="mrUrl" rules={[{ required: true, message: '请输入MR URL' }]}>
            <Input placeholder="请输入MR URL" />
          </Form.Item>
          <Form.Item label="MR类型" name="mrType">
            <Checkbox.Group options={BRANCH_TYPE_OPTIONS.map(opt => ({ label: opt.label, value: opt.value }))} />
          </Form.Item>
          <Form.Item label="自测结果" name="selfTestResult" rules={[{ required: true, message: '请输入自测结果' }]}>
            <Input.TextArea placeholder="请输入自测结果" rows={2} />
          </Form.Item>
          <Form.Item label="问题类型" name="problemType" rules={[{ required: true, message: '请选择问题类型' }]}>
            <Select placeholder="请选择问题类型">
              {PROBLEM_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="影响因素" name="impactFactors">
            <Checkbox.Group options={IMPACT_FACTOR_OPTIONS.map(opt => ({ label: opt.label, value: opt.value }))} />
          </Form.Item>
          <Form.Item label="计划评审日期" name="plannedReviewDate">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="评审类型" name="reviewType" rules={[{ required: true, message: '请输入评审类型' }]}>
            <Input placeholder="请输入评审类型" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="MR详情" open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={800}>
        {viewingMR && (
          <div>
            <p><strong>MR编号：</strong>MR-{viewingMR.id.slice(-6)}</p>
            <p><strong>项目：</strong>{viewingMR.project?.name || '-'}</p>
            <p><strong>AR/DTS编号：</strong>{formatArOrDtsNumbers(viewingMR.arOrDtsNumbers)}</p>
            <p><strong>描述：</strong>{viewingMR.description}</p>
            <p><strong>MR URL：</strong><a href={viewingMR.mrUrl} target="_blank" rel="noopener noreferrer">{viewingMR.mrUrl}</a></p>
            <p><strong>MR类型：</strong>{viewingMR.mrType?.map(t => formatBranchType(t)).join(', ') || '-'}</p>
            <p><strong>自测结果：</strong>{viewingMR.selfTestResult}</p>
            <p><strong>问题类型：</strong>{formatProblemType(viewingMR.problemType)}</p>
            <p><strong>影响因素：</strong>{formatImpactFactors(viewingMR.impactFactors)}</p>
            <p><strong>计划评审日期：</strong>{formatDateOnly(viewingMR.plannedReviewDate)}</p>
            <p><strong>评审类型：</strong>{viewingMR.reviewType}</p>
            <p><strong>状态：</strong><Tag color={getStatusColor(viewingMR.reviewStatus)}>{viewingMR.reviewStatus}</Tag></p>
            <p><strong>创建时间：</strong>{formatDate(viewingMR.createdAt)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default MRPage
