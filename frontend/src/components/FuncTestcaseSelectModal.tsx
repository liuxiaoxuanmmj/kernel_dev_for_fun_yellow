import { useState, useRef, useEffect } from 'react'
import { Modal, Radio, Input, Upload, Button, Alert, Tree, Tag, Spin, Empty, message } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import type { TreeDataNode } from 'antd'
import { FuncUlistMode, validateTestcaseList } from '../services/robot.service'
import testCasesService from '../services/testCases.service'

interface FuncTestcaseSelectModalProps {
  visible: boolean
  onCancel: () => void
  onConfirm: (data: FuncTestcaseSelectData) => void
  selectedTestCaseType: string
}

export interface FuncTestcaseSelectData {
  ulistMode: FuncUlistMode
  ulistUrl?: string
  ulistCustomCases?: string[]
  backlist?: string[]
}

const FuncTestcaseSelectModal = ({
  visible,
  onCancel,
  onConfirm,
  selectedTestCaseType,
}: FuncTestcaseSelectModalProps) => {
  const [ulistMode, setUlistMode] = useState<FuncUlistMode>('all')
  const [ulistUrl, setUlistUrl] = useState<string>('')
  const [localFileContent, setLocalFileContent] = useState<string[]>([])
  const [backlist, setBacklist] = useState<string[]>([])
  const [backlistInput, setBacklistInput] = useState<string>('')
  const [validCases, setValidCases] = useState<string[]>([])
  const [invalidCases, setInvalidCases] = useState<string[]>([])
  const [validating, setValidating] = useState<boolean>(false)
  const [backlistTagInput, setBacklistTagInput] = useState<string>('')

  const [prefixes, setPrefixes] = useState<any[]>([])
  const [suitesByPrefix, setSuitesByPrefix] = useState<Record<string, any[]>>({})
  const [casesBySuite, setCasesBySuite] = useState<Record<string, any[]>>({})
  const [expandedKeys, setExpandedKeys] = useState<string[]>([])
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])
  const [treeLoading, setTreeLoading] = useState<boolean>(false)
  const prefixesLoadedRef = useRef<boolean>(false)

  useEffect(() => {
    if (visible && ulistMode === 'custom') {
      prefixesLoadedRef.current = false
      fetchPrefixes()
    }
  }, [visible, selectedTestCaseType, ulistMode])

  const resetState = () => {
    setUlistMode('all')
    setUlistUrl('')
    setLocalFileContent([])
    setBacklist([])
    setBacklistInput('')
    setValidCases([])
    setInvalidCases([])
    setValidating(false)
    setCheckedKeys([])
    setExpandedKeys([])
    setSuitesByPrefix({})
    setCasesBySuite({})
    setBacklistTagInput('')
    setPrefixes([])
    prefixesLoadedRef.current = false
  }

  const handleCancel = () => {
    resetState()
    onCancel()
  }

  const handleFileUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const text = e.target?.result as string
      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0)
      setLocalFileContent(lines)
      await validateCases(lines)
    }
    reader.readAsText(file)
    return false
  }

  const validateCases = async (caseNames: string[]) => {
    if (caseNames.length === 0) return
    setValidating(true)
    try {
      const result = await validateTestcaseList(caseNames)
      setValidCases(result.valid_cases)
      setInvalidCases(result.invalid_cases)
      if (result.invalid_cases.length > 0) {
        message.warning(`${result.invalid_cases.length} 个用例在用例库中不存在，将无法执行`)
      }
    } catch {
      message.error('用例验证失败')
      setValidCases([])
      setInvalidCases(caseNames)
    } finally {
      setValidating(false)
    }
  }

  const fetchPrefixes = async () => {
    if (prefixesLoadedRef.current) return
    setTreeLoading(true)
    try {
      const prefixResponse = await testCasesService.getTestcasePrefixes(selectedTestCaseType)
      setPrefixes(prefixResponse.prefixes || [])
      prefixesLoadedRef.current = true
    } catch (err) {
      console.error('Error fetching prefixes:', err)
    } finally {
      setTreeLoading(false)
    }
  }

  const fetchSuitesForPrefix = async (prefixName: string) => {
    try {
      const response = await testCasesService.getTestcaseSuites(prefixName)
      const suites = response.suites || []
      setSuitesByPrefix(prev => ({
        ...prev,
        [`${selectedTestCaseType}-${prefixName}`]: suites.map((s: any) => ({
          name: s.name,
          case_count: s.case_count || (s.cases?.length || 0),
          prefix: prefixName,
        })),
      }))
      return suites
    } catch (err) {
      console.error('Error fetching suites:', err)
      return []
    }
  }

  const fetchCasesForSuite = async (prefixName: string, suiteName: string) => {
    try {
      const response = await testCasesService.getCasesBySuite(suiteName)
      const cases = response.cases || []
      setCasesBySuite(prev => ({
        ...prev,
        [`${selectedTestCaseType}-${prefixName}-${suiteName}`]: cases.map((c: any) => ({
          ...c,
          prefix: prefixName,
          suiteName,
        })),
      }))
      return cases
    } catch (err) {
      console.error('Error fetching cases:', err)
      return []
    }
  }

  const handleUlistModeChange = (mode: FuncUlistMode) => {
    setUlistMode(mode)
    setValidCases([])
    setInvalidCases([])
    if (mode === 'custom') {
      prefixesLoadedRef.current = false
      fetchPrefixes()
    }
  }

  const treeData: TreeDataNode[] = prefixes.map((prefix: any) => {
    const prefixKey = `prefix::${prefix.name}`
    const suites = suitesByPrefix[`${selectedTestCaseType}-${prefix.name}`]
    const hasSuites = suites && suites.length > 0
    return {
      title: `${prefix.name} (${prefix.case_count || 0})`,
      key: prefixKey,
      children: hasSuites ? suites.map((suite: any) => {
        const suiteKey = `suite::${prefix.name}::${suite.name}`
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
          children: hasCases ? cases.map((tc: any, idx: number) => ({
            title: tc.name,
            key: `case-${tc.test_case_id || tc.id || idx}`,
            isLeaf: true,
          })) : [],
        }
      }) : [],
    }
  })

  const handleConfirm = () => {
    if (ulistMode === 'url' && !ulistUrl) {
      message.warning('请输入用例清单 URL')
      return
    }
    if (ulistMode === 'custom') {
      const caseKeys = checkedKeys.filter(k => k.startsWith('case-'))
      if (caseKeys.length === 0) {
        message.warning('请选择测试用例')
        return
      }

      const data: FuncTestcaseSelectData = {
        ulistMode,
        ulistCustomCases: caseKeys.map(k => k.replace('case-', '')),
        backlist: backlist.length > 0 ? backlist : undefined,
      }
      onConfirm(data)
      resetState()
      return
    }

    const data: FuncTestcaseSelectData = {
      ulistMode,
      backlist: backlist.length > 0 ? backlist : undefined,
    }

    if (ulistMode === 'url') {
      data.ulistUrl = ulistUrl
    }

    onConfirm(data)
    resetState()
  }

  const getSelectedCaseCount = () => {
    return checkedKeys.filter(k => k.startsWith('case-')).length
  }

  return (
    <Modal
      className="dispatch-modal"
      title="内核功能测试 - 用例清单选择"
      open={visible}
      onCancel={handleCancel}
      onOk={handleConfirm}
      okText="确定"
      cancelText="取消"
      width={800}
    >
      <div style={{ marginBottom: 16 }}>
        <Radio.Group value={ulistMode} onChange={e => handleUlistModeChange(e.target.value)}>
          <Radio.Button value="all">全量用例</Radio.Button>
          <Radio.Button value="url">导入清单</Radio.Button>
          <Radio.Button value="custom">自选用例</Radio.Button>
        </Radio.Group>
      </div>

      {ulistMode === 'all' && (
        <Alert
          message="全量模式"
          description="将运行全部测试用例（ulist = all）"
          type="info"
          showIcon
        />
      )}

      {ulistMode === 'url' && (
        <div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>清单 URL</div>
            <Input
              placeholder="请输入用例清单 URL（https://xxxxxx.txt）"
              value={ulistUrl}
              onChange={e => setUlistUrl(e.target.value)}
              style={{ marginBottom: 12 }}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>或本地导入</div>
            <Upload
              accept=".txt"
              showUploadList={false}
              beforeUpload={handleFileUpload}
            >
              <Button icon={<UploadOutlined />}>选择 .txt 文件</Button>
            </Upload>
          </div>
          {validating && <Spin description="验证用例中..." />}
          {localFileContent.length > 0 && !validating && (
            <div style={{ marginTop: 12 }}>
              <Alert
                message={`已导入 ${localFileContent.length} 个用例，其中 ${validCases.length} 个可运行`}
                type="success"
                showIcon
                style={{ marginBottom: 8 }}
              />
              {invalidCases.length > 0 && (
                <Alert
                  message={`${invalidCases.length} 个用例在用例库中不存在，将无法执行`}
                  description={
                    <div style={{ maxHeight: 120, overflow: 'auto' }}>
                      {invalidCases.map((c, i) => (
                        <div key={i} style={{ fontSize: 12, color: '#999' }}>{c}</div>
                      ))}
                    </div>
                  }
                  type="warning"
                  showIcon
                />
              )}
            </div>
          )}
        </div>
      )}

      {ulistMode === 'custom' && (
        <div>
          <Spin spinning={treeLoading}>
            {treeData.length > 0 ? (
              <div style={{ maxHeight: 400, overflow: 'auto', border: '1px solid #d9d9d9', borderRadius: 6, padding: 8 }}>
                <Tree
                  checkable
                  blockNode
                  checkStrictly
                  expandedKeys={expandedKeys}
                  onExpand={async (keys: any[], info: any) => {
                    const stringKeys = (Array.isArray(keys) ? keys : []).map(k => String(k))
                    setExpandedKeys(stringKeys)
                    if (info.expanded) {
                      const key = String(info.node.key)
                      if (key.startsWith('prefix::')) {
                        const prefixName = key.replace('prefix::', '')
                        if (!suitesByPrefix[`${selectedTestCaseType}-${prefixName}`]) {
                          await fetchSuitesForPrefix(prefixName)
                        }
                      } else if (key.startsWith('suite::')) {
                        const parts = key.replace('suite::', '').split('::')
                        const prefixName = parts[0]
                        const suiteName = parts[1]
                        if (!casesBySuite[`${selectedTestCaseType}-${prefixName}-${suiteName}`]) {
                          await fetchCasesForSuite(prefixName, suiteName)
                        }
                      }
                    }
                  }}
                  autoExpandParent={false}
                  onCheck={(checked: any) => {
                    const keys = Array.isArray(checked) ? checked : (checked.checked || [])
                    setCheckedKeys(keys as string[])
                  }}
                  checkedKeys={checkedKeys}
                  treeData={treeData}
                />
              </div>
            ) : (
              <Empty description="暂无测试用例" />
            )}
          </Spin>
          {getSelectedCaseCount() > 0 && (
            <div style={{ marginTop: 8, color: '#52c41a', fontSize: 13 }}>
              已选择 {getSelectedCaseCount()} 个用例
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 16, borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
        <div style={{ marginBottom: 8, fontWeight: 500 }}>
          排除列表（可选）
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <Input
            placeholder="输入要排除的用例目录名，按回车添加"
            value={backlistTagInput}
            onChange={e => setBacklistTagInput(e.target.value)}
            onPressEnter={() => {
              if (backlistTagInput.trim() && !backlist.includes(backlistTagInput.trim())) {
                setBacklist([...backlist, backlistTagInput.trim()])
                setBacklistTagInput('')
              }
            }}
            style={{ flex: 1 }}
          />
        </div>
        {backlist.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {backlist.map(item => (
              <Tag
                key={item}
                closable
                onClose={() => setBacklist(backlist.filter(b => b !== item))}
                color="orange"
              >
                {item}
              </Tag>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

export default FuncTestcaseSelectModal
