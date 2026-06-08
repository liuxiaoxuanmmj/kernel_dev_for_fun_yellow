import { useState, useRef, useEffect, useMemo } from 'react'
import { 
  Button, 
  Tag, 
  Modal, 
  Form, 
  Input, 
  Select, 
  message, 
  Tooltip,
  Flex,
  Empty,
  Popconfirm
} from 'antd'
import { 
  PlusOutlined, 
  ReloadOutlined, 
  EditOutlined, 
  DeleteOutlined,
  UnorderedListOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { ProTable } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import testCasesService, { 
  CustomTestCase, 
  CreateCustomTestCaseRequest,
  TestCase,
} from '../services/testCases.service'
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
  const actionRef = useRef<ActionType>(null)
  
  // 列显示状态管理
  const [columnsStateMap, setColumnsStateMap] = useState<Record<string, { show: boolean; fixed?: 'left' | 'right' }>>({})
  
  const columnsState = useMemo(() => ({
    value: columnsStateMap,
    onChange: (map: Record<string, { show: boolean; fixed?: 'left' | 'right' }>) => {
      setTimeout(() => setColumnsStateMap(map), 0);
    },
  }), [columnsStateMap]);
  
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

  const customColumns: ProColumns<CustomTestCase>[] = [
    {
      title: '用例名称',
      dataIndex: 'name',
      key: 'name',
      width: '15%',
      ellipsis: true,
      filteredValue: customSearchKeyword ? [customSearchKeyword] : null,
      filterDropdown: (props: any) => (
        <TextFilterDropdown
          {...props}
          placeholder="搜索用例名称"
          minLength={1}
          onChange={(v) => {
            setCustomSearchKeyword(v)
            setTimeout(() => actionRef.current?.reload(), 0);
          }}
        />
      ),
      filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
    },
    {
      title: '套件名称',
      dataIndex: 'suite_name',
      key: 'suite_name',
      width: '12%',
      ellipsis: true,
    },
    {
      title: '测试类型',
      dataIndex: 'test_type',
      key: 'test_type',
      width: '12%',
      filteredValue: customFilterType.length > 0 ? customFilterType : null,
      filterDropdown: (props: any) => (
        <MultiSelectFilterDropdown
          {...props}
          options={flatTestTypeOptions}
          placeholder="搜索测试类型"
          onChange={(v) => {
            setCustomFilterType(v)
            setTimeout(() => actionRef.current?.reload(), 0);
          }}
        />
      ),
      filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
      render: (test_type: string) => (
        <Tag color="blue">{getTestTypeLabel(test_type)}</Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: '15%',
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
      width: '8%',
      render: (created_by: string) => created_by || '系统',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '12%',
      render: (created_at: string) => new Date(created_at).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'actions',
      width: '10%',
      fixed: 'right',
      render: (_, record: CustomTestCase) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditClick(record)}
            size="small"
            style={{ padding: '0 2px' }}
          />
          <Popconfirm
            title="确定删除此测试用例吗？"
            onConfirm={() => handleDeleteCase(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              icon={<DeleteOutlined />}
              danger
              size="small"
              style={{ padding: '0 2px' }}
            />
          </Popconfirm>
        </div>
      ),
    },
  ]

  const cidaColumns: ProColumns<TestCase>[] = [
    {
      title: '用例名称',
      dataIndex: 'test_case_name',
      key: 'test_case_name',
      width: '18%',
      ellipsis: true,
      filteredValue: cidaSearchKeyword ? [cidaSearchKeyword] : null,
      filterDropdown: (props: any) => (
        <TextFilterDropdown
          {...props}
          placeholder="搜索用例名称"
          minLength={1}
          onChange={(v) => {
            setCidaSearchKeyword(v)
            setTimeout(() => actionRef.current?.reload(), 0);
          }}
        />
      ),
      filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
    },
    {
      title: '简称',
      dataIndex: 'name',
      key: 'name',
      width: '8%',
      ellipsis: true,
    },
    {
      title: '套件名称',
      dataIndex: 'suite_name',
      key: 'suite_name',
      width: '12%',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: '10%',
      render: (category: string) => <Tag color="purple">{category}</Tag>,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: '7%',
      filteredValue: cidaFilterPriority.length > 0 ? cidaFilterPriority : null,
      filterDropdown: (props: any) => (
        <MultiSelectFilterDropdown
          {...props}
          options={priorityOptions}
          placeholder="搜索优先级"
          showSearch={false}
          onChange={(v) => {
            setCidaFilterPriority(v)
            setTimeout(() => actionRef.current?.reload(), 0);
          }}
        />
      ),
      filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
      render: (priority: string) => (
        <Tag color={priorityColors[priority] || 'default'}>{priority}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '7%',
      filteredValue: cidaFilterStatus.length > 0 ? cidaFilterStatus : null,
      filterDropdown: (props: any) => (
        <MultiSelectFilterDropdown
          {...props}
          options={statusOptions}
          placeholder="搜索状态"
          showSearch={false}
          onChange={(v) => {
            setCidaFilterStatus(v)
            setTimeout(() => actionRef.current?.reload(), 0);
          }}
        />
      ),
      filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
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
      width: '15%',
      ellipsis: true,
      render: (description: string) => (
        <Tooltip title={description || '无'}>
          <span>{description || '无'}</span>
        </Tooltip>
      ),
    },
  ]
  
  // 初始化列显示状态
  useEffect(() => {
    if (activeTab === 'custom') {
      setColumnsStateMap({
        name: { show: true, fixed: 'left' },
        suite_name: { show: true },
        test_type: { show: true },
        description: { show: true },
        created_by: { show: true },
        created_at: { show: true },
        actions: { show: true, fixed: 'right' },
      })
    } else {
      setColumnsStateMap({
        test_case_name: { show: true, fixed: 'left' },
        name: { show: true },
        suite_name: { show: true },
        category: { show: true },
        priority: { show: true },
        status: { show: true },
        description: { show: true },
      })
    }
  }, [activeTab])

  return (
    <div className="test-cases-page">
      <ProTable
        columns={(activeTab === 'custom' ? customColumns : cidaColumns) as any}
        actionRef={actionRef}
        rowKey={(activeTab === 'custom' ? 'id' : 'test_case_id') as any}
        size="small"
        columnsState={columnsState}
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UnorderedListOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>测试用例</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params;
          try {
            await fetchTestCases();
            const data = activeTab === 'custom' ? filteredCustomCases : filteredCidaCases;
            const start = (current - 1) * pageSize;
            const end = start + pageSize;
            return {
              data: data.slice(start, end),
              total: data.length,
              success: true,
            } as any;
          } catch (error) {
            message.error('查询失败');
            return { data: [], total: 0, success: false } as any;
          }
        }}
        toolBarRender={() => [
          <Flex key="toolbar" gap="small" wrap="wrap" align="center">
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
            {activeTab === 'custom' ? (
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={() => setCreateModalVisible(true)}
                style={{ borderRadius: 6, backgroundColor: '#1890ff' }}
              >
                添加自定义测试用例
              </Button>
            ) : (
              <Button 
                type="primary" 
                icon={<ReloadOutlined />}
                onClick={syncFromCIDA}
                loading={syncingCIDA}
                style={{ borderRadius: 6, backgroundColor: '#1890ff' }}
              >
                同步CIDA用例
              </Button>
            )}
          </Flex>,
        ]}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          pageSizeOptions: ['10', '20', '50', '100'],
          pageSize: 100,
        }}
        search={false}
        options={{
          reload: true,
          density: true,
          setting: true,
        }}
      />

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
