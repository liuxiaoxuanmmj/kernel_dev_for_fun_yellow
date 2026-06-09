import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, Table, Button, Space, Modal, Form, Input, Switch, App, Popconfirm, Badge, Tabs, Spin, Select, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, TeamOutlined, BarChartOutlined } from '@ant-design/icons';
import { Column } from '@ant-design/plots';
import { feedbackService } from '../../services/feedback.service';
import { usersService } from '../../services/users.service';
import ModuleOwnerManageModal from './ModuleOwnerManageModal';
import FeaturePermissionTab from './FeaturePermissionTab';

interface ModuleConfig {
  id: number;
  name: string;
  description: string | null;
  feedbackCount: number;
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
  const { message } = App.useApp();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMINISTRATOR';
  const [configs, setConfigs] = useState<ModuleConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [ownerModalVisible, setOwnerModalVisible] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<ModuleConfig | null>(null);
  const [form] = Form.useForm();
  
  // 用户列表
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  
  // 统计报表相关状态
  const [statisticsLoading, setStatisticsLoading] = useState(false);
  const [statisticsData, setStatisticsData] = useState<any[]>([]);
  const [moduleConfigs, setModuleConfigs] = useState<ModuleConfig[]>([]);

  useEffect(() => {
    fetchConfigs();
    fetchStatistics();
    
    // 监听页面可见性变化,当用户切换回该页面时自动刷新
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchConfigs();
        fetchStatistics();
      }
    };
    
    // 监听意见创建/删除事件,实时更新模块的意见数量
    const handleFeedbackChange = () => {
      fetchConfigs();
      fetchStatistics();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('feedbackChanged', handleFeedbackChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('feedbackChanged', handleFeedbackChange);
    };
  }, []);

  // 获取用户列表
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const response = await usersService.getAll({ pageSize: 1000 });
      setUsers(response.data || []);
    } catch (error: any) {
      console.error('获取用户列表失败:', error);
    } finally {
      setUsersLoading(false);
    }
  };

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

  const fetchStatistics = async () => {
    try {
      setStatisticsLoading(true);
      // 获取所有意见
      const result = await feedbackService.getFeedbackList({ page: 1, limit: 1000 });
      const feedbacks = result.items;

      // 获取模块配置信息（包含责任人）
      const moduleConfigData = await feedbackService.getModuleConfigs();
      setModuleConfigs(moduleConfigData);

      // 创建模块名到责任人的映射
      const moduleOwnerMap: { [key: string]: string } = {};
      moduleConfigData.forEach((config: ModuleConfig) => {
        const primaryOwner = config.Owners?.find(o => o.isPrimary);
        if (primaryOwner) {
          moduleOwnerMap[config.name] = primaryOwner.User.displayName || primaryOwner.User.username;
        }
      });

      // 统计每个模块各状态的数量
      const stats: { [key: string]: { [key: string]: number } } = {};
      
      feedbacks.forEach((feedback: any) => {
        const module = feedback.module || '未分类';
        const status = feedback.status;
        
        if (!stats[module]) {
          stats[module] = {};
        }
        if (!stats[module][status]) {
          stats[module][status] = 0;
        }
        stats[module][status]++;
      });

      // 转换为图表数据
      const chartData: any[] = [];
      Object.keys(stats).forEach(module => {
        const owner = moduleOwnerMap[module] || '未指定';
        const displayName = owner !== '未指定' ? `${module} (${owner})` : module;
        Object.keys(stats[module]).forEach(status => {
          chartData.push({
            module: displayName,
            status: getStatusText(status),
            count: stats[module][status],
          });
        });
      });

      setStatisticsData(chartData);
    } catch (error: any) {
      console.error('获取统计数据失败:', error);
      message.error(error.message || '获取统计数据失败');
    } finally {
      setStatisticsLoading(false);
    }
  };

  const getStatusText = (status: string): string => {
    const statusMap: { [key: string]: string } = {
      PENDING: '待认领',
      IN_PROGRESS: '处理中',
      RESOLVED: '已解决',
      REJECTED: '已拒绝',
      CLOSED: '已关闭',
      MERGED: '已归并',
    };
    return statusMap[status] || status;
  };

  const handleCreate = () => {
    setCurrentConfig(null);
    form.resetFields();
    fetchUsers(); // 获取用户列表
    setModalVisible(true);
  };

  const handleEdit = (record: ModuleConfig) => {
    setCurrentConfig(record);
    fetchUsers(); // 获取用户列表
    form.setFieldsValue({
      name: record.name,
      description: record.description,
      isEnabled: record.isEnabled,
      // 设置责任人
      primaryOwner: record.Owners?.find(o => o.isPrimary)?.userEmail,
      otherOwners: record.Owners?.filter(o => !o.isPrimary).map(o => o.userEmail) || [],
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await feedbackService.deleteModuleConfig(id);
      message.success('删除成功');
      await fetchConfigs(); // 刷新模块列表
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
      const { primaryOwner, otherOwners, ...moduleData } = values;
      
      if (currentConfig) {
        // 更新模块
        await feedbackService.updateModuleConfig(currentConfig.id, moduleData);
        
        // 更新责任人
        // 1. 删除所有现有责任人
        const existingOwners = currentConfig.Owners || [];
        for (const owner of existingOwners) {
          await feedbackService.removeModuleOwner(currentConfig.id, owner.userEmail);
        }
        
        // 2. 添加主责任人
        if (primaryOwner) {
          await feedbackService.addModuleOwner(currentConfig.id, primaryOwner, true);
        }
        
        // 3. 添加其他责任人
        if (otherOwners && otherOwners.length > 0) {
          for (const ownerEmail of otherOwners) {
            await feedbackService.addModuleOwner(currentConfig.id, ownerEmail, false);
          }
        }
        
        message.success('更新成功');
      } else {
        // 创建模块
        const result = await feedbackService.createModuleConfig(moduleData);
        
        // 添加责任人
        if (primaryOwner) {
          await feedbackService.addModuleOwner(result.id, primaryOwner, true);
        }
        
        if (otherOwners && otherOwners.length > 0) {
          for (const ownerEmail of otherOwners) {
            await feedbackService.addModuleOwner(result.id, ownerEmail, false);
          }
        }
        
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
      width: '25%',
      render: (text: string) => text || '-',
    },
    {
      title: '意见数量',
      dataIndex: 'feedbackCount',
      key: 'feedbackCount',
      width: '10%',
      render: (count: number) => (
        <Badge count={count} showZero color={count > 0 ? 'blue' : 'default'} />
      ),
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
      width: '15%',
      render: (owners: ModuleConfig['Owners']) => {
        if (!owners || owners.length === 0) return '-';
        return owners.map(owner => (
          <div key={owner.userEmail}>
            {owner.isPrimary ? (
              <Tag color="geekblue" style={{ margin: 0 }}>
                {owner.User.displayName || owner.User.username}
              </Tag>
            ) : (
              <Tag color="default" style={{ margin: 0 }}>
                {owner.User.displayName || owner.User.username}
              </Tag>
            )}
          </div>
        ));
      },
    },
    {
      title: '操作',
      key: 'action',
      width: '15%',
      render: (_: any, record: ModuleConfig) => (
        <Space size="small">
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
    <Card title="意见箱后台">
      <Tabs
        defaultActiveKey="config"
        items={[
          {
            key: 'config',
            label: '模块配置',
            children: (
              <>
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
              </>
            ),
          },
          {
            key: 'statistics',
            label: '统计报表',
            children: statisticsLoading ? (
              <div style={{ textAlign: 'center', padding: '50px' }}>
                <Spin size="large" />
              </div>
            ) : statisticsData.length > 0 ? (
              <Column 
                data={statisticsData}
                stack={true}
                xField="module"
                yField="count"
                colorField="status"
                color={['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#d9d9d9', '#722ed1']}
                legend={{
                  position: 'top' as const,
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '50px', color: '#999' }}>
                暂无统计数据
              </div>
            ),
          },
          // 功能权限管理 Tab：仅管理员可见
          ...(isAdmin
            ? [
                {
                  key: 'feature-permissions',
                  label: '功能权限管理',
                  children: <FeaturePermissionTab />,
                },
              ]
            : []),
        ]}
      />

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
            label="主责任人"
            name="primaryOwner"
            rules={[{ required: true, message: '请选择主责任人' }]}
          >
            <Select
              placeholder="请选择主责任人"
              loading={usersLoading}
              showSearch={{ optionFilterProp: "label" }}
            >
              {users.map(user => (
                <Select.Option 
                  key={user.email} 
                  value={user.email}
                  label={`${user.displayName || user.username} (${user.email})`}
                >
                  {user.displayName || user.username} ({user.email})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            label="其他责任人"
            name="otherOwners"
          >
            <Select
              mode="multiple"
              placeholder="请选择其他责任人(可多选)"
              loading={usersLoading}
              showSearch={{ optionFilterProp: "label" }}
            >
              {users.map(user => (
                <Select.Option 
                  key={user.email} 
                  value={user.email}
                  label={`${user.displayName || user.username} (${user.email})`}
                >
                  {user.displayName || user.username} ({user.email})
                </Select.Option>
              ))}
            </Select>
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
    </Card>
  );
};

export default FeedbackModuleConfigPage;
