import { useState, useRef, useEffect } from 'react'
import { Button, Modal, message, Space, Popconfirm, Upload, Alert, App, Form, Descriptions } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, UploadOutlined, DownloadOutlined, TeamOutlined } from '@ant-design/icons'
import { ProTable, ModalForm, ProFormText, ProFormSelect, ProFormTextArea } from '@ant-design/pro-components'
import type { ProColumns, ActionType } from '@ant-design/pro-components'
import { xmteamService } from '../services/xmteam.service'
import type { XMTeam, XMUser, XMTeamImportResult } from '../types'
import { useAuth } from '../contexts/AuthContext'

function XMTeamPage() {
  const { user } = useAuth()
  const { modal } = App.useApp()
  const actionRef = useRef<ActionType>(null)
  const [form] = Form.useForm()
  const [editingTeam, setEditingTeam] = useState<XMTeam | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [viewModalVisible, setViewModalVisible] = useState(false)
  const [viewingTeam, setViewingTeam] = useState<XMTeam | null>(null)
  const [xmUsers, setXmUsers] = useState<XMUser[]>([])
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [importResult, setImportResult] = useState<XMTeamImportResult | null>(null)
  const [importLoading, setImportLoading] = useState(false)

  useEffect(() => {
    if (modalVisible && editingTeam) {
      form.setFieldsValue({
        name: editingTeam.name,
        xmId: editingTeam.xmId,
        description: editingTeam.description
      })
    } else if (modalVisible && !editingTeam) {
      form.resetFields()
    }
  }, [modalVisible, editingTeam, form])

  const fetchXmUsers = async () => {
    try {
      const users = await xmteamService.getXmUsers()
      setXmUsers(users)
    } catch (error) {
      console.error('获取XM用户列表失败:', error)
    }
  }

  const canCreate = () => {
    return user?.role === 'ADMINISTRATOR' || user?.role === 'XM'
  }

  const canEdit = (team: XMTeam) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') return team.xmId === user.email
    return false
  }

  const canDelete = (team: XMTeam) => {
    if (user?.role === 'ADMINISTRATOR') return true
    if (user?.role === 'XM') return team.xmId === user.email
    return false
  }

  const handleAdd = () => {
    setEditingTeam(null)
    fetchXmUsers()
    setModalVisible(true)
  }

  const handleEdit = (team: XMTeam) => {
    setEditingTeam(team)
    fetchXmUsers()
    setModalVisible(true)
  }

  const handleView = (team: XMTeam) => {
    setViewingTeam(team)
    setViewModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await xmteamService.delete(id)
      message.success('删除成功')
      actionRef.current?.reload()
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || '删除失败'
      message.error(errorMessage)
    }
  }

  const handleExport = async () => {
    try {
      const blob = await xmteamService.exportExcel({})
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `XM团队_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const blob = await xmteamService.downloadTemplate()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'XM团队导入模板.xlsx'
      link.click()
      window.URL.revokeObjectURL(url)
      message.success('模板下载成功')
    } catch (error) {
      message.error('模板下载失败')
    }
  }

  const handleImport = async (file: File) => {
    setImportLoading(true)
    setImportResult(null)
    try {
      const result = await xmteamService.importExcel(file)
      setImportResult(result)
      if (result.success) {
        message.success(result.message)
        actionRef.current?.reload()
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败')
    } finally {
      setImportLoading(false)
    }
  }

  const handleImportClick = () => {
    setImportResult(null)
    setImportModalVisible(true)
  }

  const columns: ProColumns<XMTeam>[] = [
    {
      title: '团队名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: '团队XM',
      dataIndex: 'xm',
      key: 'xm',
      ellipsis: true,
      render: (_, record) => record.xm ? `${record.xm.username} ${record.xm.id}` : '-'
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (_, record) => record.description || '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
            title="查看"
          />
          {canEdit(record) && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              title="编辑"
            />
          )}
          {canDelete(record) && (
            <Popconfirm
              title="确认操作"
              description="是否确认删除该XM团队?"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="link"
                icon={<DeleteOutlined />}
                danger
                title="删除"
              />
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<XMTeam>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        size="small"
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <TeamOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>团队管理</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params
          const response = await xmteamService.getAll({
            page: current,
            pageSize: pageSize
          })
          return {
            data: response.data,
            total: response.total,
            success: true
          }
        }}
        toolBarRender={() => [
          <Button
            key="export"
            icon={<DownloadOutlined />}
            onClick={handleExport}
          >
            导出
          </Button>,
          canCreate() && (
            <Button
              key="import"
              icon={<UploadOutlined />}
              onClick={handleImportClick}
            >
              导入
            </Button>
          ),
          canCreate() && (
            <Button
              key="add"
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              新增团队
            </Button>
          )
        ]}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          pageSizeOptions: ['10', '20', '50', '100']
        }}
        search={false}
        options={false}
      />

      <ModalForm
        form={form}
        title={editingTeam ? '编辑XM团队' : '新增XM团队'}
        open={modalVisible}
        onOpenChange={setModalVisible}
        width={520}
        modalProps={{
          mask: { closable: false }
        }}
        submitter={{
          searchConfig: {
            submitText: editingTeam ? '更新' : '创建'
          }
        }}
        onFinish={async (values) => {
          try {
            const submitData = {
              ...values,
              xmId: values.xmId || null
            }

            if (editingTeam) {
              await xmteamService.update(editingTeam.id, submitData)
              message.success('更新成功')
            } else {
              await xmteamService.create(submitData)
              message.success('创建成功')
            }
            setModalVisible(false)
            actionRef.current?.reload()
            return true
          } catch (error: any) {
            const errorMessage = error?.response?.data?.message || '操作失败'
            message.error(errorMessage)
            return false
          }
        }}
      >
        <ProFormText
          name="name"
          label="团队名称"
          placeholder="请输入团队名称"
          rules={[{ required: true, message: '请输入团队名称' }]}
          fieldProps={{ maxLength: 100 }}
        />
        <ProFormSelect
          name="xmId"
          label="团队XM"
          placeholder="请选择团队XM"
          options={xmUsers.map(user => ({
            label: `${user.displayName || user.username} ${user.id}`,
            value: user.email
          }))}
          showSearch
          fieldProps={{
            allowClear: true,
            optionFilterProp: 'children'
          }}
        />
        <ProFormTextArea
          name="description"
          label="描述"
          placeholder="请输入团队描述"
          fieldProps={{
            rows: 4,
            maxLength: 500,
            showCount: true
          }}
        />
      </ModalForm>

      <Modal
        title="XM团队详情"
        open={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setViewModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={600}
      >
        {viewingTeam && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label="团队名称">{viewingTeam.name}</Descriptions.Item>
            <Descriptions.Item label="团队XM">
              {viewingTeam.xm ? `${viewingTeam.xm.username} ${viewingTeam.xm.id}` : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="描述">{viewingTeam.description || '-'}</Descriptions.Item>
            {viewingTeam.createdAt && (
              <Descriptions.Item label="创建时间">
                {new Date(viewingTeam.createdAt).toLocaleString('zh-CN')}
              </Descriptions.Item>
            )}
            {viewingTeam.updatedAt && (
              <Descriptions.Item label="更新时间">
                {new Date(viewingTeam.updatedAt).toLocaleString('zh-CN')}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>

      <Modal
        title="导入XM团队"
        open={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        footer={null}
        width={600}
        styles={{ body: { marginTop: 16 } }}
      >
        <div style={{ marginBottom: 16 }}>
          <Button onClick={handleDownloadTemplate} style={{ marginRight: 8 }}>
            下载导入模板
          </Button>
          <span style={{ color: '#666', fontSize: 12 }}>
            请先下载模板,按模板格式填写数据后上传
          </span>
        </div>

        <Upload
          accept=".xlsx,.xls"
          beforeUpload={(file) => {
            handleImport(file)
            return false
          }}
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} loading={importLoading}>
            选择Excel文件
          </Button>
        </Upload>

        {importResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={importResult.success ? 'success' : 'warning'}
              message={importResult.message}
              description={
                <div>
                  <p>总计: {importResult.data.total} 条</p>
                  <p>成功: {importResult.data.successCount} 条</p>
                  <p>失败: {importResult.data.failedCount} 条</p>
                  {importResult.data.errors.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <strong>失败详情:</strong>
                      <ul style={{ marginTop: 4, maxHeight: 200, overflow: 'auto' }}>
                        {importResult.data.errors.map((error, index) => (
                          <li key={index} style={{ color: '#ff4d4f' }}>
                            第{error.row}行: {error.teamName ? `[${error.teamName}] ` : ''}{error.reason}
                          </li>
                        ))}
                      </ul>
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

export default XMTeamPage
