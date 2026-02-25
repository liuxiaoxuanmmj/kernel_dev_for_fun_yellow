import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Select, message, Space, Tag, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined, LinkOutlined } from '@ant-design/icons'
import { testsService } from '../services/tests.service'
import { mrService } from '../services/mr.service'
import type { Test, MR } from '../types'
import { TEST_STATUS_OPTIONS, BRANCH_TYPE_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatTestStatus, formatBranchType } from '../utils/formatters'

function TestsPage() {
  const [tests, setTests] = useState<Test[]>([])
  const [mrs, setMRs] = useState<MR[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [form] = Form.useForm()

  useEffect(() => {
    fetchTests()
    fetchMRs()
  }, [])

  const fetchTests = async () => {
    try {
      setLoading(true)
      const data = await testsService.getAll()
      let filtered = data
      if (filterMR) {
        filtered = filtered.filter(t => t.mrRecordId === filterMR)
      }
      if (filterStatus) {
        filtered = filtered.filter(t => t.status === filterStatus)
      }
      setTests(filtered)
    } catch (error) {
      message.error('获取测试列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMRs = async () => {
    try {
      const data = await mrService.getAll()
      setMRs(data)
    } catch (error) {
      message.error('获取MR列表失败')
    }
  }

  const handleAdd = () => {
    form.resetFields()
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await testsService.delete(id)
      message.success('删除成功')
      fetchTests()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      await testsService.create(values)
      message.success('创建成功')
      setModalVisible(false)
      fetchTests()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    {
      title: 'MR',
      dataIndex: 'mrRecord',
      key: 'mrRecord',
      render: (mr: MR) => mr ? `MR-${mr.id.slice(-6)}` : '-',
    },
    {
      title: '测试类型',
      dataIndex: 'testType',
      key: 'testType',
      render: (type: string) => <Tag color="blue">{formatBranchType(type)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatTestStatus(status)}</Tag>,
    },
    {
      title: '测试URL',
      dataIndex: 'testUrl',
      key: 'testUrl',
      render: (url: string) => url ? <a href={url} target="_blank" rel="noopener noreferrer"><LinkOutlined /> 查看报告</a> : '-',
    },
    {
      title: '摘要',
      dataIndex: 'summary',
      key: 'summary',
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'creator',
      key: 'creator',
      render: (creator: any) => creator?.username || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Test) => (
        <Space>
          <Popconfirm title="确认删除" description="确定要删除这个测试任务吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>测试管理</h1>
        <Space>
          <Select placeholder="筛选MR" style={{ width: 200 }} allowClear onChange={setFilterMR}>
            {mrs.map(m => (
              <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)}</Select.Option>
            ))}
          </Select>
          <Select placeholder="筛选状态" style={{ width: 150 }} allowClear onChange={setFilterStatus}>
            {TEST_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增测试
          </Button>
        </Space>
      </div>
      <Table
        columns={columns}
        dataSource={tests}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />
      <Modal title="新增测试" open={modalVisible} onCancel={() => setModalVisible(false)} footer={null} width={500}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="MR" name="mrRecordId" rules={[{ required: true, message: '请选择MR' }]}>
            <Select placeholder="请选择MR">
              {mrs.map(m => (
                <Select.Option key={m.id} value={m.id}>MR-{m.id.slice(-6)} - {m.description}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="测试类型" name="testType" rules={[{ required: true, message: '请选择测试类型' }]}>
            <Select placeholder="请选择测试类型">
              {BRANCH_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default TestsPage
