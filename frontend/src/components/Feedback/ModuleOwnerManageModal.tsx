import React, { useState, useEffect } from 'react';
import { Modal, Table, Button, Space, Form, Select, message, Popconfirm, Badge, Checkbox } from 'antd';
import { PlusOutlined, DeleteOutlined, StarOutlined } from '@ant-design/icons';
import { feedbackService } from '../../services/feedback.service';
import { usersService } from '../../services/users.service';

const { Option } = Select;

interface Owner {
  id: number;
  userEmail: string;
  isPrimary: boolean;
  User: {
    email: string;
    username: string;
    displayName: string | null;
  };
}

interface ModuleConfig {
  id: number;
  name: string;
  Owners: Owner[];
}

interface Props {
  visible: boolean;
  moduleConfig: ModuleConfig;
  onCancel: () => void;
  onSuccess: () => void;
}

const ModuleOwnerManageModal: React.FC<Props> = ({ visible, moduleConfig, onCancel, onSuccess }) => {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      setOwners(moduleConfig.Owners || []);
    }
  }, [visible, moduleConfig]);

  const handleAdd = () => {
    form.resetFields();
    setAddModalVisible(true);
    fetchUsers();
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const response = await usersService.getAll({ pageSize: 1000 });
      setUsers(response.data || []);
    } catch (error: any) {
      console.error('获取用户列表失败:', error);
      message.error('获取用户列表失败');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleAddSubmit = async () => {
    try {
      const values = await form.validateFields();
      await feedbackService.addModuleOwner(moduleConfig.id, values.userEmail, values.isPrimary);
      message.success('添加责任人成功');
      setAddModalVisible(false);
      onSuccess();
    } catch (error: any) {
      console.error('添加责任人失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '添加责任人失败';
      message.error(errorMsg);
    }
  };

  const handleRemove = async (userEmail: string) => {
    try {
      await feedbackService.removeModuleOwner(moduleConfig.id, userEmail);
      message.success('移除责任人成功');
      onSuccess();
    } catch (error: any) {
      console.error('移除责任人失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '移除责任人失败';
      message.error(errorMsg);
    }
  };

  const handleSetPrimary = async (userEmail: string) => {
    try {
      await feedbackService.setPrimaryOwner(moduleConfig.id, userEmail);
      message.success('设置主责任人成功');
      onSuccess();
    } catch (error: any) {
      console.error('设置主责任人失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '设置主责任人失败';
      message.error(errorMsg);
    }
  };

  const columns = [
    {
      title: '用户邮箱',
      dataIndex: 'userEmail',
      key: 'userEmail',
      width: '35%',
    },
    {
      title: '用户名',
      key: 'username',
      width: '30%',
      render: (record: Owner) => record.User.displayName || record.User.username,
    },
    {
      title: '主责任人',
      dataIndex: 'isPrimary',
      key: 'isPrimary',
      width: '15%',
      render: (isPrimary: boolean) => (
        <Badge status={isPrimary ? 'processing' : 'default'} text={isPrimary ? '是' : '否'} />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: '20%',
      render: (_: any, record: Owner) => (
        <Space size="small">
          {!record.isPrimary && (
            <Button
              type="link"
              size="small"
              icon={<StarOutlined />}
              onClick={() => handleSetPrimary(record.userEmail)}
            >
              设为主责
            </Button>
          )}
          <Popconfirm
            title="确定要移除此责任人吗?"
            onConfirm={() => handleRemove(record.userEmail)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              移除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Modal
        title={`管理模块"${moduleConfig.name}"的责任人`}
        open={visible}
        onCancel={onCancel}
        footer={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加责任人
          </Button>
        }
        width={800}
      >
        <Table
          columns={columns}
          dataSource={owners}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Modal>

      <Modal
        title="添加责任人"
        open={addModalVisible}
        onOk={handleAddSubmit}
        onCancel={() => setAddModalVisible(false)}
        width={500}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="选择用户"
            name="userEmail"
            rules={[{ required: true, message: '请选择用户' }]}
          >
            <Select
              placeholder="请选择用户"
              loading={usersLoading}
              showSearch
              filterOption={(input, option) => {
                const label = option?.children as unknown as string;
                return label?.toLowerCase().includes(input.toLowerCase());
              }}
            >
              {users.map(user => (
                <Option key={user.email} value={user.email}>
                  {user.displayName || user.username} ({user.email})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="isPrimary"
            valuePropName="checked"
            initialValue={false}
          >
            <Checkbox>设为主责任人</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default ModuleOwnerManageModal;
