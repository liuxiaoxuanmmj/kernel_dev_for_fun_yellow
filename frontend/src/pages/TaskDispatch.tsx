import { useState, useEffect } from 'react'
import { Card, Button, Spin, Alert, Table, Tag, Tree, Modal, Radio, Badge, Empty, List, Divider, Checkbox, Input, message } from 'antd'
import type { TreeDataNode } from 'antd'
import { ReloadOutlined, SendOutlined, CheckCircleFilled, MobileOutlined, CloudServerOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import devicesService, { LocalDevice, RemoteDevice } from '../services/devices.service'
import testCasesService from '../services/testCases.service'
import tasksService, { TaskSubmitRequest, Task } from '../services/tasks.service'

const TaskDispatchPage = () => {
  const navigate = useNavigate()
  
  const [deviceType, setDeviceType] = useState<'local' | 'remote'>('local')
  const [localDevices, setLocalDevices] = useState<LocalDevice[]>([])
  const [remoteDevices, setRemoteDevices] = useState<RemoteDevice[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedDevice, setSelectedDevice] = useState<LocalDevice | RemoteDevice | null>(null)
  const [groupedDevices, setGroupedDevices] = useState<Record<string, RemoteDevice[]>>({})

  const [suitesByPrefix, setSuitesByPrefix] = useState<Record<string, any[]>>({})
  const [prefixesByType, setPrefixesByType] = useState<Record<string, any[]>>({})
  const [casesBySuite, setCasesBySuite] = useState<Record<string, any[]>>({})
  const [expandedKeys, setExpandedKeys] = useState<string[]>([])
  const [selectedTestCases, setSelectedTestCases] = useState<any[]>([])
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

  const fetchDevices = async () => {
    setLoading(true)
    setError(null)
    try {
      const [localData, remoteData] = await Promise.all([
        devicesService.getLocalDevices(),
        devicesService.getRemoteDevices()
      ])
      setLocalDevices(localData)
      setRemoteDevices(remoteData)

      const grouped = remoteData.reduce((acc, device) => {
        const ip = device.ip_address
        if (!acc[ip]) {
          acc[ip] = []
        }
        acc[ip].push(device)
        return acc
      }, {} as Record<string, RemoteDevice[]>)
      setGroupedDevices(grouped)
    } catch (err) {
      setError('获取设备列表失败，请重试')
      console.error('Error fetching devices:', err)
    } finally {
      setLoading(false)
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
    } catch (err) {
      console.error('Error fetching suites for prefix:', err)
    }
  }

  const fetchCasesForSuite = async (type: string, prefixName: string, suiteName: string) => {
    try {
      const suites = await fetchTestcaseSuites(prefixName)
      const suite = suites.find((s: any) => s.name === suiteName)
      const cases = suite?.cases || []
      setCasesBySuite(prev => ({
        ...prev,
        [`${type}-${prefixName}-${suiteName}`]: cases.map((c: any) => ({
          ...c,
          prefix: prefixName,
          suiteName: suiteName
        }))
      }))
    } catch (err) {
      console.error('Error fetching cases for suite:', err)
    }
  }

  const fetchTasks = async () => {
    setTasksLoading(true)
    try {
      const response = await tasksService.getTasks({ page: 1, page_size: 10 })
      setTasks(response.tasks || [])
    } catch (err) {
      console.error('Error fetching tasks:', err)
    } finally {
      setTasksLoading(false)
    }
  }

  useEffect(() => {
    fetchDevices()
    fetchTasks()
  }, [])

  const handleTaskSubmit = () => {
    if (!selectedDevice) {
      return
    }

    if (selectedTestCases.length === 0) {
      return
    }

    const isLocalDevice = !('forwarder_id' in selectedDevice)
    const hasHulkTests = selectedTestCases.some(tc => tc.prefix === 'hulk')

    if (hasHulkTests && isLocalDevice) {
      return
    }

    const isRemote = 'forwarder_id' in selectedDevice && !!selectedDevice.forwarder_id
    
    if (isRemote) {
      setFlashModalVisible(true)
    } else {
      submitTask()
    }
  }

  const submitTask = async () => {
    setFlashModalVisible(false)
    setTaskSubmitting(true)

    try {
      const formattedTestCases = selectedTestCases.map(tc => `${tc.suiteName}/${tc.name}`)
      
      const isRemote = 'forwarder_id' in selectedDevice! && !!selectedDevice!.forwarder_id

      const taskData: TaskSubmitRequest = {
        device_id: selectedDevice!.device_id,
        device_sn: isRemote ? selectedDevice!.device_id : selectedDevice!.device_sn,
        device_ip: selectedDevice!.ip_address,
        test_cases: formattedTestCases,
        test_type: selectedTestCaseType,
        is_remote: isRemote
      }

      if (enableFlash && imageUrl) {
        taskData.flash_options = {
          enable_flash: true,
          image_url: imageUrl
        }
      }

      const result = await tasksService.submitTask(taskData)
      message.success('任务提交成功')
      navigate(`/task-detail/${result.task_id}`)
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
          <Button 
            type="default" 
            size="small" 
            danger
            onClick={() => setSelectedDevice(null)}
          >
            取消选择
          </Button>
        ) : (
          <Button 
            type="primary" 
            size="small" 
            disabled={record.status !== 'online'} 
            onClick={() => setSelectedDevice(record)}
          >
            选择
          </Button>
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
          <Button 
            type="default" 
            size="small" 
            danger
            onClick={() => {
              setSelectedDevice(null)
              setDeviceModalVisible(false)
            }}
          >
            取消选择
          </Button>
        ) : (
          <Button 
            type="primary" 
            size="small" 
            disabled={record.status !== 'online'} 
            onClick={() => {
              setSelectedDevice(record)
              setDeviceModalVisible(false)
            }}
          >
            选择
          </Button>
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

  const getSelectedDeviceInfo = () => {
    if (!selectedDevice) return null
    // 使用 forwarder_id 判断是否为远程设备
    if ('forwarder_id' in selectedDevice && selectedDevice.forwarder_id) {
      return {
        name: selectedDevice.device_id,
        sn: selectedDevice.device_sn,
        model: selectedDevice.device_model,
        ip: selectedDevice.ip_address,
        type: '远程设备'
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

  const ipGroups = Object.keys(groupedDevices)

  return (
    <div style={{ display: 'flex', gap: 8, maxWidth: 1600, margin: '0 auto' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Card 
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MobileOutlined />
                <span>设备选择</span>
              </div>
            }
            extra={
              <Button type="primary" icon={<ReloadOutlined />} onClick={fetchDevices} loading={loading} size="small">
                刷新
              </Button>
            }
            bodyStyle={{ padding: 12 }}
          >
            <Radio.Group value={deviceType} onChange={(e) => setDeviceType(e.target.value)} style={{ marginBottom: 8 }}>
              <Radio.Button value="local"><MobileOutlined /> 本地设备</Radio.Button>
              <Radio.Button value="remote"><CloudServerOutlined /> 远程设备</Radio.Button>
            </Radio.Group>

            {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 8 }} />}

            <Spin spinning={loading}>
              {deviceType === 'local' ? (
                localDevices.length === 0 ? (
                  <Empty description="暂无本地设备" />
                ) : (
                  <Table columns={localDeviceColumns} dataSource={localDevices} rowKey="device_id" pagination={false} size="small" />
                )
              ) : (
                ipGroups.length === 0 ? (
                  <Empty description="暂无远程设备" />
                ) : (
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {ipGroups.map(ip => {
                      const devices = groupedDevices[ip]
                      const onlineCount = devices.filter(d => d.status === 'online').length
                      return (
                        <div
                          key={ip}
                          style={{
                            width: 200,
                            height: 100,
                            backgroundColor: selectedDevice?.ip_address === ip ? '#e6f7ff' : '#f0f2f5',
                            borderRadius: 8,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            alignItems: 'center',
                            cursor: 'pointer',
                            border: `2px solid ${selectedDevice?.ip_address === ip ? '#1890ff' : '#d9d9d9'}`,
                            transition: 'all 0.3s'
                          }}
                          onClick={() => openDeviceModal(ip)}
                        >
                          <h3 style={{ margin: 0 }}>{ip}</h3>
                          <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>
                            {onlineCount}/{devices.length} 在线
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )
              )}
            </Spin>

            <Modal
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
                dataSource={groupedDevices[selectedIpGroup] || []} 
                rowKey="device_id" 
                pagination={false} 
                size="small"
              />
            </Modal>


          </Card>

          <Card 
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>测试用例选择</span>
              </div>
            }
          >
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'hm-test' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'hm-test' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('hm-test')}
              >
                <h3 style={{ margin: 0 }}>底层功能测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>hm-test仓库对应的cida用例</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'hulk' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'hulk' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('hulk')}
              >
                <h3 style={{ margin: 0 }}>数据一致性压测</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>检查文件系统数据一致性的压测</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'long-run' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'long-run' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('long-run')}
              >
                <h3 style={{ margin: 0 }}>底层长稳压测</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>底层用例集成长时运行</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'micro-perf' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'micro-perf' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('micro-perf')}
              >
                <h3 style={{ margin: 0 }}>微观性能测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>底层基础接口性能用例</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'system-func' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'system-func' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('system-func')}
              >
                <h3 style={{ margin: 0 }}>整机功能测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>整机系统基础功能验证</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'system-stability' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'system-stability' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('system-stability')}
              >
                <h3 style={{ margin: 0 }}>整机稳定性压测</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>整机系统稳定性验证</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'system-perf' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'system-perf' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('system-perf')}
              >
                <h3 style={{ margin: 0 }}>整机性能测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>长时重载，动态性能等性能指标看护</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'compatibility' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'compatibility' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('compatibility')}
              >
                <h3 style={{ margin: 0 }}>兼容性测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>XTS，APP兼容性</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'fuzzing' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'fuzzing' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('fuzzing')}
              >
                <h3 style={{ margin: 0 }}>模糊测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>syzkaller等ai生成测试</p>
              </div>
              
              <div
                style={{
                  width: 280,
                  height: 120,
                  backgroundColor: selectedTestCaseType === 'module' ? '#e6f7ff' : '#f0f2f5',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: `2px solid ${selectedTestCaseType === 'module' ? '#1890ff' : '#d9d9d9'}`,
                  transition: 'all 0.3s'
                }}
                onClick={() => openTestCaseModal('module')}
              >
                <h3 style={{ margin: 0 }}>模块专项测试</h3>
                <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>内存，文件系统等基础模块专项测试</p>
              </div>
            </div>

            <Modal
              title={{
                'hm-test': '底层功能测试',
                'hulk': '数据一致性压测',
                'long-run': '底层长稳压测',
                'micro-perf': '微观性能测试',
                'system-func': '整机功能测试',
                'system-stability': '整机稳定性压测',
                'system-perf': '整机性能测试',
                'compatibility': '兼容性测试',
                'fuzzing': '模糊测试',
                'module': '模块专项测试'
              }[selectedTestCaseType] || '测试用例'}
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
                      // 收起节点时，同时移除其下所有子节点的展开状态
                      const collapsedKey = info.node.key
                      const newKeys = keys.filter(k => {
                        // 如果收起的是前缀节点，移除该前缀下所有测试套的展开状态
                        if (collapsedKey.startsWith('prefix::')) {
                          const prefixName = collapsedKey.replace('prefix::', '')
                          return !k.startsWith(`suite::${prefixName}::`)
                        }
                        // 如果收起的是测试套节点，移除该测试套下所有用例的展开状态（用例是叶子节点，不需要处理）
                        return true
                      })
                      setExpandedKeys(newKeys as string[])
                    }
                  }}
                  expandedKeys={expandedKeys}
                  autoExpandParent={false}
                  onCheck={(checkedKeys: any) => {
                    const checked = checkedKeys as string[]
                    const testCaseKeys = checked.filter(key => key.startsWith('case-'))
                    
                    const newSelected: any[] = []
                    Object.entries(casesBySuite).forEach(([storageKey, cases]) => {
                      cases.forEach((testCase: any, idx: number) => {
                        const caseKey = `case-${testCase.test_case_id || testCase.id || `${testCase.prefix}-${testCase.suiteName}-${idx}`}`
                        if (testCaseKeys.includes(caseKey)) {
                          newSelected.push({
                            ...testCase,
                            test_case_id: testCase.test_case_id || testCase.id || `${testCase.prefix}-${testCase.suiteName}-${idx}`
                          })
                        }
                      })
                    })
                    setSelectedTestCases(newSelected)
                  }}
                  checkedKeys={selectedTestCases.map(tc => `case-${tc.test_case_id}`)}
                  treeData={
                    (treeLoading ? [{ title: '加载中...', key: 'loading', isLeaf: true }] :
                    (prefixesByType[selectedTestCaseType] || []).map((prefix: any) => {
                      const prefixKey = `prefix::${prefix.name}`
                      const isPrefixExpanded = expandedKeys.includes(prefixKey)
                      const suites = suitesByPrefix[`${selectedTestCaseType}-${prefix.name}`]
                      const hasSuites = suites && suites.length > 0
                      return {
                        title: prefix.name,
                        key: prefixKey,
                        isLeaf: false,
                        children: hasSuites ? suites.map((suite: any) => {
                          const suiteKey = `suite::${prefix.name}::${suite.name}`
                          const isSuiteExpanded = expandedKeys.includes(suiteKey)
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
                    })) as TreeDataNode[]
                  }
                />
              </div>
            </Modal>

            <Modal
              title="远程设备任务选项"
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
            </Modal>
          </Card>
        </div>

        <div style={{ width: 320, flexShrink: 0 }}>
          <Card 
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>已选内容</span>
                {selectedTestCases.length > 0 && (
                  <Badge count={selectedTestCases.length} style={{ backgroundColor: '#52c41a' }} />
                )}
              </div>
            }
            style={{ position: 'sticky', top: 24 }}
          >
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontWeight: 500 }}>已选设备</span>
              </div>
              {selectedDeviceInfo ? (
                <div style={{ padding: 12, background: '#f6ffed', borderRadius: 6, border: '1px solid #b7eb8f', position: 'relative' }}>
                  <div style={{ fontWeight: 500 }}>{selectedDeviceInfo.name}</div>
                  <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>型号: {selectedDeviceInfo.model || '-'}</div>
                  <div style={{ fontSize: 12, color: '#666' }}>IP: {selectedDeviceInfo.ip}</div>
                  <div style={{ fontSize: 12, color: '#666' }}>类型: {selectedDeviceInfo.type}</div>
                  <Button 
                    type="default" 
                    size="small" 
                    danger
                    onClick={() => setSelectedDevice(null)}
                    style={{ position: 'absolute', top: 12, right: 12, backgroundColor: '#fff', border: '1px solid #ff4d4f', color: '#ff4d4f' }}
                  >
                    取消选择
                  </Button>
                </div>
              ) : (
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 6, textAlign: 'center', color: '#999' }}>
                  未选择设备
                </div>
              )}
            </div>

            <Divider style={{ margin: '8px 0' }} />

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontWeight: 500 }}>已选测试用例</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge count={selectedTestCases.length} style={{ backgroundColor: selectedTestCases.length > 0 ? '#52c41a' : '#d9d9d9' }} />
                  {selectedTestCases.length > 0 && (
                    <Button type="text" size="small" danger onClick={() => setSelectedTestCases([])}>
                      清除全部
                    </Button>
                  )}
                </div>
              </div>
              {selectedTestCases.length > 0 ? (
                <List
                  size="small"
                  dataSource={selectedTestCases}
                  renderItem={(item) => (
                    <List.Item style={{ padding: '8px 0' }}>
                      <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: 12, fontWeight: 500 }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: '#666' }}>{item.suiteName}</div>
                      </div>
                      <Button 
                        type="text" 
                        size="small" 
                        danger 
                        onClick={() => setSelectedTestCases(selectedTestCases.filter(tc => tc.test_case_id !== item.test_case_id))}
                      >
                        删除
                      </Button>
                    </List.Item>
                  )}
                  style={{ maxHeight: 300, overflow: 'auto' }}
                />
              ) : (
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 6, textAlign: 'center', color: '#999' }}>
                  未选择测试用例
                </div>
              )}
            </div>

            <Divider style={{ margin: '8px 0' }} />

            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={handleTaskSubmit}
              loading={taskSubmitting}
              disabled={!selectedDevice || selectedTestCases.length === 0}
              block
              size="large"
            >
              提交任务
            </Button>
          </Card>

          <Card 
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>任务列表</span>
              </div>
            }
            extra={
              <Button 
                type="link" 
                size="small" 
                icon={<UnorderedListOutlined />}
                onClick={() => navigate('/tasks')}
              >
                查看全部
              </Button>
            }
            style={{ position: 'sticky', top: 24 }}
          >
            <Spin spinning={tasksLoading}>
              {tasks.length > 0 ? (
                <List
                  size="small"
                  dataSource={tasks.slice(0, 5)}
                  renderItem={(task) => (
                    <List.Item 
                      style={{ padding: '8px 0', cursor: 'pointer' }}
                      onClick={() => navigate(`/task-detail/${task.task_id}`)}
                    >
                      <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: 12, fontWeight: 500 }}>{task.task_id}</div>
                        <div style={{ fontSize: 11, color: '#666' }}>{task.device_id}</div>
                      </div>
                      <Tag color={
                        task.status === 'completed' ? 'success' :
                        task.status === 'running' ? 'processing' :
                        task.status === 'failed' ? 'error' : 'default'
                      }>
                        {task.status === 'completed' ? '已完成' :
                         task.status === 'running' ? '运行中' :
                         task.status === 'failed' ? '失败' : '待执行'}
                      </Tag>
                    </List.Item>
                  )}
                  style={{ maxHeight: 200, overflow: 'auto' }}
                />
              ) : (
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 6, textAlign: 'center', color: '#999' }}>
                  暂无任务
                </div>
              )}
            </Spin>
          </Card>
        </div>
      </div>
  )
}

export default TaskDispatchPage
