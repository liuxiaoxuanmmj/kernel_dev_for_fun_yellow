import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Button, Dropdown, theme, Switch, Space, Input } from 'antd'
import { 
  DashboardOutlined, 
  UserOutlined, 
  ProjectOutlined, 
  BranchesOutlined, 
  FileTextOutlined, 
  CheckCircleOutlined, 
  BuildOutlined, 
  ExperimentOutlined, 
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SunOutlined,
  MoonOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'
import { getRoleLabel } from '../../utils/roleMapping'
import { useState, useEffect } from 'react'

const { Search } = Input

function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  
  const { token } = theme.useToken()

  useEffect(() => {
    // 应用深色模式
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
  }, [darkMode])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  const getCurrentKey = () => {
    const path = location.pathname
    return path === '/' ? 'dashboard' : path.slice(1)
  }

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: '仪表盘',
    },
    {
      key: 'users',
      icon: <UserOutlined />,
      label: '用户管理',
    },
    {
      key: 'projects',
      icon: <ProjectOutlined />,
      label: '项目管理',
    },
    {
      key: 'branches',
      icon: <BranchesOutlined />,
      label: '分支管理',
    },
    {
      key: 'mr',
      icon: <FileTextOutlined />,
      label: 'MR管理',
    },
    {
      key: 'reviews',
      icon: <CheckCircleOutlined />,
      label: '评审管理',
    },
    {
      key: 'approvals',
      icon: <CheckCircleOutlined />,
      label: '审批管理',
    },
    {
      key: 'builds',
      icon: <BuildOutlined />,
      label: '构建管理',
    },
    {
      key: 'tests',
      icon: <ExperimentOutlined />,
      label: '测试管理',
    },
  ]

  return (
    <Layout style={{ 
      minHeight: '100vh', 
      backgroundColor: darkMode ? '#1a1a1a' : '#f8f9fa',
      transition: 'all 0.5s ease'
    }}>
      <Layout.Header 
        style={{
          padding: '0 24px', 
          background: darkMode ? '#2a2a2a' : '#ffffff',
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          boxShadow: darkMode ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.08)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          transition: 'all 0.5s ease'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flex: 1 }}>
          <Button 
            type="text" 
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} 
            onClick={() => setCollapsed(!collapsed)}
            style={{ 
              color: darkMode ? '#f0f0f0' : '#1890ff',
              transition: 'all 0.3s ease'
            }}
          />
          <div style={{ 
            fontSize: '20px', 
            fontWeight: 'bold', 
            color: darkMode ? '#1890ff' : '#1890ff',
            letterSpacing: '1px',
            transition: 'all 0.3s ease',
            minWidth: '200px'
          }}>
            OS内核质量服务平台
          </div>
          <div style={{ flex: 1, maxWidth: '400px' }}>
            <Search
              placeholder="搜索功能、项目、用户..."
              prefix={<SearchOutlined style={{ color: darkMode ? '#b0b0b0' : '#999' }} />}
              style={{
                width: '100%',
                borderRadius: '8px',
                backgroundColor: darkMode ? '#333' : '#f0f0f0',
                border: `1px solid ${darkMode ? '#444' : '#e0e0e0'}`,
                transition: 'all 0.3s ease',
                color: darkMode ? '#f0f0f0' : '#333'
              }}
              allowClear
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* 角色显示 */}
          {user && (
            <div style={{
              padding: '8px 12px',
              borderRadius: '8px',
              backgroundColor: darkMode ? '#333' : '#f0f0f0',
              border: `1px solid ${darkMode ? '#444' : '#e0e0e0'}`,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <UserOutlined style={{ color: darkMode ? '#b0b0b0' : '#999' }} />
              <span style={{ 
                color: darkMode ? '#f0f0f0' : '#333',
                fontSize: '14px',
                fontWeight: '500'
              }}>
                {getRoleLabel(user.role as any)}
              </span>
            </div>
          )}
          {/* 深色模式切换按钮 */}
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
          <Dropdown 
            menu={{
              items: [
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: '退出登录',
                  onClick: handleLogout,
                },
              ],
            }}
            trigger={['click']}
          >
            <Button 
              type="primary" 
              icon={<UserOutlined />}
              style={{ 
                background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                border: 'none',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(24, 144, 255, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #40a9ff 0%, #1890ff 100%)',
                  boxShadow: '0 6px 16px rgba(24, 144, 255, 0.6)'
                }
              }}
            >
              {user?.username || '用户'}
            </Button>
          </Dropdown>
        </div>
      </Layout.Header>
      <Layout>
        <Layout.Sider 
          width={200} 
          collapsedWidth={80}
          collapsed={collapsed}
          style={{
            background: darkMode ? '#2a2a2a' : '#ffffff',
            transition: 'all 0.5s ease',
            boxShadow: darkMode ? '2px 0 8px rgba(0, 0, 0, 0.3)' : '2px 0 8px rgba(0, 0, 0, 0.08)',
            borderRight: `1px solid ${darkMode ? '#444' : '#e8e8e8'}`
          }}
        >
          <Menu
            mode="inline"
            selectedKeys={[getCurrentKey()]}
            style={{ 
              height: '100%', 
              borderRight: 0,
              background: 'transparent',
              transition: 'all 0.3s ease'
            }}
            items={menuItems.map(item => ({
              ...item,
              label: <span style={{ 
                color: darkMode ? '#f0f0f0' : '#333', 
                transition: 'all 0.3s ease'
              }}>{item.label}</span>,
              style: {
                margin: '4px 8px',
                borderRadius: '8px',
                transition: 'all 0.3s ease',
                position: 'relative',
                overflow: 'hidden',
                width: 'calc(100% - 16px)'
              },
              className: getCurrentKey() === item.key ? 'ant-menu-item-selected' : ''
            }))}
            onClick={({ key }) => navigate(`/${key}`)}
            theme={darkMode ? 'dark' : 'light'}
          />
        </Layout.Sider>
        <Layout.Content 
          style={{
            padding: '24px',
            background: darkMode ? '#1a1a1a' : '#f8f9fa',
            minHeight: 'calc(100vh - 64px)',
            transition: 'all 0.5s ease'
          }}
        >
          <div 
            style={{
              background: darkMode ? '#2a2a2a' : '#ffffff',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: darkMode ? '0 4px 16px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.08)',
              minHeight: 'calc(100vh - 112px)',
              transition: 'all 0.5s ease',
              animation: 'fadeIn 0.5s ease'
            }}
          >
            <Outlet />
          </div>
        </Layout.Content>
      </Layout>

      {/* 全局样式 */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes fadeIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .dark-mode {
            background-color: #1a1a1a;
            color: #f0f0f0;
          }

          .dark-mode .ant-layout-content {
            background-color: #1a1a1a !important;
          }

          .dark-mode .ant-card {
            background-color: #2a2a2a !important;
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-table {
            background-color: #2a2a2a !important;
          }

          .dark-mode .ant-table-thead > tr > th {
            background-color: #333 !important;
            color: #f0f0f0 !important;
            border-bottom: 1px solid #444 !important;
          }

          .dark-mode .ant-table-tbody > tr > td {
            background-color: #2a2a2a !important;
            color: #f0f0f0 !important;
            border-bottom: 1px solid #444 !important;
          }

          .dark-mode .ant-table-tbody > tr:hover > td {
            background-color: #333 !important;
          }

          .dark-mode .ant-menu-item-selected {
            background-color: rgba(24, 144, 255, 0.2) !important;
          }

          .dark-mode .ant-menu-item-selected .anticon {
            color: #1890ff !important;
          }

          .dark-mode .ant-menu-item-selected span {
            color: #1890ff !important;
          }

          .dark-mode .ant-btn-primary {
            background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%) !important;
          }

          .dark-mode .ant-modal-content {
            background-color: #2a2a2a !important;
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-modal-header {
            background-color: #333 !important;
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-form-item-label > label {
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-input {
            background-color: #333 !important;
            color: #f0f0f0 !important;
            border-color: #444 !important;
          }

          .dark-mode .ant-select-selector {
            background-color: #333 !important;
            color: #f0f0f0 !important;
            border-color: #444 !important;
          }

          .dark-mode .ant-select-item {
            color: #f0f0f0 !important;
          }

          .dark-mode .ant-select-item-option-selected {
            background-color: rgba(24, 144, 255, 0.2) !important;
          }

          .dark-mode .ant-message-notice-content {
            background-color: #2a2a2a !important;
            border-color: #444 !important;
            color: #f0f0f0 !important;
          }

          .ant-menu-item {
            transition: all 0.3s ease !important;
            position: relative !important;
            overflow: hidden !important;
          }

          .ant-menu-item::before {
            content: '' !important;
            position: absolute !important;
            top: 0 !important;
            left: -100% !important;
            width: 100% !important;
            height: 100% !important;
            background: linear-gradient(90deg, transparent, rgba(24, 144, 255, 0.1), transparent) !important;
            transition: left 0.5s ease !important;
            z-index: 0 !important;
          }

          .ant-menu-item:hover::before {
            left: 100% !important;
          }

          .ant-menu-item:hover {
            transform: translateX(4px) !important;
            background-color: rgba(24, 144, 255, 0.05) !important;
          }

          .dark-mode .ant-menu-item:hover {
            background-color: rgba(24, 144, 255, 0.1) !important;
          }

          .ant-menu-item-selected {
            transform: translateX(4px) !important;
          }

          .ant-menu-item span {
            position: relative !important;
            z-index: 1 !important;
          }

          .ant-menu-item .anticon {
            position: relative !important;
            z-index: 1 !important;
          }
        `
      }} />
    </Layout>
  )
}

export default MainLayout
