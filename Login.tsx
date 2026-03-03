import { useState, useEffect } from 'react'
import { Form, Input, Button, Card, message, Typography, Switch, Space } from 'antd'
import { 
  UserOutlined, 
  LockOutlined, 
  SafetyOutlined, 
  SunOutlined, 
  MoonOutlined
} from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

const { Title, Text } = Typography

function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const onFinish = async (values: { username: string; password: string }) => {
    try {
      setLoading(true)
      await login(values.username, values.password)
      message.success('登录成功！')
      navigate('/dashboard')
    } catch (error) {
      message.error('登录失败，请检查用户名和密码')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // 添加页面加载动画
    document.body.style.opacity = '0'
    setTimeout(() => {
      document.body.style.transition = 'opacity 0.5s ease'
      document.body.style.opacity = '1'
    }, 100)

    // 应用深色模式
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
  }, [darkMode])

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  return (
    <div 
      style={{
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh', 
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a1a 0%, #2c3e50 100%)' 
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        padding: '20px',
        transition: 'all 0.5s ease'
      }}
    >
      {/* 深色模式切换按钮 */}
      <div 
        style={{
          position: 'absolute',
          top: '24px',
          right: '24px',
          zIndex: 1000
        }}
      >
        <Space align="center">
          {darkMode ? <MoonOutlined style={{ color: '#f0f0f0' }} /> : <SunOutlined style={{ color: '#333' }} />}
          <Switch 
            checked={darkMode} 
            onChange={toggleDarkMode}
            checkedChildren="深色" 
            unCheckedChildren="浅色"
            style={{
              backgroundColor: darkMode ? '#333' : '#1890ff',
              '&:hover': {
                backgroundColor: darkMode ? '#444' : '#40a9ff'
              }
            }}
          />
        </Space>
      </div>

      <Card
        style={{
          width: '100%',
          maxWidth: 420,
          borderRadius: '20px',
          boxShadow: darkMode 
            ? '0 15px 30px rgba(0, 0, 0, 0.5)' 
            : '0 10px 40px rgba(0, 0, 0, 0.1)',
          border: 'none',
          overflow: 'hidden',
          transition: 'all 0.5s ease',
          backgroundColor: darkMode ? '#2a2a2a' : '#ffffff',
          animation: 'float 6s ease-in-out infinite'
        }}
        hoverable
      >
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div 
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '90px',
              height: '90px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              marginBottom: '20px',
              boxShadow: '0 6px 20px rgba(24, 144, 255, 0.4)',
              animation: 'pulse 2s ease-in-out infinite'
            }}
          >
            <SafetyOutlined style={{ fontSize: '45px', color: '#fff' }} />
          </div>
          <Title 
            level={3} 
            style={{
              marginBottom: '12px', 
              color: darkMode ? '#f0f0f0' : '#001529',
              transition: 'all 0.3s ease'
            }}
          >
            OS内核质量服务平台
          </Title>
          <Text style={{ color: darkMode ? '#b0b0b0' : '#666', transition: 'all 0.3s ease' }}>
            请登录以访问系统
          </Text>
        </div>
        <Form
          form={form}
          name="login"
          initialValues={{ remember: true }}
          onFinish={onFinish}
          autoComplete="off"
          layout="vertical"
        >
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名！' }]}
            style={{ marginBottom: '24px' }}
          >
            <Input 
              prefix={<UserOutlined style={{ color: '#1890ff' }} />} 
              placeholder="请输入用户名"
              size="large"
              style={{
                borderRadius: '12px',
                border: `1px solid ${darkMode ? '#444' : '#e8e8e8'}`,
                backgroundColor: darkMode ? '#333' : '#ffffff',
                color: darkMode ? '#f0f0f0' : '#333',
                transition: 'all 0.3s ease',
                '&:focus': {
                  borderColor: '#1890ff',
                  boxShadow: '0 0 0 2px rgba(24, 144, 255, 0.2)'
                }
              }}
              autoFocus
            />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码！' }]}
            style={{ marginBottom: '32px' }}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#1890ff' }} />} 
              placeholder="请输入密码"
              size="large"
              style={{
                borderRadius: '12px',
                border: `1px solid ${darkMode ? '#444' : '#e8e8e8'}`,
                backgroundColor: darkMode ? '#333' : '#ffffff',
                color: darkMode ? '#f0f0f0' : '#333',
                transition: 'all 0.3s ease',
                '&:focus': {
                  borderColor: '#1890ff',
                  boxShadow: '0 0 0 2px rgba(24, 144, 255, 0.2)'
                }
              }}
              visibilityToggle
            />
          </Form.Item>
          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading} 
              block
              size="large"
              style={{
                borderRadius: '12px',
                height: '52px',
                fontSize: '16px',
                background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                border: 'none',
                transition: 'all 0.3s ease',
                boxShadow: '0 6px 20px rgba(24, 144, 255, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #40a9ff 0%, #1890ff 100%)',
                  boxShadow: '0 8px 24px rgba(24, 144, 255, 0.6)'
                },
                '&:active': {
                  transform: 'scale(0.98)'
                }
              }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* 全局样式 */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes float {
            0% {
              transform: translateY(0px);
            }
            50% {
              transform: translateY(-10px);
            }
            100% {
              transform: translateY(0px);
            }
          }

          @keyframes pulse {
            0% {
              box-shadow: 0 6px 20px rgba(24, 144, 255, 0.4);
            }
            50% {
              box-shadow: 0 8px 24px rgba(24, 144, 255, 0.6);
            }
            100% {
              box-shadow: 0 6px 20px rgba(24, 144, 255, 0.4);
            }
          }

          .dark-mode {
            background-color: #1a1a1a;
            color: #f0f0f0;
          }

          .dark-mode .ant-form-item-label > label {
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-input {
            background-color: #333 !important;
            color: #f0f0f0 !important;
            border-color: #444 !important;
          }

          .dark-mode .ant-input-password {
            background-color: #333 !important;
            color: #f0f0f0 !important;
            border-color: #444 !important;
          }

          .dark-mode .ant-input-password-icon {
            color: #b0b0b0 !important;
          }

          .dark-mode .ant-card {
            background-color: #2a2a2a !important;
          }

          .dark-mode .ant-btn-primary {
            background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%) !important;
          }

          .dark-mode .ant-switch {
            background-color: #333 !important;
          }

          .dark-mode .ant-switch-checked {
            background-color: #1890ff !important;
          }

          .dark-mode .ant-message {
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-message-notice-content {
            background-color: #2a2a2a !important;
            border-color: #444 !important;
            color: #f0f0f0 !important;
          }
        `
      }} />

    </div>
  )
}

export default LoginPage
