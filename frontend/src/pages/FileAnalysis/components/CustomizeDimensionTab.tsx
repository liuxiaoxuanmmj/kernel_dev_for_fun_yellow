import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Row, Col, Card, Input, Button, Statistic, Empty, Progress, Spin, Tag, App, Select } from 'antd'
import { SearchOutlined, LoadingOutlined, StopOutlined } from '@ant-design/icons'
import BarChartWithPercentage from './BarChartWithPercentage'
import LargeFileTable from './LargeFileTable'
import { fileAnalysisService } from '../../../services/file-analysis.service'

interface UIDDistribution {
  uid: number
  count: number
  size: number
  percentage: number
}

interface GIDDistribution {
  gid: number
  count: number
  size: number
  percentage: number
}

interface MatchedFile {
  filename: string
  filePath: string
  fileSize: number
  diskUsage: number
  uid?: number
  gid?: number
  file_type: string
  file_extension: string
}

interface ApplicationAnalysisResult {
  matchedFiles: number
  matchedSize: number
  uidCountDistribution: UIDDistribution[]
  uidCapacityDistribution: UIDDistribution[]
  gidCountDistribution: GIDDistribution[]
  gidCapacityDistribution: GIDDistribution[]
  matchedFilesList: MatchedFile[]
}

interface CustomizeDimensionTabProps {
  recordId: string
}

const loadingSteps = [
  { text: '正在连接数据库...', duration: 500 },
  { text: '正在执行关键词匹配...', duration: 1000 },
  { text: '正在统计UID分布...', duration: 800 },
  { text: '正在统计GID分布...', duration: 800 },
  { text: '正在整理匹配文件列表...', duration: 600 },
  { text: '正在生成分析结果...', duration: 500 },
]

const CustomizeDimensionTab: React.FC<CustomizeDimensionTabProps> = ({ recordId }) => {
  const { message } = App.useApp()
  const [keywords, setKeywords] = useState('')
  const [searchField, setSearchField] = useState<string>('file_path')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ApplicationAnalysisResult | null>(null)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [loadingText, setLoadingText] = useState('')
  const [loadingTime, setLoadingTime] = useState(0)
  const [currentKeywords, setCurrentKeywords] = useState<string[]>([])

  const abortControllerRef = useRef<AbortController | null>(null)
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timeCounterRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setLoading(false)
    message.info('已取消分析任务')
  }, [])

  useEffect(() => {
    return () => {
      cancelRequest()
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current)
      if (timeCounterRef.current) clearInterval(timeCounterRef.current)
    }
  }, [cancelRequest])

  useEffect(() => {
    if (loading) {
      setLoadingProgress(0)
      setLoadingTime(0)
      let currentStep = 0

      const runStep = () => {
        if (currentStep < loadingSteps.length) {
          setLoadingText(loadingSteps[currentStep].text)
          setLoadingProgress(Math.round(((currentStep + 1) / loadingSteps.length) * 100))
          stepTimerRef.current = setTimeout(() => {
            currentStep++
            runStep()
          }, loadingSteps[currentStep].duration)
        } else {
          currentStep = 0
          runStep()
        }
      }

      runStep()

      timeCounterRef.current = setInterval(() => {
        setLoadingTime((prev) => prev + 1)
      }, 1000)
    } else {
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current)
      if (timeCounterRef.current) clearInterval(timeCounterRef.current)
    }
  }, [loading])

  const handleSearch = async () => {
    if (keywords.trim() === '') {
      message.warning('请输入关键词')
      return
    }

    const keywordList = keywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    if (keywordList.length === 0) {
      message.warning('请输入有效的关键词')
      return
    }

    setCurrentKeywords(keywordList)
    setLoading(true)

    try {
      const { taskId } = await fileAnalysisService.startAnalyzeByKeywords(
        recordId,
        keywordList,
        searchField,
      )
      
      const pollInterval = setInterval(async () => {
        try {
          const task = await fileAnalysisService.getTaskStatus(taskId)
          
          if (task.status === 'completed') {
            clearInterval(pollInterval)
            setResult(task.result)
            setLoading(false)
          } else if (task.status === 'failed') {
            clearInterval(pollInterval)
            setLoading(false)
            message.error(task.error || '分析失败')
          }
        } catch (error) {
          clearInterval(pollInterval)
          setLoading(false)
          message.error('查询任务状态失败')
        }
      }, 2000)
      
    } catch (error: any) {
      setLoading(false)
      message.error('启动分析任务失败')
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}秒`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}分${secs}秒`
  }

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Select
              value={searchField}
              onChange={setSearchField}
              style={{ width: 140 }}
              disabled={loading}
              options={[
                { label: '文件路径', value: 'file_path' },
                { label: '文件名', value: 'filename' },
                { label: '文件类型', value: 'file_type' },
                { label: '扩展名', value: 'file_extension' },
                { label: '应用/包名', value: 'owner' },
                { label: '应用厂商', value: 'vendor' },
                { label: 'UID', value: 'uid' },
              ]}
            />
          </Col>
          <Col flex="auto">
            <Input
              placeholder={
                searchField === 'uid' 
                  ? '输入UID（多个用逗号分隔，如：0, 1000）' 
                  : '输入关键词（多个关键词用逗号分隔，如：nginx, mysql）'
              }
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              onPressEnter={handleSearch}
              size="large"
              disabled={loading}
            />
          </Col>
          <Col>
            {loading ? (
              <Button
                danger
                icon={<StopOutlined />}
                onClick={cancelRequest}
                size="large"
              >
                取消分析
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleSearch}
                size="large"
              >
                搜索分析
              </Button>
            )}
          </Col>
        </Row>
        <div style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
          提示：系统将匹配{
            searchField === 'file_path' ? '文件路径' : 
            searchField === 'filename' ? '文件名' : 
            searchField === 'file_type' ? '文件类型' : 
            searchField === 'file_extension' ? '扩展名' :
            searchField === 'owner' ? 'Owner' :
            searchField === 'vendor' ? 'Vendor' :
            'UID'
          }中包含关键词的文件{searchField === 'uid' ? '（需输入数字）' : ''}，支持多个关键词（OR关系）
        </div>
      </Card>

      {!result && !loading && (
        <Empty description="请输入关键词并点击搜索分析" style={{ padding: 100 }} />
      )}

      {loading && (
        <Card style={{ marginTop: 16 }}>
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <Spin indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} />
            <div style={{ marginTop: 24, marginBottom: 8 }}>
              <Tag color="blue" style={{ fontSize: 14, padding: '4px 12px' }}>
                搜索关键词：{currentKeywords.join(', ')}
              </Tag>
            </div>
            <div style={{ marginTop: 16, marginBottom: 16 }}>
              <Progress
                percent={loadingProgress}
                status="active"
                style={{ maxWidth: 400, margin: '0 auto' }}
              />
            </div>
            <div style={{ fontSize: 16, color: '#666', marginBottom: 8 }}>
              {loadingText}
            </div>
            <div style={{ fontSize: 14, color: '#999' }}>
              已耗时：{formatTime(loadingTime)}
            </div>
            <div style={{ fontSize: 12, color: '#bbb', marginTop: 16 }}>
              分析任务正在后台运行，您可以切换到其他标签页或进行其他操作
            </div>
          </div>
        </Card>
      )}

      {result && !loading && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={32}>
              <Col span={8}>
                <Statistic
                  title="匹配文件数"
                  value={result.matchedFiles}
                  suffix="个"
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="匹配文件总大小"
                  value={formatSize(result.matchedSize)}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="关键词"
                  value={keywords.split(',').filter((k) => k.trim()).length}
                  suffix="个"
                />
              </Col>
            </Row>
          </Card>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.uidCountDistribution.map((item) => ({
                  name: `UID ${item.uid}`,
                  count: item.count,
                  percentage: item.percentage,
                }))}
                title="UID维度数量分布"
              />
            </Col>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.uidCapacityDistribution.map((item) => ({
                  name: `UID ${item.uid}`,
                  count: item.size,
                  percentage: item.percentage,
                }))}
                title="UID维度容量分布"
              />
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.gidCountDistribution.map((item) => ({
                  name: `GID ${item.gid}`,
                  count: item.count,
                  percentage: item.percentage,
                }))}
                title="GID维度数量分布"
              />
            </Col>
            <Col span={12}>
              <BarChartWithPercentage
                data={result.gidCapacityDistribution.map((item) => ({
                  name: `GID ${item.gid}`,
                  count: item.size,
                  percentage: item.percentage,
                }))}
                title="GID维度容量分布"
              />
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col span={24}>
              <LargeFileTable
                data={result.matchedFilesList.map((f) => ({
                  filename: f.filename,
                  filePath: f.filePath,
                  fileSize: f.diskUsage,
                  uid: f.uid,
                  gid: f.gid,
                }))}
                loading={loading}
                title={`匹配文件列表（共 ${result.matchedFilesList.length} 个）`}
                showPagination={true}
              />
            </Col>
          </Row>
        </>
      )}
    </div>
  )
}

export default CustomizeDimensionTab
