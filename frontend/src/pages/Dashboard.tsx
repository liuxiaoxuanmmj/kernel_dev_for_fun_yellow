import React from 'react'
import { useState, useEffect, useRef } from 'react'
import './Dashboard.css'

interface DashboardStats {
  userCount: number
  projectCount: number
  branchCount: number
  mrCount: number
  reviewCount: number
  buildCount: number
  testCount: number
  approvalCount: number
}

interface SystemInfoData {
  version: string
  startTime: string
  uptime: string
}

function DashboardPage() {
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [systemInfo, setSystemInfo] = useState<SystemInfoData | null>(null)

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      const mode = savedMode === 'true'
      setDarkMode(mode)
      darkModeRef.current = mode
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        const newMode = mode === 'true'
        if (newMode !== darkModeRef.current) {
          darkModeRef.current = newMode
          setDarkMode(newMode)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/dashboard/stats')
        const data = await response.json()
        setStats(data)
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  useEffect(() => {
    const fetchSystemInfo = async () => {
      try {
        const response = await fetch('/api/system/info')
        const data = await response.json()
        setSystemInfo(data)
      } catch (error) {
        console.error('Failed to fetch system info:', error)
      }
    }
    fetchSystemInfo()
  }, [])

  const getStatCards = () => {
    const baseCards = [
      {
        title: '用户总数',
        value: stats?.userCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        )
      },
      {
        title: '项目总数',
        value: stats?.projectCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
        )
      },
      {
        title: '分支总数',
        value: stats?.branchCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="6" y1="3" x2="6" y2="15"/>
            <circle cx="18" cy="6" r="3"/>
            <circle cx="6" cy="18" r="3"/>
            <path d="M18 9a9 9 0 0 1-9 9"/>
          </svg>
        )
      },
      {
        title: 'MR总数',
        value: stats?.mrCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        )
      },
      {
        title: '评审总数',
        value: stats?.reviewCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        )
      },
      {
        title: '构建总数',
        value: stats?.buildCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="6" width="20" height="12" rx="2"/>
            <path d="M12 12h.01"/>
            <path d="M17 12h.01"/>
            <path d="M7 12h.01"/>
          </svg>
        )
      },
      {
        title: '测试总数',
        value: stats?.testCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
          </svg>
        )
      },
      {
        title: '审批总数',
        value: stats?.approvalCount ?? 0,
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 11l3 3L22 4"/>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
        )
      }
    ]
    return baseCards
  }

  const systemStatus = [
    { name: '后端服务', status: '正常', progress: 100 },
    { name: '前端服务', status: '正常', progress: 100 },
    { name: '数据库', status: '正常', progress: 100 },
    { name: 'Redis', status: '正常', progress: 100 }
  ]

  return (
    <div className={`dashboard-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="dashboard-header">
        <svg className="dashboard-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7"/>
          <rect x="14" y="3" width="7" height="7"/>
          <rect x="14" y="14" width="7" height="7"/>
          <rect x="3" y="14" width="7" height="7"/>
        </svg>
        <h1 className="dashboard-title">仪表盘</h1>
      </div>
      
      <div className="stats-grid">
        {loading ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px' }}>
            加载中...
          </div>
        ) : (
          getStatCards().map((card, index) => (
            <div key={index} className="stat-card">
              <div className="stat-card-icon">
                {card.icon}
              </div>
              {/* 将数值与标题归为一组，与图标横向排列 */}
              <div className="stat-card-body">
                <div className="stat-card-value">
                  {card.value}
                </div>
                <div className="stat-card-title">{card.title}</div>
              </div>
            </div>
          ))
        )}
      </div>

      <hr className="divider" />

      <div className="status-card">
        <div className="status-card-header">
          <svg className="status-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <h2 className="status-card-title">系统状态</h2>
        </div>

        <div className="status-grid">
          {systemStatus.map((item, index) => (
            <div key={index} className="status-item">
              <div className="status-item-header">
                <span className="status-item-name">{item.name}</span>
                <span className="status-item-status">{item.status}</span>
              </div>
              <div className="status-progress">
                <div 
                  className="status-progress-bar" 
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="info-section">
          <p className="info-item">
            <span className="info-label">系统版本：</span>
            {systemInfo?.version || 'v1.0.0'}
          </p>
          <p className="info-item">
            <span className="info-label">启动时间：</span>
            {systemInfo?.startTime || '未知'}
          </p>
          <p className="info-item">
            <span className="info-label">运行时间：</span>
            {systemInfo?.uptime || '未知'}
          </p>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
