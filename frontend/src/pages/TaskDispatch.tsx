import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Card, Button, Spin, Alert, Table, Tag, Tree, Modal, Radio, Badge, Empty, List, Divider, Checkbox, Input, message, Form, Select, InputNumber, Collapse } from 'antd'
import { DownOutlined, RightOutlined } from '@ant-design/icons'
import type { TreeDataNode } from 'antd'
import { ReloadOutlined, SendOutlined, CheckCircleFilled, MobileOutlined, CloudServerOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined, UnorderedListOutlined, DesktopOutlined, PlusOutlined, SafetyOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import devicesService, { LocalDevice, RemoteDevice, DevicePoolInfo, DevicePoolDetail, Device } from '../services/devices.service'
import testCasesService, { SelectionScope } from '../services/testCases.service'
import tasksService, { TaskSubmitRequest, Task } from '../services/tasks.service'
import robotService, { STABILITY_TEST_TYPES, LONGRUN_TEST_TYPES, STRESS_TEST_TYPES, MONITORS, getDefaultMonitors, RobotTaskSubmitRequest, FuncTestConfig, FuncUlistMode } from '../services/robot.service'
import { nodesService, type Node } from '../services/nodes.service'
import securityTestService, { SecurityTestSubmitRequest } from '../services/security-test.service'
import DevicePoolList from '../components/DevicePoolList'
import DeviceDetailModal from '../components/DeviceDetailModal'
import FuncTestcaseSelectModal, { FuncTestcaseSelectData } from '../components/FuncTestcaseSelectModal'
import FuncTestConfigModal from '../components/FuncTestConfigModal'
import './TaskDispatch.css'

const { useForm } = Form

const TaskDispatchPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [deviceType, setDeviceType] = useState<'local' | 'remote' | 'virtual' | 'custom'>('local')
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
  const [expandedLevel1Keys, setExpandedLevel1Keys] = useState<string[]>(['FUNCTIONAL'])
  const [expandedLevel2Keys, setExpandedLevel2Keys] = useState<string[]>([])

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
  
  // ============ 压测相关状态 ============
  const [stressSubTypeModalVisible, setStressSubTypeModalVisible] = useState<boolean>(false)
  const [stressTestModalVisible, setStressTestModalVisible] = useState<boolean>(false)
  const [stressYamlModalVisible, setStressYamlModalVisible] = useState<boolean>(false)
  const [generatedYaml, setGeneratedYaml] = useState<string>('')
  const [selectedStressTestType, setSelectedStressTestType] = useState<string>('')
  const [selectedMonitors, setSelectedMonitors] = useState<string[]>([])
  const [stressVersion, setStressVersion] = useState<string>('')
  const [stressImageResourceUrl, setStressImageResourceUrl] = useState<string>('')
  const [stressNotFlash, setStressNotFlash] = useState<boolean>(false)
  const [stressLongestTime, setStressLongestTime] = useState<number>(12)
  const [stressSubmitting, setStressSubmitting] = useState<boolean>(false)
  const [stressTestcaseId, setStressTestcaseId] = useState<number | null>(null)  // Robot 用例 ID
  // 保存的压测配置
  const [savedStressConfig, setSavedStressConfig] = useState<{
    taskType: string
    version: string
    deviceList: string[]
    deviceType: 'local' | 'remote'
    deviceModel?: string
    deviceIp?: string
    imageResourceUrl?: string
    notFlash: boolean
    longestTime: number
    monitorList: string[]
  } | null>(null)

  const [refreshing, setRefreshing] = useState<boolean>(false)
  const refreshAbortControllerRef = useRef<AbortController | null>(null)
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tasksPollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ============ 功能测试相关状态 ============
  const [funcTestModalVisible, setFuncTestModalVisible] = useState<boolean>(false)
  const [funcTestcaseModalVisible, setFuncTestcaseModalVisible] = useState<boolean>(false)
  const [selectedFuncTestType, setSelectedFuncTestType] = useState<'kernel' | 'system' | null>(null)
  const [selectedKernelModule, setSelectedKernelModule] = useState<string>('')
  const [funcTestConfig, setFuncTestConfig] = useState<FuncTestConfig | null>(null)
  const [funcConfigModalVisible, setFuncConfigModalVisible] = useState<boolean>(false)
  const [funcUlistMode, setFuncUlistMode] = useState<FuncUlistMode>('all')
  const [funcUlistUrl, setFuncUlistUrl] = useState<string>('')
  const [funcUlistCustomCases, setFuncUlistCustomCases] = useState<string[]>([])
  const [funcBacklist, setFuncBacklist] = useState<string[]>([])
  const [funcSubmitting, setFuncSubmitting] = useState<boolean>(false)
  const [funcTestcaseId, setFuncTestcaseId] = useState<number | null>(null)

  // 最优worker节点
  const [bestWorker, setBestWorker] = useState<Node | null>(null)
  const [bestWorkerLoading, setBestWorkerLoading] = useState<boolean>(false)

  // ============ 自定义设备（节点选择器）相关状态 ============
  const [nodeSelectorModalVisible, setNodeSelectorModalVisible] = useState<boolean>(false)
  const [nodesList, setNodesList] = useState<Node[]>([])
  const [nodesListLoading, setNodesListLoading] = useState<boolean>(false)
  const [customDevices, setCustomDevices] = useState<{ device_id: string; device_name: string; device_model: string; ip_address: string; status: string; nodeId: number }[]>([])

  // ============ 安全测试相关状态 ============
  const [securityTestConfigVisible, setSecurityTestConfigVisible] = useState<boolean>(false)
  const [selectedSecurityTestType, setSelectedSecurityTestType] = useState<'brainafk' | null>(null)
  const [securityBrainafkEnabled, setSecurityBrainafkEnabled] = useState<boolean>(false)
  const [securityApiKey, setSecurityApiKey] = useState<string>('')
  const [securityApiBaseUrl, setSecurityApiBaseUrl] = useState<string>('')
  const [securityScanMode, setSecurityScanMode] = useState<string>('')
  const [securityScanModules, setSecurityScanModules] = useState<string>('')
  const [securityDockerContainerName, setSecurityDockerContainerName] = useState<string>('')
  const [securityScanModulePath, setSecurityScanModulePath] = useState<string>('')
  const [securityDescription, setSecurityDescription] = useState<string>('')
  const [securityPhases, setSecurityPhases] = useState<string>('10,22,30,40,50,60,70')
  const [securityCustomPhases, setSecurityCustomPhases] = useState<string>('')
  const [securityLogFile, setSecurityLogFile] = useState<string>('')
  const [savedSecurityConfig, setSavedSecurityConfig] = useState<{
    brainafkEnabled: boolean
    apiKey: string
    apiBaseUrl: string
    scanMode: string
    scanModules: string
    dockerContainerName: string
    scanModulePath: string
    description: string
    phases: string
    logFile: string
  } | null>(null)
  const [securitySubmitting, setSecuritySubmitting] = useState<boolean>(false)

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

  // 稳定性测试配置状态
  const [stabilityTestModalVisible, setStabilityTestModalVisible] = useState<boolean>(false)
  const [stabilityTestType, setStabilityTestType] = useState<'kernel' | 'system' | null>(null)
  const [stabilityTestSubType, setStabilityTestSubType] = useState<string>('')
  const [stabilityTestSubmitting, setStabilityTestSubmitting] = useState<boolean>(false)
  const [stabilityTestCase, setStabilityTestCase] = useState<string>('')

  // 加载内核压测用例数据
  useEffect(() => {
    if (stabilityTestType === 'kernel' && stabilityTestSubType) {
      setSelectedTestCaseType(stabilityTestSubType)
      if (!prefixesByType[stabilityTestSubType]) {
        fetchPrefixesByFilter(stabilityTestSubType)
      }
    }
  }, [stabilityTestType, stabilityTestSubType, prefixesByType])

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
        
        const devicesBySn: Record<string, any> = {}
        if (deviceSns.length > 0) {
          try {
            const snQuery = deviceSns.join(',')
            const response = await api.get(`/devices?sn=${encodeURIComponent(snQuery)}`)
            if (response.data?.data) {
              response.data.data.forEach((device: any) => {
                devicesBySn[device.sn] = device
              })
            }
          } catch (err) {
            console.warn('Failed to fetch device details from Device model:', err)
          }
        }
        
        updatedLocalDevices = localData.map(device => {
          const statusInfo = deviceStatuses[device.device_sn]
          const deviceDetail = devicesBySn[device.device_sn]
          
          let updatedDevice = { ...device }
          
          if (statusInfo) {
            if (statusInfo.in_pool && (statusInfo.status === 'BUSY' || statusInfo.status === 'busy')) {
              updatedDevice.status = 'busy'
            }
          }
          
          if (deviceDetail) {
            const isAbnormal = (v: any): boolean => {
              if (v === null || v === undefined || v === '') return true
              if (typeof v === 'string') {
                const l = v.toLowerCase()
                if (l === 'unknown' || l === 'device not found' || l.startsWith('/bin/sh') || l.startsWith('/bin/bash')) return true
                if (/get parameter.*fail!\s*errnum is/i.test(v)) return true
              }
              return false
            }
            const mergeBase = (dbVal: any, detectVal: any) =>
              !isAbnormal(dbVal) ? dbVal : (isAbnormal(detectVal) ? dbVal : detectVal)
            const mergeDynamic = (dbVal: any, detectVal: any) =>
              !isAbnormal(detectVal) ? detectVal : dbVal

            updatedDevice = {
              ...updatedDevice,
              device_model: mergeBase(updatedDevice.device_model, deviceDetail.deviceModel),
              device_name: mergeBase(updatedDevice.device_name, deviceDetail.deviceName),
              cpu: mergeBase(updatedDevice.cpu, deviceDetail.cpu),
              ram: mergeBase(updatedDevice.ram, deviceDetail.ram),
              rom: mergeBase(updatedDevice.rom, deviceDetail.rom),
              storageDevice: mergeBase(updatedDevice.storageDevice, deviceDetail.storageDevice),
              assetCode: mergeBase(updatedDevice.assetCode, deviceDetail.assetCode),
              ohosVersion: mergeDynamic(updatedDevice.ohosVersion, deviceDetail.ohosVersion),
              internalVersion: mergeDynamic(updatedDevice.internalVersion, deviceDetail.internalVersion),
              batteryLevel: mergeDynamic(updatedDevice.batteryLevel, deviceDetail.batteryLevel),
            }
          }
          
          return updatedDevice
        })
      }

      setLocalDevices(updatedLocalDevices)
      
      const remotePools = poolData.pools?.find(p => p.pool_type === 'remote')
      setDevicePool(remotePools?.device_pools || [])

      // 异步检查设备详细信息并更新数据库（不阻塞 UI）
      if (updatedLocalDevices.length > 0) {
        const clientIp = updatedLocalDevices[0]?.ip_address || '127.0.0.1'
        const sns = updatedLocalDevices.map(d => d.device_sn).filter(Boolean)
        if (sns.length > 0) {
          devicesService.checkDevicesInfo(clientIp, sns).then(checkResult => {
            if (checkResult.success && checkResult.results?.some(r => r.updated)) {
              // 有设备信息被更新，静默刷新本地设备列表中的 DB 数据
              const snQuery = sns.join(',')
              api.get(`/devices?sn=${encodeURIComponent(snQuery)}`).then(dbResp => {
                if (dbResp.data?.data) {
                  const dbBySn: Record<string, any> = {}
                  dbResp.data.data.forEach((d: any) => { dbBySn[d.sn] = d })
                  setLocalDevices(prev => prev.map(device => {
                    const db = dbBySn[device.device_sn]
                    if (!db) return device
                    const isAbnormal = (v: any): boolean => {
                      if (v === null || v === undefined || v === '') return true
                      if (typeof v === 'string') {
                        const l = v.toLowerCase()
                        if (l === 'unknown' || l === 'device not found' || l.startsWith('/bin/sh') || l.startsWith('/bin/bash')) return true
                if (/get parameter.*fail!\s*errnum is/i.test(v)) return true
                      }
                      return false
                    }
                    const mergeBase = (dbVal: any, detectVal: any) =>
                      !isAbnormal(dbVal) ? dbVal : (isAbnormal(detectVal) ? dbVal : detectVal)
                    const mergeDynamic = (dbVal: any, detectVal: any) =>
                      !isAbnormal(detectVal) ? detectVal : dbVal
                    return {
                      ...device,
                      device_model: mergeBase(device.device_model, db.deviceModel),
                      device_name: mergeBase(device.device_name, db.deviceName),
                      cpu: mergeBase(device.cpu, db.cpu),
                      ram: mergeBase(device.ram, db.ram),
                      rom: mergeBase(device.rom, db.rom),
                      ohosVersion: mergeDynamic(device.ohosVersion, db.ohosVersion),
                      internalVersion: mergeDynamic(device.internalVersion, db.internalVersion),
                      batteryLevel: mergeDynamic(device.batteryLevel, db.batteryLevel),
                    }
                  }))
                }
              }).catch(() => {})
            }
          }).catch(() => {})
        }
      }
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

  // 获取最优worker节点
  const fetchBestWorker = async () => {
    setBestWorkerLoading(true)
    try {
      const worker = await nodesService.selectBestWorker()
      setBestWorker(worker)
    } catch (err) {
      console.error('Error fetching best worker:', err)
      setBestWorker(null)
    } finally {
      setBestWorkerLoading(false)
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

  // 当选择设备或测试类型变化时，获取最优worker节点（仅在本地设备+稳定性压测场景）
  useEffect(() => {
    if (selectedDevice && deviceType === 'local' && selectedTestCaseType.startsWith('KERNEL_STABILITY')) {
      fetchBestWorker()
    } else {
      setBestWorker(null)
    }
  }, [selectedDevice, deviceType, selectedTestCaseType])

  const memoizedCheckedKeys = useMemo(() => {
    const checkedKeys: string[] = []
    const halfCheckedKeys: string[] = []
    
    const selectedPrefixes = new Set(selectedScopes.filter(s => s.type === 'prefix').map(s => s.prefix))
    const selectedSuites = new Set(selectedScopes.filter(s => s.type === 'suite').map(s => `${s.prefix}::::${s.suite}`))
    const selectedCases = new Set(selectedScopes.filter(s => s.type === 'case').map(s => s.caseId))
    
    const prefixes = prefixesByType[selectedTestCaseType] || []
    
    prefixes.forEach((prefix: any) => {
      const prefixKey = `prefix::${prefix.name}`
      const suites = suitesByPrefix[`${selectedTestCaseType}-${prefix.name}`] || []
      
      if (selectedPrefixes.has(prefix.name)) {
        checkedKeys.push(prefixKey)
        suites.forEach((suite: any) => {
          checkedKeys.push(`suite::${prefix.name}::::${suite.name}`)
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`] || []
          cases.forEach((testCase: any) => {
            checkedKeys.push(`case-${testCase.test_case_id || testCase.id}`)
          })
        })
      } else {
        let hasSelectedSuite = false
        let hasUnselectedSuite = false
        
        suites.forEach((suite: any) => {
          const suiteKey = `suite::${prefix.name}::::${suite.name}`
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`] || []

          if (selectedSuites.has(`${prefix.name}::::${suite.name}`)) {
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
          const suiteKey = `suite::${prefix.name}::::${suite.name}`
          const cases = casesBySuite[`${selectedTestCaseType}-${prefix.name}-${suite.name}`]
          const hasCases = cases && cases.length > 0
          const suiteDisplayName = suite.name.startsWith(`${prefix.name}_`)
            ? suite.name.substring(prefix.name.length + 1)
            : suite.name.startsWith(`${prefix.name}-`)
            ? suite.name.substring(prefix.name.length + 1)
            : suite.name.startsWith(`${prefix.name}/`)
            ? suite.name.substring(prefix.name.length + 1)
            : suite.name
          return {
            title: `${suiteDisplayName} (${suite.case_count || 0})`,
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
    console.log('[TaskDispatch] submitTask 开始执行');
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
      
      // 根据用户选择的页签判断设备类型
      const isRemote = deviceType === 'remote' || deviceType === 'virtual' || deviceType === 'custom'
      const isVirtual = deviceType === 'virtual' || deviceType === 'custom'
      const finalDeviceType: 'local' | 'remote' = isRemote ? 'remote' : 'local'

      console.log('[TaskDispatch submitTask] selectedDevice:', selectedDevice);
      console.log('[TaskDispatch submitTask] page deviceType (tabs):', deviceType);
      console.log('[TaskDispatch submitTask] isRemote:', isRemote);
      console.log('[TaskDispatch submitTask] isVirtual:', isVirtual);
      console.log('[TaskDispatch submitTask] finalDeviceType:', finalDeviceType);

      const taskData: TaskSubmitRequest = {
        device_id: selectedDevice!.device_id,
        device_sn: isRemote ? selectedDevice!.device_id : selectedDevice!.device_sn,
        device_model: selectedDevice!.device_model,
        device_ip: selectedDevice!.ip_address,
        worker_ip: (bestWorker && selectedTestCaseType.startsWith('KERNEL_STABILITY'))
            ? bestWorker.ipAddress
            : undefined,
        test_cases: formattedTestCases,
        test_type: selectedTestCaseType,
        is_remote: isRemote,
        device_type: finalDeviceType,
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
    { title: '设备SN', dataIndex: 'device_sn', key: 'device_sn', width: 150 },
    { title: '设备名称', dataIndex: 'device_name', key: 'device_name', width: 120 },
    { title: '设备型号', dataIndex: 'device_model', key: 'device_model', width: 100 },
    { title: '资产编码', dataIndex: 'assetCode', key: 'assetCode', width: 120 },
    { title: 'IP地址', dataIndex: 'ip_address', key: 'ip_address', width: 120 },
    { title: 'CPU', dataIndex: 'cpu', key: 'cpu', width: 80 },
    { title: 'RAM', dataIndex: 'ram', key: 'ram', width: 70 },
    { title: 'ROM', dataIndex: 'rom', key: 'rom', width: 70 },
    { title: '存储器件', dataIndex: 'storageDevice', key: 'storageDevice', width: 90, render: (val: string) => val || '-' },
    { title: 'OHOS版本', dataIndex: 'ohosVersion', key: 'ohosVersion', width: 120, render: (val: string) => val || '-' },
    { title: '内部版本', dataIndex: 'internalVersion', key: 'internalVersion', width: 100, render: (val: string) => val || '-' },
    { title: '电量', dataIndex: 'batteryLevel', key: 'batteryLevel', width: 60, render: (val: number) => val !== undefined ? `${val}%` : '-' },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (status: string) => <Tag color={getStatusColor(status)}>{status}</Tag> },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: LocalDevice) => {
        const isSelected = selectedDevice?.device_id === record.device_id
        return isSelected ? (
          <button className="select-btn danger-btn" onClick={() => setSelectedDevice(null)}>
            取消选择
          </button>
        ) : record.status === 'TESTING' ? (
          <button className="select-btn disabled-btn" disabled>
            测试中
          </button>
        ) : (
          <button className="select-btn" disabled={!['online', 'normal', 'free'].includes(record.status)} onClick={() => setSelectedDevice(record)}>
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
          <button className="select-btn" disabled={!['online', 'normal', 'free'].includes(record.status)} onClick={() => {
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
    // 所有类型都打开用例选择弹窗
    setSelectedTestCaseType(type)
    setExpandedKeys([])
    setModalVisible(true)
    if (!prefixesByType[type]) {
      fetchPrefixesByFilter(type)
    }
  }

  // 选择压测子类型后打开配置 Modal
  const handleStressSubTypeSelect = (subType: string) => {
    setStressSubTypeModalVisible(false)
    openStressTestModal(subType)
  }

  // 打开压测配置 Modal
  const openStressTestModal = async (type: string) => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    setSelectedStressTestType(type)
    setSelectedTestCaseType(type)
    setSelectedMonitors(getDefaultMonitors(type))

    // 用例 ID 从用例树选择结果获取（stressTestcaseId 已在弹窗确定按钮中设值）

    // 如果已有保存的配置，加载它；否则初始化为空
    if (savedStressConfig && savedStressConfig.taskType === type) {
      setStressVersion(savedStressConfig.version)
      setStressImageResourceUrl(savedStressConfig.imageResourceUrl || '')
      setStressNotFlash(savedStressConfig.notFlash)
      setSelectedMonitors(savedStressConfig.monitorList)
    } else {
      setStressVersion('')
      setStressImageResourceUrl('')
      setStressNotFlash(false)
    }
    setStressTestModalVisible(true)
  }

  // 保存压测配置
  const handleSaveStressConfig = () => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    if (!stressVersion) {
      message.warning('请输入版本名称')
      return
    }

    const isRemote = deviceType === 'remote' || deviceType === 'virtual' || deviceType === 'custom'

    const config: {
      taskType: string
      version: string
      deviceList: string[]
      deviceType: 'local' | 'remote'
      deviceModel?: string
      deviceIp?: string
      imageResourceUrl?: string
      notFlash: boolean
      longestTime: number
      monitorList: string[]
    } = {
      taskType: selectedStressTestType,
      version: stressVersion,
      deviceList: [isRemote ? selectedDevice.device_id : selectedDevice.device_sn],
      deviceType: isRemote ? 'remote' : 'local',
      deviceModel: selectedDevice.device_model,
      deviceIp: selectedDevice.ip_address,
      monitorList: selectedMonitors,
      imageResourceUrl: stressImageResourceUrl || undefined,
      notFlash: stressNotFlash,
      longestTime: stressLongestTime,
    }

    setSavedStressConfig(config)
    setStressTestModalVisible(false)
    message.success('配置已保存')
  }

  // 提交压测任务（使用已保存的配置）
  const handleStressTestSubmit = async () => {
    if (!savedStressConfig) {
      message.warning('请先保存配置')
      return
    }

    setStressSubmitting(true)
    try {
      const taskData: RobotTaskSubmitRequest = {
        taskType: savedStressConfig.taskType,
        version: savedStressConfig.version,
        deviceList: savedStressConfig.deviceList,
        deviceType: savedStressConfig.deviceType,
        deviceModel: savedStressConfig.deviceModel,
        deviceIp: savedStressConfig.deviceIp,
        monitorList: savedStressConfig.monitorList,
        imageResourceUrl: savedStressConfig.imageResourceUrl,
        notFlash: savedStressConfig.notFlash,
        longestTime: savedStressConfig.longestTime,
        testcaseId: stressTestcaseId || undefined,  // 传递用例 ID
      }

      const result = await robotService.submitRobotTask(taskData)

      if (result.success) {
        message.success(`压测任务已提交，等待调度执行（任务ID: ${result.task_id || '-'})`)
        // 清空保存的配置、已选设备和用例选择
        setSavedStressConfig(null)
        setSelectedDevice(null)
        setSelectedScopes([])
        setSelectedTestCaseType('')
        setStressTestcaseId(null)
        // 提交成功后保持loaidng，等待后端完成设备锁定后刷新设备列表
        fetchTasks()
        setTimeout(() => {
          fetchDevices().finally(() => {
            setStressSubmitting(false)
          })
        }, 2000)
        return // 提前返回，loading 在 fetchDevices 完成后关闭
      } else {
        message.error(result.message || '压测任务提交失败')
      }
    } catch (err) {
      console.error('Error submitting stress test:', err)
      message.error('压测任务提交失败')
    } finally {
      setStressSubmitting(false)
    }
  }

  const openFuncTestcaseModal = (type: string) => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    setSelectedTestCaseType(type)
    setFuncTestcaseModalVisible(true)
  }

  const openFuncTestModal = (type: string) => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    setSelectedFuncTestType(null)
    setSelectedKernelModule('')
    setSelectedScopes([])
    setFuncTestModalVisible(true)
  }

  const openStabilityTestModal = () => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    setStabilityTestType(null)
    setStabilityTestSubType('')
    setStabilityTestModalVisible(true)
  }

  const openSecurityTestConfig = () => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    if (!(selectedDevice as any)?.nodeId) {
      message.warning('安全测试需要通过"自定义设备"→"从节点列表选择"来选择带有节点信息的设备')
      return
    }
    // 重置安全测试配置状态（从已保存配置回填）
    setSelectedSecurityTestType(savedSecurityConfig?.brainafkEnabled ? 'brainafk' : null)
    setSecurityBrainafkEnabled(savedSecurityConfig?.brainafkEnabled ?? false)
    setSecurityApiKey(savedSecurityConfig?.apiKey ?? '')
    setSecurityApiBaseUrl(savedSecurityConfig?.apiBaseUrl ?? '')
    setSecurityScanMode(savedSecurityConfig?.scanMode ?? '')
    setSecurityScanModules(savedSecurityConfig?.scanModules ?? '')
    setSecurityDockerContainerName(savedSecurityConfig?.dockerContainerName ?? '')
    setSecurityScanModulePath(savedSecurityConfig?.scanModulePath ?? '')
    setSecurityDescription(savedSecurityConfig?.description ?? '')
    const presetPhases = ['10,22,30,40,50,60,70', '10,22,40,60', '10,22,30,40,60,70', '10,20,22,30,40,50,60,70']
    const savedPhases = savedSecurityConfig?.phases ?? '10,22,30,40,50,60,70'
    if (presetPhases.includes(savedPhases)) {
      setSecurityPhases(savedPhases)
      setSecurityCustomPhases('')
    } else {
      setSecurityPhases('custom')
      setSecurityCustomPhases(savedPhases)
    }
    setSecurityLogFile(savedSecurityConfig?.logFile ?? '')
    setSecurityTestConfigVisible(true)
  }

  const handleSecurityConfigSave = () => {
    if (securityBrainafkEnabled) {
      if (!securityApiKey.trim()) {
        message.warning('启用 brainafk 时，API Key 为必填项')
        return
      }
      if (!securityApiBaseUrl.trim()) {
        message.warning('API Base URL 必须与 API Key 同时填写')
        return
      }
    }

    if (!securityDockerContainerName.trim()) {
      message.warning('Docker 容器名称为必填项')
      return
    }

    if (!securityScanModulePath.trim()) {
      message.warning('扫描模块路径为必填项')
      return
    }

    if (securityPhases === 'custom' && !securityCustomPhases.trim()) {
      message.warning('自定义扫描阶段为必填项')
      return
    }

    const resolvedPhases = securityPhases === 'custom' ? securityCustomPhases : securityPhases

    setSavedSecurityConfig({
      brainafkEnabled: securityBrainafkEnabled,
      apiKey: securityApiKey,
      apiBaseUrl: securityApiBaseUrl,
      scanMode: securityScanMode,
      scanModules: securityScanModules,
      dockerContainerName: securityDockerContainerName,
      scanModulePath: securityScanModulePath,
      description: securityDescription,
      phases: resolvedPhases,
      logFile: securityLogFile || `brainafk_scan_${Date.now()}.log`,
    })
    setSecurityTestConfigVisible(false)
    message.success('安全测试配置已保存')
  }

  const handleSecurityTestSubmit = async () => {
    if (!savedSecurityConfig) {
      message.warning('请先保存配置')
      return
    }

    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }

    const nodeId = (selectedDevice as any)?.nodeId
    if (!nodeId) {
      message.warning('安全测试需要通过节点选择器选择设备（当前设备没有关联节点）')
      return
    }

    const taskData: SecurityTestSubmitRequest = {
      brainafkEnabled: savedSecurityConfig.brainafkEnabled,
      apiKey: savedSecurityConfig.apiKey,
      apiBaseUrl: savedSecurityConfig.apiBaseUrl,
      scanMode: savedSecurityConfig.scanMode,
      scanModules: savedSecurityConfig.scanModules,
      dockerContainerName: savedSecurityConfig.dockerContainerName || 'robot',
      scanModulePath: savedSecurityConfig.scanModulePath,
      description: savedSecurityConfig.description,
      phases: savedSecurityConfig.phases,
      logFile: savedSecurityConfig.logFile,
      nodeId,
      deviceIp: selectedDevice?.ip_address,
      device_type: (deviceType === 'remote' || deviceType === 'virtual' || deviceType === 'custom') ? 'remote' : 'local',
    }

    setSecuritySubmitting(true)
    try {
      message.loading({ content: '正在提交安全测试任务...', key: 'securitySubmit' })
      const result = await securityTestService.submitSecurityTest(taskData)
      message.destroy('securitySubmit')

      if (result.success) {
        message.success(`安全测试任务已提交 (任务ID: ${result.task_id})`)
        setSavedSecurityConfig(null)
        setSelectedDevice(null)
        setSelectedScopes([])
        setSelectedTestCaseType('')
      } else {
        // 前置验证失败等错误情况
        const errMsg = result.message || '安全测试任务提交失败'
        const step = result.step || ''
        message.error(`安全测试任务提交失败: ${errMsg}${step ? ` (${step})` : ''}`)
      }
    } catch (err) {
      console.error('Error submitting security test:', err)
      message.destroy('securitySubmit')
      message.error('安全测试任务提交失败：网络错误或服务不可用')
    } finally {
      setSecuritySubmitting(false)
    }
  }

  // 加载节点列表
  const fetchNodesList = async () => {
    setNodesListLoading(true)
    try {
      const nodes = await nodesService.findAll()
      setNodesList(nodes)
    } catch (err) {
      console.error('Error fetching nodes:', err)
      message.error('获取节点列表失败')
    } finally {
      setNodesListLoading(false)
    }
  }

  // 从节点列表中选择节点作为自定义设备
  const handleSelectNode = (node: Node) => {
    const newCustomDevice = {
      device_id: `node-${node.id}`,
      device_name: node.hostname || node.ipAddress,
      device_model: node.isDocker ? 'Docker Node' : 'SSH Node',
      ip_address: node.ipAddress,
      status: 'online',
      nodeId: node.id,
    }
    // 避免重复添加
    if (!customDevices.find(d => d.nodeId === node.id)) {
      setCustomDevices(prev => [...prev, newCustomDevice])
      // 自动选中新添加的设备
      setSelectedDevice(newCustomDevice as any)
    }
    setNodeSelectorModalVisible(false)
    message.success(`已添加节点 ${node.hostname || node.ipAddress}`)
  }

  const handleCustomDeviceRemove = (device: { device_id: string; nodeId: number }) => {
    setCustomDevices(prev => prev.filter(d => d.device_id !== device.device_id))
    if (selectedDevice?.device_id === device.device_id) {
      setSelectedDevice(null)
    }
  }

  const handleFuncTestcaseSelect = async (data: FuncTestcaseSelectData) => {
    setFuncTestcaseModalVisible(false)
    setFuncUlistMode(data.ulistMode)
    setFuncUlistUrl(data.ulistUrl)
    setFuncUlistCustomCases(data.ulistCustomCases)
    setFuncBacklist(data.backlist || [])

    setFuncConfigModalVisible(true)
  }

  const handleFuncConfigSave = (config: FuncTestConfig) => {
    setFuncTestConfig(config)
    setFuncConfigModalVisible(false)
    message.success('配置已保存')
  }

  const handleFuncTestSubmit = async () => {
    if (!funcTestConfig) {
      message.warning('请先保存配置')
      return
    }
    setFuncSubmitting(true)
    try {
      const result = await robotService.submitFuncTask(funcTestConfig)
      if (result.success) {
        message.success(`整机功能测试任务已提交（任务ID: ${result.task_id || '-'}）`)
        setFuncTestConfig(null)
        setSelectedDevice(null)
        // 提交成功后保持loaidng，等待后端完成设备锁定后刷新设备列表
        fetchTasks()
        setTimeout(() => {
          fetchDevices().finally(() => {
            setFuncSubmitting
          })
        }, 2000)
        return // 提前返回，loading 在 fetchDevices 完成后关闭
      } else {
        message.error(result.message || '任务提交失败')
      }
    } catch {
      message.error('任务提交失败')
    } finally {
      setFuncSubmitting(false)
    }
  }

  const handleStabilityTestSubmit = async () => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }

    if (!stabilityTestType || !stabilityTestSubType) {
      message.warning('请选择压测类型和子类型')
      return
    }

    setStabilityTestModalVisible(false)
    setStabilityTestSubmitting(true)

    try {
      message.loading({ content: '正在提交稳定性测试任务...', key: 'stabilityTestSubmit' })
      console.log('[稳定性测试配置]', {
        type: stabilityTestType,
        subType: stabilityTestSubType,
        device: selectedDevice
      })
      message.success('稳定性测试任务已提交')
      setStabilityTestType(null)
      setStabilityTestSubType('')
    } catch (err) {
      console.error('Error submitting stability test:', err)
      message.error('任务提交失败')
    } finally {
      setStabilityTestSubmitting(false)
      message.destroy('stabilityTestSubmit')
    }
  }

  const openDeviceModal = (ip: string) => {
    setSelectedIpGroup(ip)
    setDeviceModalVisible(true)
  }

  const handleSelectDevicePool = async (pool: DevicePoolInfo) => {
    const result = await devicesService.getDevicePoolByModel(pool.device_model)
    if (result.success && result.data?.devices?.length > 0) {
      const availableDevice = result.data.devices.find(d => 
        d.status === 'normal' || d.status === 'online' || d.status === 'free'
      )
      if (!availableDevice) {
        message.warning('该设备池中所有设备均处于忙碌状态，请稍后再试')
        return
      }
      setSelectedDevice({
        device_id: availableDevice.device_id,
        device_sn: availableDevice.device_sn,
        device_model: availableDevice.device_model,
        ip_address: availableDevice.ip_address,
        forwarder_id: availableDevice.forwarder_id,
      } as RemoteDevice)
      setSelectedDevicePool(pool)
    }
  }

  const handleViewDevicePoolDetail = (pool: DevicePoolInfo) => {
    setSelectedDevicePool(pool)
    setDeviceDetailModalVisible(true)
  }

  const handleSelectDeviceFromPool = (device: Device) => {
    if (!['online', 'normal', 'free'].includes(device.status)) {
      message.warning('该设备处于忙碌状态，无法选择')
      return
    }
    setSelectedDevice({
      device_id: device.device_id,
      device_sn: device.device_sn,
      device_model: device.device_model,
      ip_address: device.ip_address,
      forwarder_id: device.forwarder_id,
    } as RemoteDevice)
    setDeviceDetailModalVisible(false)
  }

  const getSelectedDeviceInfo = () => {
    if (!selectedDevice) return null
    
    // 根据页签选择判断设备类型
    const deviceTypeName = deviceType === 'remote' ? '远程设备' :
                          deviceType === 'virtual' ? '虚拟设备' :
                          deviceType === 'custom' ? '自定义设备' : '本地设备'

    return {
      name: selectedDevice.device_name || selectedDevice.device_sn || selectedDevice.device_id,
      sn: selectedDevice.device_sn || selectedDevice.device_id,
      model: selectedDevice.device_model || 'Unknown',
      ip: deviceType === 'virtual' ? '虚拟设备' : (deviceType === 'custom' ? selectedDevice.ip_address : (selectedDevice.ip_address || '-')),
      type: deviceTypeName
    }
  }

  const selectedDeviceInfo = getSelectedDeviceInfo()

  interface TestCaseLevel3 {
    key: string
    title: string
    desc: string
  }

  interface TestCaseLevel2 {
    key: string
    title: string
    children: TestCaseLevel3[]
  }

  interface TestCaseLevel1 {
    key: string
    title: string
    children: TestCaseLevel2[]
  }

  const testCaseCategories: TestCaseLevel1[] = [
    {
      key: 'FUNCTIONAL',
      title: '功能测试',
      children: [
        {
          key: 'KERNEL_FUNC',
          title: '内核功能',
          children: [
            { key: 'KERNEL_FUNC_MEMORY', title: '内存', desc: '内核内存功能验证' },
            { key: 'KERNEL_FUNC_STORAGE', title: '存储', desc: '内核存储功能验证' },
            { key: 'KERNEL_FUNC_NETWORK', title: '网络', desc: '内核网络功能验证' },
            { key: 'KERNEL_FUNC_DRIVER', title: '驱动&驱动框架', desc: '内核驱动及驱动框架功能验证' },
            { key: 'KERNEL_FUNC_SCHEDULE', title: '调度', desc: '内核调度功能验证' },
            { key: 'KERNEL_FUNC_POWER', title: '功耗', desc: '内核功耗功能验证' },
            { key: 'KERNEL_FUNC_DFX', title: 'DFX', desc: '内核DFX功能验证' },
            { key: 'KERNEL_FUNC_SECURITY', title: '安全', desc: '内核安全功能验证' },
            { key: 'KERNEL_FUNC_MICROKERNEL', title: '微核', desc: '内核微核功能验证' },
          ]
        },
        {
          key: 'SYSTEM_FUNC',
          title: '整机功能',
          children: [
            { key: 'SYSTEM_FUNC_GENERAL', title: '通用', desc: '整机系统基础功能验证' },
          ]
        }
      ]
    },
    {
      key: 'PERFORMANCE',
      title: '性能测试',
      children: [
        {
          key: 'MICRO_PERF',
          title: '微观性能',
          children: [
            { key: 'MICRO_PERF_HMBENCHMARK', title: 'hmbenchmark', desc: 'hmbenchmark性能测试' },
            { key: 'MICRO_PERF_MUSL_BENCHMARK', title: 'musl-benchmark', desc: 'musl-benchmark性能测试' },
            { key: 'MICRO_PERF_LMBENCH', title: 'lmbench', desc: 'lmbench性能测试' },
            { key: 'MICRO_PERF_NETPERF', title: 'netperf', desc: 'netperf性能测试' },
            { key: 'MICRO_PERF_FIO', title: 'fio', desc: 'fio性能测试' },
            { key: 'MICRO_PERF_FS_MARK', title: 'fs-mark', desc: 'fs-mark性能测试' },
            { key: 'MICRO_PERF_IOZONE', title: 'iozone', desc: 'iozone性能测试' },
            { key: 'MICRO_PERF_IPERF', title: 'iperf', desc: 'iperf性能测试' },
            { key: 'MICRO_PERF_LIBMICRO', title: 'libmicro', desc: 'libmicro性能测试' },
            { key: 'MICRO_PERF_SYSBENCH', title: 'sysbench', desc: 'sysbench性能测试' },
            { key: 'MICRO_PERF_RT_TESTS', title: 'rt-tests', desc: 'rt-tests性能测试' },
            { key: 'MICRO_PERF_MIMALLOC_BENCH', title: 'mimalloc-bench', desc: 'mimalloc-bench性能测试' },
            { key: 'MICRO_PERF_LIBC_BENCH', title: 'libc-bench', desc: 'libc-bench性能测试' },
            { key: 'MICRO_PERF_VIRTUALIZATION', title: '虚拟化', desc: '虚拟化微观性能测试' },
          ]
        },
        {
          key: 'SYSTEM_PERF',
          title: '整机性能',
          children: [
            { key: 'SYSTEM_PERF_STORAGE_AGING', title: '存储老化模型', desc: '存储老化模型测试' },
            { key: 'SYSTEM_PERF_LONG_RELOAD', title: '长时重载模型', desc: '长时重载模型测试' },
            { key: 'SYSTEM_PERF_DYNAMIC', title: '动态性能模型', desc: '动态性能模型测试' },
            { key: 'SYSTEM_PERF_STATIC', title: '静态性能模型', desc: '静态性能模型测试' },
            { key: 'SYSTEM_PERF_MEMORY_NOISE', title: '内存底噪模型', desc: '内存底噪模型测试' },
            { key: 'SYSTEM_PERF_LOAD_REDUCTION', title: '降负载模型', desc: '降负载模型测试' },
            { key: 'SYSTEM_PERF_POWER_DYNAMIC', title: '动态功耗模型', desc: '动态功耗模型测试' },
          ]
        }
      ]
    },
    {
      key: 'STABILITY',
      title: '稳定性测试',
      children: [
        {
          key: 'KERNEL_STABILITY',
          title: '内核压测',
          children: [
            { key: 'KERNEL_STABILITY_STORAGE', title: '存储一致性', desc: '存储一致性压测' },
            { key: 'KERNEL_STABILITY_WHITEBOX', title: '全量白盒', desc: '全量白盒压测' },
            { key: 'KERNEL_STABILITY_MEMORY', title: '内存专项', desc: '内存专项压测' },
            { key: 'KERNEL_STABILITY_NETWORK', title: '网络专项', desc: '网络专项压测' },
            { key: 'KERNEL_STABILITY_DRIVER', title: '驱动专项', desc: '驱动&驱动框架压测' },
            { key: 'KERNEL_STABILITY_SCHEDULE', title: '调度专项', desc: '调度专项压测' },
            { key: 'KERNEL_STABILITY_FILESYSTEM', title: '文件系统', desc: '文件系统压测' },
          ]
        },
        {
          key: 'SYSTEM_STABILITY',
          title: '整机压测',
          children: [
            { key: 'SYSTEM_STABILITY_KINGKONG', title: 'kingkong', desc: 'kingkong压测' },
            { key: 'SYSTEM_STABILITY_MTBF', title: 'MTBF', desc: 'MTBF压测' },
            { key: 'SYSTEM_STABILITY_REBOOT', title: '开关机', desc: '开关机压测' },
            { key: 'SYSTEM_STABILITY_SLEEP_WAKE', title: '休眠唤醒', desc: '休眠唤醒压测' },
          ]
        }
      ]
    },
    {
      key: 'COMPATIBILITY',
      title: '兼容性测试',
      children: [
        {
          key: 'COMPAT_OPEN_SOURCE',
          title: '开源兼容测试',
          children: [
            { key: 'COMPAT_OPEN_SOURCE_XTS', title: 'XTS', desc: 'XTS兼容性测试' },
            { key: 'COMPAT_OPEN_SOURCE_LIBC_TEST', title: 'libc-test', desc: 'libc-test兼容性测试' },
            { key: 'COMPAT_OPEN_SOURCE_VTS_LTP', title: 'VTS-ltp', desc: 'VTS-ltp兼容性测试' },
          ]
        },
        {
          key: 'HMKCTS',
          title: 'HM-KCTS',
          children: [
            { key: 'HMKCTS_MEMORY', title: '内存', desc: 'HM-KCTS内存测试' },
            { key: 'HMKCTS_STORAGE', title: '存储', desc: 'HM-KCTS存储测试' },
            { key: 'HMKCTS_NETWORK', title: '网络', desc: 'HM-KCTS网络测试' },
            { key: 'HMKCTS_DRIVER', title: '驱动', desc: 'HM-KCTS驱动测试' },
            { key: 'HMKCTS_SCHEDULE', title: '调度', desc: 'HM-KCTS调度测试' },
            { key: 'HMKCTS_POWER', title: '功耗', desc: 'HM-KCTS功耗测试' },
            { key: 'HMKCTS_DFX', title: 'DFX', desc: 'HM-KCTS DFX测试' },
            { key: 'HMKCTS_SECURITY', title: '安全', desc: 'HM-KCTS安全测试' },
            { key: 'HMKCTS_MICROKERNEL', title: '微核', desc: 'HM-KCTS微核测试' },
          ]
        },
        {
          key: 'APP_COMPAT',
          title: '应用兼容性',
          children: [
            { key: 'APP_COMPAT_DONGHU', title: '东湖黑花闪', desc: '东湖黑花闪测试' },
          ]
        }
      ]
    },
    {
      key: 'RELIABILITY',
      title: '可靠性测试',
      children: [
        {
          key: 'RHONGMENG',
          title: 'rHongmeng',
          children: [
            { key: 'RHONGMENG_GENERAL', title: '通用', desc: 'rHongmeng可靠性测试' },
          ]
        }
      ]
    },
    {
      key: 'SECURITY',
      title: '安全测试',
      children: [
        {
          key: 'SYZKALLER',
          title: 'syzkaller',
          children: [
            { key: 'SYZKALLER_HM_FUZZ_TEST', title: 'hm-fuzz-test', desc: 'hm-fuzz-test安全测试' },
            { key: 'SYZKALLER_HM_SYZKALLER', title: 'hm-syzkaller', desc: 'hm-syzkaller安全测试' },
          ]
        },
        {
          key: 'DT_FUZZ',
          title: 'dt-fuzz',
          children: [
            { key: 'DT_FUZZ_GENERAL', title: '通用', desc: 'dt-fuzz安全测试' },
          ]
        },
        {
          key: 'TRINITY',
          title: 'trinity',
          children: [
            { key: 'TRINITY_GENERAL', title: '通用', desc: 'trinity安全测试' },
          ]
        },
        {
          key: 'COCCINELLE',
          title: 'coccinelle',
          children: [
            { key: 'COCCINELLE_GENERAL', title: '通用', desc: 'coccinelle安全测试' },
          ]
        }
      ]
    }
  ]

  const getTestCaseTypeName = (key: string) => {
    for (const level1 of testCaseCategories) {
      for (const level2 of level1.children) {
        const level3 = level2.children.find(c => c.key === key)
        if (level3) {
          return `${level1.title} - ${level2.title} - ${level3.title}`
        }
      }
    }
    return '测试用例'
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
          <div className="glass-card" style={{ animationDelay: '0.1s', overflowX: 'auto' }}>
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
              <Radio.Button value="custom"><PlusOutlined /> 自定义设备</Radio.Button>
            </Radio.Group>

            {error && <Alert title={error} type="error" showIcon style={{ marginBottom: 16 }} />}

            <Spin spinning={loading}>
              {deviceType === 'local' ? (
                localDevices.length === 0 ? (
                  <Empty 
                    description={
                      <span>
                        暂无本地设备{' '}
                        <a 
                          href="https://codehub-y.huawei.com/HongMengOS/Test/device_test/wiki?categoryId=8&sn=WIKI2026043010962400" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ color: '#2563eb', textDecoration: 'underline' }}
                        >
                          点击查看本地设备接入指南（执行测试步骤前两步就行）
                        </a>
                      </span>
                    } 
                  />
                ) : (
                  <Table 
                    columns={localDeviceColumns} 
                    dataSource={localDevices} 
                    rowKey="device_id" 
                    pagination={false} 
                    size="small"
                    scroll={{ x: 1400 }}
                  />
                )
              ) : deviceType === 'remote' ? (
                <DevicePoolList
                  pools={devicePool}
                  onSelectPool={handleSelectDevicePool}
                  onViewPoolDetail={handleViewDevicePoolDetail}
                  selectedModel={selectedDevicePool?.device_model}
                  loading={loading}
                />
              ) : deviceType === 'virtual' ? (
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
              ) : (
                /* 自定义设备 Tab — 节点选择器 */
                <div>
                  <div className="device-grid">
                    {customDevices.map(device => (
                      <div
                        key={device.device_id}
                        className={`device-card ${selectedDevice?.device_id === device.device_id ? 'selected' : ''}`}
                        onClick={() => setSelectedDevice(device as any)}
                      >
                        <h3 className="device-card-ip">{device.device_name}</h3>
                        <p className="device-card-status">
                          {device.device_model} · {device.ip_address}
                          {device.nodeId && <span style={{ color: '#2563eb', marginLeft: 4 }}>Node #{device.nodeId}</span>}
                        </p>
                        <button
                          className="cancel-select-btn"
                          style={{ top: 4, right: 4, fontSize: 10, padding: '2px 6px' }}
                          onClick={(e) => { e.stopPropagation(); handleCustomDeviceRemove(device) }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {customDevices.length === 0 && (
                      <Empty description="暂未添加节点，点击下方按钮从节点列表中选择" />
                    )}
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
                    <button
                      className="custom-device-btn"
                      onClick={() => {
                        fetchNodesList()
                        setNodeSelectorModalVisible(true)
                      }}
                    >
                      <CloudServerOutlined />
                      <span>从节点列表选择</span>
                    </button>
                  </div>
                </div>
              )}
            </Spin>
          </div>

          <div className="glass-card" style={{ animationDelay: '0.2s' }}>
            <div className="card-header">
              <h3 className="card-title">
                <UnorderedListOutlined className="card-title-icon" />
                <span>测试服务选择</span>
              </h3>
            </div>

            <div className="test-service-cards">
              <div className="test-service-card available" onClick={() => openFuncTestModal('FUNCTIONAL')}>
                <div className="test-service-card-icon">
                  <CheckCircleOutlined />
                </div>
                <h3 className="test-service-card-title">功能测试</h3>
                <p className="test-service-card-desc">验证系统功能正确性</p>
              </div>
              
              <div className="test-service-card unsupported">
                <div className="test-service-card-icon">
                  <ClockCircleOutlined />
                </div>
                <h3 className="test-service-card-title">性能测试</h3>
                <p className="test-service-card-desc">评估系统性能指标</p>
                <div className="unsupported-overlay">暂不支持</div>
              </div>
              
              <div className="test-service-card available" onClick={() => openStabilityTestModal()}>
                <div className="test-service-card-icon">
                  <CheckCircleOutlined />
                </div>
                <h3 className="test-service-card-title">稳定性测试</h3>
                <p className="test-service-card-desc">长时间运行稳定性验证</p>
              </div>
              
              <div className="test-service-card unsupported">
                <div className="test-service-card-icon">
                  <ClockCircleOutlined />
                </div>
                <h3 className="test-service-card-title">兼容性测试</h3>
                <p className="test-service-card-desc">软硬件兼容性验证</p>
                <div className="unsupported-overlay">暂不支持</div>
              </div>
              
              <div className="test-service-card unsupported">
                <div className="test-service-card-icon">
                  <ClockCircleOutlined />
                </div>
                <h3 className="test-service-card-title">可靠性测试</h3>
                <p className="test-service-card-desc">系统可靠性评估</p>
                <div className="unsupported-overlay">暂不支持</div>
              </div>
              
              <div className="test-service-card available" onClick={() => openSecurityTestConfig()}>
                <div className="test-service-card-icon">
                  <SafetyOutlined />
                </div>
                <h3 className="test-service-card-title">安全测试</h3>
                <p className="test-service-card-desc">安全漏洞检测</p>
              </div>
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
                <span className="selected-section-title">已选内容</span>
              </div>

              {(() => {
                // 分流显示不同任务类型的内容
                switch (true) {
                  // 整机功能测试配置
                  case funcTestConfig !== null:
                    return (
                      <div className="selected-device-info">
                        <div className="selected-device-name">整机功能测试</div>
                        <div className="selected-device-detail">版本: {funcTestConfig.version}</div>
                        <div className="selected-device-detail">体系: {funcTestConfig.versionSystem} / {funcTestConfig.buildType} / {funcTestConfig.versionBranch}</div>
                        <div className="selected-device-detail">清单: {funcTestConfig.ulistMode === 'all' ? '全量' : funcTestConfig.ulistMode === 'url' ? 'URL清单' : `自选(${funcTestConfig.ulistCustomCases?.length || 0}个)`}</div>
                        <div className="selected-device-detail">设备: {funcTestConfig.deviceList[0]}</div>
                        {funcTestConfig.notFlash && (
                          <div className="selected-device-detail" style={{ color: '#1890ff' }}>不刷机</div>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button
                            className="cancel-select-btn"
                            onClick={() => setFuncConfigModalVisible(true)}
                          >
                            编辑配置
                          </button>
                          <button
                            className="testcase-item-delete"
                            onClick={() => {
                              setFuncTestConfig(null)
                              message.info('已清除配置')
                            }}
                          >
                            清除
                          </button>
                        </div>
                      </div>
                    )

                  // 安全测试配置
                  case savedSecurityConfig !== null:
                    return (
                      <div className="selected-device-info">
                        <div className="selected-device-name">安全测试</div>
                        <div className="selected-device-detail">brainafk: {savedSecurityConfig.brainafkEnabled ? '启用' : '禁用'}</div>
                        {savedSecurityConfig.brainafkEnabled && (
                          <>
                            <div className="selected-device-detail">API Key: {savedSecurityConfig.apiKey ? savedSecurityConfig.apiKey.substring(0, 8) + '...' : '-'}</div>
                            <div className="selected-device-detail">API Base URL: {savedSecurityConfig.apiBaseUrl || '-'}</div>
                            <div className="selected-device-detail">扫描模式: {savedSecurityConfig.scanMode || '-'}</div>
                            <div className="selected-device-detail">扫描模块: {savedSecurityConfig.scanModules || '-'}</div>
                            <div className="selected-device-detail">容器名: {savedSecurityConfig.dockerContainerName}</div>
                            <div className="selected-device-detail">扫描路径: {savedSecurityConfig.scanModulePath || '-'}</div>
                            <div className="selected-device-detail">描述: {savedSecurityConfig.description || '-'}</div>
                            <div className="selected-device-detail">扫描阶段: {savedSecurityConfig.phases || '-'}</div>
                            <div className="selected-device-detail">日志文件: {savedSecurityConfig.logFile || '-'}</div>
                          </>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button
                            className="cancel-select-btn"
                            onClick={() => openSecurityTestConfig()}
                          >
                            编辑配置
                          </button>
                          <button
                            className="testcase-item-delete"
                            onClick={() => {
                              setSavedSecurityConfig(null)
                              message.info('已清除配置')
                            }}
                          >
                            清除
                          </button>
                        </div>
                      </div>
                    )

                  // 压测任务配置
                  case savedStressConfig !== null:
                    return (
                      <div className="selected-device-info">
                        <div className="selected-device-name">
                          {STRESS_TEST_TYPES.find(t => t.key === savedStressConfig.taskType)?.title || savedStressConfig.taskType}
                        </div>
                        <div className="selected-device-detail">版本: {savedStressConfig.version}</div>
                        <div className="selected-device-detail">设备: {savedStressConfig.deviceList[0]}</div>
                        <div className="selected-device-detail">类型: {savedStressConfig.deviceType === 'local' ? '本地' : '远程'}</div>
                        <div className="selected-device-detail">监控器: {savedStressConfig.monitorList.length} 个</div>
                        {savedStressConfig.notFlash && (
                          <div className="selected-device-detail" style={{ color: '#1890ff' }}>不刷机</div>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button
                            className="cancel-select-btn"
                            onClick={() => openStressTestModal(savedStressConfig.taskType)}
                          >
                            编辑配置
                          </button>
                          <button
                            className="testcase-item-delete"
                            onClick={() => {
                              setSavedStressConfig(null)
                              message.info('已清除配置')
                            }}
                          >
                            清除
                          </button>
                        </div>
                      </div>
                    )

                  // 普通测试用例（默认）
                  default:
                    return (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <Badge count={selectedScopes.reduce((sum, s) => sum + s.caseCount, 0)} style={{ backgroundColor: selectedScopes.length > 0 ? '#52c41a' : '#d9d9d9' }} />
                          {selectedScopes.length > 0 && (
                            <button className="testcase-item-delete" onClick={() => setSelectedScopes([])}>
                              清除全部
                            </button>
                          )}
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
                      </>
                    )
                }
              })()}
            </div>

            <div className="divider" />

            {/* 最优Worker卡片 - 本地设备+稳定性压测场景显示 */}
            {deviceType === 'local' && selectedTestCaseType.startsWith('KERNEL_STABILITY') && (
              <div className="best-worker-card glass-card" style={{ animationDelay: '0.35s' }}>
                <div className="card-header">
                  <h3 className="card-title">
                    <CloudServerOutlined className="card-title-icon" />
                    <span>最优Worker</span>
                    {bestWorkerLoading && <LoadingOutlined spin style={{ fontSize: '14px', marginLeft: '8px' }} />}
                  </h3>
                </div>
                <div className="best-worker-content">
                  {bestWorkerLoading ? (
                    <div className="loading-text">正在获取最优Worker...</div>
                  ) : bestWorker ? (
                    <div className="worker-info">
                      <div className="worker-info-row">
                        <span className="worker-info-label">IP地址</span>
                        <span className="worker-info-value">{bestWorker.ipAddress}</span>
                      </div>
                      <div className="worker-info-row">
                        <span className="worker-info-label">主机名</span>
                        <span className="worker-info-value">{bestWorker.hostname || '-'}</span>
                      </div>
                      <div className="worker-info-row">
                        <span className="worker-info-label">负载评分</span>
                        <span className="worker-info-value score">
                          <span className={`score-value ${bestWorker.loadScore && bestWorker.loadScore < 60 ? 'low' : bestWorker.loadScore < 80 ? 'medium' : 'high'}`}>
                            {bestWorker.loadScore || 0}
                          </span>
                          <span className="score-desc">分</span>
                        </span>
                      </div>
                      {bestWorker.cpuUsagePercent !== undefined && (
                        <div className="worker-info-row">
                          <span className="worker-info-label">CPU使用率</span>
                          <span className="worker-info-value">{bestWorker.cpuUsagePercent}%</span>
                        </div>
                      )}
                      {bestWorker.memoryUsagePercent !== undefined && (
                        <div className="worker-info-row">
                          <span className="worker-info-label">内存使用率</span>
                          <span className="worker-info-value">{bestWorker.memoryUsagePercent}%</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="empty-worker">暂无可用Worker节点</div>
                  )}
                </div>
              </div>
            )}

            <div className="divider" />

            <button
              className="submit-btn"
              onClick={async () => {
                switch (true) {
                  case funcTestConfig !== null:
                    return handleFuncTestSubmit()
                  case savedSecurityConfig !== null:
                    return handleSecurityTestSubmit()
                  case savedStressConfig !== null:
                    return handleStressTestSubmit()
                  // 后续可扩展其他任务类型
                  default:
                    return handleTaskSubmit()
                }
              }}
              disabled={(() => {
                switch (true) {
                  case funcTestConfig !== null:
                    return funcSubmitting
                  case savedSecurityConfig !== null:
                    return securitySubmitting
                  case savedStressConfig !== null:
                    return stressSubmitting
                  default:
                    return !selectedDevice || selectedScopes.length === 0 || taskSubmitting
                }
              })()}
            >
              {(() => {
                switch (true) {
                  case funcTestConfig !== null && funcSubmitting:
                    return <><LoadingOutlined spin /><span>提交中...</span></>
                  case savedSecurityConfig !== null && securitySubmitting:
                    return <><LoadingOutlined spin /><span>提交中...</span></>
                  case savedStressConfig !== null && stressSubmitting:
                    return <><LoadingOutlined spin /><span>提交中...</span></>
                  default:
                    return <><SendOutlined /><span>提交任务</span></>
                }
              })()}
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
                      statusUpper === 'SCHEDULED' ? '已计划' :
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
          <Button key="ok" type="primary" onClick={() => {
            // 如果是 Robot 压测类型，关闭用例选择弹窗并打开配置弹窗
            if (selectedTestCaseType.startsWith('SYSTEM_STABILITY_') || selectedTestCaseType === 'KERNEL_STABILITY_MEMORY') {
              setModalVisible(false)
              // 获取选中的第一个用例 ID（如果有）
              const firstCase = selectedScopes.find(s => s.type === 'case')
              if (firstCase?.caseId) {
                setStressTestcaseId(Number(firstCase.caseId))
              }
              openStressTestModal(selectedTestCaseType)
            } else {
              // 普通测试，直接关闭
              setModalVisible(false)
            }
          }}>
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
                  const parts = key.replace('suite::', '').split('::::')
                  const prefixName = parts[0]
                  const suiteName = parts.slice(1).join('::::')
                  if (!casesBySuite[`${selectedTestCaseType}-${prefixName}-${suiteName}`]) {
                    await fetchCasesForSuite(selectedTestCaseType, prefixName, suiteName)
                  }
                }
              } else {
                const collapsedKey = info.node.key
                const newKeys = keys.filter(k => {
                  if (collapsedKey.startsWith('prefix::')) {
                    const prefixName = collapsedKey.replace('prefix::', '')
                    return !k.startsWith(`suite::${prefixName}::::`)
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
              
              // 整机稳定性压测仅支持单选：勾选时先清空已有选择
              const isStressSingleSelect = selectedTestCaseType.startsWith('SYSTEM_STABILITY_') || selectedTestCaseType === 'KERNEL_STABILITY_MEMORY'
              let newScopes = isStressSingleSelect ? [] : [...selectedScopes]
              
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
                const parts = nodeKey.replace('suite::', '').split('::::')
                const prefixName = parts[0]
                const suiteName = parts.slice(1).join('::::')
                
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
      <DeviceDetailModal
        visible={deviceDetailModalVisible}
        deviceModel={selectedDevicePool?.device_model || ''}
        onClose={() => setDeviceDetailModalVisible(false)}
        onSelectDevice={handleSelectDeviceFromPool}
        selectedDeviceSn={selectedDevice?.device_sn}
      />

      {/* 压测子类型选择 Modal */}
      <Modal
        className="dispatch-modal"
        title={selectedTestCaseType === 'SYSTEM_STABILITY' ? '整机稳定性压测' : '底层长稳压测'}
        open={stressSubTypeModalVisible}
        onCancel={() => setStressSubTypeModalVisible(false)}
        closeIcon={<span style={{ fontSize: '18px', lineHeight: '18px', display: 'inline-block', width: '18px', height: '18px', textAlign: 'center' }}>×</span>}
        footer={null}
        width={500}
      >
        <div style={{ padding: '16px 0' }}>
          <div className="testcase-grid">
            {(selectedTestCaseType === 'SYSTEM_STABILITY' ? STABILITY_TEST_TYPES : LONGRUN_TEST_TYPES).map(type => (
              <div
                key={type.key}
                className="testcase-card"
                onClick={() => handleStressSubTypeSelect(type.key)}
                style={{ cursor: 'pointer' }}
              >
                <h3 className="testcase-card-title">{type.title}</h3>
                <p className="testcase-card-desc">{type.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* 压测任务配置 Modal */}
      <Modal
        className="dispatch-modal"
        title={`压测配置 - ${STRESS_TEST_TYPES.find(t => t.key === selectedStressTestType)?.title || '压测'}`}
        open={stressTestModalVisible}
        onCancel={() => setStressTestModalVisible(false)}
        closeIcon={<span style={{ fontSize: '18px', lineHeight: '18px', display: 'inline-block', width: '18px', height: '18px', textAlign: 'center' }}>×</span>}
        footer={[
          <Button key="cancel" onClick={() => setStressTestModalVisible(false)}>
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleSaveStressConfig}>
            保存配置
          </Button>,
        ]}
        width={700}
      >
        <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
          {/* 已选设备信息 */}
          <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 6 }}>
            <div style={{ fontWeight: 500, marginBottom: 8 }}>已选设备</div>
            <div>设备: {selectedDevice?.device_id} ({selectedDevice?.device_model})</div>
            <div>IP: {selectedDevice?.ip_address}</div>
          </div>

          {/* 版本名称 */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>
              版本名称 <span style={{ color: '#ff4d4f' }}>*</span>
            </div>
            <Input
              placeholder="请输入版本名称（如：xxx_20260407）"
              value={stressVersion}
              onChange={(e) => setStressVersion(e.target.value)}
            />
          </div>

          {/* 镜像资源 URL */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>镜像资源 URL（可选）</div>
            <Input
              placeholder="请输入镜像资源 URL"
              value={stressImageResourceUrl}
              onChange={(e) => setStressImageResourceUrl(e.target.value)}
            />
          </div>

          {/* 不刷机选项 */}
          <div style={{ marginBottom: 16 }}>
            <Checkbox
              checked={stressNotFlash}
              onChange={(e) => setStressNotFlash(e.target.checked)}
            >
              不刷机（使用设备当前系统）
            </Checkbox>
          </div>

          {/* 最长运行时间 */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>
              最长运行时间 <span style={{ color: '#ff4d4f' }}>*</span>
              <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>（单位：小时）</span>
            </div>
            <InputNumber
              min={1}
              max={168}
              value={stressLongestTime}
              onChange={(value) => setStressLongestTime(value || 12)}
              style={{ width: '100%' }}
              placeholder="请输入最长运行时间，默认12小时"
            />
          </div>

          {/* 监控器选择 */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>
              监控器选择 <span style={{ color: '#1890ff', fontSize: 12, marginLeft: 8 }}>（默认已选中推荐监控器）</span>
            </div>
            <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: 12, maxHeight: 200, overflow: 'auto' }}>
              <Checkbox.Group
                value={selectedMonitors}
                onChange={(values) => setSelectedMonitors(values as string[])}
                style={{ width: '100%' }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {MONITORS.map(monitor => (
                    <Checkbox
                      key={monitor.key}
                      value={monitor.key}
                      disabled={monitor.key === 'common'}
                      checked={monitor.key === 'common' || selectedMonitors.includes(monitor.key)}
                    >
                      {monitor.title}
                      <span style={{ color: '#888', fontSize: 12, marginLeft: 4 }}>({monitor.interval})</span>
                    </Checkbox>
                  ))}
                </div>
              </Checkbox.Group>
            </div>
          </div>

          {/* 已选监控器预览 */}
          <div style={{ marginTop: 16, padding: 12, background: '#e6f7ff', borderRadius: 6 }}>
            <div style={{ fontWeight: 500, marginBottom: 8 }}>已选监控器 ({selectedMonitors.length})</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {selectedMonitors.map(monitorKey => (
                <Tag key={monitorKey} color="blue">
                  {MONITORS.find(m => m.key === monitorKey)?.title || monitorKey}
                </Tag>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* YAML 展示 Modal（调试用） */}
      <Modal
        className="dispatch-modal"
        title="生成的 YAML 文件内容"
        open={stressYamlModalVisible}
        onCancel={() => setStressYamlModalVisible(false)}
        closeIcon={<span style={{ fontSize: '18px', lineHeight: '18px', display: 'inline-block', width: '18px', height: '18px', textAlign: 'center' }}>×</span>}
        footer={[
          <Button key="close" onClick={() => setStressYamlModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={800}
      >
        <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
          <pre style={{
            background: '#f5f5f5',
            padding: '16px',
            borderRadius: '6px',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            fontSize: '12px'
          }}>
            {generatedYaml}
          </pre>
        </div>
      </Modal>

      {/* 功能测试配置弹窗 - 合并所有步骤到一个弹窗 */}
      <Modal
        className="dispatch-modal"
        title="功能测试配置"
        open={funcTestModalVisible}
        onCancel={() => {
          setFuncTestModalVisible(false)
          setSelectedFuncTestType(null)
          setSelectedKernelModule('')
          setSelectedScopes([])
        }}
        footer={[
          <Button key="cancel" onClick={() => {
            setFuncTestModalVisible(false)
            setSelectedFuncTestType(null)
            setSelectedKernelModule('')
            setSelectedScopes([])
          }}>
            取消
          </Button>,
          (selectedFuncTestType === 'kernel' && selectedKernelModule && selectedScopes.length > 0) && (
            <Button 
              key="submit" 
              type="primary" 
              onClick={() => {
                setFuncTestModalVisible(false)
              }}>
              确认
            </Button>
          ),
          selectedFuncTestType === 'system' && (
            <Button 
              key="submit" 
              type="primary" 
              onClick={() => {
                setFuncTestModalVisible(false)
                setSelectedTestCaseType('SYSTEM_FUNC_GENERAL')
                setFuncTestcaseModalVisible(true)
              }}>
              下一步
            </Button>
          ),
        ].filter(Boolean)}
        width={1100}
        style={{ top: 10 }}
        styles={{ body: { padding: 24 } }}
      >
        <div style={{ minHeight: 400 }}>
          {/* 第一步：选择测试类型 */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>测试类型</div>
            <Radio.Group
              value={selectedFuncTestType}
              onChange={(e) => {
                setSelectedFuncTestType(e.target.value)
                setSelectedKernelModule('')
              }}
              style={{ display: 'flex', gap: 16 }}
            >
              <Radio.Button value="kernel" style={{ height: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>内核功能测试</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>验证内核各模块功能正确性</div>
              </Radio.Button>
              <Radio.Button value="system" style={{ height: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>整机功能测试</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>验证整机系统基础功能（通用）</div>
              </Radio.Button>
            </Radio.Group>
          </div>

          {/* 第二步：选择模块 */}
          {selectedFuncTestType && (
            <div>
              <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
                {selectedFuncTestType === 'kernel' ? '内核功能模块' : '整机功能模式'}
              </div>
              {selectedFuncTestType === 'kernel' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  {[
                    { key: 'KERNEL_FUNC_MEMORY', title: '内存', desc: '内核内存功能验证' },
                    { key: 'KERNEL_FUNC_STORAGE', title: '存储', desc: '内核存储功能验证' },
                    { key: 'KERNEL_FUNC_NETWORK', title: '网络', desc: '内核网络功能验证' },
                    { key: 'KERNEL_FUNC_DRIVER', title: '驱动&驱动框架', desc: '内核驱动及驱动框架功能验证' },
                    { key: 'KERNEL_FUNC_SCHEDULE', title: '调度', desc: '内核调度功能验证' },
                    { key: 'KERNEL_FUNC_POWER', title: '功耗', desc: '内核功耗功能验证' },
                    { key: 'KERNEL_FUNC_DFX', title: 'DFX', desc: '内核DFX功能验证' },
                    { key: 'KERNEL_FUNC_SECURITY', title: '安全', desc: '内核安全功能验证' },
                    { key: 'KERNEL_FUNC_MICROKERNEL', title: '微核', desc: '内核微核功能验证' },
                  ].map(module => (
                    <div
                      key={module.key}
                      className={`testcase-card ${selectedKernelModule === module.key ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedKernelModule(module.key)
                        setFuncTestModalVisible(false)
                        openFuncTestcaseModal(module.key)
                      }}
                    >
                      <h3 className="testcase-card-title">{module.title}</h3>
                      <p className="testcase-card-desc">{module.desc}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  <div
                    className={`testcase-card ${selectedKernelModule === 'SYSTEM_FUNC_GENERAL' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedKernelModule('SYSTEM_FUNC_GENERAL')
                    }}
                  >
                    <h3 className="testcase-card-title">通用</h3>
                    <p className="testcase-card-desc">整机系统基础功能验证</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 第三步：内核功能测试用例选择（多选） */}
          {selectedFuncTestType === 'kernel' && selectedKernelModule && (
            <div style={{ marginTop: 28 }}>
              <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
                测试用例选择（多选）
              </div>
              <div style={{ 
                maxHeight: 400,
                overflowY: 'auto',
                padding: '8px',
                background: '#fafafa',
                borderRadius: 8
              }}>
                <Tree
                  checkable
                  blockNode
                  expandedKeys={expandedKeys}
                  autoExpandParent={false}
                  onExpand={(keys: any, info: any) => {
                    const stringKeys = (Array.isArray(keys) ? keys : []).map(k => String(k))
                    setExpandedKeys(stringKeys)
                    if (info.expanded) {
                      const key = String(info.node.key)
                      if (key.startsWith('prefix::')) {
                        const prefixName = key.replace('prefix::', '')
                        if (!suitesByPrefix[`${selectedKernelModule}-${prefixName}`]) {
                          fetchSuitesForPrefix(selectedKernelModule, prefixName)
                        }
                      } else if (key.startsWith('suite::')) {
                        const parts = key.replace('suite::', '').split('::::')
                        const prefixName = parts[0]
                        const suiteName = parts.slice(1).join('::::')
                        if (!casesBySuite[`${selectedKernelModule}-${prefixName}-${suiteName}`]) {
                          fetchCasesForSuite(selectedKernelModule, prefixName, suiteName)
                        }
                      }
                    }
                  }}
                  onCheck={async (checkedKeys: any, info: any) => {
                    const checked = Array.isArray(checkedKeys) ? checkedKeys : (checkedKeys.checked || [])
                    const nodeKey = info.node.key as string
                    const isChecked = info.checked
                    
                    let newScopes = [...selectedScopes]
                    
                    if (nodeKey.startsWith('prefix::')) {
                      const prefixName = nodeKey.replace('prefix::', '')
                      
                      if (isChecked) {
                        newScopes = newScopes.filter(s => s.prefix !== prefixName)
                        const prefix = prefixesByType[selectedKernelModule]?.find((p: any) => p.name === prefixName)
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
                        
                        let suites = suitesByPrefix[`${selectedKernelModule}-${prefixName}`] || []
                        if (suites.length === 0) {
                          suites = await fetchSuitesForPrefix(selectedKernelModule, prefixName)
                        }
                        
                        const selectedSuitesInPrefix = newScopes.filter(s => s.prefix === prefixName && s.type === 'suite')
                        const allSuiteNames = suites.map((s: any) => s.name)
                        const selectedSuiteNames = selectedSuitesInPrefix.map(s => s.suite)
                        
                        selectedSuiteNames.push(suiteName)
                        
                        const allSelected = allSuiteNames.every((name: string) => selectedSuiteNames.includes(name))
                        
                        if (allSelected && allSuiteNames.length > 0) {
                          const prefix = prefixesByType[selectedKernelModule]?.find((p: any) => p.name === prefixName)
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
                          let suites = suitesByPrefix[`${selectedKernelModule}-${prefixName}`] || []
                          if (suites.length === 0) {
                            suites = await fetchSuitesForPrefix(selectedKernelModule, prefixName)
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
                          
                          let suiteCases = casesBySuite[`${selectedKernelModule}-${prefixName}-${suiteName}`] || []
                          if (suiteCases.length === 0) {
                            suiteCases = await fetchCasesForSuite(selectedKernelModule, prefixName, suiteName)
                          }
                          
                          newScopes = newScopes.filter(s => !(s.prefix === prefixName && (s.type === 'prefix' || (s.type === 'suite' && s.suite === suiteName) || (s.type === 'case' && s.caseId === caseId))))
                          
                          const selectedCasesInSuite = newScopes.filter(s => s.prefix === prefixName && s.type === 'case')
                          const allCaseIds = suiteCases.map((c: any) => `${c.test_case_id || c.id}`)
                          const selectedCaseIds = selectedCasesInSuite.map(s => s.caseId)
                          
                          selectedCaseIds.push(caseId)
                          
                          const allCasesSelected = allCaseIds.every((id: string) => selectedCaseIds.includes(id))
                          
                          if (allCasesSelected && allCaseIds.length > 0) {
                            const suites = suitesByPrefix[`${selectedKernelModule}-${prefixName}`] || []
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
                              let suites = suitesByPrefix[`${selectedKernelModule}-${prefixName}`] || []
                              if (suites.length === 0) {
                                suites = await fetchSuitesForPrefix(selectedKernelModule, prefixName)
                              }
                              
                              newScopes = newScopes.filter(s => s.prefix !== prefixName)
                              
                              for (const suite of suites) {
                                if (suite.name === suiteName) {
                                  let suiteCases = casesBySuite[`${selectedKernelModule}-${prefixName}-${suite.name}`] || []
                                  if (suiteCases.length === 0) {
                                    suiteCases = await fetchCasesForSuite(selectedKernelModule, prefixName, suite.name)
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
                              let suiteCases = casesBySuite[`${selectedKernelModule}-${prefixName}-${suiteName}`] || []
                              if (suiteCases.length === 0) {
                                suiteCases = await fetchCasesForSuite(selectedKernelModule, prefixName, suiteName)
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
            </div>
          )}
        </div>
      </Modal>

      {/* 内核功能测试 - 用例清单选择 Modal */}
      <FuncTestcaseSelectModal
        visible={funcTestcaseModalVisible}
        onCancel={() => setFuncTestcaseModalVisible(false)}
        onConfirm={handleFuncTestcaseSelect}
        selectedTestCaseType={selectedTestCaseType}
      />

      {/* 整机功能测试 - 配置 Modal */}
      <FuncTestConfigModal
        visible={funcConfigModalVisible}
        onCancel={() => setFuncConfigModalVisible(false)}
        onSave={handleFuncConfigSave}
        selectedDevice={selectedDevice}
        deviceType={deviceType}
        ulistMode={funcUlistMode}
        ulistUrl={funcUlistUrl}
        ulistCustomCases={funcUlistCustomCases}
        backlist={funcBacklist}
        testcaseId={funcTestcaseId}
      />

      {/* 稳定性测试配置弹窗 - 单界面显示所有配置 */}
      <Modal
        className="dispatch-modal"
        title="稳定性测试配置"
        open={stabilityTestModalVisible}
        onCancel={() => {
          setStabilityTestModalVisible(false)
          setStabilityTestType(null)
          setStabilityTestSubType('')
          setStabilityTestCase('')
        }}
        footer={[
          <Button key="cancel" onClick={() => {
            setStabilityTestModalVisible(false)
            setStabilityTestType(null)
            setStabilityTestSubType('')
            setStabilityTestCase('')
          }}>
            取消
          </Button>,
          stabilityTestType === 'kernel' && (
            <Button 
              key="submit" 
              type="primary" 
              disabled={!stabilityTestType || !stabilityTestSubType || !stabilityTestCase}
              loading={stabilityTestSubmitting}
              onClick={handleStabilityTestSubmit}
            >
              确认
            </Button>
          ),
        ].filter(Boolean)}
        width={1100}
        style={{ top: 10 }}
        styles={{ body: { padding: 24 } }}
      >
        <div style={{ minHeight: 400 }}>
          <div style={{ marginBottom: 28 }}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>压测类型</div>
            <Radio.Group
              value={stabilityTestType}
              onChange={(e) => {
                setStabilityTestType(e.target.value)
                setStabilityTestSubType('')
              }}
              style={{ display: 'flex', gap: 16 }}
            >
              <Radio.Button value="kernel" style={{ height: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>内核压测</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>对内核进行压力测试</div>
              </Radio.Button>
              <Radio.Button value="system" style={{ height: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>整机压测</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>对整机系统进行压力测试</div>
              </Radio.Button>
            </Radio.Group>
          </div>

          {stabilityTestType && (
            <div>
              <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
                {stabilityTestType === 'kernel' ? '内核压测子类型' : '整机压测子类型'}
              </div>
              {stabilityTestType === 'kernel' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  <div
                    className={`testcase-card ${stabilityTestSubType === 'KERNEL_STABILITY_STORAGE' ? 'selected' : ''}`}
                    onClick={() => {
                      setStabilityTestSubType('KERNEL_STABILITY_STORAGE')
                      setStabilityTestCase('')
                    }}
                  >
                    <h3 className="testcase-card-title">存储一致性</h3>
                    <p className="testcase-card-desc">存储一致性压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">全量白盒</h3>
                    <p className="testcase-card-desc">全量白盒压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">内存专项</h3>
                    <p className="testcase-card-desc">内存专项压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">网络专项</h3>
                    <p className="testcase-card-desc">网络专项压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">驱动专项</h3>
                    <p className="testcase-card-desc">驱动&驱动框架压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">调度专项</h3>
                    <p className="testcase-card-desc">调度专项压测</p>
                  </div>
                  <div className="testcase-card disabled">
                    <h3 className="testcase-card-title">文件系统</h3>
                    <p className="testcase-card-desc">文件系统压测</p>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  <div
                    className={`testcase-card ${stabilityTestSubType === 'SYSTEM_STABILITY_KINGKONG' ? 'selected' : ''}`}
                    onClick={() => {
                      setStabilityTestModalVisible(false)
                      setStressSubTypeModalVisible(false)
                      handleStressSubTypeSelect('SYSTEM_STABILITY_KINGKONG')
                    }}
                  >
                    <h3 className="testcase-card-title">kingkong</h3>
                    <p className="testcase-card-desc">kingkong压测</p>
                  </div>
                  <div
                    className={`testcase-card ${stabilityTestSubType === 'SYSTEM_STABILITY_MTBF' ? 'selected' : ''}`}
                    onClick={() => {
                      setStabilityTestModalVisible(false)
                      setStressSubTypeModalVisible(false)
                      handleStressSubTypeSelect('SYSTEM_STABILITY_MTBF')
                    }}
                  >
                    <h3 className="testcase-card-title">MTBF</h3>
                    <p className="testcase-card-desc">MTBF压测</p>
                  </div>
                  <div
                    className={`testcase-card ${stabilityTestSubType === 'SYSTEM_STABILITY_REBOOT' ? 'selected' : ''}`}
                    onClick={() => {
                      setStabilityTestModalVisible(false)
                      setStressSubTypeModalVisible(false)
                      handleStressSubTypeSelect('SYSTEM_STABILITY_REBOOT')
                    }}
                  >
                    <h3 className="testcase-card-title">开关机</h3>
                    <p className="testcase-card-desc">开关机压测</p>
                  </div>
                  <div
                    className={`testcase-card ${stabilityTestSubType === 'SYSTEM_STABILITY_SLEEP_WAKE' ? 'selected' : ''}`}
                    onClick={() => {
                      setStabilityTestModalVisible(false)
                      setStressSubTypeModalVisible(false)
                      handleStressSubTypeSelect('SYSTEM_STABILITY_SLEEP_WAKE')
                    }}
                  >
                    <h3 className="testcase-card-title">休眠唤醒</h3>
                    <p className="testcase-card-desc">休眠唤醒压测</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {stabilityTestType === 'kernel' && stabilityTestSubType && (
            <div style={{ marginTop: 28 }}>
              <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
                测试用例选择（单选）
              </div>
              <div style={{ 
                maxHeight: 400,
                overflowY: 'auto',
                padding: '8px',
                background: '#fafafa',
                borderRadius: 8
              }}>
                <Tree
                  blockNode
                  expandedKeys={expandedKeys}
                  autoExpandParent={true}
                  onExpand={(keys) => {
                    const stringKeys = keys.map(k => String(k))
                    setExpandedKeys(stringKeys)
                    stringKeys.forEach(key => {
                      if (key.startsWith('prefix::')) {
                        const prefixName = key.replace('prefix::', '')
                        if (!suitesByPrefix[`${stabilityTestSubType}-${prefixName}`]) {
                          fetchSuitesForPrefix(stabilityTestSubType, prefixName)
                        }
                      } else if (key.startsWith('suite::')) {
                        const parts = key.replace('suite::', '').split('::::')
                        const prefixName = parts[0]
                        const suiteName = parts.slice(1).join('::::')
                        if (!casesBySuite[`${stabilityTestSubType}-${prefixName}-${suiteName}`]) {
                          fetchCasesForSuite(stabilityTestSubType, prefixName, suiteName)
                        }
                      }
                    })
                  }}
                  onSelect={(selectedKeys: any, info: any) => {
                    const nodeKey = String(info.node.key)
                    if (nodeKey.startsWith('case-')) {
                      setStabilityTestCase(nodeKey)
                      setSelectedScopes([{
                        type: 'case',
                        caseId: nodeKey.replace('case-', ''),
                        caseCount: 1
                      }])
                    } else {
                      setStabilityTestCase('')
                    }
                  }}
                  selectedKeys={stabilityTestCase ? [stabilityTestCase] : []}
                  treeData={memoizedTreeData as TreeDataNode[]}
                />
              </div>
            </div>
          )}


        </div>
      </Modal>

      {/* 节点选择器 Modal */}
      <Modal
        className="dispatch-modal"
        title="从节点列表选择"
        open={nodeSelectorModalVisible}
        onCancel={() => setNodeSelectorModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setNodeSelectorModalVisible(false)}>
            取消
          </Button>,
        ]}
        width={900}
      >
        <Spin spinning={nodesListLoading}>
          {nodesList.length > 0 ? (
            <Table
              columns={[
                { title: '主机名', dataIndex: 'hostname', key: 'hostname', render: (val: string) => val || '-' },
                { title: 'IP地址', dataIndex: 'ipAddress', key: 'ipAddress' },
                {
                  title: 'Docker',
                  dataIndex: 'isDocker',
                  key: 'isDocker',
                  render: (val: boolean) => val ? <Tag color="blue">Docker</Tag> : <Tag>SSH</Tag>,
                },
                {
                  title: '容器名',
                  dataIndex: 'dockerContainerName',
                  key: 'dockerContainerName',
                  render: (val: string) => val || '-',
                },
                {
                  title: '负载评分',
                  dataIndex: 'loadScore',
                  key: 'loadScore',
                  render: (val: number) => val !== undefined ? (
                    <span className={`score-value ${val < 60 ? 'low' : val < 80 ? 'medium' : 'high'}`}>{val}</span>
                  ) : '-',
                },
                {
                  title: '操作',
                  key: 'action',
                  render: (_: any, record: Node) => {
                    const isAlreadyAdded = customDevices.find(d => d.nodeId === record.id)
                    return isAlreadyAdded ? (
                      <Tag color="green">已添加</Tag>
                    ) : (
                      <button className="select-btn" onClick={() => handleSelectNode(record)}>
                        选择
                      </button>
                    )
                  },
                },
              ]}
              dataSource={nodesList}
              rowKey="id"
              pagination={false}
              size="small"
            />
          ) : (
            <Empty description="暂无可用节点" />
          )}
        </Spin>
      </Modal>

      {/* 安全测试配置 Modal */}
      <Modal
        className="dispatch-modal"
        title="安全测试配置"
        open={securityTestConfigVisible}
        onCancel={() => {
          setSecurityTestConfigVisible(false)
          setSelectedSecurityTestType(null)
        }}
        closeIcon={<span style={{ fontSize: '18px', lineHeight: '18px', display: 'inline-block', width: '18px', height: '18px', textAlign: 'center' }}>×</span>}
        footer={[
          <Button key="cancel" onClick={() => {
            setSecurityTestConfigVisible(false)
            setSelectedSecurityTestType(null)
          }}>
            取消
          </Button>,
          selectedSecurityTestType === 'brainafk' && (
            <Button key="submit" type="primary" onClick={handleSecurityConfigSave}>
              保存配置
            </Button>
          ),
        ].filter(Boolean)}
        width={1100}
        style={{ top: 10 }}
        styles={{ body: { padding: 24 } }}
      >
        <div style={{ minHeight: 400 }}>
          {/* 第一步：选择测试类型 */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>测试类型</div>
            <Radio.Group
              value={selectedSecurityTestType}
              onChange={(e) => {
                setSelectedSecurityTestType(e.target.value)
                // 选择 brainafk 时自动启用
                if (e.target.value === 'brainafk') {
                  setSecurityBrainafkEnabled(true)
                }
              }}
              style={{ display: 'flex', gap: 16 }}
            >
              <Radio.Button value="brainafk" style={{ height: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>brainafk扫描</div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>使用brainafk扫描代码</div>
              </Radio.Button>
            </Radio.Group>
          </div>

          {/* 第二步：brainafk 配置 */}
          {selectedSecurityTestType === 'brainafk' && (
            <div>
              <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
                brainafk 配置
              </div>

              {/* API Key */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  API Key <span style={{ color: '#ff4d4f' }}>*</span>
                  <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>用于安全扫描服务的认证密钥，必须与 API Base URL 配对填写</span>
                </div>
                <Input
                  placeholder="请输入API Key"
                  value={securityApiKey}
                  onChange={(e) => setSecurityApiKey(e.target.value)}
                />
              </div>

              {/* API Base URL */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  API Base URL <span style={{ color: '#ff4d4f' }}>*</span>
                  <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>必须与 API Key 配对，用于注入 brainafk.toml 的 claude_base_url</span>
                </div>
                <Input
                  placeholder="请输入API Base URL（如 https://api.example.com/v1）"
                  value={securityApiBaseUrl}
                  onChange={(e) => setSecurityApiBaseUrl(e.target.value)}
                />
              </div>

              {/* 扫描模块/接口 — 文本输入 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  扫描模块/接口 <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>可选，对应 --modules-json 参数</span>
                </div>
                <Input
                  placeholder={"请输入扫描模块JSON（如 [{'name':'syzkaller','scope':'...'}]）"}
                  value={securityScanModules}
                  onChange={(e) => setSecurityScanModules(e.target.value)}
                />
              </div>

              {/* Docker 容器名称 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  Docker 容器名称 <span style={{ color: '#ff4d4f' }}>*</span>
                </div>
                <Input
                  placeholder="请输入 Docker 容器名称（如 robot）"
                  value={securityDockerContainerName}
                  onChange={(e) => setSecurityDockerContainerName(e.target.value)}
                />
              </div>

              {/* 扫描模块路径 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  扫描模块路径 <span style={{ color: '#ff4d4f' }}>*</span>
                  <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>目标项目在容器中的绝对路径，对应 scan 的 PROJECT_PATH 参数</span>
                </div>
                <Input
                  placeholder="请输入目标项目在容器中的路径（如 /workspace/target-project）"
                  value={securityScanModulePath}
                  onChange={(e) => setSecurityScanModulePath(e.target.value)}
                />
              </div>

              {/* 描述 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  描述 <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>可选，对应 --description 参数</span>
                </div>
                <Input.TextArea
                  placeholder="请输入扫描任务描述"
                  value={securityDescription}
                  onChange={(e) => setSecurityDescription(e.target.value)}
                  rows={2}
                />
              </div>

              {/* 扫描阶段 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  扫描阶段 <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>对应 --phases 参数</span>
                </div>
                <Select
                  placeholder="请选择扫描阶段"
                  value={securityPhases}
                  onChange={(value) => setSecurityPhases(value)}
                  style={{ width: '100%' }}
                  options={[
                    { value: '10,22,30,40,50,60,70', label: '全量扫描 (10,22,30,40,50,60,70)' },
                    { value: '10,22,40,60', label: '快速扫描 (10,22,40,60)' },
                    { value: '10,22,30,40,60,70', label: '标准扫描 (10,22,30,40,60,70)' },
                    { value: '10,20,22,30,40,50,60,70', label: '深度扫描 (10,20,22,30,40,50,60,70)' },
                    { value: 'custom', label: '自定义' },
                  ]}
                />
                {securityPhases === 'custom' && (
                  <Input
                    style={{ marginTop: 8 }}
                    placeholder="请输入自定义阶段编号（如 10,22,30,40）"
                    value={securityCustomPhases}
                    onChange={(e) => setSecurityCustomPhases(e.target.value)}
                  />
                )}
              </div>

              {/* 日志文件 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  日志文件 <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>可选，默认自动生成 {'brainafk_scan_<timestamp>.log'}</span>
                </div>
                <Input
                  placeholder="请输入日志文件名（如 brainafk_scan_myproject.log）"
                  value={securityLogFile}
                  onChange={(e) => setSecurityLogFile(e.target.value)}
                />
              </div>

              {/* 扫描模式选择 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  扫描模式 <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>可选</span>
                  <span style={{ color: '#888', fontSize: 12, marginLeft: 4 }}>选择安全扫描的深度和范围（暂不映射到 TOML）</span>
                </div>
                <Select
                  placeholder="请选择扫描模式"
                  value={securityScanMode || undefined}
                  onChange={(value) => setSecurityScanMode(value)}
                  style={{ width: '100%' }}
                  options={[
                    { value: 'quick', label: '快速扫描' },
                    { value: 'standard', label: '标准扫描' },
                    { value: 'deep', label: '深度扫描' },
                    { value: 'custom', label: '自定义扫描' },
                  ]}
                />
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

export default TaskDispatchPage
