import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Card,
  Button,
  Table,
  Tag as AntTag,
  Space,
  Row,
  Col,
  message,
  Modal,
  Form,
  Input,
  InputNumber,
  Upload,
  Popconfirm,
  Select,
  Statistic,
  Popover,
  Progress,
  DatePicker,
  Dropdown,
  Menu,
  Tabs,
  Checkbox,
} from 'antd'
import type { UploadProps } from 'antd'
import type { InputRef } from 'antd'
import type { RangePickerProps } from 'antd/es/date-picker'
import {
  FileTextOutlined,
  UploadOutlined,
  DownloadOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  PaperClipOutlined,
  BarChartOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  TagOutlined,
  RobotOutlined,
  ProfileOutlined,
  ClearOutlined,
} from '@ant-design/icons'
import type { FilterDropdownProps } from 'antd/es/table/interface'
import ReactECharts from 'echarts-for-react'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { paperService, Paper, PaperStatistics, PaperTag } from '../services/paper.service'
import './PaperManagement.css'

interface AttachmentItem {
  path: string
  name: string
}

const colorOptions = [
  '#f5222d',
  '#fa541c',
  '#faad14',
  '#52c41a',
  '#1890ff',
  '#722ed1',
  '#eb2f96',
  '#13c2c2',
]

const PaperManagementPage: React.FC = () => {
  const [papers, setPapers] = useState<Paper[]>([])
  const [statistics, setStatistics] = useState<PaperStatistics>({
  totalPapers: 0,
  papersByConference: [],
  papersByYear: [],
  papersByTag: [],
  papersByAnalyst: [],
})
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [editModalVisible, setEditModalVisible] = useState(false)
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()
  const searchInput = useRef<InputRef>(null)
  const [filters, setFilters] = useState<any>({})
  const filtersRef = useRef<any>({})
  const paginationRef = useRef({ current: 1, pageSize: 20 })
  
  const [downloadModalVisible, setDownloadModalVisible] = useState(false)
  const [currentAttachments, setCurrentAttachments] = useState<AttachmentItem[]>([])
  const [selectedAttachments, setSelectedAttachments] = useState<string[]>([])

  const [tags, setTags] = useState<PaperTag[]>([])
  const [tagModalVisible, setTagModalVisible] = useState(false)
  const [tagForm] = Form.useForm()
  const [tagToEdit, setTagToEdit] = useState<PaperTag | null>(null)
  
  const [paperTagModalVisible, setPaperTagModalVisible] = useState(false)
  const [paperToSetTag, setPaperToSetTag] = useState<Paper | null>(null)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [activeTabKey, setActiveTabKey] = useState('list')
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])
  
  const handleJumpToPaperList = (conference?: string, year?: number, tagId?: string, analyst?: string) => {
    const newFilters: any = {}
    if (conference) {
      newFilters.conference = conference
    }
    if (year) {
      newFilters.year = year
    }
    if (tagId) {
      newFilters.tagId = tagId
    }
    if (analyst) {
      newFilters.analyst = analyst
    }
    setFilters(newFilters)
    filtersRef.current = newFilters
    setPagination(prev => ({ ...prev, current: 1 }))
    setActiveTabKey('list')
    fetchData(newFilters, { current: 1, pageSize: pagination.pageSize })
  }
  const [newTagColor, setNewTagColor] = useState(colorOptions[0])

  useEffect(() => {
    filtersRef.current = filters
  }, [filters])

  useEffect(() => {
    paginationRef.current = pagination
  }, [pagination])

  const fetchData = useCallback(async (filterParams?: any, pageParams?: any) => {
    try {
      setLoading(true)
      const currentFilters = filterParams || filtersRef.current
      const currentPagination = pageParams || paginationRef.current

      const params: any = {
        page: currentPagination.current,
        pageSize: currentPagination.pageSize,
      }

      if (currentFilters.paperName) params.paperName = currentFilters.paperName
      if (currentFilters.conference) params.conference = currentFilters.conference
      if (currentFilters.year) params.year = currentFilters.year
      if (currentFilters.analyst) params.analyst = currentFilters.analyst
      if (currentFilters.tagId) params.tagId = currentFilters.tagId
      if (currentFilters.startDate) params.startDate = currentFilters.startDate
      if (currentFilters.endDate) params.endDate = currentFilters.endDate

      const [listData, statsData, tagsData] = await Promise.all([
        paperService.getList(params),
        paperService.getStatistics(),
        paperService.getTags(),
      ])

      setPapers(listData.papers)
      setPagination(prev => ({ ...prev, total: listData.total }))
      setStatistics(statsData)
      setTags(tagsData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleTableChange = (p: any, f: any) => {
    const newPagination = { current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || pagination.total }
    setPagination(newPagination)

    const processedFilters: any = {}
    Object.keys(f || {}).forEach(key => {
      const value = f[key]
      if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) return
      if (key === 'paperName' || key === 'conference' || key === 'analyst') {
        if (value[0]) processedFilters[key] = value[0]
      } else if (key === 'year') {
        if (value[0]) processedFilters[key] = value[0]
      } else if (key === 'createdAt') {
        if (value[0]) {
          const dates = value[0].split('|')
          if (dates.length === 2) {
            processedFilters.startDate = dayjs(dates[0]).format('YYYY-MM-DD')
            processedFilters.endDate = dayjs(dates[1]).format('YYYY-MM-DD')
          }
        }
      }
    })
    setFilters(processedFilters)
    fetchData(processedFilters, newPagination)
  }

  const handleSearch = (
    selectedKeys: string[],
    confirm: FilterDropdownProps['confirm'],
    dataIndex: string,
  ) => {
    confirm()
  }

  const handleReset = (clearFilters: () => void) => {
    clearFilters()
  }

  const getColumnSearchProps = (dataIndex: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={`搜索 ${dataIndex === 'paperName' ? '论文名' : dataIndex === 'conference' ? '会议' : dataIndex === 'analyst' ? '分析人' : dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => {
            const value = searchInput.current?.input?.value || selectedKeys[0]
            if (value) {
              setSelectedKeys([value])
            }
            confirm()
          }}
          style={{ marginBottom: 8, display: 'block' }}
        />
        <Space>
          <Button
            type="primary"
            onClick={() => {
              const value = searchInput.current?.input?.value || selectedKeys[0]
              if (value) {
                setSelectedKeys([value])
              }
              confirm()
            }}
            icon={<SearchOutlined />}
            size="small"
            style={{ width: 90 }}
          >
            搜索
          </Button>
          <Button
            onClick={() => clearFilters && handleReset(clearFilters)}
            size="small"
            style={{ width: 90 }}
          >
            重置
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered: boolean) => (
      <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
    ),
    filterDropdownProps: {
      onOpenChange(open: boolean) {
        if (open) {
          setTimeout(() => searchInput.current?.select(), 100)
        }
      },
    },
  })

  const handleCreatePaper = async (values: any) => {
    try {
      await paperService.create(values)
      message.success('论文创建成功')
      setCreateModalVisible(false)
      form.resetFields()
      fetchData()
    } catch (error: any) {
      message.error(error.message || '创建失败')
    }
  }

  const handleExportPapers = async () => {
    try {
      const blob = await paperService.exportPapers(filtersRef.current)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `论文列表_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error: any) {
      message.error(error.message || '导出失败')
    }
  }

  const handleImportPapers = async (file: File) => {
    try {
      setImportLoading(true)
      const result = await paperService.importPapers(file)
      const parts = [`成功${result.success}条`]
      if ((result as any).skipped > 0) {
        parts.push(`跳过${(result as any).skipped}条(已存在)`)
      }
      if (result.failed > 0) {
        parts.push(`失败${result.failed}条`)
      }
      if (result.failed > 0) {
        message.warning(`导入完成: ${parts.join(', ')}`)
        if (result.errors.length > 0) {
          console.error('导入错误:', result.errors)
        }
      } else if ((result as any).skipped > 0) {
        message.info(`导入完成: ${parts.join(', ')}`)
      } else {
        message.success(`导入成功: ${parts.join(', ')}`)
      }
      setImportModalVisible(false)
      fetchData()
    } catch (error: any) {
      message.error(error.message || '导入失败')
    } finally {
      setImportLoading(false)
    }
  }

  const handleUpdatePaper = async (values: any) => {
    if (!selectedPaper) return
    try {
      await paperService.update(selectedPaper.id, values)
      message.success('论文更新成功')
      setEditModalVisible(false)
      setSelectedPaper(null)
      editForm.resetFields()
      fetchData()
    } catch (error: any) {
      message.error(error.message || '更新失败')
    }
  }

  const handleDeletePaper = async (id: string) => {
    try {
      await paperService.delete(id)
      message.success('论文删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message || '删除失败')
    }
  }

  const handleDeleteConfirm = (id: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定删除这篇论文吗？',
      okText: '确定',
      cancelText: '取消',
      onOk: () => handleDeletePaper(id),
    })
  }

  const handleUploadAttachment = async (paperId: string, file: File) => {
    try {
      setUploadLoading(true)
      await paperService.uploadAttachment(paperId, file)
      message.success('附件上传成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message || '上传失败')
    } finally {
      setUploadLoading(false)
    }
  }

  const handleEdit = (paper: Paper) => {
    setSelectedPaper(paper)
    editForm.setFieldsValue({
      paperName: paper.paperName,
      conference: paper.conference,
      year: paper.year,
      paperUrl: paper.paperUrl,
      analyst: paper.analyst,
      remark: paper.remark,
      aiAnalysisUrl: paper.aiAnalysisUrl,
      abstract: paper.abstract,
    })
    setEditModalVisible(true)
  }

  const handleDownloadAttachment = (paper: Paper) => {
    if (paper.attachments && paper.attachments.length > 0) {
      setCurrentAttachments(paper.attachments)
      setSelectedAttachments(paper.attachments.map(a => a.name))
      setDownloadModalVisible(true)
    }
  }

  const handleDownloadSelected = () => {
    selectedAttachments.forEach(name => {
      const attachment = currentAttachments.find(a => a.name === name)
      if (attachment) {
        const link = document.createElement('a')
        link.href = attachment.path
        link.download = decodeURIComponent(attachment.name)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    })
    setDownloadModalVisible(false)
    message.success('开始下载附件')
  }

  const handleSelectAllAttachments = (checked: boolean) => {
    if (checked) {
      setSelectedAttachments(currentAttachments.map(a => a.name))
    } else {
      setSelectedAttachments([])
    }
  }

  const handleSelectAttachment = (name: string, checked: boolean) => {
    if (checked) {
      setSelectedAttachments([...selectedAttachments, name])
    } else {
      setSelectedAttachments(selectedAttachments.filter(n => n !== name))
    }
  }

  const uploadProps = (paperId: string): UploadProps => ({
    name: 'file',
    showUploadList: false,
    multiple: true,
    beforeUpload: (file) => {
      handleUploadAttachment(paperId, file)
      return false
    },
  })

  const handleOpenTagModal = () => {
    setTagToEdit(null)
    tagForm.resetFields()
    setTagModalVisible(true)
  }

  const handleEditTag = (tag: PaperTag) => {
    setTagToEdit(tag)
    tagForm.setFieldsValue({ name: tag.name, color: tag.color })
    setTagModalVisible(true)
  }

  const handleSaveTag = async (values: any) => {
    try {
      if (tagToEdit) {
        await paperService.updateTag(tagToEdit.id, values.name, values.color)
        message.success('标签更新成功')
      } else {
        await paperService.createTag(values.name, values.color)
        message.success('标签创建成功')
      }
      setTagModalVisible(false)
      setTagToEdit(null)
      tagForm.resetFields()
      await paperService.getTags().then(data => setTags(data))
    } catch (error: any) {
      message.error(error.message || '操作失败')
    }
  }

  const handleDeleteTag = async (tagId: string) => {
    try {
      await paperService.deleteTag(tagId)
      message.success('标签删除成功')
      await paperService.getTags().then(data => setTags(data))
    } catch (error: any) {
      message.error(error.message || '删除失败')
    }
  }

  const handleOpenPaperTagModal = (paper: Paper) => {
    setPaperToSetTag(paper)
    setSelectedTagIds(paper.tags ? paper.tags.map(t => t.id) : [])
    setNewTagName('')
    setNewTagColor(colorOptions[0])
    setPaperTagModalVisible(true)
  }

  const handleSetPaperTag = async () => {
    if (!paperToSetTag) return
    try {
      await paperService.setPaperTag(paperToSetTag.id, selectedTagIds)
      message.success('标签设置成功')
      setPaperTagModalVisible(false)
      setPaperToSetTag(null)
      setSelectedTagIds([])
      fetchData()
    } catch (error: any) {
      message.error(error.message || '操作失败')
    }
  }

  const handleCreateNewTagAndSet = async () => {
    if (!paperToSetTag || !newTagName.trim()) {
      message.error('请输入标签名称')
      return
    }
    try {
      const newTag = await paperService.createTag(newTagName.trim(), newTagColor)
      await paperService.setPaperTag(paperToSetTag.id, [...selectedTagIds, newTag.id])
      message.success('标签创建并设置成功')
      setPaperTagModalVisible(false)
      setPaperToSetTag(null)
      setNewTagName('')
      setSelectedTagIds([])
      fetchData()
    } catch (error: any) {
      message.error(error.message || '操作失败')
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 30,
      align: 'center' as const,
      render: (id: string) => id.substring(0, 3),
    },
    {
      title: '论文名',
      dataIndex: 'paperName',
      key: 'paperName',
      width: 240,
      align: 'left' as const,
      ...getColumnSearchProps('paperName'),
      render: (text: string, record: Paper) => {
        const nameElement = record.paperUrl ? (
          <a href={record.paperUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 500 }}>
            {text}
          </a>
        ) : (
          <span style={{ fontWeight: 500 }}>{text}</span>
        )

        const abstractIcon = record.abstract ? (
          <ProfileOutlined
            style={{ fontSize: 12, color: '#1890ff', cursor: 'pointer' }}
            title="双击查看摘要"
          />
        ) : null

        const aiIcon = record.aiAnalysisUrl ? (
          <RobotOutlined
            style={{ fontSize: 12, color: '#722ed1', cursor: 'pointer' }}
            title="AI分析"
            onClick={(e) => {
              e.stopPropagation()
              window.open(record.aiAnalysisUrl!, '_blank')
            }}
          />
        ) : null

        if (record.tags && record.tags.length > 0) {
          return (
            <Space size={4}>
              {nameElement}
              {abstractIcon}
              {aiIcon}
              {record.tags.map(tag => (
                <AntTag key={tag.id} color={tag.color} style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleJumpToPaperList(undefined, undefined, tag.id) }}>{tag.name}</AntTag>
              ))}
            </Space>
          )
        }
        return (
          <Space size={4}>
            {nameElement}
            {abstractIcon}
            {aiIcon}
          </Space>
        )
      },
    },
    {
      title: '会议',
      dataIndex: 'conference',
      key: 'conference',
      width: 20,
      maxWidth: 20,
      align: 'center' as const,
      className: 'conference-column',
      render: (text: string) => text ? text.substring(0, 10) : '-',
    },
    {
      title: '年份',
      dataIndex: 'year',
      key: 'year',
      width: 20,
      maxWidth: 20,
      align: 'center' as const,
      className: 'year-column',
      render: (text: number) => text || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 55,
      maxWidth: 55,
      align: 'center' as const,
      className: 'createdat-column',
      render: (text: string) => dayjs(text).format('YYYY-MM-DD'),
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
        <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
          <div style={{ marginBottom: 8 }}>
            <DatePicker.RangePicker
              value={selectedKeys[0] ? selectedKeys[0].toString().split('|').map(d => dayjs(d)) as [Dayjs, Dayjs] : null}
              onChange={(dates) => {
                if (dates && dates.length === 2) {
                  setSelectedKeys([`${dates[0].toISOString()}|${dates[1].toISOString()}`])
                } else {
                  setSelectedKeys([])
                }
              }}
              style={{ width: 220 }}
            />
          </div>
          <Space>
            <Button
              type="primary"
              onClick={() => confirm()}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
            <Button
              onClick={() => clearFilters && clearFilters()}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <ClockCircleOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
      ),
    },
    {
      title: '分析人',
      dataIndex: 'analyst',
      key: 'analyst',
      width: 60,
      align: 'center' as const,
      ...getColumnSearchProps('analyst'),
      render: (text: string) => text ? (
        <span style={{ cursor: 'pointer' }} onClick={() => handleJumpToPaperList(undefined, undefined, undefined, text)}>{text}</span>
      ) : '-',
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      width: 40,
      maxWidth: 40,
      align: 'left' as const,
      className: 'remark-column',
      render: (text: string) => {
        if (!text) return '-';
        const isLong = text.length > 8;
        const displayText = isLong ? text.substring(0, 8) + '...' : text;
        return (
          <Popover content={text} title="备注详情" trigger="click">
            <span style={{ 
              cursor: 'pointer',
              textOverflow: 'ellipsis',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              display: 'inline-block',
              maxWidth: '100%',
            }}>
              {displayText}
            </span>
          </Popover>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 50,
      align: 'center' as const,
      render: (_: any, record: Paper) => {
        const menuItems: any[] = [
          {
            key: 'edit',
            label: (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <EditOutlined />
                <span>编辑</span>
              </span>
            ),
            onClick: () => handleEdit(record),
          },
          {
            key: 'delete',
            label: (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <DeleteOutlined />
                <span>删除</span>
              </span>
            ),
            onClick: () => handleDeleteConfirm(record.id),
          },
          { type: 'divider' as const },
          {
            key: 'upload',
            label: (
              <Upload {...uploadProps(record.id)} showUploadList={false}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UploadOutlined />
                  <span>上传附件</span>
                </span>
              </Upload>
            ),
          },
        ];

        if (record.attachments && record.attachments.length > 0) {
          menuItems.push({
            key: 'download',
            label: (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <DownloadOutlined />
                <span>下载附件</span>
              </span>
            ),
            onClick: () => handleDownloadAttachment(record),
          });
        }

        menuItems.push({
          key: 'tag',
          label: (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TagOutlined />
              <span>设置标签</span>
            </span>
          ),
          onClick: () => handleOpenPaperTagModal(record),
        });

        if (record.aiAnalysisUrl) {
          menuItems.push({ type: 'divider' as const });
          menuItems.push({
            key: 'aiAnalysis',
            label: (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RobotOutlined />
                <span>AI分析</span>
              </span>
            ),
            onClick: () => window.open(record.aiAnalysisUrl!, '_blank'),
          });
        }

        return (
          <Dropdown 
            menu={{ items: menuItems, style: { minWidth: 140 } }}
          >
            <Button type="link" size="small" icon={<EditOutlined />} />
          </Dropdown>
        );
      },
    },
  ]

  const conferenceChartData = statistics.papersByConference.slice(0, 10).map(item => ({
    name: item.conference,
    value: item.count,
  }))

  const yearChartData = statistics.papersByYear.slice(0, 10).map(item => ({
    name: String(item.year),
    value: item.count,
  }))

  const tagChartData = (statistics.papersByTag || []).map(item => ({
    name: item.tagName,
    value: item.count,
    color: item.tagColor,
    tagId: item.tagId,
  }))

  const analystChartData = (statistics.papersByAnalyst || []).map(item => ({
    name: item.analyst,
    value: item.count,
  }))

  const renderPaperList = () => (
    <>
      <div className="section-header" style={{ marginBottom: 16 }}>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
            添加论文
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImportModalVisible(true)}>
            导入
          </Button>
          <Button icon={<DownloadOutlined />} onClick={handleExportPapers}>
            导出
          </Button>
          <Button
            icon={<ClearOutlined />}
            disabled={Object.keys(filters).length === 0}
            onClick={() => {
              setFilters({})
              filtersRef.current = {}
              setPagination(prev => ({ ...prev, current: 1 }))
              fetchData({}, { current: 1, pageSize: pagination.pageSize })
            }}
          >
            清除筛选
          </Button>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={papers}
        rowKey="id"
        loading={loading}
        expandable={{
          rowExpandable: (record) => !!record.abstract,
          expandedRowKeys,
          onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as string[]),
          showExpandColumn: false,
          expandedRowRender: (record) => (
            <div style={{ padding: '8px 0' }}>
              <div style={{
                fontSize: 13,
                color: '#555',
                lineHeight: 1.8,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}>
                {record.abstract}
              </div>
            </div>
          ),
        }}
        onRow={(record) => ({
          onDoubleClick: () => {
            if (!record.abstract) return
            setExpandedRowKeys(prev =>
              prev.includes(record.id)
                ? prev.filter(key => key !== record.id)
                : [...prev, record.id]
            )
          },
        })}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条记录`,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        onChange={handleTableChange}
        getPopupContainer={(triggerNode) => triggerNode.parentNode as HTMLElement}
      />
    </>
  )

  const renderStatistics = () => (
    <>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="论文总数"
              value={statistics.totalPapers}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="会议数量"
              value={statistics.papersByConference.length}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="论文分布 - 按会议（点击跳转）">
            {conferenceChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '15%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: conferenceChartData.map(item => item.name),
                    axisLabel: {
                      rotate: 45,
                      fontSize: 12,
                    },
                  },
                  yAxis: {
                    type: 'value',
                  },
                  series: [
                    {
                      name: '论文数量',
                      type: 'bar',
                      itemStyle: { color: '#3b82f6' },
                      data: conferenceChartData.map(item => item.value),
                    },
                  ],
                }}
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      handleJumpToPaperList(params.name)
                    }
                  },
                }}
                style={{ height: 300 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="论文分布 - 按年份（点击跳转）">
            {yearChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '15%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: yearChartData.map(item => item.name),
                  },
                  yAxis: {
                    type: 'value',
                  },
                  series: [
                    {
                      name: '论文数量',
                      type: 'bar',
                      itemStyle: { color: '#3b82f6' },
                      data: yearChartData.map(item => item.value),
                    },
                  ],
                }}
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      const year = parseInt(params.name, 10)
                      if (!isNaN(year)) {
                        handleJumpToPaperList(undefined, year)
                      }
                    }
                  },
                }}
                style={{ height: 300 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="论文分布 - 按标签（点击跳转）">
            {tagChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '15%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: tagChartData.map(item => item.name),
                    axisLabel: {
                      rotate: 45,
                      fontSize: 12,
                    },
                  },
                  yAxis: {
                    type: 'value',
                  },
                  series: [
                    {
                      name: '论文数量',
                      type: 'bar',
                      itemStyle: { 
                        color: (params: any) => tagChartData[params.dataIndex]?.color || '#3b82f6' 
                      },
                      data: tagChartData.map(item => item.value),
                    },
                  ],
                }}
                onEvents={{
                  click: (params: any) => {
                    const tagData = tagChartData[params.dataIndex]
                    if (tagData?.tagId) {
                      handleJumpToPaperList(undefined, undefined, tagData.tagId)
                    }
                  },
                }}
                style={{ height: 300 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
      </Row>
      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card title="论文分布 - 按分析人（点击跳转）">
            {analystChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: { trigger: 'axis' },
                  grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: analystChartData.map(item => item.name),
                    axisLabel: { rotate: 45, interval: 0 },
                  },
                  yAxis: { type: 'value', minInterval: 1 },
                  series: [{
                    type: 'bar',
                    data: analystChartData.map(item => item.value),
                    itemStyle: { color: '#722ed1' },
                    barMaxWidth: 40,
                  }],
                }}
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      handleJumpToPaperList(undefined, undefined, undefined, params.name)
                    }
                  },
                }}
                style={{ height: 300 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </>
  )

  const renderTagManagement = () => (
    <>
      <div className="section-header" style={{ marginBottom: 16 }}>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenTagModal}>
            添加标签
          </Button>
        </Space>
      </div>
      <Table
        dataSource={tags}
        rowKey="id"
        pagination={false}
        columns={[
          {
            title: '标签名称',
            dataIndex: 'name',
            key: 'name',
          },
          {
            title: '颜色',
            dataIndex: 'color',
            key: 'color',
            render: (color: string) => (
              <div style={{ width: 24, height: 24, borderRadius: 4, backgroundColor: color }} />
            ),
          },
          {
            title: '操作',
            key: 'action',
            render: (_: any, record: PaperTag) => (
              <Space>
                <Button type="link" size="small" onClick={() => handleEditTag(record)}>
                  编辑
                </Button>
                <Popconfirm
                  title="确认删除"
                  onConfirm={() => handleDeleteTag(record.id)}
                >
                  <Button type="link" danger size="small">
                    删除
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </>
  )

  const tabsItems = [
    {
      key: 'list',
      label: '论文列表',
      children: renderPaperList(),
    },
    {
      key: 'statistics',
      label: '统计概览',
      children: renderStatistics(),
    },
    {
      key: 'tags',
      label: '标签管理',
      children: renderTagManagement(),
    },
  ]

  return (
    <div className="paper-management-page">
      <Tabs activeKey={activeTabKey} onChange={setActiveTabKey} items={tabsItems} />

      <Modal
        title="添加论文"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false)
          form.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form form={form} labelCol={{ span: 5 }} wrapperCol={{ span: 19 }} onFinish={handleCreatePaper}>
          <Form.Item
            name="paperName"
            label="论文名"
            rules={[{ required: true, message: '请输入论文名' }, { max: 100, message: '论文名不能超过100个字符' }]}
          >
            <Input placeholder="请输入论文名" />
          </Form.Item>
          <Form.Item
            name="conference"
            label="所属会议"
            rules={[{ max: 20, message: '所属会议不能超过20个字符' }]}
          >
            <Input placeholder="请输入所属会议" />
          </Form.Item>
          <Form.Item name="year" label="年份">
            <InputNumber min={1900} max={2100} placeholder="请输入年份" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="paperUrl" label="论文原始链接">
            <Input placeholder="请输入论文原始链接" />
          </Form.Item>
          <Form.Item name="aiAnalysisUrl" label="AI分析链接">
            <Input placeholder="请输入AI分析链接" />
          </Form.Item>
          <Form.Item name="abstract" label="论文摘要" rules={[{ max: 2000, message: '论文摘要不能超过2000个字符' }]}>
            <Input.TextArea placeholder="请输入论文摘要" rows={4} />
          </Form.Item>
          <Form.Item name="analyst" label="分析人">
            <Input placeholder="请输入分析人" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea placeholder="请输入备注" rows={3} />
          </Form.Item>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setCreateModalVisible(false)
                form.resetFields()
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑论文"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false)
          setSelectedPaper(null)
          editForm.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form form={editForm} labelCol={{ span: 5 }} wrapperCol={{ span: 19 }} onFinish={handleUpdatePaper}>
          <Form.Item
            name="paperName"
            label="论文名"
            rules={[{ required: true, message: '请输入论文名' }, { max: 100, message: '论文名不能超过100个字符' }]}
          >
            <Input placeholder="请输入论文名" />
          </Form.Item>
          <Form.Item
            name="conference"
            label="所属会议"
            rules={[{ max: 20, message: '所属会议不能超过20个字符' }]}
          >
            <Input placeholder="请输入所属会议" />
          </Form.Item>
          <Form.Item name="year" label="年份">
            <InputNumber min={1900} max={2100} placeholder="请输入年份" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="paperUrl" label="论文原始链接">
            <Input placeholder="请输入论文原始链接" />
          </Form.Item>
          <Form.Item name="aiAnalysisUrl" label="AI分析链接">
            <Input placeholder="请输入AI分析链接" />
          </Form.Item>
          <Form.Item name="abstract" label="论文摘要" rules={[{ max: 2000, message: '论文摘要不能超过2000个字符' }]}>
            <Input.TextArea placeholder="请输入论文摘要" rows={4} />
          </Form.Item>
          <Form.Item name="analyst" label="分析人">
            <Input placeholder="请输入分析人" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea placeholder="请输入备注" rows={3} />
          </Form.Item>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setEditModalVisible(false)
                setSelectedPaper(null)
                editForm.resetFields()
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="选择附件下载"
        open={downloadModalVisible}
        onCancel={() => setDownloadModalVisible(false)}
        footer={null}
        width={400}
      >
        <div style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
            <Checkbox
              checked={selectedAttachments.length === currentAttachments.length && currentAttachments.length > 0}
              indeterminate={selectedAttachments.length > 0 && selectedAttachments.length < currentAttachments.length}
              onChange={(e) => handleSelectAllAttachments(e.target.checked)}
            >
              全选
            </Checkbox>
          </div>
          
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {currentAttachments.map((attachment) => (
              <div
                key={attachment.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                <Checkbox
                  checked={selectedAttachments.includes(attachment.name)}
                  onChange={(e) => handleSelectAttachment(attachment.name, e.target.checked)}
                />
                <span style={{ marginLeft: 8, flex: 1 }}>{attachment.name}</span>
              </div>
            ))}
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <Button onClick={() => setDownloadModalVisible(false)}>
              取消
            </Button>
            <Button
              type="primary"
              onClick={handleDownloadSelected}
              disabled={selectedAttachments.length === 0}
              icon={<DownloadOutlined />}
            >
              {selectedAttachments.length === currentAttachments.length ? '下载全部' : `下载选中 (${selectedAttachments.length})`}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        title={tagToEdit ? '编辑标签' : '添加标签'}
        open={tagModalVisible}
        onCancel={() => {
          setTagModalVisible(false)
          setTagToEdit(null)
          tagForm.resetFields()
        }}
        footer={null}
        width={400}
      >
        <Form form={tagForm} layout="vertical" onFinish={handleSaveTag}>
          <Form.Item
            name="name"
            label="标签名称"
            rules={[{ required: true, message: '请输入标签名称' }]}
          >
            <Input placeholder="请输入标签名称" />
          </Form.Item>
          <Form.Item
            name="color"
            label="标签颜色"
            rules={[{ required: true, message: '请选择标签颜色' }]}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {colorOptions.map((color) => (
                <button
                  key={color}
                  type="button"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    backgroundColor: color,
                    border: '2px solid',
                    borderColor: tagForm.getFieldValue('color') === color ? '#1677ff' : 'transparent',
                    cursor: 'pointer',
                  }}
                  onClick={() => tagForm.setFieldValue('color', color)}
                />
              ))}
            </div>
          </Form.Item>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setTagModalVisible(false)
                setTagToEdit(null)
                tagForm.resetFields()
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {tagToEdit ? '保存' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="设置标签"
        open={paperTagModalVisible}
        onCancel={() => {
          setPaperTagModalVisible(false)
          setPaperToSetTag(null)
          setSelectedTagIds([])
        }}
        footer={null}
        width={450}
      >
        <div style={{ padding: 16 }}>
          <div style={{ marginBottom: 16 }}>
            <p style={{ marginBottom: 8 }}>选择标签（点击选择/取消）：</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxWidth: '100%' }}>
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => {
                    if (selectedTagIds.includes(tag.id)) {
                      setSelectedTagIds(selectedTagIds.filter(id => id !== tag.id))
                    } else {
                      setSelectedTagIds([...selectedTagIds, tag.id])
                    }
                  }}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 20,
                    backgroundColor: selectedTagIds.includes(tag.id) ? tag.color : '#f5f5f5',
                    color: selectedTagIds.includes(tag.id) ? '#fff' : tag.color,
                    border: `1px solid ${tag.color}`,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    lineHeight: 1.2,
                  }}
                >
                  <span>{tag.name}</span>
                  {selectedTagIds.includes(tag.id) && (
                    <span>✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>
          
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 16 }}>
            <p style={{ marginBottom: 8 }}>或创建新标签：</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Input
                placeholder="新标签名称"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    type="button"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 4,
                      backgroundColor: color,
                      border: '2px solid',
                      borderColor: newTagColor === color ? '#1677ff' : 'transparent',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                    onClick={() => setNewTagColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <Button onClick={() => {
              setPaperTagModalVisible(false)
              setPaperToSetTag(null)
              setSelectedTagIds([])
            }}>
              取消
            </Button>
            <Button
              type="primary"
              onClick={handleSetPaperTag}
            >
              保存
            </Button>
            <Button
              onClick={handleCreateNewTagAndSet}
              disabled={!newTagName.trim()}
            >
              创建并设置
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        title="导入论文"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={500}
      >
        <div style={{ padding: 16 }}>
          <p style={{ marginBottom: 16 }}>请上传Excel文件（.xlsx格式）</p>
          <Upload.Dragger
            accept=".xlsx"
            showUploadList={false}
            beforeUpload={(file) => {
              handleImportPapers(file)
              return false
            }}
            disabled={importLoading}
          >
            <p className="ant-upload-drag-icon">
              <UploadOutlined style={{ fontSize: 48, color: '#1890ff' }} />
            </p>
            <p className="ant-upload-text">点击或拖拽上传Excel文件</p>
            <p className="ant-upload-hint">支持.xlsx格式的Excel文件</p>
          </Upload.Dragger>
          {importLoading && (
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <Progress status="active" percent={100} />
              <p>正在导入...</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

export default PaperManagementPage
