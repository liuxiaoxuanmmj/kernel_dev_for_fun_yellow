import React, { useState, useEffect, useRef } from 'react'
import { Card, Select, Button, Spin, Empty, Row, Col, Statistic, Tabs, App, Progress, Typography } from 'antd'
import { DatabaseOutlined, PlayCircleOutlined } from '@ant-design/icons'
import {
  fileAnalysisService,
  type FileAnalysisRecord,
  type AnalysisResult,
} from '../../../services/file-analysis.service'
import { useDatabaseList } from '../../../contexts/DatabaseListContext'
import QuantityDimensionTab from './QuantityDimensionTab'
import SpaceDimensionTab from './SpaceDimensionTab'
import ApplicationDimensionTab from './ApplicationDimensionTab'
import FragmentationDimensionTab from './FragmentationDimensionTab'
import CustomizeDimensionTab from './CustomizeDimensionTab'
import FileContentAnalysisTab from './FileContentAnalysisTab'

const { Text } = Typography

const DataAnalysisTab: React.FC = () => {
  const { message } = App.useApp()
  const { records } = useDatabaseList()
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [progress, setProgress] = useState(0)
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current)
      }
    }
  }, [])

  const handleAnalyze = async () => {
    if (!selectedId) {
      message.warning('请选择要分析的数据库')
      return
    }

    setLoading(true)
    setProgress(0)
    setAnalysisResult(null)
    
    try {
      const { taskId } = await fileAnalysisService.startAnalyzeDatabase(selectedId)
      
      progressTimerRef.current = setInterval(async () => {
        try {
          const task = await fileAnalysisService.getTaskStatus(taskId)
          setProgress(task.progress)
          
          if (task.status === 'completed') {
            if (progressTimerRef.current) {
              clearInterval(progressTimerRef.current)
              progressTimerRef.current = null
            }
            setAnalysisResult(task.result)
            setLoading(false)
            message.success('分析完成')
          } else if (task.status === 'failed') {
            if (progressTimerRef.current) {
              clearInterval(progressTimerRef.current)
              progressTimerRef.current = null
            }
            setLoading(false)
            message.error(task.error || '分析失败')
          }
        } catch (error) {
          if (progressTimerRef.current) {
            clearInterval(progressTimerRef.current)
            progressTimerRef.current = null
          }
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

  const buildSelectLabel = (record: FileAnalysisRecord) => {
    const uploader = record.uploader?.displayName || record.uploader?.username || record.uploader?.email || '未知'
    const size = formatSize(parseInt(record.fileSize, 10))
    return `${record.fileName} - ${uploader} - ${size}`
  }

  const selectedRecord = records.find((r) => r.id === selectedId)

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <DatabaseOutlined style={{ fontSize: 20 }} />
          <Select
            placeholder="选择要分析的数据库"
            style={{ width: 400 }}
            value={selectedId}
            onChange={setSelectedId}
            showSearch
            optionFilterProp="label"
            options={records.map((r) => ({
              label: buildSelectLabel(r),
              value: r.id,
            }))}
          />
          <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleAnalyze} loading={loading}>
            开始分析
          </Button>
        </div>
      </Card>

      {loading && (
        <Card style={{ marginTop: 16 }}>
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Spin size="large" />
            <div style={{ marginTop: 24, marginBottom: 16 }}>
              <Text strong style={{ fontSize: 16 }}>正在分析数据库...</Text>
            </div>
            <div style={{ maxWidth: 400, margin: '0 auto' }}>
              <Progress 
                percent={Math.round(progress)} 
                status="active"
                strokeColor={{
                  '0%': '#108ee9',
                  '100%': '#87d068',
                }}
              />
              <Text type="secondary" style={{ fontSize: 12 }}>
                分析大型数据库可能需要几分钟时间，请耐心等待
              </Text>
            </div>
          </div>
        </Card>
      )}

      {!loading && !analysisResult && (
        <Empty description="请选择数据库并点击开始分析" style={{ padding: 100 }} />
      )}

      {!loading && analysisResult && (
        <>
          <Card title={<>概览统计 {selectedRecord?.description && <span style={{ fontWeight: 'normal' }}>- {selectedRecord.description}</span>}</>} style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={4}>
                <Statistic title="总文件数" value={analysisResult.overview.totalFiles.toLocaleString()} />
              </Col>
              <Col span={4}>
                <Statistic title="总大小" value={formatSize(analysisResult.overview.totalSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="磁盘占用" value={formatSize(analysisResult.overview.totalDiskUsage)} />
              </Col>
              <Col span={4}>
                <Statistic title="平均大小" value={formatSize(analysisResult.overview.avgFileSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="最大文件" value={formatSize(analysisResult.overview.maxFileSize)} />
              </Col>
              <Col span={4}>
                <Statistic title="碎片化率" value={`${analysisResult.overview.fragmentationRate}%`} />
              </Col>
            </Row>
          </Card>

          <Card>
            <Tabs
              defaultActiveKey="quantity"
              items={[
                {
                  key: 'quantity',
                  label: '数量维度',
                  children: (
                    <QuantityDimensionTab
                      data={analysisResult.quantityDimension}
                      sizeRangeCount={analysisResult.spaceDimension.sizeRangeCount}
                    />
                  ),
                },
                {
                  key: 'space',
                  label: '空间维度',
                  children: <SpaceDimensionTab data={analysisResult.spaceDimension} />,
                },
                {
                  key: 'application',
                  label: '应用维度',
                  children: <ApplicationDimensionTab recordId={selectedId!} />,
                },
                {
                  key: 'fragmentation',
                  label: '碎片情况',
                  children: <FragmentationDimensionTab data={analysisResult.fragmentationDimension} />,
                },
                {
                  key: 'fileContent',
                  label: '文件内容分析',
                  children: <FileContentAnalysisTab recordId={selectedId!} />,
                },
                {
                  key: 'customize',
                  label: '自定义分析',
                  children: <CustomizeDimensionTab recordId={selectedId!} />,
                }
              ]}
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default DataAnalysisTab
