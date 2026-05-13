import { useState, useEffect, useRef } from 'react'
import { Button, Modal, Form, Input, App, Space, Tag, Popconfirm, Tooltip, Row, Col, Card, Statistic, Select } from 'antd'
import type { SortOrder } from 'antd/es/table/interface'
import { PlusOutlined, EditOutlined, DeleteOutlined, ThunderboltOutlined, InboxOutlined, CheckCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import { ProTable } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { versionsService } from '../services/versions.service'
import type { Version } from '../types'
import { formatDate, formatDateOnly } from '../utils/formatters'
import { useAuth } from '../contexts/AuthContext'

function VersionsPage() {
  const { message } = App.useApp()
  const { user: currentUser } = useAuth()
  const [modalVisible, setModalVisible] = useState(false)
  const [editingVersion, setEditingVersion] = useState<Version | null>(null)
  const [form] = Form.useForm()

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ACTIVE')

  const [sortField, setSortField] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('descend')

  const actionRef = useRef<ActionType>(null)

  const [stats, setStats] = useState({
    activeVersions: 0,
    inactiveVersions: 0,
    total: 0,
  })

  const fetchStats = async () => {
    try {
      const result = await versionsService.getStats()
      setStats({
        activeVersions: result.active,
        inactiveVersions: result.inactive,
        total: result.total,
      })
    } catch (error) {
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
    setStatusFilter(filter)
    actionRef.current?.reload()
  }

  const handleAdd = () => {
    setEditingVersion(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (version: Version) => {
    setEditingVersion(version)
    form.setFieldsValue({
      id: version.id,
      version: version.version,
      versionType: version.versionType,
      coverageScope: version.coverageScope,
      isActive: version.isActive,
      remark: version.remark,
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await versionsService.delete(id)
      message.success('删除成功')
      actionRef.current?.reload()
      fetchStats()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingVersion) {
        await versionsService.update(editingVersion.id, values)
        message.success('更新成功')
      } else {
        await versionsService.create({
          id: parseInt(values.id, 10),
          version: values.version,
          versionType: values.versionType,
          coverageScope: values.coverageScope,
          isActive: values.isActive,
          remark: values.remark,
        })
        message.success('创建成功')
      }
      setModalVisible(false)
      actionRef.current?.reload()
      fetchStats()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns: ProColumns<Version>[] = [
    {
      title: '版本名',
      dataIndex: 'version',
      key: 'version',
      width: '15%',
      render: (version: string) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{version}</span>
        </Space>
      ),
    },
    {
      title: '版本类型',
      dataIndex: 'versionType',
      key: 'versionType',
      width: '10%',
      render: (versionType: string) => {
        const typeMap: Record<string, { color: string; text: string }> = {
          'sProdRNoName': { color: 'blue', text: 'R版本' },
          'sProdCNoName': { color: 'orange', text: 'C版本' },
          'sProdBNoName': { color: 'green', text: 'B版本' },
          'sProdLNoName': { color: 'purple', text: 'L版本' },
        };
        const config = typeMap[versionType] || { color: 'default', text: versionType };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: '覆盖范围',
      dataIndex: 'coverageScope',
      key: 'coverageScope',
      width: '12%',
      render: (coverageScope: string) => (
        <Tag color={coverageScope === 'FULL_SCOPE' ? 'blue' : 'green'}>
          {coverageScope === 'FULL_SCOPE' ? '全域' : '仅本系统成员相关'}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: '10%',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'success' : 'default'}>
          {isActive ? '激活' : '非激活'}
        </Tag>
      ),
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      width: '35%',
      ellipsis: true,
      render: (remark: string) => (
        <Tooltip title={remark}>
          <span style={{ color: remark ? undefined : '#94a3b8' }}>
            {remark || '暂无备注'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '13%',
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
      width: '5%',
      render: (_, record) => {
        const canDelete = currentUser?.role === 'XM' || currentUser?.role === 'ADMINISTRATOR'
        
        return (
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
            {canDelete && (
              <Popconfirm 
                title="确认删除" 
                description="确定要删除这个版本吗？此操作不可恢复。" 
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
            )}
          </Space>
        )
      },
    },
  ]

  return (
    <div style={{ padding: 24 }}>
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
              title="活跃版本" 
              value={stats.activeVersions} 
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
              title="非活跃版本" 
              value={stats.inactiveVersions} 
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
              title="所有版本" 
              value={stats.total} 
              prefix={<ThunderboltOutlined style={{ color: '#667eea' }} />}
              styles={{ content: { color: '#667eea' } }}
            />
          </Card>
        </Col>
      </Row>

      <ProTable<Version>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        headerTitle="版本管理"
        toolBarRender={() => [
          <Tooltip key="help" title="版本ID查询地址">
            <QuestionCircleOutlined
              style={{ 
                fontSize: 18, 
                color: '#1890ff', 
                cursor: 'pointer',
                marginRight: 12 
              }}
              onClick={() => {
                const url = import.meta.env.VITE_VERSION_ID_URL
                if (url) {
                  window.open(url, '_blank')
                }
              }}
            />
          </Tooltip>,
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            新增版本
          </Button>,
        ]}
        request={async (params, sort) => {
          const { current, pageSize } = params
          
          let sortFieldStr = 'createdAt'
          let sortOrderStr: 'asc' | 'desc' = 'desc'
          if (sort && sort.createdAt) {
            sortFieldStr = 'createdAt'
            sortOrderStr = sort.createdAt === 'ascend' ? 'asc' : 'desc'
            setSortField(sortFieldStr)
            setSortOrder(sort.createdAt)
          }
          
          let isActive: boolean | undefined
          if (statusFilter === 'ACTIVE') {
            isActive = true
          } else if (statusFilter === 'INACTIVE') {
            isActive = false
          }
          
          try {
            const result = await versionsService.getAll({
              page: current,
              pageSize: pageSize,
              isActive: isActive,
              sortField: sortFieldStr,
              sortOrder: sortOrderStr,
            })
            return {
              data: result.data,
              total: result.total,
              success: true,
            }
          } catch (error) {
            message.error('获取版本列表失败')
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

      <Modal 
        title={editingVersion ? '编辑版本' : '新增版本'}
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
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="版本ID" 
                name="id" 
                rules={[
                  { required: true, message: '请输入版本ID' },
                  { pattern: /^\d+$/, message: '版本ID必须为整数' },
                ]}
              >
                <Input placeholder="请输入版本ID..." disabled={!!editingVersion} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="版本名" 
                name="version" 
                rules={[
                  { required: true, message: '请输入版本名' },
                  { min: 1, message: '版本名至少1个字符' },
                  { max: 100, message: '版本名最多100个字符' },
                ]}
              >
                <Input placeholder="请输入版本名..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="版本类型" 
                name="versionType" 
                initialValue="sProdRNoName"
                rules={[{ required: true, message: '请选择版本类型' }]}
              >
                <Select>
                  <Select.Option value="sProdRNoName">R版本</Select.Option>
                  <Select.Option value="sProdCNoName">C版本</Select.Option>
                  <Select.Option value="sProdBNoName">B版本</Select.Option>
                  <Select.Option value="sProdLNoName">L版本</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="覆盖范围" 
                name="coverageScope"
                initialValue="SYSTEM_MEMBERS_ONLY"
                rules={[{ required: true, message: '请选择覆盖范围' }]}
              >
                <Select>
                  <Select.Option value="FULL_SCOPE">全域</Select.Option>
                  <Select.Option value="SYSTEM_MEMBERS_ONLY">仅本系统成员相关</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="是否激活" 
                name="isActive" 
                initialValue={true}
              >
                <Select>
                  <Select.Option value={true}>
                    <Space>
                      <CheckCircleOutlined style={{ color: '#22c55e' }} />
                      激活
                    </Space>
                  </Select.Option>
                  <Select.Option value={false}>
                    <Space>
                      <InboxOutlined style={{ color: '#94a3b8' }} />
                      非激活
                    </Space>
                  </Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row>
            <Col span={24}>
              <Form.Item label="备注" name="remark">
                <Input.TextArea 
                  placeholder="请输入备注信息（选填）" 
                  rows={3}
                  maxLength={500}
                  showCount
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingVersion ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default VersionsPage
