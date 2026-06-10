import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getRoleLabel } from '../../utils/roleMapping'
import UserProfile from '../../pages/UserProfile'
import { FeedbackButton } from '../Feedback'
import { userPermissionsService } from '../../services/user-permissions.service'
import './MainLayout.css'

function MainLayout() {
  const { user, logout, token } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showUserProfile, setShowUserProfile] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])
  const userMenuRef = useRef<HTMLDivElement>(null)
  const [userMenuPermissions, setUserMenuPermissions] = useState<Map<string, boolean>>(new Map())

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true })
    }
  }, [token, navigate])

  useEffect(() => {
    const fetchPermissions = async () => {
      if (!user?.email) return
      
      try {
        const permissions = await userPermissionsService.getUserPermissions(user.email)
        const permissionMap = new Map<string, boolean>()
        permissions.forEach(p => {
          permissionMap.set(p.menuKey, p.hasAccess)
        })
        setUserMenuPermissions(permissionMap)
      } catch (error) {
        console.error('Failed to fetch user permissions:', error)
      }
    }
    
    fetchPermissions()
  }, [user?.email])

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

const hasMenuPermission = (menuKey: string): boolean => {
    if (user?.role === 'ADMINISTRATOR') {
      return true
    }
    
    return userMenuPermissions.get(menuKey) !== false
  }

  // 检查用户是否有权限访问测试管理菜单
  const canAccessTests = () => {
    const allowedRoles = ['TESTER', 'ADMINISTRATOR']
    return user?.role && allowedRoles.includes(user.role)
  }

  const hiddenMenuKeys = []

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
      key: 'defect-management',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.16L8.29 21l9.47-7.12a2 2 0 0 0-1.71-3.16L10.29 3.86z"/>
          <line x1="14" y1="12" x2="20" y2="12"/>
          <line x1="16" y1="16" x2="20" y2="16"/>
          <line x1="8" y1="8" x2="12" y2="12"/>
        </svg>
      ),
      label: '缺陷管理',
      children: [
        {
          key: 'issues',
          label: '问题单',
        },
        {
          key: 'inner-issue',
          label: '一致性问题',
        },
        {
          key: 'compat-issue',
          label: '兼容性问题',
        },
        {
          key: 'versions',
          label: '版本管理',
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
        {
          key: 'approvals',
          label: '审批管理',
        },
      ],
    },
    {
      key: 'release-management',
      icon: (
        <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      ),
      label: '准出管理',
      children: [
        {
          key: 'patchset-checks',
          label: '补丁集校验',
        },
        {
          key: 'builds',
          label: '版本构建',
        },
        {
          key: 'version-release',
          label: '版本准出',
        },
      ],
    },
    {
      key: 'test-management',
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
      label: '测试管理',
      children: [
        {
          key: 'devices',
          label: '设备管理',
        },
        {
          key: 'test-cases',
          label: '用例管理',
        },
        {
          key: 'tests',
          label: '测试看板',
        },
        {
          key: 'nodes',
          label: '节点管理',
        },
      ],
    },
    {
      key: 'test-service',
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
      label: '测试服务',
      children: [
        {
          key: 'task-dispatch',
          label: '任务下发',
        },
        {
          key: 'tasks',
          label: '任务列表',
        },
      ],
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
        {
          key: 'syscall-detail',
          label: 'syscall详情',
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
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </svg>
      ),
      label: '工具箱',
      children: [
        {
          key: 'feedback-module-config',
          label: '意见箱后台',
        },
        {
          key: 'file-analysis',
          label: '文件分析',
        },
        {
          key: 'paper-management',
          label: '论文管理',
        },
      ],
    },
  ]

  return (
    <div className="main-layout">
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
              if (!hasMenuPermission(item.key)) {
                return false
              }
              if (item.key === 'organization') {
                return canAccessOrganization()
              }
              if (item.key === 'project-management') {
                return canAccessProjectManagement()
              }
              if (item.key === 'tests') {
                return canAccessTests()
              }
              if (item.key === 'builds') {
                return hasMenuPermission('builds')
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
                        const firstAccessibleChild = item.children.find((child: any) => hasMenuPermission(child.key))
                        if (firstAccessibleChild) {
                          navigate(`/${firstAccessibleChild.key}`)
                        }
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
                    {item.children.filter((child: any) => hasMenuPermission(child.key)).map((child: any) => (
                      <div key={child.key}>
                        <div
                          className={`menu-item sub-menu-item ${getCurrentKey() === child.key || isChildActive(child) ? 'active' : ''}`}
                          onClick={() => {
                            if (child.children) {
                              toggleMenuExpand(child.key)
                            } else {
                              navigate(`/${child.key}`)
                            }
                          }}
                        >
                          <span className="menu-label">{child.label}</span>
                          {child.children && (
                            <span className="menu-arrow" style={{ 
                              marginLeft: 'auto',
                              transform: isMenuExpanded(child.key) ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform 0.2s ease'
                            }}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
                                <polyline points="6 9 12 15 18 9"/>
                              </svg>
                            </span>
                          )}
                        </div>
                        {child.children && isMenuExpanded(child.key) && (
                          <div className="sub-sub-menu">
                            {child.children.filter((grandchild: any) => hasMenuPermission(grandchild.key)).map((grandchild: any) => (
                              <div
                                key={grandchild.key}
                                className={`menu-item sub-sub-menu-item ${getCurrentKey() === grandchild.key ? 'active' : ''}`}
                                onClick={() => navigate(`/${grandchild.key}`)}
                              >
                                <span className="menu-label">{grandchild.label}</span>
                              </div>
                            ))}
                          </div>
                        )}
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
