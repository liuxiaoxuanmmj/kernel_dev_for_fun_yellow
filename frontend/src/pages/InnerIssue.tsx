import { useState, useRef, useEffect } from 'react';
import { Tag, Button, Modal, Form, Input, DatePicker, Select, message, Tooltip, Tabs } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
const { TabPane } = Tabs;
const { Option } = Select;
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import dayjs from 'dayjs';
import innerIssueService, { InnerIssueItem } from '../services/inner-issue.service';
import { usersService } from '../services/users.service';
import api from '../services/api';
import type { User } from '../types';

const InnerIssuePage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [form] = Form.useForm();
  const [createForm] = Form.useForm();
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<InnerIssueItem | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await usersService.getAll({ pageSize: 1000 });
      setUsers(response.data);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    }
  };

  const existingTracking = selectedRecord?.innerIssueTrackings?.[0];

  const handleAddTracking = async (values: any) => {
    if (!selectedRecord) return;
    try {
      const payload = {
        baseTestResultId: selectedRecord.id,
        handlerName: values.handlerName,
        expectedTime: values.expectedTime ? values.expectedTime.format('YYYY-MM-DD') : null,
        relatedUrl: values.relatedUrl,
        issueAbstract: values.issueAbstract,
        status: values.status,
        remark: values.remark,
      };

      if (existingTracking) {
        await api.put(`/test-issue-tracking/${existingTracking.id}`, payload);
        message.success('修改成功');
      } else {
        await api.post('/test-issue-tracking', payload);
        message.success('修改成功');
      }

      setAddModalVisible(false);
      setSelectedRecord(null);
      form.resetFields();
      actionRef.current?.reload();
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || '操作失败';
      message.error(existingTracking ? `更新跟踪记录失败: ${errorMsg}` : `创建跟踪记录失败: ${errorMsg}`);
    }
  };

  const handleCreateIssue = async (values: any) => {
    try {
      const payload = {
        version: values.version,
        deviceType: values.deviceType,
        sn: values.sn,
        testsuite: values.testsuite,
        testcase: values.testcase,
        log: values.log,
        result: values.result,
        issueType: values.issueType,
        module: values.module,
        issueAbstract: values.issueAbstract,
        handlerName: values.handlerName,
        expectedTime: values.expectedTime ? values.expectedTime.format('YYYY-MM-DD') : null,
        relatedUrl: values.relatedUrl,
        status: values.status || 'PENDING',
        remark: values.remark,
      };

      await api.post('/base-test-results', payload);
      message.success('添加成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      actionRef.current?.reload();
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || '添加失败';
      message.error(`添加数据失败: ${errorMsg}`);
    }
  };

  const columns: ProColumns<InnerIssueItem>[] = [
    {
      title: '问题概要',
      dataIndex: ['innerIssueTrackings'],
      key: 'issueAbstract',
      width: 150,
      ellipsis: true,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.issueAbstract || '-').join('; ');
      },
    },
    {
      title: '设备SN',
      dataIndex: 'sn',
      key: 'sn',
      width: 150,
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 120,
    },
    {
      title: '日志路径',
      dataIndex: 'log',
      key: 'log',
      width: 200,
      ellipsis: true,
      render: (_, record) => record.log || '-',
    },
    {
      title: '处理人',
      dataIndex: ['innerIssueTrackings'],
      key: 'handlerName',
      width: 100,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.handlerName || '-').join(', ');
      },
    },
    {
      title: '期望时间',
      dataIndex: ['innerIssueTrackings'],
      key: 'expectedTime',
      width: 100,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => (t.expectedTime ? dayjs(t.expectedTime).format('YYYY-MM-DD') : '-')).join(', ');
      },
    },
    {
      title: '处理状态',
      dataIndex: ['innerIssueTrackings'],
      key: 'status',
      width: 100,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => {
          const statusMap: Record<string, { color: string; label: string }> = {
            PENDING: { color: 'default', label: '待处理' },
            PROCESSED: { color: 'success', label: '已处理' },
          };
          const status = statusMap[t.status || ''] || { color: 'default', label: t.status || '-' };
          return <Tag color={status.color}>{status.label}</Tag>;
        });
      },
    },
    {
      title: '跟踪号',
      dataIndex: ['innerIssueTrackings'],
      key: 'relatedUrl',
      width: 100,
      ellipsis: true,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        const urls = trackings.map((t) => t.relatedUrl).filter(Boolean);
        return urls.length > 0 ? urls.join('; ') : '-';
      },
    },
    {
      title: '备注',
      dataIndex: ['innerIssueTrackings'],
      key: 'remark',
      width: 120,
      ellipsis: true,
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.remark || '-').join('; ');
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => {
            setSelectedRecord(record);
            const tracking = record.innerIssueTrackings?.[0];
            form.resetFields();
            if (tracking) {
              form.setFieldsValue({
                issueAbstract: tracking.issueAbstract || '',
                handlerName: tracking.handlerName || '',
                expectedTime: tracking.expectedTime ? dayjs(tracking.expectedTime) : undefined,
                relatedUrl: tracking.relatedUrl || '',
                status: tracking.status || 'PENDING',
                remark: tracking.remark || '',
              });
            }
            setAddModalVisible(true);
          }}
        >
          编辑
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 12 }}>
      <Tabs
        defaultActiveKey="all"
        style={{ marginBottom: 16 }}
        tabBarExtraContent={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
            添加数据
          </Button>
        }
      >
        <TabPane tab="全部问题" key="all">
          <ProTable<InnerIssueItem>
            actionRef={actionRef}
            rowKey="id"
            search={false}
            scroll={{ x: 1200 }}
            rowSelection={{
              onChange: (selectedRowKeys, selectedRows) => {
                console.log('选中行:', selectedRowKeys, selectedRows);
              },
            }}
            request={async (params) => {
              const response = await innerIssueService.query({
                page: params.current,
                pageSize: params.pageSize,
              });
              return {
                data: response.data,
                success: true,
                total: response.total,
              };
            }}
            columns={columns}
            options={false}
            pagination={{
              defaultPageSize: 20,
              showSizeChanger: true,
              showQuickJumper: true,
            }}
          />
        </TabPane>
        <TabPane tab="待我处理" key="related">
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <p>页面内容待实现</p>
          </div>
        </TabPane>
        <TabPane tab="汇总统计" key="statistics">
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <p>页面内容待实现</p>
          </div>
        </TabPane>
        <TabPane tab="页面配置" key="config">
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <p>页面内容待实现</p>
          </div>
        </TabPane>
      </Tabs>

      <Modal
        title="编辑记录"
        open={addModalVisible}
        centered
        onCancel={() => {
          setAddModalVisible(false);
          setSelectedRecord(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        width={600}
      >
        <Form form={form} layout="horizontal" labelCol={{ span: 5 }} wrapperCol={{ span: 18 }} onFinish={handleAddTracking}>
          <Form.Item name="issueAbstract" label="问题概要">
            <Input.TextArea rows={3} placeholder="请简要描述问题概要" />
          </Form.Item>
          <Form.Item name="handlerName" label="处理人">
            <Select 
              placeholder="请选择处理人" 
              showSearch={{
                optionFilterProp: 'children',
                filterOption: (input: string, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
              }}
              style={{ width: '100%' }}
            >
              {users.map((user) => (
                <Option key={user.id} value={user.username}>
                  {user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="expectedTime" label="期望处理时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="relatedUrl" label="相关链接">
            <Input placeholder="请输入相关URL" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="PENDING">
            <Select style={{ width: '100%' }}>
              <Select.Option value="PENDING">待处理</Select.Option>
              <Select.Option value="PROCESSED">已处理</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={4} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加数据"
        open={createModalVisible}
        centered
        onCancel={() => {
          setCreateModalVisible(false);
          createForm.resetFields();
        }}
        onOk={() => createForm.submit()}
        width={600}
      >
        <Form form={createForm} layout="horizontal" labelCol={{ span: 5 }} wrapperCol={{ span: 18 }} onFinish={handleCreateIssue}>
          <Form.Item name="issueAbstract" label="问题概要" rules={[{ required: true, message: '请输入问题概要' }]}>
            <Input.TextArea rows={3} placeholder="请简要描述问题概要" />
          </Form.Item>
          <Form.Item name="version" label="版本">
            <Input placeholder="请输入版本信息" />
          </Form.Item>
          <Form.Item name="sn" label="设备SN">
            <Input placeholder="请输入设备SN" />
          </Form.Item>
          <Form.Item name="issueType" label="问题类型">
            <Select style={{ width: '100%' }} allowClear>
              <Select.Option value="TESTCASE">用例问题</Select.Option>
              <Select.Option value="VERSION">版本问题</Select.Option>
              <Select.Option value="ENVIRONMENT">环境问题</Select.Option>
              <Select.Option value="PANIC">内核panic</Select.Option>
              <Select.Option value="FSCK">文件系统fsck失败</Select.Option>
              <Select.Option value="CONSISTENCY">数据一致性问题</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="log" label="日志路径">
            <Input placeholder="请输入日志路径URL" />
          </Form.Item>
          <Form.Item name="handlerName" label="处理人">
            <Select 
              placeholder="请选择处理人" 
              showSearch={{
                optionFilterProp: 'children',
                filterOption: (input: string, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
              }}
              style={{ width: '100%' }}
            >
              {users.map((user) => (
                <Option key={user.id} value={user.username}>
                  {user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="expectedTime" label="期望处理时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="relatedUrl" label="相关链接">
            <Input placeholder="请输入DTS/MR/AR/ISSUE链接" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="PENDING">
            <Select style={{ width: '100%' }}>
              <Select.Option value="PENDING">待处理</Select.Option>
              <Select.Option value="PROCESSED">已处理</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={4} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InnerIssuePage;
