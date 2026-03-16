import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Table, Button, Modal, Form, Input, Select, message, Space, Tag, Popconfirm, DatePicker, Row, Col } from 'antd'
import { PlusOutlined, DeleteOutlined, EyeOutlined, EditOutlined, FilterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { mrService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'
import { usersService } from '../services/users.service'
import { branchesService } from '../services/branches.service'
import { problemTagService, type ProblemTag } from '../services/problemTag.service'
import type { MR, Project, User, MRType, Branch } from '../types'
import { REVIEW_STATUS_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, getStatusColor, formatArOrDtsNumbers } from '../utils/formatters'
import './MR.css'

// 其他MR URL项的接口
interface OtherMrUrlItem {
  branchId: string
  url: string
}

function MRPage() {
  const { user } = useAuth()
  const [mrs, setMRs] = useState<MR[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [problemTags, setProblemTags] = useState<ProblemTag[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [editVisible, setEditVisible] = useState(false)
  const [viewingMR, setViewingMR] = useState<MR | null>(null)
  const [editingMR, setEditingMR] = useState<MR | null>(null)
  const [filterProject, setFilterProject] = useState<string | undefined>()
  const [filterBranch, setFilterBranch] = useState<string | undefined>()
  const [filterReviewStatus, setFilterReviewStatus] = useState<string | undefined>()
  const [filterMRType, setFilterMRType] = useState<string | undefined>()
  const [filterProblemTagIds, setFilterProblemTagIds] = useState<string[]>([])
  const [filterImpactFactor, setFilterImpactFactor] = useState<string | undefined>()
  const [filterStartDate, setFilterStartDate] = useState<dayjs.Dayjs | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<dayjs.Dayjs | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [form] = Form.useForm()
  const [impactFactors, setImpactFactors] = useState<string[]>([])
  const [otherMrUrls, setOtherMrUrls] = useState<OtherMrUrlItem[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const isFirstRender = useRef(true)
  const pendingPageReset = useRef(false)

  const MR_TYPE_OPTIONS = [
    { value: 'PERFORMANCE_OPTIMIZATION', label: '性能优化' },
    { value: 'POWER_OPTIMIZATION', label: '功耗优化' },
    { value: 'FEATURE_COMPLETION', label: '功能补齐' },
    { value: 'BUGFIX', label: 'bugfix' },
    { value: 'OTHER', label: '其他' },
  ]

  // 初始加载数据
  useEffect(() => {
    fetchMRs(1, pageSize)
    isFirstRender.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 筛选条件变化时重置到第一页并重新获取数据
  useEffect(() => {
    // 跳过首次渲染，避免重复请求
    if (isFirstRender.current) {
      return
    }
    // 重置到第一页并获取数据
    setCurrentPage(1)
    fetchMRs(1, pageSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterProject, filterBranch, filterReviewStatus, filterMRType, filterProblemTagIds, filterImpactFactor, filterStartDate, filterEndDate])

  // 分页变化时获取数据（仅页码或页大小变化时）
  useEffect(() => {
    // 跳过首次渲染，由上面的初始加载处理
    if (isFirstRender.current) {
      return
    }
    fetchMRs(currentPage, pageSize)
  }, [currentPage, pageSize])

  useEffect(() => {
    fetchProjects()
    fetchUsers()
    fetchBranches()
    fetchProblemTags()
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

  const fetchMRs = async (page = currentPage, size = pageSize) => {
    try {
      setLoading(true)
      const result = await mrService.getAll({
        projectId: filterProject,
        branchId: filterBranch,
        reviewStatus: filterReviewStatus,
        mrType: filterMRType,
        problemTagIds: filterProblemTagIds.length > 0 ? filterProblemTagIds : undefined,
        impactFactor: filterImpactFactor,
        startDate: filterStartDate?.toISOString(),
        endDate: filterEndDate?.toISOString(),
        page,
        pageSize: size,
      })
      setMRs(result.data)
      setTotal(result.total)
      setCurrentPage(result.page)
    } catch (error) {
      message.error('获取MR列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchProblemTags = async () => {
    try {
      const result = await problemTagService.getProblemTags({ pageSize: 1000 })
      setProblemTags(result.data)
    } catch (error) {
      message.error('获取问题标签列表失败')
    }
  }

  // 搜索问题标签（带防抖）
  const handlePaginationChange = (page: number, size: number) => {
    // 注意：不要在这里直接调用 fetchMRs
    // 因为 setCurrentPage 和 setPageSize 会触发 useEffect（第65-68行）自动获取数据
    setCurrentPage(page)
    setPageSize(size)
  }

  const fetchUsers = async () => {
    try {
      const data = await usersService.getAll()
      setUsers(data)
    } catch (error) {
      message.error('获取用户列表失败')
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
    setOtherMrUrls([])
    setEditingMR(null)
    setModalVisible(true)
  }

  const handleView = (mr: MR) => {
    setViewingMR(mr)
    setDetailVisible(true)
  }

  const handleEdit = (mr: MR) => {
    setEditingMR(mr);
    
    // 转换 otherMrUrls 为数组格式
    const otherMrUrlsArray: OtherMrUrlItem[] = []
    if (mr.otherMrUrls) {
      for (const [branchId, url] of Object.entries(mr.otherMrUrls)) {
        otherMrUrlsArray.push({ branchId, url })
      }
    }
    
    (form as any).setFieldsValue({
      projectId: mr.projectId,
      arOrDtsNumbers: mr.arOrDtsNumbers?.join(', ') || '',
      description: mr.description,
      mrUrl: mr.mrUrl,
      mrTypes: mr.mrTypes || [],
      selfTestResult: mr.selfTestResult,
      problemTagIds: mr.problemTagIds || [],
      impactFactors: mr.impactFactors || [],
      performanceImpact: mr.performanceImpact,
      powerImpact: mr.powerImpact,
      securityImpact: mr.securityImpact,
      compatibilityImpact: mr.compatibilityImpact,
      consistencyImpact: mr.consistencyImpact,
      plannedReviewDate: mr.plannedReviewDate ? dayjs(mr.plannedReviewDate) : null,
    });
    setImpactFactors(mr.impactFactors || []);
    setOtherMrUrls(otherMrUrlsArray);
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
      
      // 校验其他分支MR：如果添加了行，必须填写MR链接
      for (let i = 0; i < otherMrUrls.length; i++) {
        const item = otherMrUrls[i]
        if (item.branchId && !item.url.trim()) {
          message.error(`其他分支MR第${i + 1}行：请填写MR链接`)
          return
        }
      }
      
      // 校验必须包含hmcc分支的MR链接
      const hmccBranch = branches.find(b => b.name === 'hmcc')
      if (hmccBranch) {
        const hasHmccMr = otherMrUrls.some(item => item.branchId === hmccBranch.id && item.url.trim())
        if (!hasHmccMr) {
          message.error('必须填写hmcc分支的MR链接')
          return
        }
      }
      
      // 转换 otherMrUrls 为对象格式 { [branchId]: url }
      const otherMrUrlsObj: Record<string, string> = {}
      for (const item of otherMrUrls) {
        if (item.branchId && item.url) {
          otherMrUrlsObj[item.branchId] = item.url
        }
      }
      
      const submitData = {
        ...values,
        arOrDtsNumbers: values.arOrDtsNumbers?.split(',').map((s: string) => s.trim()).filter((s: string) => s) || [],
        mrTypes: values.mrTypes || [],
        otherMrUrls: otherMrUrlsObj,
        impactFactors: formImpactFactors,
        problemTagIds: values.problemTagIds || [],
        plannedReviewDate: values.plannedReviewDate ? values.plannedReviewDate.toISOString() : null,
        performanceImpact: formImpactFactors.includes('PERFORMANCE') ? values.performanceImpact : null,
        powerImpact: formImpactFactors.includes('POWER') ? values.powerImpact : null,
        securityImpact: formImpactFactors.includes('SECURITY') ? values.securityImpact : null,
        compatibilityImpact: formImpactFactors.includes('COMPATIBILITY') ? values.compatibilityImpact : null,
        consistencyImpact: formImpactFactors.includes('CONSISTENCY') ? values.consistencyImpact : null,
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

  const handleAddOtherMrUrl = () => {
    setOtherMrUrls([...otherMrUrls, { branchId: '', url: '' }])
  }

  const handleRemoveOtherMrUrl = (index: number) => {
    const newUrls = [...otherMrUrls]
    newUrls.splice(index, 1)
    setOtherMrUrls(newUrls)
  }

  const handleOtherMrUrlBranchChange = (index: number, branchId: string) => {
    const newUrls = [...otherMrUrls]
    newUrls[index] = { ...newUrls[index], branchId }
    setOtherMrUrls(newUrls)
  }

  const handleOtherMrUrlChange = (index: number, url: string) => {
    const newUrls = [...otherMrUrls]
    newUrls[index] = { ...newUrls[index], url }
    setOtherMrUrls(newUrls)
  }

  // 获取可用于其他MR URL的分支（排除hione_dev）
  const getAvailableBranchesForOtherMr = () => {
    return branches.filter(b => b.status === 'ACTIVE' && b.name !== 'hione_dev')
  }

  // 获取已被其他MR URL使用的分支ID
  const getUsedBranchIds = () => {
    return otherMrUrls.map(item => item.branchId).filter(id => id)
  }

  // 获取问题标签名称
  const getProblemTagNames = (tagIds: string[] | undefined) => {
    if (!tagIds || tagIds.length === 0) return '-'
    return tagIds.map(id => {
      const tag = problemTags.find(t => t.id === id)
      return tag?.name || id
    })
  }

  const columns = [
    {
      title: '项目',
      dataIndex: 'projectId',
      key: 'projectId',
      width: 120,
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
        <a href={record.mrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb' }}>
          {description}
        </a>
      ),
    },
    {
      title: '分支',
      dataIndex: 'branchIds',
      key: 'branchIds',
      width: 150,
      render: (branchIds: string[]) => {
        if (!branchIds || branchIds.length === 0) return '-'
        return branchIds.map(id => {
          const branch = branches.find(b => b.id === id)
          return branch ? <Tag key={id} color="blue">{branch.name}</Tag> : null
        })
      },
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
      title: '问题标签',
      dataIndex: 'problemTagIds',
      key: 'problemTagIds',
      width: 200,
      render: (tagIds: string[]) => {
        if (!tagIds || tagIds.length === 0) return '-';
        return (
          <Space size="small" wrap>
            {tagIds.map(id => {
              const tag = problemTags.find(t => t.id === id);
              return <Tag key={id} color="orange">{tag?.name || id}</Tag>;
            })}
          </Space>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'reviewStatus',
      key: 'reviewStatus',
      width: 100,
      render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag>,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 150,
      render: (createdBy: string, record: MR) => {
        const creator = (record as any).User;
        if (creator) {
          return `${creator.username} ${creator.id}`;
        }
        return createdBy || '-';
      },
    },
    {
      title: '计划评审日期',
      dataIndex: 'plannedReviewDate',
      key: 'plannedReviewDate',
      width: 130,
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right' as const,
      render: (_: any, record: MR) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {(user?.role === 'ADMINISTRATOR' || user?.id === record.createdBy) && (
            <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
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
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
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
      <p className="empty-state-description">系统中还没有评审记录，点击下方按钮创建第一个评审</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增评审</span>
      </button>
    </div>
  )

  return (
    <div className={`mr-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="mr-header">
        <div className="mr-header-left">
          <svg className="mr-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="mr-title">创建评审</h1>
        </div>
        <div className="mr-header-actions">
          <button className="add-mr-btn" onClick={handleAdd}>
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
            <Select placeholder="项目" style={{ width: '100%' }} allowClear onChange={setFilterProject}>
              {projects.map(p => (
                <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="分支" style={{ width: '100%' }} allowClear onChange={setFilterBranch}>
              {branches.filter(b => b.status === 'ACTIVE').map(b => (
                <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="状态" style={{ width: '100%' }} allowClear onChange={setFilterReviewStatus}>
              {REVIEW_STATUS_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="MR类型" style={{ width: '100%' }} allowClear onChange={setFilterMRType}>
              {MR_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select
              placeholder="问题标签"
              style={{ width: '100%' }}
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="children"
              onChange={(values) => setFilterProblemTagIds((values as string[]) || [])}
              value={filterProblemTagIds}
              maxTagCount="responsive"
            >
              {problemTags.map(tag => (
                <Select.Option key={tag.id} value={tag.id}>
                  {tag.name}
                </Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <Select placeholder="影响因素" style={{ width: '100%' }} allowClear onChange={setFilterImpactFactor}>
              {IMPACT_FACTOR_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </div>
          <div className="filter-item">
            <DatePicker
              placeholder="计划评审开始日期"
              style={{ width: '100%' }}
              allowClear
              onChange={setFilterStartDate}
            />
          </div>
          <div className="filter-item">
            <DatePicker
              placeholder="计划评审结束日期"
              style={{ width: '100%' }}
              allowClear
              onChange={setFilterEndDate}
            />
          </div>
        </div>
      </div>

      <div className="mr-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : mrs.length === 0 ? (
          renderEmptyState()
        ) : (
          <Table
            className="mr-table"
            columns={columns}
            dataSource={mrs}
            rowKey="id"
            loading={false}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{ x: 1500, y: 480 }}
            tableLayout="fixed"
          />
        )}
      </div>

      {/* 新增评审弹窗 */}
      <Modal
        className="mr-modal"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={800}
        mask={{ closable: false }}
        closable={true}
      >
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
          <Form.Item 
            label="hione_dev MR URL" 
            name="mrUrl" 
            rules={[
              { required: true, message: '请输入hione_dev MR URL' }, 
              { pattern: /change_id=/, message: '请填写带change_id的链接' }
            ]}
          >
            <Input placeholder="请输入带change_id的hione_dev MR链接" allowClear />
          </Form.Item>
          
          {/* 其他MR URL */}
          <Form.Item label={<span>其他分支MR <span style={{ color: '#ff4d4f' }}>*</span></span>}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {otherMrUrls.map((item, index) => {
                const usedBranchIds = getUsedBranchIds()
                return (
                  <div key={index} style={{ display: 'flex', gap: 8, width: '100%' }}>
                    <Select
                      value={item.branchId || undefined}
                      onChange={(value) => handleOtherMrUrlBranchChange(index, value)}
                      placeholder="选择分支"
                      style={{ width: 180, flexShrink: 0 }}
                      allowClear
                    >
                      {getAvailableBranchesForOtherMr().map(b => (
                        <Select.Option 
                          key={b.id} 
                          value={b.id}
                          disabled={usedBranchIds.includes(b.id) && b.id !== item.branchId}
                        >
                          {b.name}
                        </Select.Option>
                      ))}
                    </Select>
                    <Input
                      value={item.url}
                      onChange={(e) => handleOtherMrUrlChange(index, e.target.value)}
                      placeholder="请输入对应所选分支的MR链接"
                      style={{ flex: 1 }}
                    />
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      style={{ flexShrink: 0 }}
                      onClick={() => handleRemoveOtherMrUrl(index)}
                    />
                  </div>
                )
              })}
              <Button type="dashed" onClick={handleAddOtherMrUrl} icon={<PlusOutlined />}>
                添加其他分支MR
              </Button>
            </Space>
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="问题标签" name="problemTagIds">
                <Select 
                  placeholder="请输入关键词搜索问题标签" 
                  mode="multiple" 
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  filterOption={(input, option: any) =>
                    (option?.children as string)?.toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {problemTags.map(tag => (
                    <Select.Option key={tag.id} value={tag.id}>{tag.name}</Select.Option>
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
            <Col span={12}>
              <Form.Item label="计划评审日期" name="plannedReviewDate">
                <DatePicker style={{ width: '100%' }} allowClear />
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
          {impactFactors.includes('COMPATIBILITY') && (
            <Form.Item label="兼容性影响" name="compatibilityImpact">
              <Input.TextArea placeholder="请输入兼容性影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('CONSISTENCY') && (
            <Form.Item label="一致性影响" name="consistencyImpact">
              <Input.TextArea placeholder="请输入一致性影响" rows={2} allowClear />
            </Form.Item>
          )}
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑评审弹窗 */}
      <Modal
        className="mr-modal"
        open={editVisible}
        onCancel={() => setEditVisible(false)}
        footer={null}
        width={800}
        mask={{ closable: false }}
        closable={true}
      >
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
          <Form.Item 
            label="hione_dev MR URL" 
            name="mrUrl" 
            rules={[
              { required: true, message: '请输入hione_dev MR URL' }, 
              { pattern: /change_id=/, message: '请填写带change_id的链接' }
            ]}
          >
            <Input placeholder="请输入带change_id的hione_dev MR链接" allowClear />
          </Form.Item>
          
          {/* 其他MR URL */}
          <Form.Item label={<span>其他分支MR <span style={{ color: '#ff4d4f' }}>*</span></span>}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {otherMrUrls.map((item, index) => {
                const usedBranchIds = getUsedBranchIds()
                return (
                  <div key={index} style={{ display: 'flex', gap: 8, width: '100%' }}>
                    <Select
                      value={item.branchId || undefined}
                      onChange={(value) => handleOtherMrUrlBranchChange(index, value)}
                      placeholder="选择分支"
                      style={{ width: 180, flexShrink: 0 }}
                      allowClear
                    >
                      {getAvailableBranchesForOtherMr().map(b => (
                        <Select.Option 
                          key={b.id} 
                          value={b.id}
                          disabled={usedBranchIds.includes(b.id) && b.id !== item.branchId}
                        >
                          {b.name}
                        </Select.Option>
                      ))}
                    </Select>
                    <Input
                      value={item.url}
                      onChange={(e) => handleOtherMrUrlChange(index, e.target.value)}
                      placeholder="请输入对应所选分支的MR链接"
                      style={{ flex: 1 }}
                    />
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      style={{ flexShrink: 0 }}
                      onClick={() => handleRemoveOtherMrUrl(index)}
                    />
                  </div>
                )
              })}
              <Button type="dashed" onClick={handleAddOtherMrUrl} icon={<PlusOutlined />}>
                添加其他分支MR
              </Button>
            </Space>
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="问题标签" name="problemTagIds">
                <Select 
                  placeholder="请输入关键词搜索问题标签" 
                  mode="multiple" 
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  filterOption={(input, option: any) =>
                    (option?.children as string)?.toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {problemTags.map(tag => (
                    <Select.Option key={tag.id} value={tag.id}>{tag.name}</Select.Option>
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
            <Col span={12}>
              <Form.Item label="计划评审日期" name="plannedReviewDate">
                <DatePicker style={{ width: '100%' }} allowClear />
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
          {impactFactors.includes('COMPATIBILITY') && (
            <Form.Item label="兼容性影响" name="compatibilityImpact">
              <Input.TextArea placeholder="请输入兼容性影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('CONSISTENCY') && (
            <Form.Item label="一致性影响" name="consistencyImpact">
              <Input.TextArea placeholder="请输入一致性影响" rows={2} allowClear />
            </Form.Item>
          )}
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item>
                <Button type="primary" htmlType="submit" block loading={loading}>
                  保存
                </Button>
              </Form.Item>
            </Col>
            <Col span={12}>
              {editingMR && (user?.role === 'ADMINISTRATOR' || user?.id === editingMR.createdBy) && (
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

      {/* 详情弹窗 */}
      <Modal
        className="mr-modal"
        title="MR详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={800}
      >
        {viewingMR && (
          <div className="mr-detail">
            <div className="mr-detail-item">
              <div className="mr-detail-label">MR编号</div>
              <div className="mr-detail-value">MR-{viewingMR.id}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">项目</div>
              <div className="mr-detail-value">
                {(() => {
                  const project = projects.find(p => p.id === viewingMR.projectId)
                  return project?.name || '-'  
                })()}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">AR/DTS编号</div>
              <div className="mr-detail-value">{formatArOrDtsNumbers(viewingMR.arOrDtsNumbers)}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">描述</div>
              <div className="mr-detail-value">{viewingMR.description}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">hione_dev MR链接</div>
              <div className="mr-detail-value">
                <a href={viewingMR.mrUrl} target="_blank" rel="noopener noreferrer" className="mr-detail-link">
                  {viewingMR.mrUrl}
                </a>
              </div>
            </div>
            {viewingMR.otherMrUrls && Object.keys(viewingMR.otherMrUrls).length > 0 && (
              <div className="mr-detail-item">
                <div className="mr-detail-label">其他分支MR</div>
                <div className="mr-detail-value">
                  {Object.entries(viewingMR.otherMrUrls).map(([branchId, url]) => {
                    const branch = branches.find(b => b.id === branchId)
                    return (
                      <div key={branchId} style={{ marginBottom: 8 }}>
                        <Tag color="blue">{branch?.name || branchId}</Tag>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="mr-detail-link" style={{ marginLeft: 8 }}>
                          {url}
                        </a>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="mr-detail-item">
              <div className="mr-detail-label">分支</div>
              <div className="mr-detail-value">
                {viewingMR.branchIds?.map(id => {
                  const branch = branches.find(b => b.id === id)
                  return branch?.name || id
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">MR类型</div>
              <div className="mr-detail-value">
                {viewingMR.mrTypes?.map(type => {
                  const option = MR_TYPE_OPTIONS.find(opt => opt.value === type);
                  return option?.label || type;
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">自测结果</div>
              <div className="mr-detail-value">{viewingMR.selfTestResult}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">问题标签</div>
              <div className="mr-detail-value">
                {viewingMR.problemTagIds && viewingMR.problemTagIds.length > 0 ? (
                  <Space size="small" wrap>
                    {viewingMR.problemTagIds.map(id => {
                      const tag = problemTags.find(t => t.id === id);
                      return <Tag key={id} color="orange">{tag?.name || id}</Tag>;
                    })}
                  </Space>
                ) : '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">影响因素</div>
              <div className="mr-detail-value">
                {viewingMR.impactFactors?.map(f => {
                  const option = IMPACT_FACTOR_OPTIONS.find(opt => opt.value === f)
                  return option?.label || f
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">性能影响</div>
              <div className="mr-detail-value">{viewingMR.performanceImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">功耗影响</div>
              <div className="mr-detail-value">{viewingMR.powerImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">安全性影响</div>
              <div className="mr-detail-value">{viewingMR.securityImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">兼容性影响</div>
              <div className="mr-detail-value">{viewingMR.compatibilityImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">一致性影响</div>
              <div className="mr-detail-value">{viewingMR.consistencyImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">计划评审日期</div>
              <div className="mr-detail-value">{formatDateOnly(viewingMR.plannedReviewDate)}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">状态</div>
              <div className="mr-detail-value">
                <Tag color={getStatusColor(viewingMR.reviewStatus)}>{viewingMR.reviewStatus}</Tag>
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">创建时间</div>
              <div className="mr-detail-value">{formatDate(viewingMR.createdAt)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default MRPage
