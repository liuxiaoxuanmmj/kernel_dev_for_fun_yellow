import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, DatePicker, Radio, Row, Col, Tooltip } from 'antd'
import { PlusOutlined, DeleteOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { mrService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'
import { usersService } from '../services/users.service'
import type { MR, Project, BranchType, ProblemTypeOption, User, MRType } from '../types'
import { BRANCH_TYPE_OPTIONS, REVIEW_STATUS_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, getStatusColor, formatBranchType, formatArOrDtsNumbers } from '../utils/formatters'

function MRPage() {
  const { user } = useAuth()
  const [mrs, setMRs] = useState<MR[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [editVisible, setEditVisible] = useState(false)
  const [viewingMR, setViewingMR] = useState<MR | null>(null)
  const [editingMR, setEditingMR] = useState<MR | null>(null)
  const [filterProject, setFilterProject] = useState<string | undefined>()
  const [filterReviewStatus, setFilterReviewStatus] = useState<string | undefined>()
  const [filterMRType, setFilterMRType] = useState<string | undefined>()
  const [filterProblemType, setFilterProblemType] = useState<string | undefined>()
  const [filterImpactFactor, setFilterImpactFactor] = useState<string | undefined>()
  const [filterStartDate, setFilterStartDate] = useState<dayjs.Dayjs | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<dayjs.Dayjs | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [form] = Form.useForm()
  const [impactFactors, setImpactFactors] = useState<string[]>([])

  // 问题类型选项
  const PROBLEM_TYPE_OPTIONS = [
    { value: '2Cbeta', label: '2Cbeta' },
    { value: 'weekly必解', label: 'weekly必解' },
    { value: '主干', label: '主干' },
    { value: '其他', label: '其他' },
  ]

  // MR类型选项
  const MR_TYPE_OPTIONS = [
    { value: 'PERFORMANCE_OPTIMIZATION', label: '性能优化' },
    { value: 'POWER_OPTIMIZATION', label: '功耗优化' },
    { value: 'FEATURE_COMPLETION', label: '功能补齐' },
    { value: 'BUGFIX', label: 'bugfix' },
    { value: 'OTHER', label: '其他' },
  ]

  useEffect(() => {
    fetchMRs()
  }, [filterProject, filterReviewStatus, filterMRType, filterProblemType, filterImpactFactor, filterStartDate, filterEndDate])

  useEffect(() => {
    fetchProjects()
    fetchUsers()
  }, [])

  const fetchMRs = async () => {
    try {
      setLoading(true)
      const data = await mrService.getAll({
        projectId: filterProject,
        reviewStatus: filterReviewStatus,
        mrType: filterMRType,
        problemType: filterProblemType,
        impactFactor: filterImpactFactor,
        startDate: filterStartDate?.toISOString(),
        endDate: filterEndDate?.toISOString(),
      })
      setMRs(data)
      // 重置到第一页
      setCurrentPage(1)
    } catch (error) {
      message.error('获取MR列表失败')
    } finally {
      setLoading(false)
    }
  }

  // 处理分页变化
  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      // 当页大小变化时，重置到第一页
      setCurrentPage(1)
    } else {
      setCurrentPage(page)
    }
    setPageSize(size)
  }

  // 计算分页数据
  const getPaginatedData = () => {
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    return mrs.slice(startIndex, endIndex)
  }

  const fetchUsers = async () => {
    try {
      const data = await usersService.getAll()
      setUsers(data)
    } catch (error) {
      message.error('获取用户列表失败')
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
    setImpactFactors([])
    setEditingMR(null)
    setModalVisible(true)
  }

  const handleView = (mr: MR) => {
    setViewingMR(mr)
    setDetailVisible(true)
  }

  const handleEdit = (mr: MR) => {
    setEditingMR(mr);
    (form as any).setFieldsValue({
      projectId: mr.projectId,
      arOrDtsNumbers: mr.arOrDtsNumbers?.join(', ') || '',
      description: mr.description,
      mrUrl: mr.mrUrl,
      branchType: mr.branchType,
      mrTypes: mr.mrTypes || [],
      selfTestResult: mr.selfTestResult,
      problemType: mr.problemType,
      impactFactors: mr.impactFactors || [],
      performanceImpact: mr.performanceImpact,
      powerImpact: mr.powerImpact,
      securityImpact: mr.securityImpact,
      plannedReviewDate: mr.plannedReviewDate ? dayjs(mr.plannedReviewDate) : null,
    });
    setImpactFactors(mr.impactFactors || []);
    setEditVisible(true);
  }

  const handleDelete = async (id: string) => {
    try {
      await mrService.delete(id)
      message.success('删除成功')
      fetchMRs()
      setEditVisible(false)
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const formImpactFactors = values.impactFactors || []
      const submitData = {
        ...values,
        arOrDtsNumbers: values.arOrDtsNumbers?.split(',').map((s: string) => s.trim()).filter((s: string) => s) || [],
        branchType: values.branchType || [],
        mrTypes: values.mrTypes || [],
        impactFactors: formImpactFactors,
        problemType: values.problemType === undefined ? null : values.problemType,
        plannedReviewDate: values.plannedReviewDate ? values.plannedReviewDate.toISOString() : null,
        performanceImpact: formImpactFactors.includes('PERFORMANCE') ? values.performanceImpact : null,
        powerImpact: formImpactFactors.includes('POWER') ? values.powerImpact : null,
        securityImpact: formImpactFactors.includes('SECURITY') ? values.securityImpact : null,
        createdBy: user?.id,
      }
      if (editingMR) {
        const updateData = {
          ...submitData,
          projectId: submitData.projectId?.toString(),
          plannedReviewDate: submitData.plannedReviewDate
        }
        await mrService.update(editingMR.id, updateData)
        message.success('编辑成功')
        setEditVisible(false)
      } else {
        await mrService.create(submitData)
        message.success('创建成功')
        setModalVisible(false)
      }
      fetchMRs()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || '操作失败'
      message.error(errorMessage)
    }
  }

  const columns = [
    {
      title: '项目',
      dataIndex: 'projectId',
      key: 'projectId',
      width: 150,
      render: (projectId: string) => {
        const project = projects.find(p => p.id === projectId)
        return project?.name || '-'
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: 200,
      render: (description: string, record: MR) => (
        <a href={record.mrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#1890ff' }}>
          {description}
        </a>
      ),
    },
    {
      title: '分支类型',
      dataIndex: 'branchType',
      key: 'branchType',
      width: 150,
      render: (types: string[]) => types?.map(t => <Tag key={t} color="blue">{formatBranchType(t)}</Tag>) || '-',
    },
    {
      title: 'MR类型',
      dataIndex: 'mrTypes',
      key: 'mrTypes',
      width: 150,
      render: (types: string[]) => {
        if (!types || types.length === 0) return '-';
        return types.map(type => {
          const option = MR_TYPE_OPTIONS.find(opt => opt.value === type);
          return <Tag key={type} color="green">{option?.label || type}</Tag>;
        });
      },
    },
    {
      title: '问题类型',
      dataIndex: 'problemType',
      key: 'problemType',
      width: 120,
      render: (type: string) => <Tag color="orange">{type || '-'}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'reviewStatus',
      key: 'reviewStatus',
      width: 120,
      render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag>,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 150,
      render: (createdBy: string, record: MR) => {
        const creator = users.find(u => u.id === createdBy);
        if (creator?.username) {
          return `${creator.username} ${createdBy}`;
        }
        return createdBy || '-';
      },
    },
    {
      title: '计划评审日期',
      dataIndex: 'plannedReviewDate',
      key: 'plannedReviewDate',
      width: 150,
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: MR) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {user?.id === record.createdBy && (
            <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1>创建评审</h1>
        <Row gutter={8} style={{ marginBottom: 16 }} align="middle">
          <Col span={3}>
            <Select placeholder="项目" style={{ width: '100%' }} allowClear onChange={setFilterProject}>
              {projects.map(p => (
                <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="状态" style={{ width: '100%' }} allowClear onChange={setFilterReviewStatus}>
              {REVIEW_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="MR类型" style={{ width: '100%' }} allowClear onChange={setFilterMRType}>
              {MR_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="问题类型" style={{ width: '100%' }} allowClear onChange={setFilterProblemType}>
              {PROBLEM_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={3}>
            <Select placeholder="影响因素" style={{ width: '100%' }} allowClear onChange={setFilterImpactFactor}>
              {IMPACT_FACTOR_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col span={3}>
            <DatePicker
              placeholder="计划评审开始日期"
              style={{ width: '100%' }}
              allowClear
              onChange={setFilterStartDate}
            />
          </Col>
          <Col span={3}>
            <DatePicker
              placeholder="计划评审结束日期"
              style={{ width: '100%' }}
              allowClear
              onChange={setFilterEndDate}
            />
          </Col>
          <Col span={3}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ width: '100%' }}>
              新增评审
            </Button>
          </Col>
        </Row>
      </div>
      <Table
        columns={columns}
        dataSource={getPaginatedData()}
        rowKey="id"
        loading={loading}
        pagination={{
          current: currentPage,
          pageSize: pageSize,
          total: mrs.length,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (total) => `共 ${total} 条`,
          onChange: handlePaginationChange,
        }}
        scroll={{
          y: 600,
        }}
      />
      <Modal title="新增评审" open={modalVisible} onCancel={() => setModalVisible(false)} footer={null} width={800}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
                <Select placeholder="请选择项目" allowClear>
                  {projects.map(p => (
                    <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="AR/DTS编号" name="arOrDtsNumbers">
                <Input placeholder="请输入AR/DTS编号，用英文逗号分割" allowClear />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="描述" name="description" rules={[{ required: true, message: '请输入描述' }]}>
            <Input.TextArea placeholder="请输入MR描述" rows={3} allowClear />
          </Form.Item>
          <Form.Item label="MR URL" name="mrUrl" rules={[{ required: true, message: '请输入MR URL' }, { pattern: /change_id=/, message: '请填写带change_id的链接' }]}>
            <Input placeholder="请输入带change_id的MR链接" allowClear />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="分支类型" name="branchType" rules={[{ required: true, message: '请选择分支类型' }]}>
                <Select placeholder="请选择分支类型" mode="multiple" allowClear>
                  {BRANCH_TYPE_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="自测结果" name="selfTestResult" rules={[{ required: true, message: '请输入自测结果' }]}>
            <Input.TextArea placeholder="请输入自测结果" rows={2} allowClear />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="问题类型" name="problemType">
                <Select placeholder="请选择问题类型" allowClear>
                  <Select.Option value="2Cbeta">2Cbeta</Select.Option>
                  <Select.Option value="weekly必解">weekly必解</Select.Option>
                  <Select.Option value="主干">主干</Select.Option>
                  <Select.Option value="其他">其他</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="影响因素" name="impactFactors">
                <Select 
                  placeholder="请选择影响因素" 
                  mode="multiple"
                  onChange={(values) => setImpactFactors(values)}
                  allowClear
                >
                  {IMPACT_FACTOR_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          {impactFactors.includes('PERFORMANCE') && (
            <Form.Item label="性能影响" name="performanceImpact">
              <Input.TextArea placeholder="请输入性能影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('POWER') && (
            <Form.Item label="功耗影响" name="powerImpact">
              <Input.TextArea placeholder="请输入功耗影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('SECURITY') && (
            <Form.Item label="安全性影响" name="securityImpact">
              <Input.TextArea placeholder="请输入安全性影响" rows={2} allowClear />
            </Form.Item>
          )}
          <Form.Item label="计划评审日期" name="plannedReviewDate">
            <DatePicker style={{ width: '100%' }} allowClear />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="编辑评审" open={editVisible} onCancel={() => setEditVisible(false)} footer={null} width={800}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
                <Select placeholder="请选择项目" allowClear>
                  {projects.map(p => (
                    <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="AR/DTS编号" name="arOrDtsNumbers">
                <Input placeholder="请输入AR/DTS编号，用英文逗号分割" allowClear />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="描述" name="description" rules={[{ required: true, message: '请输入描述' }]}>
            <Input.TextArea placeholder="请输入MR描述" rows={3} allowClear />
          </Form.Item>
          <Form.Item label="MR URL" name="mrUrl" rules={[{ required: true, message: '请输入MR URL' }, { pattern: /change_id=/, message: '请填写带change_id的链接' }]}>
            <Input placeholder="请输入带change_id的MR链接" allowClear />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="分支类型" name="branchType" rules={[{ required: true, message: '请选择分支类型' }]}>
                <Select placeholder="请选择分支类型" mode="multiple" allowClear>
                  {BRANCH_TYPE_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="自测结果" name="selfTestResult" rules={[{ required: true, message: '请输入自测结果' }]}>
            <Input.TextArea placeholder="请输入自测结果" rows={2} allowClear />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="问题类型" name="problemType">
                <Select placeholder="请选择问题类型" allowClear>
                  <Select.Option value="2Cbeta">2Cbeta</Select.Option>
                  <Select.Option value="weekly必解">weekly必解</Select.Option>
                  <Select.Option value="主干">主干</Select.Option>
                  <Select.Option value="其他">其他</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="影响因素" name="impactFactors">
                <Select 
                  placeholder="请选择影响因素" 
                  mode="multiple"
                  onChange={(values) => setImpactFactors(values)}
                  allowClear
                >
                  {IMPACT_FACTOR_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          {impactFactors.includes('PERFORMANCE') && (
            <Form.Item label="性能影响" name="performanceImpact">
              <Input.TextArea placeholder="请输入性能影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('POWER') && (
            <Form.Item label="功耗影响" name="powerImpact">
              <Input.TextArea placeholder="请输入功耗影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('SECURITY') && (
            <Form.Item label="安全性影响" name="securityImpact">
              <Input.TextArea placeholder="请输入安全性影响" rows={2} allowClear />
            </Form.Item>
          )}
          <Form.Item label="计划评审日期" name="plannedReviewDate">
            <DatePicker style={{ width: '100%' }} allowClear />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item>
                <Button type="primary" htmlType="submit" block loading={loading}>
                  保存
                </Button>
              </Form.Item>
            </Col>
            <Col span={12}>
              {editingMR && user?.id === editingMR.createdBy && (
                <Form.Item>
                  <Popconfirm title="确认删除" description="确定要删除这个MR吗？" onConfirm={() => handleDelete(editingMR.id)} okText="确定" cancelText="取消">
                    <Button danger block>
                      删除
                    </Button>
                  </Popconfirm>
                </Form.Item>
              )}
            </Col>
          </Row>
        </Form>
      </Modal>
      <Modal title="MR详情" open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={800}>
        {viewingMR && (
          <div>
            <p><strong>MR编号：</strong>MR-{viewingMR.id}</p>
            <p><strong>项目：</strong>{(() => {
              const project = projects.find(p => p.id === viewingMR.projectId)
              return project?.name || '-'  
            })()}</p>
            <p><strong>AR/DTS编号：</strong>{formatArOrDtsNumbers(viewingMR.arOrDtsNumbers)}</p>
            <p><strong>描述：</strong>{viewingMR.description}</p>
            <p><strong>MR URL：</strong><a href={viewingMR.mrUrl} target="_blank" rel="noopener noreferrer">{viewingMR.mrUrl}</a></p>
            <p><strong>分支类型：</strong>{viewingMR.branchType?.map(t => formatBranchType(t)).join(', ') || '-'}</p>
            <p><strong>MR类型：</strong>{viewingMR.mrTypes?.map(type => {
              const option = MR_TYPE_OPTIONS.find(opt => opt.value === type);
              return option?.label || type;
            }).join(', ') || '-'}</p>
            <p><strong>自测结果：</strong>{viewingMR.selfTestResult}</p>
            <p><strong>问题类型：</strong>{viewingMR.problemType || '-'}</p>
            <p><strong>影响因素：</strong>{viewingMR.impactFactors?.map(f => f === 'POWER' ? '功耗' : f === 'PERFORMANCE' ? '性能' : '安全性').join(', ') || '-'}</p>
            <p><strong>性能影响：</strong>{viewingMR.performanceImpact || '-'}</p>
            <p><strong>功耗影响：</strong>{viewingMR.powerImpact || '-'}</p>
            <p><strong>安全性影响：</strong>{viewingMR.securityImpact || '-'}</p>
            <p><strong>计划评审日期：</strong>{formatDateOnly(viewingMR.plannedReviewDate)}</p>
            <p><strong>状态：</strong><Tag color={getStatusColor(viewingMR.reviewStatus)}>{viewingMR.reviewStatus}</Tag></p>
            <p><strong>创建时间：</strong>{formatDate(viewingMR.createdAt)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default MRPage
