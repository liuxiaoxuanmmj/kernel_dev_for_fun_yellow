import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { User } from '../../types';
import {
  Card,
  Table,
  Select,
  Button,
  Space,
  Typography,
  Empty,
  Spin,
  App,
  Tag,
  Modal,
  Form,
  Input,
  Popconfirm,} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  FilterOutlined,
} from '@ant-design/icons';
import {
  featurePermissionService,
  Feature,
  UserFeaturePermission,
} from '../../services/feature-permission.service';
import { feedbackService } from '../../services/feedback.service';
import { usersService } from '../../services/users.service';
import { TextFilterDropdown } from '../TextFilterDropdown';
import { MultiSelectFilterDropdown } from '../MultiSelectFilterDropdown';
import { UserFilterDropdown, getUserFilterIcon } from '../UserFilterDropdown';
import { useControlledFilterColumn } from '../../hooks/useControlledFilterColumn';

const { Text, Title } = Typography;

/**
 * 反馈模块配置项
 */
interface ModuleConfig {
  id: number;
  name: string;
  description: string | null;
}

// ==================== 公共类型 ====================

interface FeatureFormValues {
  featureKey: string;
  label: string;
  moduleId?: number | null;
}

interface GrantFormValues {
  userEmail: string;
  featureKeys: string[];
}

// ==================== 主组件 ====================

const FeaturePermissionTab: React.FC = () => {
  const { message } = App.useApp();

  // ==================== 公共数据 ====================
  const [modules, setModules] = useState<ModuleConfig[]>([]);
  const [allFeatures, setAllFeatures] = useState<Feature[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // ==================== 功能点管理状态 ====================
  const [featureLoading, setFeatureLoading] = useState(false);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [featureTotal, setFeatureTotal] = useState(0);
  const [featurePage, setFeaturePage] = useState(1);
  const [featurePageSize, setFeaturePageSize] = useState(10);
  const [filterFeatureKey, setFilterFeatureKey] = useState<string | undefined>();
  const [filterFeatureLabel, setFilterFeatureLabel] = useState<string | undefined>();
  const [filterFeatureModule, setFilterFeatureModule] = useState<string | undefined>();
  const [filterFeatureStatus, setFilterFeatureStatus] = useState<string | undefined>();

  // 功能点编辑模态框
  const [featureModalVisible, setFeatureModalVisible] = useState(false);
  const [featureModalEditing, setFeatureModalEditing] = useState<Feature | null>(null);
  const [featureModalLoading, setFeatureModalLoading] = useState(false);
  const [featureForm] = Form.useForm<FeatureFormValues>();

  // ==================== 用户授权状态 ====================
  const [permissionLoading, setPermissionLoading] = useState(false);
  const [permissions, setPermissions] = useState<UserFeaturePermission[]>([]);
  const [permissionTotal, setPermissionTotal] = useState(0);
  const [permissionPage, setPermissionPage] = useState(1);
  const [permissionPageSize, setPermissionPageSize] = useState(10);
  const [filterPermUser, setFilterPermUser] = useState<string | undefined>();
  const [filterPermFeature, setFilterPermFeature] = useState<string | undefined>();
  const [filterPermStatus, setFilterPermStatus] = useState<string | undefined>();

  // 授权模态框
  const [grantModalVisible, setGrantModalVisible] = useState(false);
  const [grantModalLoading, setGrantModalLoading] = useState(false);
  const [grantForm] = Form.useForm<GrantFormValues>();

  // ==================== 初始化加载 ====================
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [moduleList, featureList, userList] = await Promise.all([
        feedbackService.getModuleConfigs(),
        featurePermissionService.getFeatures({ pageSize: 1000 }),
        usersService.getAll({ pageSize: 1000 }),
      ]);
      setModules(moduleList);
      setAllFeatures(featureList.data || []);
      setUsers(userList.data || []);
    } catch (error: any) {
      message.error(error.message || '加载基础数据失败');
    }
  };

  // ==================== 功能点管理数据加载 ====================
  const fetchFeatures = useCallback(async () => {
    setFeatureLoading(true);
    try {
      const result = await featurePermissionService.getFeatures({
        page: featurePage,
        pageSize: featurePageSize,
        featureKey: filterFeatureKey,
        label: filterFeatureLabel,
        moduleId: filterFeatureModule ? parseInt(filterFeatureModule, 10) : undefined,
        isActive: filterFeatureStatus !== undefined ? filterFeatureStatus === 'true' : undefined,
      });
      setFeatures(result.data || []);
      setFeatureTotal(result.total || 0);
    } catch (error: any) {
      message.error(error.message || '加载功能点列表失败');
    } finally {
      setFeatureLoading(false);
    }
  }, [featurePage, featurePageSize, filterFeatureKey, filterFeatureLabel, filterFeatureModule, filterFeatureStatus]);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  // ==================== 用户授权数据加载 ====================
  const fetchPermissions = useCallback(async () => {
    setPermissionLoading(true);
    try {
      const result = await featurePermissionService.getUserFeaturePermissions({
        page: permissionPage,
        pageSize: permissionPageSize,
        userEmail: filterPermUser,
        featureKey: filterPermFeature,
        isActive: filterPermStatus !== undefined ? filterPermStatus === 'true' : undefined,
      });
      setPermissions(result.data || []);
      setPermissionTotal(result.total || 0);
    } catch (error: any) {
      message.error(error.message || '加载授权列表失败');
    } finally {
      setPermissionLoading(false);
    }
  }, [permissionPage, permissionPageSize, filterPermUser, filterPermFeature, filterPermStatus]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // ==================== 功能点管理操作 ====================

  const handleFeaturePageChange = (page: number, size: number) => {
    if (size !== featurePageSize) {
      setFeaturePage(1);
      setFeaturePageSize(size);
    } else {
      setFeaturePage(page);
    }
  };

  const handleOpenFeatureModal = (record: Feature) => {
    setFeatureModalEditing(record);
    featureForm.setFieldsValue({
      featureKey: record.featureKey,
      label: record.label,
      moduleId: record.moduleId ?? null,
    });
    setFeatureModalVisible(true);
  };

  const handleFeatureModalSubmit = async (values: FeatureFormValues) => {
    setFeatureModalLoading(true);
    try {
      await featurePermissionService.setFeatureModule(
        values.featureKey,
        values.moduleId ?? null
      );
      message.success('功能点更新成功');
      setFeatureModalVisible(false);
      fetchFeatures();
      // 刷新全部功能点列表（用于授权筛选）
      const all = await featurePermissionService.getFeatures({ pageSize: 1000 });
      setAllFeatures(all.data || []);
    } catch (error: any) {
      message.error(error?.response?.data?.message || error.message || '操作失败');
    } finally {
      setFeatureModalLoading(false);
    }
  };

  // ==================== 用户授权操作 ====================

  const handlePermissionPageChange = (page: number, size: number) => {
    if (size !== permissionPageSize) {
      setPermissionPage(1);
      setPermissionPageSize(size);
    } else {
      setPermissionPage(page);
    }
  };

  const handleOpenGrantModal = () => {
    grantForm.resetFields();
    setGrantModalVisible(true);
  };

  const handleGrantModalSubmit = async (values: GrantFormValues) => {
    if (!values.featureKeys || values.featureKeys.length === 0) {
      message.error('请至少选择一个功能点');
      return;
    }
    setGrantModalLoading(true);
    try {
      for (const featureKey of values.featureKeys) {
        await featurePermissionService.grantFeature(values.userEmail, featureKey);
      }
      message.success('授权成功');
      setGrantModalVisible(false);
      fetchPermissions();
    } catch (error: any) {
      message.error(error?.response?.data?.message || error.message || '授权失败');
    } finally {
      setGrantModalLoading(false);
    }
  };

  const handleRevokePermission = async (record: UserFeaturePermission) => {
    try {
      await featurePermissionService.revokeFeature(record.userEmail, record.featureKey);
      message.success('授权已撤销');
      fetchPermissions();
    } catch (error: any) {
      message.error(error?.response?.data?.message || error.message || '操作失败');
    }
  };

  // ==================== 过滤组件配置 ====================

  const featureKeyColumnFilter = useControlledFilterColumn({
    filteredValue: filterFeatureKey ? [filterFeatureKey] : null,
    filterIcon: <FilterOutlined style={{ color: filterFeatureKey ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown
        {...props}
        placeholder="搜索功能标识"
        width={200}
        onChange={(value) => {
          setFilterFeatureKey(value || undefined);
          setFeaturePage(1);
        }}
      />
    ),
  });

  const featureLabelColumnFilter = useControlledFilterColumn({
    filteredValue: filterFeatureLabel ? [filterFeatureLabel] : null,
    filterIcon: <FilterOutlined style={{ color: filterFeatureLabel ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown
        {...props}
        placeholder="搜索显示名称"
        width={200}
        onChange={(value) => {
          setFilterFeatureLabel(value || undefined);
          setFeaturePage(1);
        }}
      />
    ),
  });

  const featureModuleColumnFilter = useControlledFilterColumn({
    filteredValue: filterFeatureModule ? [filterFeatureModule] : null,
    filterIcon: <FilterOutlined style={{ color: filterFeatureModule ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择模块"
        width={200}
        options={modules.map((m) => ({ label: m.name, value: String(m.id) }))}
        onChange={(values) => {
          setFilterFeatureModule(values[0]);
          setFeaturePage(1);
        }}
      />
    ),
  });

  const featureStatusColumnFilter = useControlledFilterColumn({
    filteredValue: filterFeatureStatus ? [filterFeatureStatus] : null,
    filterIcon: <FilterOutlined style={{ color: filterFeatureStatus ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择状态"
        width={160}
        options={[
          { label: '生效中', value: 'true' },
          { label: '已失效', value: 'false' },
        ]}
        onChange={(values) => {
          setFilterFeatureStatus(values[0]);
          setFeaturePage(1);
        }}
      />
    ),
  });

  const permUserColumnFilter = useControlledFilterColumn({
    filteredValue: filterPermUser ? [filterPermUser] : null,
    filterIcon: getUserFilterIcon(!!filterPermUser),
    renderContent: (props) => (
      <UserFilterDropdown
        {...props}
        value={filterPermUser ? [filterPermUser] : []}
        onChange={(values) => {
          setFilterPermUser(values[0]);
          setPermissionPage(1);
        }}
      />
    ),
  });

  const permFeatureColumnFilter = useControlledFilterColumn({
    filteredValue: filterPermFeature ? [filterPermFeature] : null,
    filterIcon: <FilterOutlined style={{ color: filterPermFeature ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择功能点"
        width={240}
        options={allFeatures.map((f) => ({ label: f.label, value: f.featureKey }))}
        onChange={(values) => {
          setFilterPermFeature(values[0]);
          setPermissionPage(1);
        }}
      />
    ),
  });

  const permStatusColumnFilter = useControlledFilterColumn({
    filteredValue: filterPermStatus ? [filterPermStatus] : null,
    filterIcon: <FilterOutlined style={{ color: filterPermStatus ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown
        {...props}
        placeholder="选择状态"
        width={160}
        options={[
          { label: '生效中', value: 'true' },
          { label: '已失效', value: 'false' },
        ]}
        onChange={(values) => {
          setFilterPermStatus(values[0]);
          setPermissionPage(1);
        }}
      />
    ),
  });

  // ==================== 表格列定义 ====================

  const featureColumns: ColumnsType<Feature> = [
    {
      title: '功能标识',
      dataIndex: 'featureKey',
      key: 'featureKey',
      width: 220,
      ...featureKeyColumnFilter,
      render: (value: string) => <Text code>{value}</Text>,
    },
    {
      title: '显示名称',
      dataIndex: 'label',
      key: 'label',
      width: 180,
      ...featureLabelColumnFilter,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (value: string | null) => value || '-',
    },
    {
      title: '所属模块',
      dataIndex: 'module',
      key: 'module',
      width: 160,
      ...featureModuleColumnFilter,
      render: (module: any) => module?.name ? <Tag color="blue">{module.name}</Tag> : '-',
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      ...featureStatusColumnFilter,
      render: (value: boolean) =>
        value ? <Tag color="success">生效中</Tag> : <Tag color="default">已失效</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      fixed: 'right' as const,
      render: (_: any, record: Feature) => (
        <Button
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => handleOpenFeatureModal(record)}
        >
          编辑
        </Button>
      ),
    },
  ];

  const permissionColumns: ColumnsType<UserFeaturePermission> = [
    {
      title: '用户',
      dataIndex: 'user',
      key: 'user',
      width: 180,
      ...permUserColumnFilter,
      render: (user: any) =>
        user ? `${user.username || ''} (${user.email})`.trim() : '-',
    },
    {
      title: '功能点',
      dataIndex: 'feature',
      key: 'feature',
      width: 200,
      ...permFeatureColumnFilter,
      render: (feature: any, record: UserFeaturePermission) => (
        <Space vertical size={0}>
          <Text strong>{feature?.label || record.featureKey}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.featureKey}</Text>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      ...permStatusColumnFilter,
      render: (value: boolean) =>
        value ? <Tag color="success">生效中</Tag> : <Tag color="default">已失效</Tag>,
    },
    {
      title: '授权人',
      dataIndex: 'grantedBy',
      key: 'grantedBy',
      width: 150,
      render: (value: string | null) => value || '-',
    },
    {
      title: '授权时间',
      dataIndex: 'grantedAt',
      key: 'grantedAt',
      width: 170,
      render: (value: string) => {
        if (!value) return '-';
        const d = new Date(value);
        return d.toLocaleString('zh-CN');
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right' as const,
      render: (_: any, record: UserFeaturePermission) => (
        <Space size="small">
          {record.isActive && (
            <Popconfirm
              title="确认撤销"
              description="确定撤销该用户的此功能授权吗？"
              onConfirm={() => handleRevokePermission(record)}
              okText="确认"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                撤销
              </Button>
            </Popconfirm>
          )}
          {!record.isActive && (
            <Button
              type="link"
              size="small"
              onClick={() => {
                featurePermissionService
                  .grantFeature(record.userEmail, record.featureKey)
                  .then(() => {
                    message.success('授权已恢复');
                    fetchPermissions();
                  })
                  .catch((err: any) => {
                    message.error(err?.response?.data?.message || err.message || '操作失败');
                  });
              }}
            >
              恢复
            </Button>
          )}
        </Space>
      ),
    },
  ];

  // ==================== 渲染 ====================

  const hasFeatureFilters = filterFeatureKey || filterFeatureLabel || filterFeatureModule || filterFeatureStatus;
  const hasPermFilters = filterPermUser || filterPermFeature || filterPermStatus;

  return (
    <Space vertical style={{ width: '100%' }} size="large">
      {/* ==================== 功能点管理 ==================== */}
      <Card
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Title level={5} style={{ margin: 0 }}>功能点管理</Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              功能点由代码自动注册，仅支持分配模块
            </Text>
          </div>
        }
        size="small"
      >
        <Table
          columns={featureColumns}
          dataSource={features}
          rowKey="featureKey"
          size="small"
          loading={featureLoading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: !featureLoading && features.length === 0 && !hasFeatureFilters ? (
              <Empty description="暂无功能点数据" />
            ) : hasFeatureFilters ? (
              '没有找到符合条件的数据，请尝试调整筛选条件'
            ) : (
              '暂无数据'
            ),
          }}
          pagination={{
            current: featurePage,
            pageSize: featurePageSize,
            total: featureTotal,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 条`,
            onChange: handleFeaturePageChange,
          }}
        />
      </Card>

      {/* ==================== 用户授权管理 ==================== */}
      <Card
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Title level={5} style={{ margin: 0 }}>用户授权管理</Title>
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={handleOpenGrantModal}
            >
              新增授权
            </Button>
          </div>
        }
        size="small"
      >
        <Table
          columns={permissionColumns}
          dataSource={permissions}
          rowKey={(record) => `${record.userEmail}_${record.featureKey}`}
          size="small"
          loading={permissionLoading}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: !permissionLoading && permissions.length === 0 && !hasPermFilters ? (
              <Empty description="暂无用户授权数据" />
            ) : hasPermFilters ? (
              '没有找到符合条件的数据，请尝试调整筛选条件'
            ) : (
              '暂无数据'
            ),
          }}
          pagination={{
            current: permissionPage,
            pageSize: permissionPageSize,
            total: permissionTotal,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `共 ${total} 条`,
            onChange: handlePermissionPageChange,
          }}
        />
      </Card>

      {/* ==================== 功能点模态框 ==================== */}
      <Modal
        title="编辑功能点"
        open={featureModalVisible}
        onCancel={() => setFeatureModalVisible(false)}
        onOk={() => featureForm.submit()}
        okText="保存"
        cancelText="取消"
        confirmLoading={featureModalLoading}
        width={520}
      >
        <Form
          form={featureForm}
          layout="vertical"
          onFinish={handleFeatureModalSubmit}
        >
          <Form.Item name="featureKey" label="功能标识">
            <Input disabled />
          </Form.Item>
          <Form.Item name="label" label="显示名称">
            <Input disabled />
          </Form.Item>
          <Form.Item name="moduleId" label="所属模块">
            <Select
              placeholder="选择所属模块"
              allowClear
              options={modules.map((m) => ({ label: m.name, value: m.id }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* ==================== 授权模态框 ==================== */}
      <Modal
        title="新增用户授权"
        open={grantModalVisible}
        onCancel={() => setGrantModalVisible(false)}
        onOk={() => grantForm.submit()}
        okText="授权"
        cancelText="取消"
        confirmLoading={grantModalLoading}
        width={520}
      >
        <Form
          form={grantForm}
          layout="vertical"
          onFinish={handleGrantModalSubmit}
        >
          <Form.Item
            name="userEmail"
            label="选择用户"
            rules={[{ required: true, message: '请选择用户' }]}
          >
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="搜索用户"
              options={users
                .filter((u): u is User & { email: string } => Boolean(u.email))
                .map((u) => ({
                  label: `${u.username} (${u.email})`,
                  value: u.email,
                }))}
            />
          </Form.Item>
          <Form.Item
            name="featureKeys"
            label="选择功能点"
            rules={[{ required: true, message: '请至少选择一个功能点' }]}
          >
            <Select
              mode="multiple"
              placeholder="选择要授权的功能点"
              options={allFeatures
                .filter((f) => f.isActive)
                .map((f) => ({
                  label: `${f.label} (${f.featureKey})`,
                  value: f.featureKey,
                }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default FeaturePermissionTab;
