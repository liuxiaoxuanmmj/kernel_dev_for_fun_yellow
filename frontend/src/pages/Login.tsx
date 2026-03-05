import { useState } from 'react';
import { Form, Input, Button, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Login.css';

// 导入华为Logo
import huaweiLogo from '../../public/huawei-logo.svg';

function LoginPage() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  // 默认显示企业登录页签
  const [activeTab, setActiveTab] = useState('enterprise');

  const onFinish = async (values: { username: string; password: string }) => {
    try {
      setLoading(true);
      await login(values.username, values.password);
      message.success('登录成功！');
      navigate('/dashboard');
    } catch (error) {
      message.error('登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = () => {
    const apiBaseUrl = import.meta.env.VITE_API_URL_DEV || 'http://localhost:3000/api';
    window.location.href = `${apiBaseUrl}/auth/oauth`;
  };

  const tabItems = [
    {
      key: 'enterprise',
      label: '企业登录',
      children: (
        <div className="enterprise-login-content">
          {import.meta.env.VITE_OAUTH_ENABLED === 'true' ? (
            <>
              <div className="enterprise-intro">
                <p className="intro-text">使用华为企业账号快速登录</p>
              </div>
              
              <div 
                className="huawei-logo-container-large"
                onClick={handleOAuthLogin}
                title="点击使用华为企业账号登录"
              >
                <img 
                  src={huaweiLogo} 
                  alt="华为 HUAWEI" 
                  className="huawei-logo-large"
                />
                <div className="enterprise-info">
                  <span className="enterprise-title">华为 HUAWEI</span>
                  <span className="enterprise-desc">企业统一身份认证</span>
                </div>
              </div>

              <div className="enterprise-features">
                <div className="feature-item">
                  <span className="feature-icon">🔐</span>
                  <span className="feature-text">安全可靠的企业认证</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">⚡</span>
                  <span className="feature-text">一键快速登录</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🏢</span>
                  <span className="feature-text">企业账号统一管理</span>
                </div>
              </div>
            </>
          ) : (
            <div className="oauth-disabled">
              <p>企业登录功能未启用</p>
              <p className="hint">请联系管理员配置OAuth服务</p>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'password',
      label: '密码登录',
      children: (
        <Form
          name="login"
          onFinish={onFinish}
          autoComplete="off"
          layout="vertical"
          className="login-form"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input 
              prefix={<UserOutlined style={{ color: '#bfbfbf' }} />} 
              placeholder="用户名" 
              size="large"
              className="login-input"
            />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#bfbfbf' }} />} 
              placeholder="密码" 
              size="large"
              className="login-input"
            />
          </Form.Item>
          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading} 
              block 
              size="large"
              className="login-button"
            >
              登录
            </Button>
          </Form.Item>
        </Form>
      ),
    },
  ];

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="login-content">
          <div className="login-header">
            <h1 className="login-title">OS内核质量服务平台</h1>
            <p className="login-subtitle">Kernel Quality Service Platform</p>
          </div>

          <div className="login-card">
            <Tabs 
              activeKey={activeTab} 
              onChange={setActiveTab}
              items={tabItems}
              className="login-tabs"
              centered
            />

            <div className="login-footer">
              <span className="footer-text">© 2024 OS内核质量服务平台</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
