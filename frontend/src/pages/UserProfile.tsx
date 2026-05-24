import { useState, useEffect } from 'react';
import { Modal, Form, Input, Button, message, Avatar, Descriptions, Divider } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, IdcardOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { getRoleLabel } from '../utils/roleMapping';
import api from '../services/api';

interface UserProfileProps {
  visible: boolean;
  onClose: () => void;
}

function UserProfile({ visible, onClose }: UserProfileProps) {
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);

  // 检查用户是否已设置密码
  useEffect(() => {
    if (visible && user) {
      checkHasPassword();
    }
  }, [visible, user]);

  const checkHasPassword = async () => {
    try {
      const response = await api.get('/auth/has-password');
      setHasPassword(response.data.hasPassword);
    } catch (error) {
      console.error('Failed to check password status:', error);
      setHasPassword(false);
    }
  };

  const handlePasswordChange = async (values: any) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        newPassword: values.newPassword,
      };

      // 如果用户已有密码，需要验证原密码
      if (hasPassword) {
        payload.oldPassword = values.oldPassword;
      }

      await api.put('/auth/password', payload);
      message.success(hasPassword ? '密码修改成功' : '密码设置成功');
      form.resetFields();
      setShowPasswordForm(false);
      // 重新检查密码状态
      checkHasPassword();
    } catch (error: any) {
      console.error('Password change failed:', error);
      message.error(error.response?.data?.message || '密码修改失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <UserOutlined style={{ fontSize: '20px', color: '#667eea' }} />
          <span>个人信息</span>
        </div>
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={600}
      style={{ top: '20px' }}
    >
      {/* 用户头像和基本信息 */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '20px', 
        padding: '24px 0',
        borderBottom: '1px solid #f0f0f0'
      }}>
        <Avatar 
          size={80} 
          icon={<UserOutlined />}
          src={user?.id ? `http://w3.huawei.com/w3lab/rest/yellowpage/face/${user.id}/120` : undefined}
          style={{ 
            backgroundColor: '#667eea',
            border: '3px solid #fff',
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
          }}
        />
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 600 }}>
            {user?.displayName || user?.username || '用户'}
          </h2>
          <p style={{ margin: '8px 0 0', color: '#666', fontSize: '14px' }}>
            {user?.department || '未设置部门'}
          </p>
        </div>
      </div>

      {/* 用户详细信息 */}
      <Descriptions 
        column={1} 
        style={{ marginTop: '24px' }}
        styles={{ label: { fontWeight: 500, width: '120px' } }}
      >
        <Descriptions.Item 
          label={
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <IdcardOutlined style={{ color: '#667eea' }} />
              员工工号
            </span>
          }
        >
          <span style={{ fontFamily: 'monospace', fontSize: '15px' }}>
            {user?.id || '未设置'}
          </span>
        </Descriptions.Item>

        <Descriptions.Item 
          label={
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserOutlined style={{ color: '#667eea' }} />
              用户名
            </span>
          }
        >
          {user?.username || '未设置'}
        </Descriptions.Item>

        <Descriptions.Item 
          label={
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MailOutlined style={{ color: '#667eea' }} />
              邮箱
            </span>
          }
        >
          {user?.email || '未设置'}
        </Descriptions.Item>

        <Descriptions.Item 
          label={
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserOutlined style={{ color: '#667eea' }} />
              角色
            </span>
          }
        >
          <span style={{ 
            padding: '4px 12px', 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: 500
          }}>
            {user ? getRoleLabel(user.role as any) : '游客'}
          </span>
        </Descriptions.Item>
      </Descriptions>

      <Divider />

      {/* 密码修改区域 */}
      <div style={{ marginTop: '16px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px'
        }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
            <LockOutlined style={{ marginRight: '8px', color: '#667eea' }} />
            密码管理
          </h3>
          {!showPasswordForm && (
            <Button
              type="primary"
              onClick={() => setShowPasswordForm(true)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: '8px'
              }}
            >
              {hasPassword ? '修改密码' : '设置密码'}
            </Button>
          )}
        </div>

        {/* 密码状态提示 */}
        {hasPassword !== null && !showPasswordForm && (
          <div style={{
            padding: '12px 16px',
            background: hasPassword ? 'rgba(82, 196, 26, 0.1)' : 'rgba(250, 173, 20, 0.1)',
            borderRadius: '8px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <LockOutlined style={{ color: hasPassword ? '#52c41a' : '#faad14' }} />
            <span style={{ color: hasPassword ? '#52c41a' : '#faad14', fontSize: '14px' }}>
              {hasPassword ? '已设置密码，可使用账号密码登录' : '未设置密码，企业授权登录用户可设置密码后使用账号密码登录'}
            </span>
          </div>
        )}

        {showPasswordForm && (
          <Form
            form={form}
            layout="vertical"
            onFinish={handlePasswordChange}
            style={{ marginTop: '16px' }}
          >
            {/* 只有已有密码时才显示原密码输入框 */}
            {hasPassword && (
              <Form.Item
                label="原密码"
                name="oldPassword"
                rules={[{ required: true, message: '请输入原密码' }]}
              >
                <Input.Password
                  placeholder="请输入原密码"
                  prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                  style={{ borderRadius: '8px' }}
                />
              </Form.Item>
            )}

            <Form.Item
              label={hasPassword ? "新密码" : "设置密码"}
              name="newPassword"
              rules={[
                { required: true, message: hasPassword ? '请输入新密码' : '请设置密码' },
                { min: 6, message: '密码长度至少6位' }
              ]}
            >
              <Input.Password
                placeholder={hasPassword ? "请输入新密码（至少6位）" : "请设置密码（至少6位）"}
                prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                style={{ borderRadius: '8px' }}
              />
            </Form.Item>

            <Form.Item
              label="确认密码"
              name="confirmPassword"
              dependencies={['newPassword']}
              rules={[
                { required: true, message: '请确认密码' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('两次输入的密码不一致'));
                  },
                }),
              ]}
            >
              <Input.Password
                placeholder="请再次输入密码"
                prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                style={{ borderRadius: '8px' }}
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <Button
                  onClick={() => {
                    form.resetFields();
                    setShowPasswordForm(false);
                  }}
                >
                  取消
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: 'none',
                    borderRadius: '8px'
                  }}
                >
                  {hasPassword ? '确认修改' : '确认设置'}
                </Button>
              </div>
            </Form.Item>
          </Form>
        )}
      </div>
    </Modal>
  );
}

export default UserProfile;
