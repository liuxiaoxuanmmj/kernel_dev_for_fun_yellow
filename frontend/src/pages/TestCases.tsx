import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react'
import { 
  Card, 
  Button, 
  Table, 
  Tag, 
  Modal, 
  Form, 
  Input, 
  Select, 
  message, 
  Empty,
  Popconfirm,
  Tooltip,
  Spin
} from 'antd'
import { 
  PlusOutlined, 
  ReloadOutlined, 
  EditOutlined, 
  DeleteOutlined,
  FilterOutlined
} from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import testCasesService, { 
  CustomTestCase, 
  CreateCustomTestCaseRequest,
  TestCase,
} from '../services/testCases.service'
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn'
import { TextFilterDropdown } from '../components/TextFilterDropdown'
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown'

const { Option } = Select
const { useForm } = Form

const testTypeOptions = [
  { label: '功能测试 - 内核功能', options: [
    { value: 'KERNEL_FUNC_MEMORY', label: '内存' },
    { value: 'KERNEL_FUNC_STORAGE', label: '存储' },
    { value: 'KERNEL_FUNC_NETWORK', label: '网络' },
    { value: 'KERNEL_FUNC_DRIVER', label: '驱动&驱动框架' },
    { value: 'KERNEL_FUNC_SCHEDULE', label: '调度' },
    { value: 'KERNEL_FUNC_POWER', label: '功耗' },
    { value: 'KERNEL_FUNC_DFX', label: 'DFX' },
    { value: 'KERNEL_FUNC_SECURITY', label: '安全' },
    { value: 'KERNEL_FUNC_MICROKERNEL', label: '微核' },
  ]},
  { label: '功能测试 - 整机功能', options: [
    { value: 'SYSTEM_FUNC_GENERAL', label: '通用' },
  ]},
  { label: '性能测试 - 微观性能', options: [
    { value: 'MICRO_PERF_HMBENCHMARK', label: 'hmbenchmark' },
    { value: 'MICRO_PERF_MUSL_BENCHMARK', label: 'musl-benchmark' },
    { value: 'MICRO_PERF_LMBENCH', label: 'lmbench' },
    { value: 'MICRO_PERF_NETPERF', label: 'netperf' },
    { value: 'MICRO_PERF_FIO', label: 'fio' },
    { value: 'MICRO_PERF_FS_MARK', label: 'fs-mark' },
    { value: 'MICRO_PERF_IOZONE', label: 'iozone' },
    { value: 'MICRO_PERF_IPERF', label: 'iperf' },
    { value: 'MICRO_PERF_LIBMICRO', label: 'libmicro' },
    { value: 'MICRO_PERF_SYSBENCH', label: 'sysbench' },
    { value: 'MICRO_PERF_RT_TESTS', label: 'rt-tests' },
    { value: 'MICRO_PERF_MIMALLOC_BENCH', label: 'mimalloc-bench-master' },
    { value: 'MICRO_PERF_LIBC_BENCH', label: 'libc-bench' },
    { value: 'MICRO_PERF_VIRTUALIZATION', label: '虚拟化微观性能' },
  ]},
  { label: '性能测试 - 整机性能', options: [
    { value: 'SYSTEM_PERF_STORAGE_AGING', label: '存储老化模型' },
    { value: 'SYSTEM_PERF_LONG_RELOAD', label: '长时重载模型' },
    { value: 'SYSTEM_PERF_DYNAMIC', label: '动态性能模型' },
    { value: 'SYSTEM_PERF_STATIC', label: '静态性能模型' },
    { value: 'SYSTEM_PERF_MEMORY_NOISE', label: '内存底噪模型' },
    { value: 'SYSTEM_PERF_LOAD_REDUCTION', label: '降负载模型' },
    { value: 'SYSTEM_PERF_POWER_DYNAMIC', label: '动态功耗模型' },
  ]},
  { label: '稳定性测试 - 内核压测', options: [
    { value: 'KERNEL_STABILITY_STORAGE', label: '存储一致性压测' },
    { value: 'KERNEL_STABILITY_WHITEBOX', label: '全量白盒压测' },
    { value: 'KERNEL_STABILITY_MEMORY', label: '内存专项压测' },
    { value: 'KERNEL_STABILITY_NETWORK', label: '网络专项压测' },
    { value: 'KERNEL_STABILITY_DRIVER', label: '驱动&驱动框架压测' },
    { value: 'KERNEL_STABILITY_SCHEDULE', label: '调度专项压测' },
    { value: 'KERNEL_STABILITY_FILESYSTEM', label: '文件系统压测' },
  ]},
  { label: '稳定性测试 - 整机压测', options: [
    { value: 'SYSTEM_STABILITY_KINGKONG', label: 'kingkong' },
    { value: 'SYSTEM_STABILITY_MTBF', label: 'MTBF' },
    { value: 'SYSTEM_STABILITY_REBOOT', label: '开关机' },
    { value: 'SYSTEM_STABILITY_SLEEP_WAKE', label: '休眠唤醒' },
  ]},
  { label: '兼容性测试 - 开源兼容', options: [
    { value: 'COMPAT_OPEN_SOURCE_XTS', label: 'XTS' },
    { value: 'COMPAT_OPEN_SOURCE_LIBC_TEST', label: 'libc-test' },
    { value: 'COMPAT_OPEN_SOURCE_VTS_LTP', label: 'VTS-ltp' },
  ]},
  { label: '兼容性测试 - HM-KCTS', options: [
    { value: 'HMKCTS_MEMORY', label: '内存' },
    { value: 'HMKCTS_STORAGE', label: '存储' },
    { value: 'HMKCTS_NETWORK', label: '网络' },
    { value: 'HMKCTS_DRIVER', label: '驱动&驱动框架' },
    { value: 'HMKCTS_SCHEDULE', label: '调度' },
    { value: 'HMKCTS_POWER', label: '功耗' },
    { value: 'HMKCTS_DFX', label: 'DFX' },
    { value: 'HMKCTS_SECURITY', label: '安全' },
    { value: 'HMKCTS_MICROKERNEL', label: '微核' },
  ]},
  { label: '兼容性测试 - 应用兼容性', options: [
    { value: 'APP_COMPAT_DONGHU', label: '东湖黑花闪测试' },
  ]},
  { label: '可靠性测试', options: [
    { value: 'RHONGMENG_GENERAL', label: 'rHongmeng' },
  ]},
  { label: '安全测试 - syzkaller', options: [
    { value: 'SYZKALLER_HM_FUZZ_TEST', label: 'hm-fuzz-test' },
    { value: 'SYZKALLER_HM_SYZKALLER', label: 'hm-syzkaller' },
  ]},
  { label: '安全测试 - 其他', options: [
    { value: 'DT_FUZZ_GENERAL', label: 'dt-fuzz' },
    { value: 'TRINITY_GENERAL', label: 'trinity' },
    { value: 'COCCINELLE_GENERAL', label: 'coccinelle' },
  ]},
]

// 扁平化的测试类型选项，用于 MultiSelectFilterDropdown
const flatTestTypeOptions = testTypeOptions.flatMap(group =>
  group.options.map(opt => ({ value: opt.value, label: `${opt.label} (${group.label})` }))
)

const priorityOptions = [
  { value: 'P0', label: 'P0' },
  { value: 'P1', label: 'P1' },
  { value: 'P2', label: 'P2' },
  { value: 'P3', label: 'P3' },
]

const statusOptions = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '禁用' },
  { value: 'deprecated', label: '已废弃' },
]

// 生成内嵌筛选图标的列标题（与评审管理页面一致）
function filterTitle(label: string, filter: { toggle: () => void; filterIconNode: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span>{label}</span>
      <span
        role="img"
        aria-label="filter"
        style={{ cursor: 'pointer' }}
        onClick={(e) => { e.stopPropagation(); filter.toggle(); }}
      >
        {filter.filterIconNode}
      </span>
    </div>
  )
}

const priorityColors: Record<string, string> = {
  'P0': 'red',
  'P1': 'orange',
  'P2': 'yellow',
  'P3': 'green',
}

const statusColors: Record<string, string> = {
  'active': 'green',
  'inactive': 'gray',
  'deprecated': 'red',
}

const TestCasesPage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [customTestCases, setCustomTestCases] = useState<CustomTestCase[]>([])
  const [cidaTestCases, setCidaTestCases] = useState<TestCase[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [syncingCIDA, setSyncingCIDA] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<'custom' | 'cida'>('custom')
  
  // 筛选状态
  const [customSearchKeyword, setCustomSearchKeyword] = useState('')
  const [customFilterType, setCustomFilterType] = useState<string[]>([])
  const [cidaSearchKeyword, setCidaSearchKeyword] = useState('')
  const [cidaFilterPriority, setCidaFilterPriority] = useState<string[]>([])
  const [cidaFilterStatus, setCidaFilterStatus] = useState<string[]>([])
  
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [editModalVisible, setEditModalVisible] = useState(false)
  const [editingCase, setEditingCase] = useState<CustomTestCase | null>(null)
  
  const [createForm] = useForm<CreateCustomTestCaseRequest>()
  const [editForm] = useForm<{ name: string; suiteName: string; command: string; description?: string }>()

  useEffect(() => {
    if (!user || (user.role !== 'ADMINISTRATOR' && user.role !== 'TESTER')) {
      message.error('您没有权限访问此页面')
      navigate('/dashboard')
      return
    }
    fetchTestCases()
  }, [user, navigate])

  const fetchTestCases = async () => {
    setLoading(true)
    try {
      const [customResponse, cidaResponse] = await Promise.all([
        testCasesService.getCustomTestCases(),
        testCasesService.getTestCases({ page: 1, page_size: 100 })
      ])
      setCustomTestCases(customResponse.test_cases || [])
      setCidaTestCases(cidaResponse.test_cases || [])
    } catch (error) {
      console.error('Error fetching test cases:', error)
      message.error('获取测试用例失败')
    } finally {
      setLoading(false)
    }
  }

  const syncFromCIDA = async () => {
    setSyncingCIDA(true)
    try {
      const result = await testCasesService.syncFromCIDA()
      message.success(`同步成功！共同步 ${result.synced_count} 个用例，新增 ${result.created_count} 个，更新 ${result.updated_count} 个`)
      await fetchTestCases()
    } catch (err) {
      console.error('Error syncing from CIDA:', err)
      message.error('同步CIDA用例失败，请重试')
    } finally {
      setSyncingCIDA(false)
    }
  }

  const handleCreateCase = async (values: CreateCustomTestCaseRequest) => {
    try {
      await testCasesService.createCustomTestCase(values)
      message.success('创建测试用例成功')
      setCreateModalVisible(false)
      createForm.resetFields()
      await fetchTestCases()
    } catch (error) {
      console.error('Error creating test case:', error)
      message.error('创建测试用例失败')
    }
  }

  const handleEditCase = async (values: { name: string; suiteName: string; command: string; description?: string }) => {
    if (!editingCase) return
    try {
      await testCasesService.updateCustomTestCase(editingCase.id, {
        name: values.name,
        suiteName: values.suiteName,
        command: values.command,
        description: values.description
      })
      message.success('更新测试用例成功')
      setEditModalVisible(false)
      editForm.resetFields()
      setEditingCase(null)
      await fetchTestCases()
    } catch (error) {
      console.error('Error updating test case:', error)
      message.error('更新测试用例失败')
    }
  }

  const handleDeleteCase = async (id: number) => {
    try {
      await testCasesService.deleteCustomTestCase(id)
      message.success('删除测试用例成功')
      await fetchTestCases()
    } catch (error) {
      console.error('Error deleting test case:', error)
      message.error('删除测试用例失败')
    }
  }

  const handleEditClick = (testCase: CustomTestCase) => {
    setEditingCase(testCase)
    editForm.setFieldsValue({
      name: testCase.name,
      suiteName: testCase.suite_name || 'default',
      command: testCase.command,
      description: testCase.description || ''
    })
    setEditModalVisible(true)
  }

  const getTestTypeLabel = (testType: string) => {
    for (const group of testTypeOptions) {
      const option = group.options.find(opt => opt.value === testType)
      if (option) return option.label
    }
    return testType
  }

  // 自定义用例筛选
  const filteredCustomCases = useMemo(() => {
    return customTestCases.filter(caseItem => {
      if (customSearchKeyword && !caseItem.name.toLowerCase().includes(customSearchKeyword.toLowerCase()) && 
          !caseItem.suite_name.toLowerCase().includes(customSearchKeyword.toLowerCase())) {
        return false
      }
      if (customFilterType.length > 0 && !customFilterType.includes(caseItem.test_type)) {
        return false
      }
      return true
    })
  }, [customTestCases, customSearchKeyword, customFilterType])

  // CIDA用例筛选
  const filteredCidaCases = useMemo(() => {
    return cidaTestCases.filter(caseItem => {
      if (cidaSearchKeyword && !caseItem.test_case_name.toLowerCase().includes(cidaSearchKeyword.toLowerCase()) &&
          !caseItem.suite_name.toLowerCase().includes(cidaSearchKeyword.toLowerCase())) {
        return false
      }
      if (cidaFilterPriority.length > 0 && !cidaFilterPriority.includes(caseItem.priority)) {
        return false
      }
      if (cidaFilterStatus.length > 0 && !cidaFilterStatus.includes(caseItem.status)) {
        return false
      }
      return true
    })
  }, [cidaTestCases, cidaSearchKeyword, cidaFilterPriority, cidaFilterStatus])

  // 自定义用例列筛选
  const customNameFilter = useControlledFilterColumn({
    filteredValue: customSearchKeyword ? [customSearchKeyword] : null,
    filterIcon: <FilterOutlined style={{ color: customSearchKeyword ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索用例名称" minLength={1} onChange={(v) => setCustomSearchKeyword(v)} />
    ),
  })

  const customTestTypeFilter = useControlledFilterColumn({
    filteredValue: customFilterType.length > 0 ? customFilterType : null,
    filterIcon: <FilterOutlined style={{ color: customFilterType.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown {...props} options={flatTestTypeOptions} placeholder="搜索测试类型" onChange={(v) => setCustomFilterType(v)} />
    ),
  })

  // CIDA用例列筛选
  const cidaNameFilter = useControlledFilterColumn({
    filteredValue: cidaSearchKeyword ? [cidaSearchKeyword] : null,
    filterIcon: <FilterOutlined style={{ color: cidaSearchKeyword ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索用例名称" minLength={1} onChange={(v) => setCidaSearchKeyword(v)} />
    ),
  })

  const cidaPriorityFilter = useControlledFilterColumn({
    filteredValue: cidaFilterPriority.length > 0 ? cidaFilterPriority : null,
    filterIcon: <FilterOutlined style={{ color: cidaFilterPriority.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown {...props} options={priorityOptions} placeholder="搜索优先级" showSearch={false} onChange={(v) => setCidaFilterPriority(v)} />
    ),
  })

  const cidaStatusFilter = useControlledFilterColumn({
    filteredValue: cidaFilterStatus.length > 0 ? cidaFilterStatus : null,
    filterIcon: <FilterOutlined style={{ color: cidaFilterStatus.length > 0 ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown {...props} options={statusOptions} placeholder="搜索状态" showSearch={false} onChange={(v) => setCidaFilterStatus(v)} />
    ),
  })

  const customColumns = [
    {
      title: filterTitle('用例名称', customNameFilter),
      dataIndex: 'name',
      key: 'name',
      width: 200,
      ellipsis: true,
      filteredValue: customNameFilter.filteredValue,
      filterDropdownProps: customNameFilter.filterDropdownProps,
      filterDropdown: customNameFilter.filterDropdown,
      filterIcon: () => null,
    },
    {
      title: '套件名称',
      dataIndex: 'suite_name',
      key: 'suite_name',
      width: 150,
      ellipsis: true,
    },
    {
      title: filterTitle('测试类型', customTestTypeFilter),
      dataIndex: 'test_type',
      key: 'test_type',
      width: 180,
      filteredValue: customTestTypeFilter.filteredValue,
      filterDropdownProps: customTestTypeFilter.filterDropdownProps,
      filterDropdown: customTestTypeFilter.filterDropdown,
      filterIcon: () => null,
      render: (test_type: string) => (
        <Tag color="blue">{getTestTypeLabel(test_type)}</Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 180,
      ellipsis: true,
      render: (description: string) => (
        <Tooltip title={description || '无'}>
          <span>{description || '无'}</span>
        </Tooltip>
      ),
    },
    {
      title: '创建人',
      dataIndex: 'created_by',
      key: 'created_by',
      width: 100,
      render: (created_by: string) => created_by || '系统',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (created_at: string) => new Date(created_at).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right' as const,
      render: (_, record: CustomTestCase) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button 
            type="text" 
            icon={<EditOutlined />} 
            onClick={() => handleEditClick(record)}
            size="small"
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除此测试用例吗？"
            onConfirm={() => handleDeleteCase(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button 
              type="text" 
              danger 
              icon={<DeleteOutlined />} 
              size="small"
            >
              删除
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ]

  const cidaColumns = [
    {
      title: filterTitle('用例名称', cidaNameFilter),
      dataIndex: 'test_case_name',
      key: 'test_case_name',
      width: 250,
      ellipsis: true,
      filteredValue: cidaNameFilter.filteredValue,
      filterDropdownProps: cidaNameFilter.filterDropdownProps,
      filterDropdown: cidaNameFilter.filterDropdown,
      filterIcon: () => null,
    },
    {
      title: '简称',
      dataIndex: 'name',
      key: 'name',
      width: 100,
      ellipsis: true,
    },
    {
      title: '套件名称',
      dataIndex: 'suite_name',
      key: 'suite_name',
      width: 150,
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (category: string) => <Tag color="purple">{category}</Tag>,
    },
    {
      title: filterTitle('优先级', cidaPriorityFilter),
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      filteredValue: cidaPriorityFilter.filteredValue,
      filterDropdownProps: cidaPriorityFilter.filterDropdownProps,
      filterDropdown: cidaPriorityFilter.filterDropdown,
      filterIcon: () => null,
      render: (priority: string) => (
        <Tag color={priorityColors[priority] || 'default'}>{priority}</Tag>
      ),
    },
    {
      title: filterTitle('状态', cidaStatusFilter),
      dataIndex: 'status',
      key: 'status',
      width: 80,
      filteredValue: cidaStatusFilter.filteredValue,
      filterDropdownProps: cidaStatusFilter.filterDropdownProps,
      filterDropdown: cidaStatusFilter.filterDropdown,
      filterIcon: () => null,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>
          {status === 'active' ? '启用' : status === 'inactive' ? '禁用' : '已废弃'}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 180,
      ellipsis: true,
      render: (description: string) => (
        <Tooltip title={description || '无'}>
          <span>{description || '无'}</span>
        </Tooltip>
      ),
    },
  ]

  return (
    <div className="test-cases-page" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>测试用例管理</h1>
          <p style={{ color: '#666' }}>管理和维护测试用例，支持自定义用例和CIDA同步用例</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {activeTab === 'custom' ? (
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => setCreateModalVisible(true)}
            >
              添加自定义测试用例
            </Button>
          ) : (
            <Button 
              type="primary" 
              icon={<ReloadOutlined />}
              onClick={syncFromCIDA}
              loading={syncingCIDA}
            >
              同步CIDA用例
            </Button>
          )}
        </div>
      </div>

      <Card style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
          <div style={{ display: 'flex', background: '#f5f5f5', borderRadius: '8px', padding: '4px' }}>
            <Button
              type={activeTab === 'custom' ? 'primary' : 'default'}
              onClick={() => setActiveTab('custom')}
              style={{ borderRadius: '6px' }}
            >
              自定义用例
            </Button>
            <Button
              type={activeTab === 'cida' ? 'primary' : 'default'}
              onClick={() => setActiveTab('cida')}
              style={{ borderRadius: '6px' }}
            >
              CIDA同步用例
            </Button>
          </div>
        </div>

        <Spin spinning={loading}>
          {activeTab === 'custom' ? (
            filteredCustomCases.length > 0 ? (
              <Table
                columns={customColumns}
                dataSource={filteredCustomCases}
                rowKey="id"
                pagination={{
                  pageSize: 100,
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
                scroll={{ x: 1100 }}
              />
            ) : (
              <Empty description="暂无自定义测试用例" />
            )
          ) : (
            filteredCidaCases.length > 0 ? (
              <Table
                columns={cidaColumns}
                dataSource={filteredCidaCases}
                rowKey="test_case_id"
                pagination={{
                  pageSize: 100,
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
                scroll={{ x: 1200 }}
              />
            ) : (
              <Empty description="暂无CIDA同步测试用例" />
            )
          )}
        </Spin>
      </Card>

      <Modal
        title="添加自定义测试用例"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false)
          createForm.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateCase}
        >
          <Form.Item
            name="testType"
            label="测试类型"
            initialValue="KERNEL_FUNC_MEMORY"
            rules={[{ required: true, message: '请选择测试类型' }]}
          >
            <Select placeholder="请选择测试类型">
              {testTypeOptions.map(group => (
                <Select.OptGroup key={group.label} label={group.label}>
                  {group.options.map(opt => (
                    <Option key={opt.value} value={opt.value}>{opt.label}</Option>
                  ))}
                </Select.OptGroup>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="name"
            label="用例名称"
            rules={[{ required: true, message: '请输入用例名称' }]}
          >
            <Input placeholder="请输入用例名称，如：文件系统一致性压测" />
          </Form.Item>
          <Form.Item
            name="suiteName"
            label="套件名称"
            rules={[{ required: true, message: '请输入套件名称' }]}
          >
            <Input placeholder="请输入套件名称，如：filesystem" />
          </Form.Item>
          <Form.Item
            name="command"
            label="测试命令"
            rules={[{ required: true, message: '请输入测试命令' }]}
          >
            <Input placeholder="请输入测试命令，如：python test_mtbf.py" />
          </Form.Item>
          <Form.Item
            name="description"
            label="用例描述"
          >
            <Input.TextArea rows={2} placeholder="请输入用例描述（可选）" />
          </Form.Item>
          <Form.Item>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button type="default" onClick={() => setCreateModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                创建用例
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑测试用例"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false)
          editForm.resetFields()
          setEditingCase(null)
        }}
        footer={null}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditCase}
        >
          <Form.Item
            label="测试类型"
          >
            <Tag color="blue">{editingCase ? getTestTypeLabel(editingCase.test_type) : ''}</Tag>
          </Form.Item>
          <Form.Item
            name="name"
            label="用例名称"
            rules={[{ required: true, message: '请输入用例名称' }]}
          >
            <Input placeholder="请输入用例名称" />
          </Form.Item>
          <Form.Item
            name="suiteName"
            label="套件名称"
            rules={[{ required: true, message: '请输入套件名称' }]}
          >
            <Input placeholder="请输入套件名称" />
          </Form.Item>
          <Form.Item
            name="command"
            label="测试命令"
            rules={[{ required: true, message: '请输入测试命令' }]}
          >
            <Input placeholder="请输入测试命令" />
          </Form.Item>
          <Form.Item
            name="description"
            label="用例描述"
          >
            <Input.TextArea rows={2} placeholder="请输入用例描述（可选）" />
          </Form.Item>
          <Form.Item>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button type="default" onClick={() => {
                setEditModalVisible(false)
                editForm.resetFields()
                setEditingCase(null)
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存修改
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default TestCasesPage
