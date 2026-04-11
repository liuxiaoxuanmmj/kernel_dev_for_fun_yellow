import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, Switch, InputNumber, message, Popconfirm, Badge, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, TeamOutlined, BarChartOutlined } from '@ant-design/icons';
import { feedbackService } from '../../services/feedback.service';
import ModuleOwnerManageModal from './ModuleOwnerManageModal';
import { FeedbackStatisticsModal } from './FeedbackStatisticsModal';

interface ModuleConfig {
  id: number;
  name: string;
  description: string | null;
  sortOrder: number;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  Owners: Array<{
    id: number;
    userEmail: string;
    isPrimary: boolean;
    User: {
      email: string;
      username: string;
      displayName: string | null;
    };
  }>;
}

const FeedbackModuleConfigPage: React.FC = () => {
  const [configs, setConfigs] = useState<ModuleConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [ownerModalVisible, setOwnerModalVisible] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<ModuleConfig | null>(null);
  const [form] = Form.useForm();
  const [statisticsVisible, setStatisticsVisible] = useState(false);
  
  const { TabPane } = Tabs;

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      setLoading(true);
      const data = await feedbackService.getModuleConfigs();
      setConfigs(data);
    } catch (error: any) {
      console.error('获取模块配置失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '获取模块配置失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setCurrentConfig(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: ModuleConfig) => {
    setCurrentConfig(record);
    form.setFieldsValue({
      name: record.name,
      description: record.description,
      sortOrder: record.sortOrder,
      isEnabled: record.isEnabled,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await feedbackService.deleteModuleConfig(id);
      message.success('删除成功');
      fetchConfigs();
    } catch (error: any) {
      console.error('删除失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '删除失败';
      message.error(errorMsg);
    }
  };

  const handleManageOwners = (record: ModuleConfig) => {
    setCurrentConfig(record);
    setOwnerModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (currentConfig) {
        await feedbackService.updateModuleConfig(currentConfig.id, values);
        message.success('更新成功');
      } else {
        await feedbackService.createModuleConfig(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchConfigs();
    } catch (error: any) {
      console.error('提交失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '提交失败';
      message.error(errorMsg);
    }
  };

  const columns = [
    {
      title: '模块名称',
      dataIndex: 'name',
      key: 'name',
      width: '20%',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: '30%',
      render: (text: string) => text || '-',
    },
    {
      title: '排序',
      dataIndex: 'sortOrder',
      key: 'sortOrder',
      width: '10%',
    },
    {
      title: '状态',
      dataIndex: 'isEnabled',
      key: 'isEnabled',
      width: '10%',
      render: (enabled: boolean) => (
        <Badge status={enabled ? 'success' : 'default'} text={enabled ? '启用' : '禁用'} />
      ),
    },
    {
      title: '责任人',
      dataIndex: 'Owners',
      key: 'Owners',
      width: '20%',
      render: (owners: ModuleConfig['Owners']) => {
        if (!owners || owners.length === 0) return '-';
        return owners.map(owner => (
          <div key={owner.userEmail}>
            {owner.isPrimary && <Badge status="processing" text="主" />}
            {owner.User.displayName || owner.User.username}
          </div>
        ));
      },
    },
    {
      title: '操作',
      key: 'action',
      width: '10%',
      render: (_: any, record: ModuleConfig) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<TeamOutlined />}
            onClick={() => handleManageOwners(record)}
          >
            责任人
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除此模块配置吗?"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card title="意见模块配置管理">
      <Tabs defaultActiveKey="config">
        <TabPane tab="模块配置" key="config">
          <div style={{ marginBottom: 16 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
              新建模块
            </Button>
          </div>
          <Table
            columns={columns}
            dataSource={configs}
            rowKey="id"
            loading={loading}
            pagination={false}
          />
        </TabPane>
        <TabPane tab="统计报表" key="statistics">
          <Button 
            type="primary" 
            icon={<BarChartOutlined />} 
            onClick={() => setStatisticsVisible(true)}
            style={{ marginBottom: 16 }}
          >
            查看统计报表
          </Button>
        </TabPane>
      </Tabs>

      <Modal
        title={currentConfig ? '编辑模块配置' : '新建模块配置'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="模块名称"
            name="name"
            rules={[{ required: true, message: '请输入模块名称' }]}
          >
            <Input placeholder="请输入模块名称" />
          </Form.Item>
          <Form.Item
            label="描述"
            name="description"
          >
            <Input.TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item
            label="排序"
            name="sortOrder"
            initialValue={0}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label="是否启用"
            name="isEnabled"
            valuePropName="checked"
            initialValue={true}
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {currentConfig && (
        <ModuleOwnerManageModal
          visible={ownerModalVisible}
          moduleConfig={currentConfig}
          onCancel={() => setOwnerModalVisible(false)}
          onSuccess={fetchConfigs}
        />
      )}

      <FeedbackStatisticsModal
        visible={statisticsVisible}
        onCancel={() => setStatisticsVisible(false)}
      />
    </Card>
  );
};

export default FeedbackModuleConfigPage;
