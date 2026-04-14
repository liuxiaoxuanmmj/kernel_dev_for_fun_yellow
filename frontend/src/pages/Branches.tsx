import { useState, useEffect, useRef } from 'react'
import { Button, Modal, Form, Input, Select, App, Space, Tag, Popconfirm, Tooltip, Badge, Row, Col, Upload, Alert, Card, Statistic } from 'antd'
import type { SorterResult, SortOrder } from 'antd/es/table/interface'
import { PlusOutlined, EditOutlined, DeleteOutlined, ExportOutlined, CheckCircleOutlined, PauseCircleOutlined, ThunderboltOutlined, InboxOutlined, UploadOutlined } from '@ant-design/icons'
import { ProTable } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { branchesService } from '../services/branches.service'
import { SearchUserMultiSelect } from '../components/SearchUserMultiSelect'
import type { Branch } from '../types'
import { BRANCH_TYPE_OPTIONS, BRANCH_STATUS_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, formatBranchType } from '../utils/formatters'

/**
 * 分支管理页面
 * 
 * 功能特性：
 * 1. 支持后端分页查询，减轻前端渲染压力
 * 2. 表头集成过滤功能（类型、状态）
 * 3. 统计卡片支持快速筛选（活跃分支、非活跃分支、所有分支）
 * 4. 支持批量删除和导出
 * 5. 支持多PM Owner管理（多对多关系）
 * 6. 支持代码仓地址和分支名管理
 */
function BranchesPage() {
  const { message } = App.useApp()
  // ================== 状态管理 ==================
  const [modalVisible, setModalVisible] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [form] = Form.useForm()

  // 导入相关状态
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  // 状态筛选：ALL(全部)、ACTIVE(活跃)、INACTIVE(非活跃)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')

  // 排序状态
  const [sortField, setSortField] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('descend')

  const actionRef = useRef<ActionType>(null)

  // ================== 统计数据管理 ==================
  const [stats, setStats] = useState({
    activeBranches: 0,
    inactiveBranches: 0,
    total: 0,
  })

  const fetchStats = async () => {
    try {
      const result = await branchesService.getStats()
      setStats({
        activeBranches: result.active,
        inactiveBranches: result.inactive,
        total: result.total,
      })
    } catch (error) {
      // 忽略错误，不影响主要功能
    }
  }

  // 初始加载统计数据
  useEffect(() => {
    fetchStats()
  }, [])

  // 处理状态筛选
  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
    setStatusFilter(filter)
    actionRef.current?.reload()
  }

  /**
   * 打开新增分支弹窗
   */
  const handleAdd = () => {
    setEditingBranch(null)
    form.resetFields()
    setModalVisible(true)
  }

  /**
   * 打开编辑分支弹窗
   */
  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch)
    form.setFieldsValue({
      name: branch.name,
      type: branch.type,
      status: branch.status,
      description: branch.description,
      branchName: branch.branchName,
      repoUrl: branch.repoUrl,
      wikiUrl: branch.wikiUrl,
      pmOwnerIds: branch.pmOwners?.map(po => po.pmOwnerId) || []
    })
    setModalVisible(true)
  }

  /**
   * 删除分支
   */
  const handleDelete = async (id: string) => {
    try {
      await branchesService.delete(id)
      message.success('删除成功')
      actionRef.current?.reload()
      fetchStats()
    } catch (error) {
      message.error('删除失败')
    }
  }

  /**
   * 导出分支列表为CSV
   */
  const handleExport = async () => {
    try {
      // 确定最终的状态过滤
      let statuses: string[] | undefined
      if (statusFilter !== 'ALL') {
        statuses = [statusFilter]
      }
      
      // 获取所有数据（设置较大的pageSize）
      const result = await branchesService.getAll({
        page: 1,
        pageSize: 10000,
        statuses: statuses,
        sortField: sortField,
        sortOrder: sortOrder === 'ascend' ? 'asc' : 'desc',
      })
      
      const data = result.data
      if (data.length === 0) {
        message.warning('暂无数据可导出')
        return
      }
      
      const csvContent = [
        ['分支简称', '分支名', '类型', '状态', '描述', 'PM Owner', '代码仓地址', 'Wiki链接', '创建时间'].join(','),
        ...data.map(b => [
          b.name,
          b.branchName || '',
          formatBranchType(b.type),
          b.status,
          b.description || '',
          b.pmOwners?.map(po => po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId).filter(Boolean).join(';') || '',
          b.repoUrl || '',
          b.wikiUrl || '',
          formatDate(b.createdAt)
        ].join(','))
      ].join('\n')

      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `branches_${new Date().toISOString().split('T')[0]}.csv`
      link.click()
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  /**
   * 打开导入模态框
   */
  const handleImportClick = () => {
    setImportResult(null)
    setImportModalVisible(true)
  }

  /**
   * 处理文件导入
   */
  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const result = await branchesService.import(file)
      setImportResult(result)
      if (result.successCount > 0) {
        message.success(`成功导入 ${result.successCount} 条数据`)
        actionRef.current?.reload()
        fetchStats()
      }
      if (result.skippedCount > 0) {
        message.warning(`跳过 ${result.skippedCount} 条已存在的数据`)
      }
      if (result.errorCount > 0) {
        message.error(`导入失败 ${result.errorCount} 条数据`)
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || '导入失败'
      message.error(errorMessage)
      setImportResult({
        success: false,
        successCount: 0,
        skippedCount: 0,
        errorCount: 1,
        errorMessages: [errorMessage],
      })
    } finally {
      setImportLoading(false)
    }
  }

  /**
   * 提交表单（创建或更新分支）
   */
  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        pmOwnerIds: values.pmOwnerIds?.filter(Boolean) || []
      }
      
      if (editingBranch) {
        await branchesService.update(editingBranch.id, submitData)
        message.success('更新成功')
      } else {
        await branchesService.create(submitData)
        message.success('创建成功')
      }
      setModalVisible(false)
      actionRef.current?.reload()
      fetchStats()
    } catch (error) {
      message.error('操作失败')
    }
  }

  // ================== 表格列配置 ==================
  const columns: ProColumns<Branch>[] = [
    {
      title: '分支简称',
      dataIndex: 'name',
      key: 'name',
      width: '10%',
      render: (name: string) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '分支名',
      dataIndex: 'branchName',
      key: 'branchName',
      width: '15%',
      render: (branchName: string) => branchName ? (
        <Tag color="cyan" style={{ fontFamily: 'monospace' }}>
          {branchName}
        </Tag>
      ) : <span style={{ color: '#94a3b8' }}>-</span>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: '8%',
      render: (type: string) => {
        const colorMap: Record<string, string> = {
          'HIONE_DEV': 'blue',      // 浅蓝色
          'HIONE_MAIN': 'gold',     // 浅黄色
          'COMMERCIAL': 'purple',   // 浅紫色
          'INTERNAL': 'green',      // 浅绿色
        }
        return <Tag color={colorMap[type] || 'default'} style={{ margin: 0 }}>{formatBranchType(type)}</Tag>
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '5%',
      render: (status: string) => {
        const statusConfig: Record<string, { color: string; text: string }> = {
          'ACTIVE': { color: 'success', text: '活跃' },
          'INACTIVE': { color: 'default', text: '非活跃' },
        }
        const config = statusConfig[status] || { color: 'default', text: status }
        return <Tag color={config.color}>{config.text}</Tag>
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: '22%',
      ellipsis: true,
      render: (desc: string) => (
        <Tooltip title={desc}>
          <span style={{ color: desc ? undefined : '#94a3b8' }}>
            {desc || '暂无描述'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'PM Owner',
      dataIndex: 'pmOwners',
      key: 'pmOwners',
      width: '15%',
      render: (pmOwners: any[]) => {
        if (!pmOwners || pmOwners.length === 0) {
          return <span style={{ color: '#94a3b8' }}>未分配</span>
        }
        return (
          <Space size={4} wrap>
            {pmOwners.slice(0, 3).map((po, index) => (
              <Tag key={index} color="geekblue" style={{ margin: 0 }}>
                {po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId}
              </Tag>
            ))}
            {pmOwners.length > 3 && (
              <Tooltip title={pmOwners.slice(3).map(po => 
                po.pmOwner ? `${po.pmOwner.username} ${po.pmOwner.id}` : po.pmOwnerId
              ).join(', ')}>
                <Tag style={{ margin: 0 }}>+{pmOwners.length - 3}</Tag>
              </Tooltip>
            )}
          </Space>
        )
      },
    },
    {
      title: 'Wiki',
      dataIndex: 'wikiUrl',
      key: 'wikiUrl',
      width: '5%',
      align: 'center',
      render: (url: string) => url ? (
        <Button 
          type="link" 
          size="small" 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ padding: 0 }}
        >
          查看
        </Button>
      ) : <span style={{ color: '#94a3b8' }}>-</span>,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '8%',
      align: 'center',
      sorter: true,
      sortOrder: sortField === 'createdAt' ? sortOrder : undefined,
      render: (date: string) => (
        <Tooltip title={formatDate(date)}>
          <span>{formatDateOnly(date)}</span>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: '4%',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button 
              type="link" 
              size="small" 
              icon={<EditOutlined />} 
              onClick={() => handleEdit(record)}
              style={{ padding: '0 4px' }}
            />
          </Tooltip>
          <Popconfirm 
            title="确认删除" 
            description="确定要删除这个分支吗？此操作不可恢复。" 
            onConfirm={() => handleDelete(record.id)} 
            okText="确定" 
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="删除">
              <Button 
                type="link" 
                danger 
                size="small" 
                icon={<DeleteOutlined />}
                style={{ padding: '0 4px' }}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'ACTIVE' ? '#52c41a' : undefined,
              background: 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
            }}
            onClick={() => handleStatusFilter('ACTIVE')}
          >
            <Statistic 
              title="活跃分支" 
              value={stats.activeBranches} 
              prefix={<ThunderboltOutlined style={{ color: '#52c41a' }} />}
              styles={{ content: { color: '#52c41a' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'INACTIVE' ? '#8c8c8c' : undefined,
              background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
            }}
            onClick={() => handleStatusFilter('INACTIVE')}
          >
            <Statistic 
              title="非活跃分支" 
              value={stats.inactiveBranches} 
              prefix={<InboxOutlined style={{ color: '#8c8c8c' }} />}
              styles={{ content: { color: '#8c8c8c' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            hoverable 
            style={{ 
              cursor: 'pointer', 
              borderColor: statusFilter === 'ALL' ? '#667eea' : undefined,
              background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
            }}
            onClick={() => handleStatusFilter('ALL')}
          >
            <Statistic 
              title="所有分支" 
              value={stats.total} 
              prefix={<ThunderboltOutlined style={{ color: '#667eea' }} />}
              styles={{ content: { color: '#667eea' } }}
            />
          </Card>
        </Col>
      </Row>

      {/* 表格 */}
      <ProTable<Branch>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        headerTitle="分支管理"
        toolBarRender={() => [
          <Button
            key="import"
            icon={<UploadOutlined />}
            onClick={handleImportClick}
          >
            导入
          </Button>,
          <Button
            key="export"
            icon={<ExportOutlined />}
            onClick={handleExport}
          >
            导出
          </Button>,
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            新增分支
          </Button>,
        ]}
        request={async (params, sort) => {
          const { current, pageSize, type } = params
          
          // 处理排序
          let sortFieldStr = 'createdAt'
          let sortOrderStr: 'asc' | 'desc' = 'desc'
          if (sort && sort.createdAt) {
            sortFieldStr = 'createdAt'
            sortOrderStr = sort.createdAt === 'ascend' ? 'asc' : 'desc'
            setSortField(sortFieldStr)
            setSortOrder(sort.createdAt)
          }
          
          // 确定最终的状态过滤
          let statuses: string[] | undefined
          if (statusFilter !== 'ALL') {
            statuses = [statusFilter]
          }
          
          // 处理类型过滤
          let types: string[] | undefined
          if (type) {
            types = Array.isArray(type) ? type : [type]
          }
          
          try {
            const result = await branchesService.getAll({
              page: current,
              pageSize: pageSize,
              types: types,
              statuses: statuses,
              sortField: sortFieldStr,
              sortOrder: sortOrderStr,
            })
            return {
              data: result.data,
              total: result.total,
              success: true,
            }
          } catch (error) {
            message.error('获取分支列表失败')
            return {
              data: [],
              total: 0,
              success: false,
            }
          }
        }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        search={false}
        options={{
          reload: true,
          density: true,
          setting: true,
        }}
      />

      {/* 新增/编辑弹窗 */}
      <Modal 
        title={editingBranch ? '编辑分支' : '新增分支'}
        open={modalVisible} 
        onCancel={() => setModalVisible(false)} 
        footer={null}
        width={720}
        destroyOnHidden
        mask={{ closable: false }}
        keyboard={false}
      >
        <Form 
          form={form} 
          layout="vertical" 
          onFinish={handleSubmit}
          style={{ marginTop: 16 }}
        >
          {/* 第一行：分支简称 + 分支名 */}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="分支简称" 
                name="name" 
                rules={[
                  { required: true, message: '请输入分支简称' },
                  { min: 2, message: '分支简称至少2个字符' },
                  { max: 50, message: '分支简称最多50个字符' },
                ]}
              >
                <Input placeholder="请输入分支简称，如 HIONE_MAIN" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="分支名" 
                name="branchName"
                tooltip="代码仓中的实际分支名，如 main、develop 等"
              >
                <Input placeholder="请输入分支名，如 main" />
              </Form.Item>
            </Col>
          </Row>
           
          {/* 第二行：分支类型 + 分支状态 */}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="分支类型" 
                name="type" 
                rules={[{ required: true, message: '请选择分支类型' }]}
              >
                <Select placeholder="请选择分支类型">
                  {BRANCH_TYPE_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>
                      <Space>
                        <Tag color={
                          opt.value === 'HIONE_DEV' ? 'blue' :      // 浅蓝色
                          opt.value === 'HIONE_MAIN' ? 'gold' :     // 浅黄色
                          opt.value === 'COMMERCIAL' ? 'purple' :   // 浅紫色
                          'green'                                     // 浅绿色 (INTERNAL)
                        } style={{ margin: 0 }}>
                          {opt.label}
                        </Tag>
                      </Space>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="分支状态" 
                name="status" 
                rules={[{ required: true, message: '请选择分支状态' }]}
              >
                <Select placeholder="请选择分支状态">
                  {BRANCH_STATUS_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>
                      <Space>
                        {opt.value === 'ACTIVE' ? 
                          <CheckCircleOutlined style={{ color: '#22c55e' }} /> :
                          <PauseCircleOutlined style={{ color: '#94a3b8' }} />
                        }
                        {opt.label}
                      </Space>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {/* 第三行：代码仓地址 + Wiki地址 */}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="代码仓地址" 
                name="repoUrl"
                tooltip="支持SSH或HTTPS格式的代码仓克隆地址"
                rules={[
                  { type: 'url', message: '请输入有效的URL地址', warningOnly: true }
                ]}
              >
                <Input placeholder="请输入代码仓克隆地址，支持SSH或HTTPS格式" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="Wiki地址" 
                name="wikiUrl"
                rules={[
                  { type: 'url', message: '请输入有效的URL地址', warningOnly: true }
                ]}
              >
                <Input placeholder="请输入Wiki文档地址" />
              </Form.Item>
            </Col>
          </Row>

          {/* 第四行：PM Owner（整行） */}
          <Row>
            <Col span={24}>
              <Form.Item 
                label="PM Owner" 
                name="pmOwnerIds"
                tooltip="可以选择多个PM Owner"
              >
                <SearchUserMultiSelect 
                  placeholder="请输入工号、姓名或邮箱搜索PM Owner"
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 第五行：描述（整行） */}
          <Row>
            <Col span={24}>
              <Form.Item label="描述" name="description">
                <Input.TextArea 
                  placeholder="请输入分支描述信息（选填）" 
                  rows={3}
                  maxLength={500}
                  showCount
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 操作按钮 */}
          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingBranch ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 导入模态框 */}
      <Modal
        title="批量导入分支"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <Button onClick={handleExport} style={{ marginRight: 8 }}>
            下载导入模板
          </Button>
          <span style={{ color: '#666', fontSize: 12 }}>
            请先下载模板，按模板格式填写数据后上传
          </span>
        </div>

        <Upload
          accept=".xlsx,.xls,.csv"
          beforeUpload={(file) => {
            handleImport(file)
            return false
          }}
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} loading={importLoading}>
            选择文件
          </Button>
        </Upload>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={
                importResult.successCount > 0 && importResult.errorCount === 0
                  ? 'success'
                  : importResult.errorCount > 0
                  ? 'warning'
                  : 'info'
              }
              title="导入结果"
              description={
                <div>
                  <p>成功导入: {importResult.successCount} 条</p>
                  {importResult.skippedCount > 0 && (
                    <p>跳过重复: {importResult.skippedCount} 条</p>
                  )}
                  {importResult.errorCount > 0 && (
                    <div>
                      <p>导入失败: {importResult.errorCount} 条</p>
                      {importResult.errorMessages.length > 0 && (
                        <div style={{ marginTop: 8, maxHeight: 200, overflow: 'auto' }}>
                          {importResult.errorMessages.map((msg: string, idx: number) => (
                            <div key={idx} style={{ fontSize: 12, color: '#ff4d4f' }}>
                              {msg}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              }
              showIcon
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default BranchesPage
