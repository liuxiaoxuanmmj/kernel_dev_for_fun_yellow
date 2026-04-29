import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Card, Button, Spin, Alert, Table, Tag, Tree, Modal, Radio, Badge, Empty, List, Divider, Checkbox, Input, message, Form, Select, InputNumber } from 'antd'
import type { TreeDataNode } from 'antd'
import { ReloadOutlined, SendOutlined, CheckCircleFilled, MobileOutlined, CloudServerOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined, UnorderedListOutlined, DesktopOutlined, PlusOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import devicesService, { LocalDevice, RemoteDevice, DevicePoolInfo, DevicePoolDetail, Device } from '../services/devices.service'
import testCasesService, { SelectionScope } from '../services/testCases.service'
import tasksService, { TaskSubmitRequest, Task } from '../services/tasks.service'
import DevicePoolList from '../components/DevicePoolList'
import DeviceDetailModal from '../components/DeviceDetailModal'
import './TaskDispatch.css'

const { useForm } = Form

const TaskDispatchPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [deviceType, setDeviceType] = useState<'local' | 'remote' | 'virtual'>('local')
  const [localDevices, setLocalDevices] = useState<LocalDevice[]>([])
  const [devicePool, setDevicePool] = useState<DevicePoolInfo[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedDevice, setSelectedDevice] = useState<LocalDevice | RemoteDevice | null>(null)
  const [selectedDevicePool, setSelectedDevicePool] = useState<DevicePoolInfo | null>(null)
  const [deviceDetailModalVisible, setDeviceDetailModalVisible] = useState<boolean>(false)

  const [suitesByPrefix, setSuitesByPrefix] = useState<Record<string, any[]>>({})
  const [prefixesByType, setPrefixesByType] = useState<Record<string, any[]>>({})
  const [casesBySuite, setCasesBySuite] = useState<Record<string, any[]>>({})
  const [expandedKeys, setExpandedKeys] = useState<string[]>([])
  const [selectedScopes, setSelectedScopes] = useState<SelectionScope[]>([])
  const [modalVisible, setModalVisible] = useState<boolean>(false)
  const [selectedTestCaseType, setSelectedTestCaseType] = useState<string>('')
  const [treeLoading, setTreeLoading] = useState<boolean>(false)

  const [deviceModalVisible, setDeviceModalVisible] = useState<boolean>(false)
  const [selectedIpGroup, setSelectedIpGroup] = useState<string>('')

  const [taskSubmitting, setTaskSubmitting] = useState<boolean>(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [tasksLoading, setTasksLoading] = useState<boolean>(false)

  const [flashModalVisible, setFlashModalVisible] = useState<boolean>(false)
  const [enableFlash, setEnableFlash] = useState<boolean>(false)
  const [imageUrl, setImageUrl] = useState<string>('')
  const [runDuration, setRunDuration] = useState<number>(3600) // 默认1小时
  const [customCaseModalVisible, setCustomCaseModalVisible] = useState<boolean>(false)
  const [customCaseForm] = useForm()
  const [syncingCIDA, setSyncingCIDA] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const refreshAbortControllerRef = useRef<AbortController | null>(null)
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tasksPollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const syncFromCIDA = async () => {
    setSyncingCIDA(true)
    try {
      const result = await testCasesService.syncFromCIDA()
      message.success(`同步成功！共同步 ${result.synced_count} 个用例，新增 ${result.created_count} 个，更新 ${result.updated_count} 个`)
    } catch (err) {
      console.error('Error syncing from CIDA:', err)
      message.error('同步CIDA用例失败，请重试')
    } finally {
      setSyncingCIDA(false)
    }
  }

  // 虚拟设备列表
  const virtualDevices = [
    { device_id: 'Qemuhi1383', device_name: 'Qemuhi1383', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemusd6188', device_name: 'Qemusd6188', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemucharlotteoh', device_name: 'Qemucharlotteoh', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemuchangshaoh', device_name: 'Qemuchangshaoh', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemuhi1156', device_name: 'Qemuhi1156', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemuhi1172', device_name: 'Qemuhi1172', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemu2025', device_name: 'Qemu2025', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemuiot', device_name: 'Qemuiot', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemu64le', device_name: 'Qemu64le', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemu64lehyp', device_name: 'Qemu64lehyp', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
    { device_id: 'Qemu32levirt', device_name: 'Qemu32levirt', device_model: 'QEMU Virtual', ip_address: 'virtual', status: 'online' },
  ]

  const fetchDevices = async () => {
    if (refreshing) {
      return
    }

    setRefreshing(true)
    setLoading(true)
    setError(null)

    const timeoutMs = 30000
    refreshAbortControllerRef.current = new AbortController()

    refreshTimeoutRef.current = setTimeout(() => {
      if (refreshAbortControllerRef.current) {
        refreshAbortControllerRef.current.abort()
      }
      message.warning('请求超时，请稍后重试')
      setRefreshing(false)
      setLoading(false)
    }, timeoutMs)

    try {
      const [localData, poolData] = await Promise.all([
        devicesService.getLocalDevices(),
        devicesService.getDevicePool()
      ])

      if (refreshAbortControllerRef.current?.signal.aborted) {
        return
      }

      let updatedLocalDevices = localData
      
      if (localData.length > 0) {
        const deviceSns = localData.map(d => d.device_sn)
        const deviceStatuses = await devicesService.checkDevicesStatus(deviceSns)
        
        updatedLocalDevices = localData.map(device => {
          const statusInfo = deviceStatuses[device.device_sn]
          if (statusInfo) {
            if (statusInfo.in_pool && (statusInfo.status === 'BUSY' || statusInfo.status === 'busy')) {
              return {
                ...device,
                status: 'busy'
              }
            }
          }
          return device
        })
      }

      setLocalDevices(updatedLocalDevices)
      
      const remotePools = poolData.pools?.find(p => p.pool_type === 'remote')
      setDevicePool(remotePools?.device_pools || [])
    } catch (err) {
      if (refreshAbortControllerRef.current?.signal.aborted) {
        return
      }
      setError('获取设备列表失败，请重试')
      console.error('Error fetching devices:', err)
      message.error('获取设备列表失败，请检查网络连接')
    } finally {
      if (!refreshAbortControllerRef.current?.signal.aborted) {
        if (refreshTimeoutRef.current) {
          clearTimeout(refreshTimeoutRef.current)
          refreshTimeoutRef.current = null
        }
        setRefreshing(false)
        setLoading(false)
      }
      refreshAbortControllerRef.current = null
    }
  }

  const fetchTestcaseSuites = async (prefix: string) => {
    try {
      const response = await testCasesService.getTestcaseSuites(prefix)
      return response.suites || []
    } catch (err) {
      console.error('Error fetching testcase suites:', err)
      return []
    }
  }

  const fetchPrefixesByFilter = async (filter: string) => {
    setTreeLoading(true)
    try {
      const prefixResponse = await testCasesService.getTestcasePrefixes(filter)
      const matchedPrefixes = prefixResponse.prefixes || []
      setPrefixesByType(prev => ({
        ...prev,
        [filter]: matchedPrefixes
      }))
    } catch (err) {
      console.error('Error fetching prefixes by filter:', err)
    } finally {
      setTreeLoading(false)
    }
  }

  const fetchSuitesForPrefix = async (type: string, prefixName: string) => {
    try {
      const suites = await fetchTestcaseSuites(prefixName)
      const suitesWithoutCases = suites.map((suite: any) => ({
        name: suite.name,
        case_count: suite.case_count || (suite.cases?.length || 0),
        prefix: prefixName
      }))
      setSuitesByPrefix(prev => ({
        ...prev,
        [`${type}-${prefixName}`]: suitesWithoutCases
      }))
      return suitesWithoutCases
    } catch (err) {
      console.error('Error fetching suites for prefix:', err)
      return []
    }
  }

  const fetchCasesForSuite = async (type: string, prefixName: string, suiteName: string) => {
    try {
      const response = await testCasesService.getCasesBySuite(suiteName)
      const cases = response.cases || []
      const formattedCases = cases.map((c: any) => ({
        ...c,
        prefix: prefixName,
        suiteName: suiteName
      }))
      setCasesBySuite(prev => ({
        ...prev,
        [`${type}-${prefixName}-${suiteName}`]: formattedCases
      }))
      return formattedCases
    } catch (err) {
      console.error('Error fetching cases for suite:', err)
      return []
    }
  }

  const fetchTasks = useCallback(async (showLoading = true) => {
    if (showLoading) setTasksLoading(true)
    try {
      const response = await tasksService.getTasks({ page: 1, page_size: 10 })
      setTasks(response.tasks || [])
    } catch (err) {
      console.error('Error fetching tasks:', err)
    } finally {
      if (showLoading) setTasksLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDevices()
    fetchTasks()

    tasksPollingRef.current = setInterval(() => {
      fetchTasks(false)
    }, 15000)

    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current)
      }
      if (refreshAbortControllerRef.current) {
        refreshAbortControllerRef.current.abort()
      }
      if (tasksPollingRef.current) {
        clearInterval(tasksPollingRef.current)
        tasksPollingRef.current = null
      }
    }
  }, [fetchTasks])

  const memoizedCheckedKeys = useMemo(() => {
    const checkedKeys: string[] = []
    const halfCheckedKeys: string[] = []
    
    const selectedPrefixes = new Set(selectedScopes.filter(s => s.type === 'prefix').map(s => s.prefix))
    const selectedSuites = new Set(selectedScopes.filter(s => s.type === 'suite').map(s => `${s.prefix}::${s.suite}`))
    const selectedCases = new Set(selectedScopes.filter(s => s.type === 'case').map(s => s.caseId))
    
    const prefixes = prefixesByType[selectedTestCaseType] || []
    
    prefixes.forEach((prefix: any) => {
      const prefixKey = `prefix::${prefix.name}`
      const suites = suitesByPrefix[`${selectedTestCaseType}-${prefix.name}`] || []
      
      if (selectedPrefixes.has(prefix.name)) {
        checkedKeys.push(prefixKey)
        suites.forEach((suite: any) => {
          checkedKeys.push(`suite::${prefix.name}::${suite.name}`)
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`] || []
          cases.forEach((testCase: any) => {
            checkedKeys.push(`case-${testCase.test_case_id || testCase.id}`)
          })
        })
      } else {
        let hasSelectedSuite = false
        let hasUnselectedSuite = false
        
        suites.forEach((suite: any) => {
          const suiteKey = `suite::${prefix.name}::${suite.name}`
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`] || []
          
          if (selectedSuites.has(`${prefix.name}::${suite.name}`)) {
            hasSelectedSuite = true
            checkedKeys.push(suiteKey)
            cases.forEach((testCase: any) => {
              checkedKeys.push(`case-${testCase.test_case_id || testCase.id}`)
            })
          } else {
            let hasSelectedCase = false
            let hasUnselectedCase = false
            
            cases.forEach((testCase: any) => {
              const caseKey = `${testCase.test_case_id || testCase.id}`
              if (selectedCases.has(caseKey)) {
                hasSelectedCase = true
                checkedKeys.push(`case-${caseKey}`)
              } else {
                hasUnselectedCase = true
              }
            })
            
            if (hasSelectedCase && hasUnselectedCase) {
              halfCheckedKeys.push(suiteKey)
            }
            
            if (hasSelectedCase) {
              hasSelectedSuite = true
            }
            if (hasUnselectedCase || cases.length === 0) {
              hasUnselectedSuite = true
            }
          }
        })
        
        if (hasSelectedSuite && hasUnselectedSuite) {
          halfCheckedKeys.push(prefixKey)
        }
      }
    })
    
    return {
      checked: checkedKeys,
      halfChecked: halfCheckedKeys
    }
  }, [selectedScopes, prefixesByType, selectedTestCaseType, suitesByPrefix, casesBySuite])

  const memoizedTreeData = useMemo(() => {
    if (treeLoading) {
      return [{ title: '加载中...', key: 'loading', isLeaf: true }]
    }
    return (prefixesByType[selectedTestCaseType] || []).map((prefix: any) => {
      const prefixKey = `prefix::${prefix.name}`
      const suites = suitesByPrefix[`${selectedTestCaseType}-${prefix.name}`]
      const hasSuites = suites && suites.length > 0
      return {
        title: `${prefix.name} (${prefix.case_count || 0})`,
        key: prefixKey,
        isLeaf: false,
        children: hasSuites ? suites.map((suite: any) => {
          const suiteKey = `suite::${prefix.name}::${suite.name}`
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`]
          const hasCases = cases && cases.length > 0
          return {
            title: `${suite.name} (${suite.case_count || 0})`,
            key: suiteKey,
            isLeaf: false,
            children: hasCases ? cases.map((testCase: any, idx: number) => ({
              title: testCase.name,
              key: `case-${testCase.test_case_id || testCase.id || `${prefix.name}-${suite.name}-${idx}`}`,
              isLeaf: true,
            })) : [],
          }
        }) : [],
      }
    })
  }, [treeLoading, prefixesByType, selectedTestCaseType, suitesByPrefix, casesBySuite])

  const handleTaskSubmit = () => {
    if (!selectedDevice) {
      return
    }

    if (selectedScopes.length === 0) {
      return
    }

    const isLocalDevice = !('forwarder_id' in selectedDevice)
    const hasHulkTests = selectedScopes.some(s => s.prefix === 'KERNEL_STABILITY')

    if (hasHulkTests && isLocalDevice) {
      return
    }

    // 所有设备类型都显示刷机选项
    setFlashModalVisible(true)
  }

  const submitTask = async () => {
    setFlashModalVisible(false)
    setTaskSubmitting(true)

    try {
      if (selectedScopes.length === 0) {
        message.error('请选择测试用例')
        setTaskSubmitting(false)
        return
      }

      message.loading({ content: '正在获取测试用例...', key: 'loadingCases' })
      
      const casesResponse = await testCasesService.getCasesByScopes(selectedScopes)
      const formattedTestCases = casesResponse.cases.map(c => `${c.suiteName}/${c.name}`)
      
      message.destroy('loadingCases')
      
      const isRemote = 'forwarder_id' in selectedDevice! && !!selectedDevice!.forwarder_id
      const isVirtual = selectedDevice!.ip_address === 'virtual'
      const deviceType: 'local' | 'remote' = (isRemote || isVirtual) ? 'remote' : 'local'

      const taskData: TaskSubmitRequest = {
        device_id: selectedDevice!.device_id,
        device_sn: isRemote ? selectedDevice!.device_id : selectedDevice!.device_sn,
        device_model: selectedDevice!.device_model,
        device_ip: selectedDevice!.ip_address,
        test_cases: formattedTestCases,
        test_type: selectedTestCaseType,
        is_remote: isRemote || isVirtual,
        device_type: deviceType,
        created_by: user?.email || user?.username || 'unknown'
      }

      if (selectedTestCaseType.startsWith('KERNEL_STABILITY')) {
        taskData.run_duration = runDuration
      }

      if (enableFlash && imageUrl) {
        taskData.flash_options = {
          enable_flash: true,
          image_url: imageUrl
        }
      }

      const result = await tasksService.submitTask(taskData)
      
      if (result.success === false) {
        message.error(result.message || '任务提交失败')
        return
      }
      
      message.success('任务提交成功')
      navigate(`/personal-task-detail/${result.task_id}`)
    } catch (err) {
      console.error('Error submitting task:', err)
      message.error('任务提交失败')
    } finally {
      setTaskSubmitting(false)
      setEnableFlash(false)
      setImageUrl('')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'green'
      case 'offline':
        return 'red'
      case 'busy':
        return 'orange'
      default:
        return 'default'
    }
  }

  const localDeviceColumns = [
    { title: '设备SN', dataIndex: 'device_sn', key: 'device_sn' },
    { title: '设备型号', dataIndex: 'device_model', key: 'device_model' },
    { title: 'IP地址', dataIndex: 'ip_address', key: 'ip_address' },
    { title: '状态', dataIndex: 'status', key: 'status', render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag> },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: LocalDevice) => {
        const isSelected = selectedDevice?.device_id === record.device_id
        return isSelected ? (
          <button className="select-btn danger-btn" onClick={() => setSelectedDevice(null)}>
            取消选择
          </button>
        ) : (
          <button className="select-btn" disabled={record.status !== 'online'} onClick={() => setSelectedDevice(record)}>
            选择
          </button>
        )
      }
    }
  ]

  const remoteDeviceColumns = [
    { title: '设备ID', dataIndex: 'device_id', key: 'device_id' },
    { title: '设备型号', dataIndex: 'device_model', key: 'device_model' },
    { title: 'IP地址', dataIndex: 'ip_address', key: 'ip_address' },
    { title: '状态', dataIndex: 'status', key: 'status', render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag> },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: RemoteDevice) => {
        const isSelected = selectedDevice?.device_id === record.device_id
        return isSelected ? (
          <button className="select-btn danger-btn" onClick={() => {
            setSelectedDevice(null)
            setDeviceModalVisible(false)
          }}>
            取消选择
          </button>
        ) : (
          <button className="select-btn" disabled={record.status !== 'online'} onClick={() => {
            setSelectedDevice(record)
            setDeviceModalVisible(false)
          }}>
            选择
          </button>
        )
      }
    }
  ]

  const openTestCaseModal = (type: string) => {
    setSelectedTestCaseType(type)
    setExpandedKeys([])
    setModalVisible(true)
    if (!prefixesByType[type]) {
      fetchPrefixesByFilter(type)
    }
  }

  const openDeviceModal = (ip: string) => {
    setSelectedIpGroup(ip)
    setDeviceModalVisible(true)
  }

  const handleSelectDevicePool = (pool: DevicePoolInfo) => {
    setSelectedDevicePool(pool)
    setSelectedDevice({
      device_id: pool.device_model,
      device_sn: pool.device_model,
      device_model: pool.device_model,
      ip_address: 'remote',
      forwarder_id: 'pool',
    } as RemoteDevice)
  }

  const handleViewDevicePoolDetail = (pool: DevicePoolInfo) => {
    setSelectedDevicePool(pool)
    setDeviceDetailModalVisible(true)
  }

  const handleSelectDeviceFromPool = (device: Device) => {
    setSelectedDevice({
      device_id: device.device_id,
      device_sn: device.device_sn,
      device_model: device.device_model,
      ip_address: device.ip_address,
      forwarder_id: device.forwarder_id,
    } as RemoteDevice)
    setDeviceDetailModalVisible(false)
  }

  const openCustomCaseModal = () => {
    setCustomCaseModalVisible(true)
  }

  const handleCreateCustomCase = async (values: { name: string; suite_name: string; test_type?: string; command: string; description?: string }) => {
    try {
      await testCasesService.createCustomTestCase({
        name: values.name,
        suiteName: values.suite_name,
        testType: values.test_type || 'KERNEL_FUNC_MEMORY',
        command: values.command,
        description: values.description
      })
      message.success('自定义用例创建成功')
      customCaseForm.resetFields()
    } catch (err) {
      console.error('Error creating custom test case:', err)
      message.error('创建自定义用例失败')
    }
  }

  const getSelectedDeviceInfo = () => {
    if (!selectedDevice) return null
    if ('forwarder_id' in selectedDevice && selectedDevice.forwarder_id) {
      return {
        name: selectedDevice.device_id,
        sn: selectedDevice.device_sn,
        model: selectedDevice.device_model,
        ip: selectedDevice.ip_address,
        type: '远程设备'
      }
    }
    // 检查是否为虚拟设备
    if (selectedDevice.ip_address === 'virtual') {
      return {
        name: selectedDevice.device_name || selectedDevice.device_id,
        sn: selectedDevice.device_id,
        model: selectedDevice.device_model,
        ip: '虚拟设备',
        type: '虚拟设备'
      }
    }
    return {
      name: selectedDevice.device_sn,
      sn: selectedDevice.device_sn,
      model: selectedDevice.device_model,
      ip: selectedDevice.ip_address,
      type: '本地设备'
    }
  }

  const selectedDeviceInfo = getSelectedDeviceInfo()

  const testCaseTypes = [
    // 功能测试 - 内核功能
    { key: 'KERNEL_FUNC_MEMORY', title: '内核功能-内存', desc: '内核内存功能验证' },
    { key: 'KERNEL_FUNC_STORAGE', title: '内核功能-存储', desc: '内核存储功能验证' },
    { key: 'KERNEL_FUNC_NETWORK', title: '内核功能-网络', desc: '内核网络功能验证' },
    { key: 'KERNEL_FUNC_DRIVER', title: '内核功能-驱动&驱动框架', desc: '内核驱动及驱动框架功能验证' },
    { key: 'KERNEL_FUNC_SCHEDULE', title: '内核功能-调度', desc: '内核调度功能验证' },
    { key: 'KERNEL_FUNC_POWER', title: '内核功能-功耗', desc: '内核功耗功能验证' },
    { key: 'KERNEL_FUNC_DFX', title: '内核功能-DFX', desc: '内核DFX功能验证' },
    { key: 'KERNEL_FUNC_SECURITY', title: '内核功能-安全', desc: '内核安全功能验证' },
    { key: 'KERNEL_FUNC_MICROKERNEL', title: '内核功能-微核', desc: '内核微核功能验证' },
    // 功能测试 - 整机功能
    { key: 'SYSTEM_FUNC_GENERAL', title: '整机功能', desc: '整机系统基础功能验证' },
    // 性能测试 - 微观性能
    { key: 'MICRO_PERF_HMBENCHMARK', title: '微观性能-hmbenchmark', desc: 'hmbenchmark性能测试' },
    { key: 'MICRO_PERF_MUSL_BENCHMARK', title: '微观性能-musl-benchmark', desc: 'musl-benchmark性能测试' },
    { key: 'MICRO_PERF_LMBENCH', title: '微观性能-lmbench', desc: 'lmbench性能测试' },
    { key: 'MICRO_PERF_NETPERF', title: '微观性能-netperf', desc: 'netperf性能测试' },
    { key: 'MICRO_PERF_FIO', title: '微观性能-fio', desc: 'fio性能测试' },
    { key: 'MICRO_PERF_FS_MARK', title: '微观性能-fs-mark', desc: 'fs-mark性能测试' },
    { key: 'MICRO_PERF_IOZONE', title: '微观性能-iozone', desc: 'iozone性能测试' },
    { key: 'MICRO_PERF_IPERF', title: '微观性能-iperf', desc: 'iperf性能测试' },
    { key: 'MICRO_PERF_LIBMICRO', title: '微观性能-libmicro', desc: 'libmicro性能测试' },
    { key: 'MICRO_PERF_SYSBENCH', title: '微观性能-sysbench', desc: 'sysbench性能测试' },
    { key: 'MICRO_PERF_RT_TESTS', title: '微观性能-rt-tests', desc: 'rt-tests性能测试' },
    { key: 'MICRO_PERF_MIMALLOC_BENCH', title: '微观性能-mimalloc-bench', desc: 'mimalloc-bench性能测试' },
    { key: 'MICRO_PERF_LIBC_BENCH', title: '微观性能-libc-bench', desc: 'libc-bench性能测试' },
    { key: 'MICRO_PERF_VIRTUALIZATION', title: '微观性能-虚拟化', desc: '虚拟化微观性能测试' },
    // 性能测试 - 整机性能
    { key: 'SYSTEM_PERF_STORAGE_AGING', title: '整机性能-存储老化', desc: '存储老化模型测试' },
    { key: 'SYSTEM_PERF_LONG_RELOAD', title: '整机性能-长时重载', desc: '长时重载模型测试' },
    { key: 'SYSTEM_PERF_DYNAMIC', title: '整机性能-动态性能', desc: '动态性能模型测试' },
    { key: 'SYSTEM_PERF_STATIC', title: '整机性能-静态性能', desc: '静态性能模型测试' },
    { key: 'SYSTEM_PERF_MEMORY_NOISE', title: '整机性能-内存底噪', desc: '内存底噪模型测试' },
    { key: 'SYSTEM_PERF_LOAD_REDUCTION', title: '整机性能-降负载', desc: '降负载模型测试' },
    { key: 'SYSTEM_PERF_POWER_DYNAMIC', title: '整机性能-动态功耗', desc: '动态功耗模型测试' },
    // 稳定性测试 - 内核压测
    { key: 'KERNEL_STABILITY_STORAGE', title: '内核压测-存储一致性', desc: '存储一致性压测' },
    { key: 'KERNEL_STABILITY_WHITEBOX', title: '内核压测-全量白盒', desc: '全量白盒压测' },
    { key: 'KERNEL_STABILITY_MEMORY', title: '内核压测-内存专项', desc: '内存专项压测' },
    { key: 'KERNEL_STABILITY_NETWORK', title: '内核压测-网络专项', desc: '网络专项压测' },
    { key: 'KERNEL_STABILITY_DRIVER', title: '内核压测-驱动专项', desc: '驱动&驱动框架压测' },
    { key: 'KERNEL_STABILITY_SCHEDULE', title: '内核压测-调度专项', desc: '调度专项压测' },
    { key: 'KERNEL_STABILITY_FILESYSTEM', title: '内核压测-文件系统', desc: '文件系统压测' },
    // 稳定性测试 - 整机压测
    { key: 'SYSTEM_STABILITY_KINGKONG', title: '整机压测-kingkong', desc: 'kingkong压测' },
    { key: 'SYSTEM_STABILITY_MTBF', title: '整机压测-MTBF', desc: 'MTBF压测' },
    { key: 'SYSTEM_STABILITY_REBOOT', title: '整机压测-开关机', desc: '开关机压测' },
    { key: 'SYSTEM_STABILITY_SLEEP_WAKE', title: '整机压测-休眠唤醒', desc: '休眠唤醒压测' },
    // 兼容性测试 - 开源兼容
    { key: 'COMPAT_OPEN_SOURCE_XTS', title: '开源兼容-XTS', desc: 'XTS兼容性测试' },
    { key: 'COMPAT_OPEN_SOURCE_LIBC_TEST', title: '开源兼容-libc-test', desc: 'libc-test兼容性测试' },
    { key: 'COMPAT_OPEN_SOURCE_VTS_LTP', title: '开源兼容-VTS-ltp', desc: 'VTS-ltp兼容性测试' },
    // 兼容性测试 - HM-KCTS
    { key: 'HMKCTS_MEMORY', title: 'HM-KCTS-内存', desc: 'HM-KCTS内存测试' },
    { key: 'HMKCTS_STORAGE', title: 'HM-KCTS-存储', desc: 'HM-KCTS存储测试' },
    { key: 'HMKCTS_NETWORK', title: 'HM-KCTS-网络', desc: 'HM-KCTS网络测试' },
    { key: 'HMKCTS_DRIVER', title: 'HM-KCTS-驱动', desc: 'HM-KCTS驱动测试' },
    { key: 'HMKCTS_SCHEDULE', title: 'HM-KCTS-调度', desc: 'HM-KCTS调度测试' },
    { key: 'HMKCTS_POWER', title: 'HM-KCTS-功耗', desc: 'HM-KCTS功耗测试' },
    { key: 'HMKCTS_DFX', title: 'HM-KCTS-DFX', desc: 'HM-KCTS DFX测试' },
    { key: 'HMKCTS_SECURITY', title: 'HM-KCTS-安全', desc: 'HM-KCTS安全测试' },
    { key: 'HMKCTS_MICROKERNEL', title: 'HM-KCTS-微核', desc: 'HM-KCTS微核测试' },
    // 兼容性测试 - 应用兼容性
    { key: 'APP_COMPAT_DONGHU', title: '应用兼容性-东湖黑花闪', desc: '东湖黑花闪测试' },
    // 可靠性测试
    { key: 'RHONGMENG_GENERAL', title: 'rHongmeng', desc: 'rHongmeng可靠性测试' },
    // 安全测试 - syzkaller
    { key: 'SYZKALLER_HM_FUZZ_TEST', title: 'syzkaller-hm-fuzz-test', desc: 'hm-fuzz-test安全测试' },
    { key: 'SYZKALLER_HM_SYZKALLER', title: 'syzkaller-hm-syzkaller', desc: 'hm-syzkaller安全测试' },
    // 安全测试 - 其他
    { key: 'DT_FUZZ_GENERAL', title: 'dt-fuzz', desc: 'dt-fuzz安全测试' },
    { key: 'TRINITY_GENERAL', title: 'trinity', desc: 'trinity安全测试' },
    { key: 'COCCINELLE_GENERAL', title: 'coccinelle', desc: 'coccinelle安全测试' },
  ]

  const getTestCaseTypeName = (key: string) => {
    const found = testCaseTypes.find(t => t.key === key)
    return found?.title || '测试用例'
  }

  return (
    <div className="task-dispatch-container">
      <div className="dispatch-header">
        <div className="dispatch-header-left">
          <svg className="dispatch-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
          </svg>
          <h1 className="dispatch-title">任务下发</h1>
        </div>
      </div>

      <div className="dispatch-content">
        <div className="dispatch-main">
          <div className="glass-card" style={{ animationDelay: '0.1s' }}>
            <div className="card-header">
              <h3 className="card-title">
                <MobileOutlined className="card-title-icon" />
                <span>设备选择</span>
              </h3>
              <button className="refresh-btn" onClick={fetchDevices} disabled={refreshing}>
                <ReloadOutlined spin={refreshing || loading} />
                <span>{refreshing ? '刷新中...' : '刷新'}</span>
              </button>
            </div>

            <Radio.Group
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              className="device-type-radio"
            >
              <Radio.Button value="local"><MobileOutlined /> 本地设备</Radio.Button>
              <Radio.Button value="remote"><CloudServerOutlined /> 远程设备</Radio.Button>
              <Radio.Button value="virtual"><DesktopOutlined /> 虚拟设备</Radio.Button>
            </Radio.Group>

            {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

            <Spin spinning={loading}>
              {deviceType === 'local' ? (
                localDevices.length === 0 ? (
                  <Empty description="暂无本地设备" />
                ) : (
                  <Table columns={localDeviceColumns} dataSource={localDevices} rowKey="device_id" pagination={false} size="small" />
                )
              ) : deviceType === 'remote' ? (
                <DevicePoolList 
                  pools={devicePool}
                  onSelectPool={handleSelectDevicePool}
                  onViewPoolDetail={handleViewDevicePoolDetail}
                  selectedModel={selectedDevicePool?.device_model}
                  loading={loading}
                />
              ) : (
                <div className="device-grid">
                  {virtualDevices.map(device => (
                    <div
                      key={device.device_id}
                      className={`device-card ${selectedDevice?.device_id === device.device_id ? 'selected' : ''}`}
                      onClick={() => setSelectedDevice(device as any)}
                    >
                      <h3 className="device-card-ip">{device.device_name}</h3>
                      <p className="device-card-status">虚拟设备</p>
                    </div>
                  ))}
                </div>
              )}
            </Spin>
          </div>

          <div className="glass-card" style={{ animationDelay: '0.2s' }}>
            <div className="card-header">
              <h3 className="card-title">
                <UnorderedListOutlined className="card-title-icon" />
                <span>测试用例选择</span>
              </h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button 
                  type="primary" 
                  size="small" 
                  icon={<PlusOutlined />}
                  onClick={openCustomCaseModal}
                >
                  添加用例
                </Button>
                <Button 
                  type="default" 
                  size="small" 
                  icon={<ReloadOutlined />}
                  onClick={syncFromCIDA}
                >
                  同步CIDA用例
                </Button>
              </div>
            </div>

            <div className="testcase-grid">
              {testCaseTypes.map(type => (
                <div
                  key={type.key}
                  className={`testcase-card ${selectedTestCaseType === type.key ? 'selected' : ''}`}
                  onClick={() => openTestCaseModal(type.key)}
                >
                  <h3 className="testcase-card-title">{type.title}</h3>
                  <p className="testcase-card-desc">{type.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dispatch-sidebar">
        <div className="sticky-sidebar">
          <div className="glass-card" style={{ animationDelay: '0.3s' }}>
            <div className="card-header">
              <h3 className="card-title">
                <CheckCircleOutlined className="card-title-icon" />
                <span>已选内容</span>
                {selectedScopes.length > 0 && (
                  <Badge count={selectedScopes.reduce((sum, s) => sum + s.caseCount, 0)} style={{ backgroundColor: '#52c41a' }} />
                )}
              </h3>
            </div>

            <div className="selected-section">
              <div className="selected-section-header">
                <span className="selected-section-title">已选设备</span>
              </div>
              {selectedDeviceInfo ? (
                <div className="selected-device-info">
                  <div className="selected-device-name">{selectedDeviceInfo.name}</div>
                  <div className="selected-device-detail">型号: {selectedDeviceInfo.model || '-'}</div>
                  <div className="selected-device-detail">IP: {selectedDeviceInfo.ip}</div>
                  <div className="selected-device-detail">类型: {selectedDeviceInfo.type}</div>
                  <button className="cancel-select-btn" onClick={() => setSelectedDevice(null)}>
                    取消选择
                  </button>
                </div>
              ) : (
                <div className="empty-selection">未选择设备</div>
              )}
            </div>

            <div className="divider" />

            <div className="selected-section">
              <div className="selected-section-header">
                <span className="selected-section-title">已选测试用例</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge count={selectedScopes.reduce((sum, s) => sum + s.caseCount, 0)} style={{ backgroundColor: selectedScopes.length > 0 ? '#52c41a' : '#d9d9d9' }} />
                  {selectedScopes.length > 0 && (
                    <button className="testcase-item-delete" onClick={() => setSelectedScopes([])}>
                      清除全部
                    </button>
                  )}
                </div>
              </div>
              {selectedScopes.length > 0 ? (
                <div className="selected-testcases-list">
                  {selectedScopes.map((scope, idx) => (
                    <div key={`${scope.type}-${scope.prefix}-${scope.suite || ''}-${idx}`} className="testcase-item">
                      <div className="testcase-item-info">
                        <div className="testcase-item-name">
                          {scope.type === 'prefix' 
                            ? scope.prefix 
                            : scope.type === 'suite' 
                              ? `${scope.prefix}/${scope.suite}`
                              : `用例: ${scope.caseId}`}
                        </div>
                        <div className="testcase-item-suite">
                          {scope.type === 'prefix' 
                            ? `前缀 (${scope.caseCount} 个用例)`
                            : scope.type === 'suite' 
                              ? `测试套 (${scope.caseCount} 个用例)`
                              : '单个用例'}
                        </div>
                      </div>
                      <button 
                        className="testcase-item-delete"
                        onClick={() => setSelectedScopes(selectedScopes.filter((_, i) => i !== idx))}
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-selection">未选择测试用例</div>
              )}
            </div>

            <div className="divider" />

            <button
              className="submit-btn"
              onClick={handleTaskSubmit}
              disabled={!selectedDevice || selectedScopes.length === 0}
            >
              <SendOutlined />
              <span>提交任务</span>
            </button>
          </div>

          <div className="glass-card" style={{ animationDelay: '0.4s' }}>
            <div className="card-header">
              <h3 className="card-title">
                <ClockCircleOutlined className="card-title-icon" />
                <span>任务列表</span>
              </h3>
              <button className="view-all-btn" onClick={() => navigate('/tasks')}>
                <UnorderedListOutlined />
                <span>查看全部</span>
              </button>
            </div>

            <Spin spinning={tasksLoading}>
              {tasks.length > 0 ? (
                <div style={{ maxHeight: 200, overflow: 'auto' }}>
                  {tasks.slice(0, 5).map((task) => {
                    const statusUpper = (task.status || '').toUpperCase()
                    const statusColor = 
                      statusUpper === 'COMPLETED' ? 'success' :
                      statusUpper === 'RUNNING' ? 'processing' :
                      statusUpper === 'FAILED' || statusUpper === 'ERROR' ? 'error' :
                      statusUpper === 'TERMINATED' ? 'error' :
                      statusUpper === 'CANCELLED' ? 'default' :
                      statusUpper === 'SCHEDULED' ? 'warning' :
                      statusUpper === 'PENDING' || statusUpper === 'QUEUED' ? 'warning' :
                      'default'
                    const statusText = 
                      statusUpper === 'COMPLETED' ? '已完成' :
                      statusUpper === 'RUNNING' ? '运行中' :
                      statusUpper === 'FAILED' || statusUpper === 'ERROR' ? '失败' :
                      statusUpper === 'TERMINATED' ? '已终止' :
                      statusUpper === 'CANCELLED' ? '已取消' :
                      statusUpper === 'SCHEDULED' ? '已调度' :
                      statusUpper === 'PENDING' ? '待处理' :
                      statusUpper === 'QUEUED' ? '排队中' :
                      '待执行'
                    const displayName = task.taskName || task.taskId || String(task.task_id)
                    const displayInfo = task.testType || task.test_type || ''
                    
                    return (
                      <div 
                        key={task.task_id} 
                        className="task-list-item"
                        onClick={() => {
                          const navId = task.taskId || task.task_id
                          navigate(`/personal-task-detail/${navId}`)
                        }}
                      >
                        <div className="task-list-item-info">
                          <div className="task-list-item-id">{displayName}</div>
                          <div className="task-list-item-device">{displayInfo}</div>
                        </div>
                        <Tag color={statusColor}>{statusText}</Tag>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="empty-selection">暂无任务</div>
              )}
            </Spin>
          </div>
        </div>
        </div>
      </div>

      <Modal
        className="dispatch-modal"
        title={`设备列表 - ${selectedIpGroup}`}
        open={deviceModalVisible}
        onCancel={() => setDeviceModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setDeviceModalVisible(false)}>
            取消
          </Button>
        ]}
        width={900}
      >
        <Table 
          columns={remoteDeviceColumns} 
          dataSource={[]} 
          rowKey="device_id" 
          pagination={false} 
          size="small"
        />
      </Modal>

      <Modal
        className="dispatch-modal"
        title={getTestCaseTypeName(selectedTestCaseType)}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button key="ok" type="primary" onClick={() => setModalVisible(false)}>
            确定
          </Button>
        ]}
        width={800}
      >
        <div style={{ maxHeight: 500, overflow: 'auto' }}>
          <Tree
            checkable
            blockNode
            onExpand={async (keys: string[], info: any) => {
              if (info.expanded) {
                setExpandedKeys(keys as string[])
                const key = info.node.key
                if (key.startsWith('prefix::')) {
                  const prefixName = key.replace('prefix::', '')
                  if (!suitesByPrefix[`${selectedTestCaseType}-${prefixName}`]) {
                    await fetchSuitesForPrefix(selectedTestCaseType, prefixName)
                  }
                } else if (key.startsWith('suite::')) {
                  const parts = key.replace('suite::', '').split('::')
                  const prefixName = parts[0]
                  const suiteName = parts[1]
                  if (!casesBySuite[`${selectedTestCaseType}-${prefixName}-${suiteName}`]) {
                    await fetchCasesForSuite(selectedTestCaseType, prefixName, suiteName)
                  }
                }
              } else {
                const collapsedKey = info.node.key
                const newKeys = keys.filter(k => {
                  if (collapsedKey.startsWith('prefix::')) {
                    const prefixName = collapsedKey.replace('prefix::', '')
                    return !k.startsWith(`suite::${prefixName}::`)
                  }
                  return true
                })
                setExpandedKeys(newKeys as string[])
              }
            }}
            expandedKeys={expandedKeys}
            autoExpandParent={false}
            onCheck={async (checkedKeys: any, info: any) => {
              const checked = Array.isArray(checkedKeys) ? checkedKeys : (checkedKeys.checked || [])
              const nodeKey = info.node.key as string
              const isChecked = info.checked
              
              let newScopes = [...selectedScopes]
              
              if (nodeKey.startsWith('prefix::')) {
                const prefixName = nodeKey.replace('prefix::', '')
                
                if (isChecked) {
                  newScopes = newScopes.filter(s => s.prefix !== prefixName)
                  const prefix = prefixesByType[selectedTestCaseType]?.find((p: any) => p.name === prefixName)
                  newScopes.push({
                    type: 'prefix',
                    prefix: prefixName,
                    caseCount: prefix?.case_count || 0
                  })
                } else {
                  newScopes = newScopes.filter(s => s.prefix !== prefixName)
                }
              } else if (nodeKey.startsWith('suite::')) {
                const parts = nodeKey.replace('suite::', '').split('::')
                const prefixName = parts[0]
                const suiteName = parts[1]
                
                if (isChecked) {
                  newScopes = newScopes.filter(s => !(s.prefix === prefixName && (s.type === 'suite' || s.type === 'case') && (!s.suite || s.suite === suiteName)))
                  newScopes = newScopes.filter(s => !(s.prefix === prefixName && s.type === 'prefix'))
                  
                  let suites = suitesByPrefix[`${selectedTestCaseType}-${prefixName}`] || []
                  if (suites.length === 0) {
                    suites = await fetchSuitesForPrefix(selectedTestCaseType, prefixName)
                  }
                  
                  const selectedSuitesInPrefix = newScopes.filter(s => s.prefix === prefixName && s.type === 'suite')
                  const allSuiteNames = suites.map((s: any) => s.name)
                  const selectedSuiteNames = selectedSuitesInPrefix.map(s => s.suite)
                  
                  selectedSuiteNames.push(suiteName)
                  
                  const allSelected = allSuiteNames.every((name: string) => selectedSuiteNames.includes(name))
                  
                  if (allSelected && allSuiteNames.length > 0) {
                    const prefix = prefixesByType[selectedTestCaseType]?.find((p: any) => p.name === prefixName)
                    newScopes = newScopes.filter(s => s.prefix !== prefixName)
                    newScopes.push({
                      type: 'prefix',
                      prefix: prefixName,
                      caseCount: prefix?.case_count || 0
                    })
                  } else {
                    const suite = suites.find((s: any) => s.name === suiteName)
                    newScopes.push({
                      type: 'suite',
                      prefix: prefixName,
                      suite: suiteName,
                      caseCount: suite?.case_count || 0
                    })
                  }
                } else {
                  const hasPrefixScope = newScopes.some(s => s.prefix === prefixName && s.type === 'prefix')
                  const hasSuiteScope = newScopes.some(s => s.prefix === prefixName && s.suite === suiteName && s.type === 'suite')
                  
                  if (hasPrefixScope) {
                    let suites = suitesByPrefix[`${selectedTestCaseType}-${prefixName}`] || []
                    if (suites.length === 0) {
                      suites = await fetchSuitesForPrefix(selectedTestCaseType, prefixName)
                    }
                    
                    newScopes = newScopes.filter(s => s.prefix !== prefixName)
                    suites.forEach((suite: any) => {
                      if (suite.name !== suiteName) {
                        newScopes.push({
                          type: 'suite',
                          prefix: prefixName,
                          suite: suite.name,
                          caseCount: suite.case_count || 0
                        })
                      }
                    })
                  } else if (hasSuiteScope) {
                    newScopes = newScopes.filter(s => !(s.prefix === prefixName && s.suite === suiteName))
                  }
                }
              } else if (nodeKey.startsWith('case-')) {
                const caseId = nodeKey.replace('case-', '')
                
                if (isChecked) {
                  const cases = Object.values(casesBySuite).flat()
                  const targetCase = cases.find((c: any) => `${c.test_case_id || c.id}` === caseId)
                  
                  if (targetCase) {
                    const prefixName = targetCase.prefix
                    const suiteName = targetCase.suiteName
                    
                    let suiteCases = casesBySuite[`${selectedTestCaseType}-${prefixName}-${suiteName}`] || []
                    if (suiteCases.length === 0) {
                      suiteCases = await fetchCasesForSuite(selectedTestCaseType, prefixName, suiteName)
                    }
                    
                    newScopes = newScopes.filter(s => !(s.prefix === prefixName && (s.type === 'prefix' || (s.type === 'suite' && s.suite === suiteName) || (s.type === 'case' && s.caseId === caseId))))
                    
                    const selectedCasesInSuite = newScopes.filter(s => s.prefix === prefixName && s.type === 'case')
                    const allCaseIds = suiteCases.map((c: any) => `${c.test_case_id || c.id}`)
                    const selectedCaseIds = selectedCasesInSuite.map(s => s.caseId)
                    
                    selectedCaseIds.push(caseId)
                    
                    const allCasesSelected = allCaseIds.every((id: string) => selectedCaseIds.includes(id))
                    
                    if (allCasesSelected && allCaseIds.length > 0) {
                      const suites = suitesByPrefix[`${selectedTestCaseType}-${prefixName}`] || []
                      const suite = suites.find((s: any) => s.name === suiteName)
                      newScopes.push({
                        type: 'suite',
                        prefix: prefixName,
                        suite: suiteName,
                        caseCount: suite?.case_count || 0
                      })
                    } else {
                      newScopes.push({
                        type: 'case',
                        caseId: caseId,
                        caseCount: 1
                      })
                    }
                  } else {
                    newScopes = newScopes.filter(s => s.caseId !== caseId)
                    newScopes.push({
                      type: 'case',
                      caseId: caseId,
                      caseCount: 1
                    })
                  }
                } else {
                  const parentScope = newScopes.find(s => s.caseId === caseId)
                  
                  if (parentScope) {
                    newScopes = newScopes.filter(s => s.caseId !== caseId)
                  } else {
                    const cases = Object.values(casesBySuite).flat()
                    const targetCase = cases.find((c: any) => `${c.test_case_id || c.id}` === caseId)
                    
                    if (targetCase) {
                      const prefixName = targetCase.prefix
                      const suiteName = targetCase.suiteName
                      
                      const hasPrefixScope = newScopes.some(s => s.prefix === prefixName && s.type === 'prefix')
                      const hasSuiteScope = newScopes.some(s => s.prefix === prefixName && s.suite === suiteName && s.type === 'suite')
                      
                      if (hasPrefixScope) {
                        let suites = suitesByPrefix[`${selectedTestCaseType}-${prefixName}`] || []
                        if (suites.length === 0) {
                          suites = await fetchSuitesForPrefix(selectedTestCaseType, prefixName)
                        }
                        
                        newScopes = newScopes.filter(s => s.prefix !== prefixName)
                        
                        for (const suite of suites) {
                          if (suite.name === suiteName) {
                            let suiteCases = casesBySuite[`${selectedTestCaseType}-${prefixName}-${suite.name}`] || []
                            if (suiteCases.length === 0) {
                              suiteCases = await fetchCasesForSuite(selectedTestCaseType, prefixName, suite.name)
                            }
                            
                            suiteCases.forEach((c: any) => {
                              if (`${c.test_case_id || c.id}` !== caseId) {
                                newScopes.push({
                                  type: 'case',
                                  caseId: `${c.test_case_id || c.id}`,
                                  caseCount: 1
                                })
                              }
                            })
                          } else {
                            newScopes.push({
                              type: 'suite',
                              prefix: prefixName,
                              suite: suite.name,
                              caseCount: suite.case_count || 0
                            })
                          }
                        }
                      } else if (hasSuiteScope) {
                        let suiteCases = casesBySuite[`${selectedTestCaseType}-${prefixName}-${suiteName}`] || []
                        if (suiteCases.length === 0) {
                          suiteCases = await fetchCasesForSuite(selectedTestCaseType, prefixName, suiteName)
                        }
                        
                        newScopes = newScopes.filter(s => !(s.prefix === prefixName && s.suite === suiteName))
                        
                        suiteCases.forEach((c: any) => {
                          if (`${c.test_case_id || c.id}` !== caseId) {
                            newScopes.push({
                              type: 'case',
                              caseId: `${c.test_case_id || c.id}`,
                              caseCount: 1
                            })
                          }
                        })
                      }
                    }
                  }
                }
              }
              
              setSelectedScopes(newScopes)
            }}
            checkStrictly
            checkedKeys={memoizedCheckedKeys}
            treeData={memoizedTreeData as TreeDataNode[]}
          />
        </div>
      </Modal>

      <Modal
        className="dispatch-modal"
        title="任务选项"
        open={flashModalVisible}
        onCancel={() => {
          setFlashModalVisible(false)
          setEnableFlash(false)
          setImageUrl('')
        }}
        onOk={submitTask}
        okText="提交任务"
        cancelText="取消"
        confirmLoading={taskSubmitting}
      >
        <div style={{ marginBottom: 16 }}>
          <Checkbox 
            checked={enableFlash} 
            onChange={(e) => setEnableFlash(e.target.checked)}
          >
            是否刷机
          </Checkbox>
        </div>
        
        {enableFlash && (
          <div style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>刷机链接</div>
            <Input
              placeholder="请输入刷机镜像链接"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>
        )}
        
        {selectedTestCaseType.startsWith('KERNEL_STABILITY') && (
          <div style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>运行时长（分钟）</div>
            <InputNumber
              min={1}
              max={1440}
              value={runDuration / 60}
              onChange={(value) => setRunDuration(value * 60)}
              style={{ width: '100%' }}
              placeholder="请输入运行时长，单位：分钟"
            />
          </div>
        )}
      </Modal>

      <Modal
        className="dispatch-modal"
        title="添加自定义测试用例"
        open={customCaseModalVisible}
        onCancel={() => {
          setCustomCaseModalVisible(false)
          customCaseForm.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form
          form={customCaseForm}
          layout="vertical"
          onFinish={handleCreateCustomCase}
        >
          <Form.Item
            name="test_type"
            label="测试类型"
            initialValue="KERNEL_FUNC_MEMORY"
          >
            <Select placeholder="请选择测试类型">
              <Select.OptGroup label="功能测试 - 内核功能">
                <Select.Option value="KERNEL_FUNC_MEMORY">内存</Select.Option>
                <Select.Option value="KERNEL_FUNC_STORAGE">存储</Select.Option>
                <Select.Option value="KERNEL_FUNC_NETWORK">网络</Select.Option>
                <Select.Option value="KERNEL_FUNC_DRIVER">驱动&驱动框架</Select.Option>
                <Select.Option value="KERNEL_FUNC_SCHEDULE">调度</Select.Option>
                <Select.Option value="KERNEL_FUNC_POWER">功耗</Select.Option>
                <Select.Option value="KERNEL_FUNC_DFX">DFX</Select.Option>
                <Select.Option value="KERNEL_FUNC_SECURITY">安全</Select.Option>
                <Select.Option value="KERNEL_FUNC_MICROKERNEL">微核</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="功能测试 - 整机功能">
                <Select.Option value="SYSTEM_FUNC_GENERAL">通用</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="性能测试 - 微观性能">
                <Select.Option value="MICRO_PERF_HMBENCHMARK">hmbenchmark</Select.Option>
                <Select.Option value="MICRO_PERF_MUSL_BENCHMARK">musl-benchmark</Select.Option>
                <Select.Option value="MICRO_PERF_LMBENCH">lmbench</Select.Option>
                <Select.Option value="MICRO_PERF_NETPERF">netperf</Select.Option>
                <Select.Option value="MICRO_PERF_FIO">fio</Select.Option>
                <Select.Option value="MICRO_PERF_FS_MARK">fs-mark</Select.Option>
                <Select.Option value="MICRO_PERF_IOZONE">iozone</Select.Option>
                <Select.Option value="MICRO_PERF_IPERF">iperf</Select.Option>
                <Select.Option value="MICRO_PERF_LIBMICRO">libmicro</Select.Option>
                <Select.Option value="MICRO_PERF_SYSBENCH">sysbench</Select.Option>
                <Select.Option value="MICRO_PERF_RT_TESTS">rt-tests</Select.Option>
                <Select.Option value="MICRO_PERF_MIMALLOC_BENCH">mimalloc-bench-master</Select.Option>
                <Select.Option value="MICRO_PERF_LIBC_BENCH">libc-bench</Select.Option>
                <Select.Option value="MICRO_PERF_VIRTUALIZATION">虚拟化微观性能</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="性能测试 - 整机性能">
                <Select.Option value="SYSTEM_PERF_STORAGE_AGING">存储老化模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_LONG_RELOAD">长时重载模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_DYNAMIC">动态性能模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_STATIC">静态性能模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_MEMORY_NOISE">内存底噪模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_LOAD_REDUCTION">降负载模型</Select.Option>
                <Select.Option value="SYSTEM_PERF_POWER_DYNAMIC">动态功耗模型</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="稳定性测试 - 内核压测">
                <Select.Option value="KERNEL_STABILITY_STORAGE">存储一致性压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_WHITEBOX">全量白盒压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_MEMORY">内存专项压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_NETWORK">网络专项压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_DRIVER">驱动&驱动框架压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_SCHEDULE">调度专项压测</Select.Option>
                <Select.Option value="KERNEL_STABILITY_FILESYSTEM">文件系统压测</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="稳定性测试 - 整机压测">
                <Select.Option value="SYSTEM_STABILITY_KINGKONG">kingkong</Select.Option>
                <Select.Option value="SYSTEM_STABILITY_MTBF">MTBF</Select.Option>
                <Select.Option value="SYSTEM_STABILITY_REBOOT">开关机</Select.Option>
                <Select.Option value="SYSTEM_STABILITY_SLEEP_WAKE">休眠唤醒</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="兼容性测试 - 开源兼容">
                <Select.Option value="COMPAT_OPEN_SOURCE_XTS">XTS</Select.Option>
                <Select.Option value="COMPAT_OPEN_SOURCE_LIBC_TEST">libc-test</Select.Option>
                <Select.Option value="COMPAT_OPEN_SOURCE_VTS_LTP">VTS-ltp</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="兼容性测试 - HM-KCTS">
                <Select.Option value="HMKCTS_MEMORY">内存</Select.Option>
                <Select.Option value="HMKCTS_STORAGE">存储</Select.Option>
                <Select.Option value="HMKCTS_NETWORK">网络</Select.Option>
                <Select.Option value="HMKCTS_DRIVER">驱动&驱动框架</Select.Option>
                <Select.Option value="HMKCTS_SCHEDULE">调度</Select.Option>
                <Select.Option value="HMKCTS_POWER">功耗</Select.Option>
                <Select.Option value="HMKCTS_DFX">DFX</Select.Option>
                <Select.Option value="HMKCTS_SECURITY">安全</Select.Option>
                <Select.Option value="HMKCTS_MICROKERNEL">微核</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="兼容性测试 - 应用兼容性">
                <Select.Option value="APP_COMPAT_DONGHU">东湖黑花闪测试</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="可靠性测试">
                <Select.Option value="RHONGMENG_GENERAL">rHongmeng</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="安全测试 - syzkaller">
                <Select.Option value="SYZKALLER_HM_FUZZ_TEST">hm-fuzz-test</Select.Option>
                <Select.Option value="SYZKALLER_HM_SYZKALLER">hm-syzkaller</Select.Option>
              </Select.OptGroup>
              <Select.OptGroup label="安全测试 - 其他">
                <Select.Option value="DT_FUZZ_GENERAL">dt-fuzz</Select.Option>
                <Select.Option value="TRINITY_GENERAL">trinity</Select.Option>
                <Select.Option value="COCCINELLE_GENERAL">coccinelle</Select.Option>
              </Select.OptGroup>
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
            name="suite_name"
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
              <Button 
                type="default" 
                icon={<ReloadOutlined />}
                onClick={syncFromCIDA}
                loading={syncingCIDA}
              >
                同步CIDA用例
              </Button>
              <Button type="primary" htmlType="submit">
                创建用例
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>

      <DeviceDetailModal
        visible={deviceDetailModalVisible}
        deviceModel={selectedDevicePool?.device_model || ''}
        onClose={() => setDeviceDetailModalVisible(false)}
        onSelectDevice={handleSelectDeviceFromPool}
        selectedDeviceSn={selectedDevice?.device_sn}
      />
    </div>
  )
}

export default TaskDispatchPage
