import { useState, useEffect } from 'react'
import { Modal, Input, Radio, Checkbox, InputNumber, Collapse, Button, message } from 'antd'
import robotService, {
  FuncTestConfig,
  VersionSystem,
  BuildType,
  VersionBranch,
  FuncUlistMode,
} from '../services/robot.service'

const DEFAULT_CODEREPO_URL = ''

interface FuncTestConfigModalProps {
  visible: boolean
  onCancel: () => void
  onSave: (config: FuncTestConfig) => void
  selectedDevice: any
  ulistMode: FuncUlistMode
  ulistUrl?: string
  ulistCustomCases?: string[]
  backlist?: string[]
  testcaseId?: number | null
}

const FuncTestConfigModal = ({
  visible,
  onCancel,
  onSave,
  selectedDevice,
  ulistMode,
  ulistUrl,
  ulistCustomCases,
  backlist,
  testcaseId,
}: FuncTestConfigModalProps) => {
  const [version, setVersion] = useState<string>('')
  const [versionSystem, setVersionSystem] = useState<VersionSystem>('ohos')
  const [buildType, setBuildType] = useState<BuildType>('debug')
  const [versionBranch, setVersionBranch] = useState<VersionBranch>('hmdev')
  const [coderepoUrl, setCoderepoUrl] = useState<string>(DEFAULT_CODEREPO_URL)
  const [coderepoBranch, setCoderepoBranch] = useState<string>('dev')
  const [imageResourceUrl, setImageResourceUrl] = useState<string>('')
  const [notFlash, setNotFlash] = useState<boolean>(false)
  const [longestTime, setLongestTime] = useState<number>(12)

  useEffect(() => {
    if (visible) {
      setVersion('')
      setVersionSystem('ohos')
      setBuildType('debug')
      setVersionBranch('hmdev')
      setCoderepoUrl(DEFAULT_CODEREPO_URL)
      setCoderepoBranch('dev')
      setImageResourceUrl('')
      setNotFlash(false)
      setLongestTime(12)
    }
  }, [visible])

  const handleSave = () => {
    if (!selectedDevice) {
      message.warning('请先选择设备')
      return
    }
    if (!version) {
      message.warning('请输入刷机版本名称')
      return
    }

    const isRemote = 'forwarder_id' in selectedDevice && !!selectedDevice.forwarder_id

    const config: FuncTestConfig = {
      taskType: 'SYSTEM_FUNC_GENERAL',
      version,
      versionSystem,
      buildType,
      versionBranch,
      coderepoUrl,
      coderepoBranch,
      ulistMode,
      ulistUrl,
      ulistCustomCases,
      backlist,
      imageResourceUrl: imageResourceUrl || undefined,
      notFlash,
      longestTime,
      deviceList: [isRemote ? selectedDevice.device_id : selectedDevice.device_sn],
      deviceType: isRemote ? 'remote' : 'local',
      deviceModel: selectedDevice.device_model,
      ipPort: isRemote ? `${selectedDevice.ip_address}:${selectedDevice.forwarder_id}` : undefined,
      clientIp: window.location.hostname,
      testcaseId: testcaseId || undefined,
    }

    onSave(config)
  }

  return (
    <Modal
      className="dispatch-modal"
      title="整机功能测试配置"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" onClick={handleSave}>
          保存配置
        </Button>,
      ]}
      width={700}
    >
      <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
        <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 6 }}>
          <div style={{ fontWeight: 500, marginBottom: 8 }}>已选设备</div>
          <div>设备: {selectedDevice?.device_id} ({selectedDevice?.device_model})</div>
          <div>IP: {selectedDevice?.ip_address}</div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            刷机版本名称 <span style={{ color: '#ff4d4f' }}>*</span>
          </div>
          <Input
            placeholder="请输入刷机版本名称"
            value={version}
            onChange={e => setVersion(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            版本体系 <span style={{ color: '#ff4d4f' }}>*</span>
          </div>
          <Radio.Group value={versionSystem} onChange={e => setVersionSystem(e.target.value)}>
            <Radio.Button value="ohos">ohos（终端）</Radio.Button>
            <Radio.Button value="hongmeng">hongmeng（全量）</Radio.Button>
          </Radio.Group>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            构建类型 <span style={{ color: '#ff4d4f' }}>*</span>
          </div>
          <Radio.Group value={buildType} onChange={e => setBuildType(e.target.value)}>
            <Radio.Button value="debug">debug</Radio.Button>
            <Radio.Button value="release">release</Radio.Button>
          </Radio.Group>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            版本分支 <span style={{ color: '#ff4d4f' }}>*</span>
          </div>
          <Radio.Group value={versionBranch} onChange={e => setVersionBranch(e.target.value)}>
            <Radio.Button value="hmcc">hmcc</Radio.Button>
            <Radio.Button value="hmdev">hmdev</Radio.Button>
          </Radio.Group>
        </div>

        <Collapse
          style={{ marginBottom: 16 }}
          items={[
            {
              key: 'coderepo',
              label: `用例仓设置（分支: ${coderepoBranch}）`,
              children: (
                <div>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ marginBottom: 4, fontWeight: 500 }}>Git 地址</div>
                    <Input
                      placeholder="请输入 hm-test 的 git 仓库 URL"
                      value={coderepoUrl}
                      onChange={e => setCoderepoUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <div style={{ marginBottom: 4, fontWeight: 500 }}>分支</div>
                    <Input
                      placeholder="请输入分支名"
                      value={coderepoBranch}
                      onChange={e => setCoderepoBranch(e.target.value)}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>镜像资源 URL（可选）</div>
          <Input
            placeholder="请输入镜像资源 URL"
            value={imageResourceUrl}
            onChange={e => setImageResourceUrl(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <Checkbox checked={notFlash} onChange={e => setNotFlash(e.target.checked)}>
            不刷机（使用设备当前系统）
          </Checkbox>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            最长运行时间 <span style={{ color: '#ff4d4f' }}>*</span>
            <span style={{ color: '#888', fontSize: 12, marginLeft: 8 }}>（单位：小时）</span>
          </div>
          <InputNumber
            min={1}
            max={168}
            value={longestTime}
            onChange={value => setLongestTime(value || 12)}
            style={{ width: '100%' }}
            placeholder="请输入最长运行时间，默认12小时"
          />
        </div>

        <div style={{ marginTop: 16, padding: 12, background: '#e6f7ff', borderRadius: 6 }}>
          <div style={{ fontWeight: 500, marginBottom: 8 }}>配置摘要</div>
          <div style={{ fontSize: 13, lineHeight: '24px' }}>
            <div>版本: {version || '-'}</div>
            <div>体系: {versionSystem} / {buildType} / {versionBranch}</div>
            <div>清单模式: {ulistMode === 'all' ? '全量' : ulistMode === 'url' ? 'URL清单' : `自选(${ulistCustomCases?.length || 0}个)`}</div>
            <div>用例仓: {coderepoBranch}</div>
            <div>运行时长: {longestTime} 小时</div>
            {notFlash && <div style={{ color: '#1890ff' }}>不刷机</div>}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default FuncTestConfigModal
