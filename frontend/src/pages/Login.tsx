import { useState, useEffect } from 'react';
import { Form, Input, Button, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, SunOutlined, MoonOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Login.css';

import huaweiLogo from '../../public/huawei-logo.svg';

function LoginPage() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('enterprise');
  const [darkMode, setDarkMode] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode');
    if (savedMode) {
      setDarkMode(savedMode === 'true');
    }
    setTimeout(() => setMounted(true), 100);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('loginDarkMode', String(newMode));
  };

  const onFinish = async (values: { username: string; password: string }) => {
    try {
      setLoading(true);
      await login(values.username, values.password);
      message.success('登录成功！');
      navigate('/dashboard');
    } catch (error: any) {
      // 根据错误类型显示不同的提示
      const errorMessage = error?.response?.data?.message || error?.message || '登录失败，请检查邮箱和密码';
      if (errorMessage.includes('未设置密码')) {
        message.error('该账号未设置密码，请使用企业账号登录');
      } else if (errorMessage.includes('用户不存在')) {
        message.error('用户不存在，请检查邮箱是否正确');
      } else if (errorMessage.includes('密码错误')) {
        message.error('密码错误，请重新输入');
      } else {
        message.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = () => {
    const apiBaseUrl = import.meta.env.VITE_API_URL_PROD || 'http://localhost:3000/api';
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
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  <span className="feature-text">安全可靠的企业认证</span>
                </div>
                <div className="feature-item">
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  <span className="feature-text">一键快速登录</span>
                </div>
                <div className="feature-item">
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                  </svg>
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
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' }
            ]}
          >
            <Input
              prefix={<UserOutlined style={{ color: darkMode ? '#94a3b8' : '#64748b' }} />}
              placeholder="邮箱"
              size="large"
              className="login-input"
            />
          </Form.Item>
          <div style={{ marginBottom: '16px', textAlign: 'center', color: darkMode ? '#94a3b8' : '#64748b', fontSize: '13px' }}>
            请使用邮箱登录
          </div>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: darkMode ? '#94a3b8' : '#64748b' }} />} 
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
    <div className={`login-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="animated-background">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
        <div className="grid-overlay"></div>
      </div>

      <button 
        className="theme-toggle"
        onClick={toggleDarkMode}
        aria-label="切换主题"
      >
        {darkMode ? <SunOutlined /> : <MoonOutlined />}
      </button>

      <div className={`login-content ${mounted ? 'mounted' : ''}`}>
        <div className="login-header">
          <h1 className="login-title">OS内核质量服务平台</h1>
          <p className="login-subtitle">Kernel Quality Service Platform</p>
        </div>

        <div className="glass-card">
          <div className="card-glow"></div>
          
          <Tabs 
            activeKey={activeTab} 
            onChange={setActiveTab}
            items={tabItems}
            className="login-tabs"
            centered
          />

          <div className="login-footer">
            <span className="footer-text">© 2026 OS内核质量服务平台</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
