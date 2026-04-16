import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getRoleLabel } from '../../utils/roleMapping'
import UserProfile from '../../pages/UserProfile'
import { FeedbackButton } from '../Feedback'
import './MainLayout.css'

function MainLayout() {
  const { user, logout, token } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showUserProfile, setShowUserProfile] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true })
    }
  }, [token, navigate])

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      setDarkMode(savedMode === 'true')
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        setDarkMode(mode === 'true')
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    const interval = setInterval(() => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode && (mode === 'true') !== darkMode) {
        setDarkMode(mode === 'true')
      }
    }, 500)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [darkMode])

  // 点击外部关闭用户菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false)
      }
    }

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showUserMenu])

  const toggleDarkMode = () => {
    const newMode = !darkMode
    setDarkMode(newMode)
    localStorage.setItem('loginDarkMode', String(newMode))
  }

  const handleLogout = async () => {
    try {
      await logout()
      // logout() 函数内部已经处理了跳转到登录页面
      // 所以这里不需要再调用 navigate('/login')
    } catch (error) {
      console.error('Logout failed:', error)
      // 即使出错,也跳转到登录页面
      navigate('/login')
    }
    setShowUserMenu(false)
  }

  const handleUserCardClick = () => {
    setShowUserMenu(false)
    setShowUserProfile(true)
  }

  const getCurrentKey = () => {
    const path = location.pathname
    return path === '/' ? 'dashboard' : path.slice(1)
  }

  const toggleMenuExpand = (key: string) => {
    setExpandedMenus(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    )
  }

  const isMenuExpanded = (key: string) => {
    return expandedMenus.includes(key)
  }

  const isChildActive = (item: any) => {
    if (item.children) {
      return item.children.some((child: any) => getCurrentKey() === child.key)
    }
    return false
  }

  // 自动展开当前页面对应的一级菜单
  useEffect(() => {
    const currentKey = getCurrentKey()
    
    // 查找当前页面属于哪个一级菜单
    for (const item of menuItems) {
      if (item.children && item.children.some((child: any) => child.key === currentKey)) {
        // 如果当前菜单未展开，则自动展开
        if (!expandedMenus.includes(item.key)) {
          setExpandedMenus(prev => [...prev, item.key])
        }
        break
      }
    }
  }, [location.pathname])

  // 检查用户是否有权限访问组织管理菜单
  const canAccessOrganization = () => {
    const allowedRoles = ['XM', 'PL', 'PROJECT_MANAGER', 'ADMINISTRATOR']
    return user?.role && allowedRoles.includes(user.role)
  }

  // 检查用户是否有权限访问项目管理菜单
  const canAccessProjectManagement = () => {
    const allowedRoles = ['PL', 'XM', 'PROJECT_MANAGER', 'ADMINISTRATOR', 'PRODUCT_MANAGER', 'BASIC_PLATFORM_PM']
    return user?.role && allowedRoles.includes(user.role)
  }

  const hiddenMenuKeys = ['task-dispatch', 'tasks', 'builds']

  const menuItems = [
    {
      key: 'dashboard',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7"/>
          <rect x="14" y="3" width="7" height="7"/>
          <rect x="14" y="14" width="7" height="7"/>
          <rect x="3" y="14" width="7" height="7"/>
        </svg>
      ),
      label: '仪表盘',
    },
    {
      key: 'issues',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.16L8.29 21l9.47-7.12a2 2 0 0 0-1.71-3.16L10.29 3.86z"/>
          <line x1="14" y1="12" x2="20" y2="12"/>
          <line x1="16" y1="16" x2="20" y2="16"/>
          <line x1="8" y1="8" x2="12" y2="12"/>
        </svg>
      ),
      label: '问题单',
    },
    {
      key: 'organization',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      label: '组织管理',
      children: [
        {
          key: 'users',
          label: '用户管理',
        },
        {
          key: 'group',
          label: 'PL组管理',
        },
        {
          key: 'xmteam',
          label: '团队管理',
        },
      ],
    },
    {
      key: 'project-management',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
      ),
      label: '项目管理',
      children: [
        {
          key: 'branches',
          label: '分支管理',
        },
        {
          key: 'projects',
          label: '项目列表',
        },
        {
          key: 'review-schedule',
          label: '评审排班',
        },
        {
          key: 'problem-tags',
          label: '标签列表',
        },
      ],
    },
    {
      key: 'review-management',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      ),
      label: '评审管理',
      children: [
        {
          key: 'mr',
          label: '创建评审',
        },
        {
          key: 'mainbranch-reviews',
          label: '主干评审',
        },
        {
          key: 'commercial-reviews',
          label: '商分评审',
        },
      ],
    },
    {
      key: 'approvals',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
      ),
      label: '审批管理',
    },
    {
      key: 'builds',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="6" width="20" height="12" rx="2"/>
          <path d="M12 12h.01"/>
          <path d="M17 12h.01"/>
          <path d="M7 12h.01"/>
        </svg>
      ),
      label: '构建管理',
    },
    {
      key: 'tests',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </svg>
      ),
      label: '测试管理',
      children: [
        {
          key: 'tests',
          label: '测试结果',
        },
        {
          key: 'devices',
          label: '设备管理',
        },
      ],
    },
    {
      key: 'task-dispatch',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="17 13 21 13 21 17 17 17"/>
          <line x1="19" y1="13" x2="22" y2="16"/>
        </svg>
      ),
      label: '任务下发',
    },
    {
      key: 'tasks',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="8" y1="13" x2="16" y2="13"/>
          <line x1="8" y1="17" x2="12" y2="17"/>
          <line x1="14" y1="17" x2="14" y2="17"/>
        </svg>
      ),
      label: '任务管理',
      children: [
        {
          key: 'tasks',
          label: '任务列表',
        },
      ],
    },
    {
      key: 'version-release',
      path: '/version-release',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      ),
      label: '版本准出',
    },
    {
      key: 'compatibility',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13A2.5 2.5 0 0 0 5 15.5A2.5 2.5 0 0 0 7.5 18a2.5 2.5 0 0 0 2.5-2.5A2.5 2.5 0 0 0 7.5 13m9 0a2.5 2.5 0 0 0-2.5 2.5a2.5 2.5 0 0 0 2.5 2.5a2.5 2.5 0 0 0 2.5-2.5a2.5 2.5 0 0 0-2.5-2.5z"/>
        </svg>
      ),
      label: '兼容性测试',
      children: [
        {
          key: 'compat-overview',
          label: '总览',
        },
      ],
    },
    {
      key: 'intelligent-test',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13A2.5 2.5 0 0 0 5 15.5A2.5 2.5 0 0 0 7.5 18a2.5 2.5 0 0 0 2.5-2.5A2.5 2.5 0 0 0 7.5 13m9 0a2.5 2.5 0 0 0-2.5 2.5a2.5 2.5 0 0 0 2.5 2.5a2.5 2.5 0 0 0 2.5-2.5a2.5 2.5 0 0 0-2.5-2.5z"/>
          <circle cx="12" cy="12" r="3" fill="currentColor"/>
        </svg>
      ),
      label: '智能化测试',
      children: [
        {
          key: 'ai-test',
          label: 'AI自主测试',
        },
        {
          key: 'xfmea',
          label: 'xFMEA评估',
        },
      ],
    },
    {
      key: 'platform-management',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      ),
      label: '平台管理',
      children: [
        {
          key: 'feedback-module-config',
          label: '意见箱后台',
        },
      ],
    },
  ]

  return (
    <div className={`main-layout ${darkMode ? 'dark' : 'light'}`}>
      <header className="layout-header">
        <div className="header-left">
          <button 
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="切换菜单"
          >
            {collapsed ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            )}
          </button>
          <div className="logo-text">
            OS内核质量服务平台
          </div>
          <div className="search-container">
            <input
              className="search-input"
              placeholder="搜索功能、项目、用户..."
              type="text"
            />
          </div>
        </div>
        <div className="header-right">
          <div className="theme-toggle-container">
            {darkMode ? (
              <svg className="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg className="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
            <button
              onClick={toggleDarkMode}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '500',
                color: darkMode ? '#a78bfa' : '#667eea'
              }}
            >
              {darkMode ? '深色' : '浅色'}
            </button>
          </div>
          <div ref={userMenuRef} style={{ position: 'relative' }}>
            <button 
              className="user-dropdown-button"
              onClick={() => setShowUserMenu(!showUserMenu)}
            >
              {user?.id ? (
                <img 
                  src={`http://w3.huawei.com/w3lab/rest/yellowpage/face/${user.id}/120`}
                  alt={user?.displayName || user?.username || '用户头像'}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)'
                  }}
                  onError={(e) => {
                    // 如果头像加载失败，显示默认图标
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.nextElementSibling?.setAttribute('style', 'display: block');
                  }}
                />
              ) : null}
              <svg 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                width="16" 
                height="16"
                style={{ display: user?.id ? 'none' : 'block' }}
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              {user?.username || '用户'}
            </button>
            {showUserMenu && (
              <div className="user-dropdown-menu">
                <div 
                  className="user-info-card" 
                  onClick={handleUserCardClick}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="user-avatar">
                    {user?.id ? (
                      <img 
                        src={`http://w3.huawei.com/w3lab/rest/yellowpage/face/${user.id}/120`}
                        alt={user?.displayName || user?.username || '用户头像'}
                        onError={(e) => {
                          // 如果头像加载失败，显示默认图标
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.nextElementSibling?.setAttribute('style', 'display: block');
                        }}
                      />
                    ) : null}
                    <svg 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="2" 
                      width="32" 
                      height="32"
                      style={{ display: user?.id ? 'none' : 'block' }}
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </div>
                  <div className="user-details">
                    <div className="user-name">{user?.displayName || user?.username || '用户'}</div>
                    <div className="user-role">{user ? getRoleLabel(user.role as any) : '游客'}</div>
                    {user?.email && <div className="user-email">{user.email}</div>}
                    {user?.groups && user.groups.length > 0 && (
                      <div className="user-groups">
                        <span className="user-groups-value" title={user.groups.map(g => g.name).join(', ')}>
                          {user.groups.map(g => g.name).join(', ')}
                        </span>
                      </div>
                    )}
                    {user?.xmTeams && user.xmTeams.length > 0 && (
                      <div className="user-xmteams">
                        <span className="user-xmteams-label">XM团队:</span>
                        <span className="user-xmteams-value" title={user.xmTeams.map(t => t.name).join(', ')}>
                          {user.xmTeams.map(t => t.name).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item" onClick={handleLogout}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  <span>退出登录</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 64px)' }}>
        <aside
          className={`layout-sider ${collapsed ? 'collapsed' : ''}`}
          style={{ width: collapsed ? '80px' : '200px' }}
        >
          <nav style={{ padding: '8px 0', minHeight: '100%' }}>
            {menuItems.filter(item => {
              if (item.key === 'organization') {
                return canAccessOrganization()
              }
              if (item.key === 'project-management') {
                return canAccessProjectManagement()
              }
              if (hiddenMenuKeys.includes(item.key)) {
                return false
              }
              return true
            }).map(item => (
              <div key={item.key}>
                <div
                  className={`menu-item ${getCurrentKey() === item.key || isChildActive(item) ? 'active' : ''}`}
                  onClick={() => {
                    if (item.children) {
                      if (collapsed) {
                        navigate(`/${item.children[0].key}`)
                      } else {
                        toggleMenuExpand(item.key)
                      }
                    } else {
                      navigate(`/${item.key}`)
                    }
                  }}
                >
                  {item.icon}
                  <span className="menu-label">{item.label}</span>
                  {item.children && (
                    <span className="menu-arrow" style={{ 
                      marginLeft: 'auto',
                      transform: isMenuExpanded(item.key) ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease'
                    }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </span>
                  )}
                </div>
                {item.children && isMenuExpanded(item.key) && (
                  <div className="sub-menu">
                    {item.children.map((child: any) => (
                      <div
                        key={child.key}
                        className={`menu-item sub-menu-item ${getCurrentKey() === child.key ? 'active' : ''}`}
                        onClick={() => navigate(`/${child.key}`)}
                      >
                        <span className="menu-label">{child.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </aside>
        
        <main className="layout-content" style={{ flex: 1 }}>
          <div className="content-wrapper" style={{ position: 'relative' }}>
            <Outlet />
            {/* 意见反馈悬浮按钮 */}
            <FeedbackButton />
          </div>
        </main>
      </div>

      {/* 用户详情弹窗 */}
      <UserProfile
        visible={showUserProfile}
        onClose={() => setShowUserProfile(false)}
      />
    </div>
  )
}

export default MainLayout
