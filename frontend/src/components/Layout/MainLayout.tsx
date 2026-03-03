import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Button, Dropdown } from 'antd'
import { UserOutlined, LogoutOutlined, DashboardOutlined, ProjectOutlined, TeamOutlined, FileTextOutlined, CheckCircleOutlined, BuildOutlined, ExperimentOutlined } from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'

function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  // 根据当前路径获取选中的菜单key
  const getSelectedKey = () => {
    const pathname = location.pathname
    // 移除路径开头的斜杠
    const key = pathname.substring(1)
    // 如果路径为空，默认选中dashboard
    return key || 'dashboard'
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
      icon: <TeamOutlined />,
      label: '分支管理',
    },
    {
      key: 'mr',
      icon: <FileTextOutlined />,
      label: '创建评审',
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
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
          OS内核质量服务平台
        </div>
        <Dropdown menu={{
          items: [
            {
              key: 'logout',
              icon: <LogoutOutlined />,
              label: '退出登录',
              onClick: handleLogout,
            },
          ],
        }}>
          <Button type="text" icon={<UserOutlined />}>
            {user?.username || '用户'}
          </Button>
        </Dropdown>
      </Layout.Header>
      <Layout>
        <Layout.Sider width={200} style={{ background: '#fff' }}>
          <Menu
            mode="inline"
            selectedKeys={[getSelectedKey()]}
            style={{ height: '100%', borderRight: 0 }}
            items={menuItems}
            onClick={({ key }) => navigate(`/${key}`)}
          />
        </Layout.Sider>
        <Layout.Content style={{ padding: '24px', background: '#f0f2f5' }}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  )
}

export default MainLayout
