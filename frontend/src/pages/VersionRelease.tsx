/**
 * 版本准出页面
 * 
 * 功能：
 * 1. 展示准出版本列表（支持分页、筛选、排序）
 * 2. 新增准出版本（主干准出/商分准出）
 * 3. 填写完整 MR 链接进行准出评审
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Table,
  Tag,
  Select,
  Modal,
  Button,
  Input,
  Form,
  message,
  Space,
  Card,
  Tooltip,
} from 'antd'
import {
  FilterOutlined,
  PlusOutlined,
  LinkOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { TablePaginationConfig } from 'antd'
import dayjs from 'dayjs'
import {
  exportVersionService,
  branchTypeOptions,
  exportStatusOptions,
  getBranchTypeLabel,
  getBranchTypeColor,
  getExportStatusLabel,
  getExportStatusColor,
  type ExportVersion,
} from '../services/export-version.service'

const { TextArea } = Input

/**
 * 准出版本记录（前端展示用）
 */
interface VersionRecord {
  id: string
  branchType: string
  createdAt: string
  versionLink: string
  remark?: string
  exportStatus: string
  reviewedBy?: string
  reviewedAt?: string
  reviewComments?: string
  reviewer?: {
    email: string
    username: string
  }
}

/**
 * 版本准出页面组件
 */
function VersionReleasePage() {
  // 数据状态
  const [data, setData] = useState<VersionRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [total, setTotal] = useState(0)

  // 筛选状态
  const [filters, setFilters] = useState({
    branchTypes: [] as string[],
    exportStatuses: [] as string[],
  })

  // 分页状态
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
  })

  // 排序状态
  const [sortConfig, setSortConfig] = useState<{
    field?: string
    order?: 'asc' | 'desc'
  }>({
    field: 'createdAt',
    order: 'desc',
  })

  // 弹窗状态
  const [addExportModalVisible, setAddExportModalVisible] = useState(false)
  const [addExportForm] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [currentExportStatus, setCurrentExportStatus] = useState<string>('')

  // 请求锁，防止重复请求
  const isRequesting = useRef(false)

  /**
   * 获取准出版本列表数据
   */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const result = await exportVersionService.getAll({
        page: pagination.current,
        pageSize: pagination.pageSize,
        branchTypes: filters.branchTypes.length > 0 ? filters.branchTypes : undefined,
        exportStatuses: filters.exportStatuses.length > 0 ? filters.exportStatuses : undefined,
        sortField: sortConfig.field,
        sortOrder: sortConfig.order,
      })

      // 转换为前端展示格式
      const records = result.data.map((item: ExportVersion) => ({
        id: item.id.toString(),
        branchType: item.branchType,
        createdAt: item.createdAt,
        versionLink: item.versionLink,
        remark: item.remark,
        exportStatus: item.exportStatus,
        reviewedBy: item.reviewedBy,
        reviewedAt: item.reviewedAt,
        reviewComments: item.reviewComments,
        reviewer: item.reviewer,
      }))

      setData(records)
      setTotal(result.total)
    } catch (error) {
      message.error('获取准出版本数据失败')
    } finally {
      setLoading(false)
    }
  }, [pagination.current, pagination.pageSize, filters.branchTypes, filters.exportStatuses, sortConfig.field, sortConfig.order])

  /**
   * 监听分页、筛选、排序变化，自动加载数据
   */
  useEffect(() => {
    // 防止 React StrictMode 导致的重复请求
    if (isRequesting.current) return
    isRequesting.current = true
    fetchData().finally(() => {
      isRequesting.current = false
    })
  }, [fetchData])

  /**
   * 打开新增准出弹窗
   */
  const handleAddExport = () => {
    setAddExportModalVisible(true)
    addExportForm.resetFields()
    setCurrentExportStatus('')
  }

  /**
   * 准出结果变化回调
   */
  const handleExportStatusChange = (value: string) => {
    setCurrentExportStatus(value)
  }

  /**
   * 解析 MR 链接
   */
  const parseMrUrls = (text: string): string[] => {
    if (!text) return []
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
  }

  /**
   * 提交准出版本
   */
  const handleSubmitExport = async () => {
    try {
      const values = await addExportForm.validateFields()
      setSubmitting(true)

      const allowedMrUrls =
        values.exportStatus !== 'ALL_REJECTED'
          ? parseMrUrls(values.allowedMrUrls || '')
          : []
      const rejectedMrUrls =
        values.exportStatus !== 'ALL_ALLOWED'
          ? parseMrUrls(values.rejectedMrUrls || '')
          : []

      if (allowedMrUrls.length === 0 && rejectedMrUrls.length === 0) {
        message.error('请至少输入一个MR的链接')
        setSubmitting(false)
        return
      }

      await exportVersionService.create({
        branchType: values.branchType,
        exportStatus: values.exportStatus,
        versionLink: values.versionLink,
        remark: values.remark,
        reviewComments: values.reviewComments,
        allowedMrUrls,
        rejectedMrUrls,
      })

      message.success('准出记录创建成功')
      setAddExportModalVisible(false)
      addExportForm.resetFields()
      setCurrentExportStatus('')
      fetchData()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || '创建失败'
      message.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * 表格变化回调（排序、翻页）
   */
  const handleTableChange = (
    newPagination: TablePaginationConfig,
    _tableFilters: Record<string, any>,
    sorter: any
  ) => {
    // 处理分页
    if (newPagination.pageSize !== pagination.pageSize) {
      // 改变每页条目数时，重置到第1页
      setPagination({
        current: 1,
        pageSize: newPagination.pageSize || 20,
      })
    } else if (newPagination.current !== pagination.current) {
      // 仅翻页
      setPagination({
        current: newPagination.current || 1,
        pageSize: newPagination.pageSize || 20,
      })
    }

    // 处理排序
    if (sorter && sorter.field) {
      if (sorter.order === 'ascend') {
        setSortConfig({ field: sorter.field, order: 'asc' })
      } else if (sorter.order === 'descend') {
        setSortConfig({ field: sorter.field, order: 'desc' })
      } else {
        setSortConfig({})
      }
    } else {
      setSortConfig({})
    }
  }

  /**
   * 表格列定义
   */
  const columns: ColumnsType<VersionRecord> = [
    {
      title: '版本分支',
      dataIndex: 'branchType',
      key: 'branchType',
      width: 150,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            placeholder="选择分支类型"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ marginBottom: 8, width: 200 }}
            maxTagCount="responsive"
            allowClear
            options={branchTypeOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
            }))}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({ ...filters, branchTypes: selectedKeys || [] })
                setPagination((prev) => ({ ...prev, current: 1 }))
              }}
              size="small"
              style={{ flex: 1 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({ ...filters, branchTypes: [] })
                setPagination((prev) => ({ ...prev, current: 1 }))
              }}
              size="small"
              style={{ flex: 1 }}
            >
              重置
            </Button>
          </div>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <FilterOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      filteredValue: filters.branchTypes,
      render: (branchType: string) => (
        <Tag color={getBranchTypeColor(branchType)}>{getBranchTypeLabel(branchType)}</Tag>
      ),
    },
    {
      title: '版本日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      sorter: true,
      sortOrder:
        sortConfig.field === 'createdAt'
          ? sortConfig.order === 'asc'
            ? 'ascend'
            : 'descend'
          : undefined,
      render: (createdAt: string) => (
        <span>{dayjs(createdAt).format('YYYY-MM-DD')}</span>
      ),
    },
    {
      title: '版本链接',
      dataIndex: 'versionLink',
      key: 'versionLink',
      width: 280,
      ellipsis: true,
      render: (link: string) => (
        <Tooltip title={link}>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <LinkOutlined />
            <span style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {link}
            </span>
          </a>
        </Tooltip>
      ),
    },
    {
      title: '测试情况',
      key: 'testStatus',
      width: 100,
      render: () => <span>NA</span>,
    },
    {
      title: '测试结果链接',
      key: 'testResultLink',
      width: 120,
      render: (_: any, record: VersionRecord) => {
        if (record.remark) {
          return (
            <Tooltip title={record.remark}>
              <a
                href={record.remark}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <LinkOutlined /> 查看
              </a>
            </Tooltip>
          )
        }
        return <span>-</span>
      },
    },
    {
      title: '准出状态',
      dataIndex: 'exportStatus',
      key: 'exportStatus',
      width: 120,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            mode="multiple"
            placeholder="选择准出状态"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ marginBottom: 8, width: 180 }}
            maxTagCount="responsive"
            allowClear
            options={exportStatusOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
            }))}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                setFilters({ ...filters, exportStatuses: selectedKeys || [] })
                setPagination((prev) => ({ ...prev, current: 1 }))
              }}
              size="small"
              style={{ flex: 1 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters()
                setFilters({ ...filters, exportStatuses: [] })
                setPagination((prev) => ({ ...prev, current: 1 }))
              }}
              size="small"
              style={{ flex: 1 }}
            >
              重置
            </Button>
          </div>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <FilterOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      filteredValue: filters.exportStatuses,
      render: (exportStatus: string) => (
        <Tag color={getExportStatusColor(exportStatus)}>
          {getExportStatusLabel(exportStatus)}
        </Tag>
      ),
    },
  ]

  return (
    <div style={{ padding: '16px 24px' }}>
      <Card
        variant="borderless"
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <CheckCircleOutlined style={{ fontSize: 32, color: '#52c41a' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>
              版本准出
            </span>
          </div>
        }
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddExport}>
            新增准出
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          size="small"
          bordered={false}
          onChange={handleTableChange}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
        />
      </Card>

      {/* 新增准出弹窗 */}
      <Modal
        title="新增准出"
        open={addExportModalVisible}
        onCancel={() => {
          setAddExportModalVisible(false)
          addExportForm.resetFields()
          setCurrentExportStatus('')
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setAddExportModalVisible(false)
              addExportForm.resetFields()
              setCurrentExportStatus('')
            }}
          >
            取消
          </Button>,
          <Button key="submit" type="primary" loading={submitting} onClick={handleSubmitExport}>
            提交
          </Button>,
        ]}
        width={600}
        mask={{ closable: false }}
      >
        <Form
          form={addExportForm}
          layout="vertical"
          initialValues={{ branchType: undefined, exportStatus: undefined }}
        >
          {/* 分支类型 */}
          <Form.Item
            name="branchType"
            label="分支类型"
            rules={[{ required: true, message: '请选择分支类型' }]}
          >
            <Select placeholder="请选择分支类型" options={branchTypeOptions} />
          </Form.Item>

          {/* 准出结果 */}
          <Form.Item
            name="exportStatus"
            label="准出结果"
            rules={[{ required: true, message: '请选择准出结果' }]}
          >
            <Select
              placeholder="请选择准出结果"
              options={exportStatusOptions}
              onChange={handleExportStatusChange}
            />
          </Form.Item>

          {/* 版本链接 */}
          <Form.Item
            name="versionLink"
            label="版本链接"
            rules={[
              { required: true, message: '请输入版本链接' },
              { type: 'url', message: '请输入有效的URL链接' },
            ]}
          >
            <Input placeholder="请输入版本链接，如：https://example.com/version/1.0.0" />
          </Form.Item>

          {/* 测试表格链接 */}
          <Form.Item
            name="remark"
            label="测试表格链接"
            rules={[
              { required: true, message: '请输入测试表格链接' },
              { type: 'url', message: '请输入有效的URL链接' },
            ]}
          >
            <Input placeholder="请输入测试表格链接，如：https://docs.google.com/spreadsheets/..." />
          </Form.Item>

          {/* 评审意见（非全部允许时必填） */}
          {currentExportStatus && currentExportStatus !== 'ALL_ALLOWED' && (
            <Form.Item
              name="reviewComments"
              label="评审意见"
              rules={[{ required: true, message: '请输入评审意见' }]}
            >
              <TextArea rows={3} placeholder="请输入评审意见" />
            </Form.Item>
          )}

          {/* 准出的MR链接 */}
          {currentExportStatus &&
            (currentExportStatus === 'ALL_ALLOWED' || currentExportStatus === 'PARTIAL_ALLOWED') && (
              <Form.Item
                name="allowedMrUrls"
                label="准出MR"
                rules={[{ required: true, message: '请输入准出的MR链接' }]}
              >
                <TextArea rows={4} placeholder="请输入准出的MR链接，一行一个" />
              </Form.Item>
            )}

          {/* 拒绝的MR链接 */}
          {currentExportStatus &&
            (currentExportStatus === 'PARTIAL_ALLOWED' || currentExportStatus === 'ALL_REJECTED') && (
              <Form.Item
                name="rejectedMrUrls"
                label="拒绝MR"
                rules={[{ required: true, message: '请输入拒绝的MR链接' }]}
              >
                <TextArea rows={4} placeholder="请输入拒绝的MR链接，一行一个" />
              </Form.Item>
            )}
        </Form>
      </Modal>
    </div>
  )
}

export default VersionReleasePage
