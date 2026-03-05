import React from 'react'
import { useState, useEffect } from 'react'
import './Dashboard.css'

function DashboardPage() {
  const [darkMode, setDarkMode] = useState(false)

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

  const statCards = [
    {
      title: '用户总数',
      value: 50,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#667eea'
    },
    {
      title: '项目总数',
      value: 20,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
      color: '#22c55e'
    },
    {
      title: '分支总数',
      value: 6,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="6" y1="3" x2="6" y2="15"/>
          <circle cx="18" cy="6" r="3"/>
          <circle cx="6" cy="18" r="3"/>
          <path d="M18 9a9 9 0 0 1-9 9"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      color: '#f97316'
    },
    {
      title: 'MR总数',
      value: 50,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10 9 9 9 8 9"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
      color: '#eab308'
    },
    {
      title: '评审总数',
      value: 32,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
      color: '#a855f7'
    },
    {
      title: '构建总数',
      value: 45,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="6" width="20" height="12" rx="2"/>
          <path d="M12 12h.01"/>
          <path d="M17 12h.01"/>
          <path d="M7 12h.01"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
      color: '#ec4899'
    },
    {
      title: '测试总数',
      value: 67,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #fb923c 0%, #f97316 100%)',
      color: '#fb923c'
    },
    {
      title: '审批总数',
      value: 28,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
      ),
      gradient: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
      color: '#06b6d4'
    }
  ]

  const systemStatus = [
    { name: '后端服务', status: '正常', progress: 100, color: '#22c55e' },
    { name: '前端服务', status: '正常', progress: 100, color: '#667eea' },
    { name: '数据库', status: '正常', progress: 100, color: '#a855f7' },
    { name: 'Redis', status: '正常', progress: 100, color: '#eab308' }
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
        {statCards.map((card, index) => (
          <div key={index} className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-title">{card.title}</span>
              <div 
                className="stat-card-icon"
                style={{ 
                  background: card.gradient,
                  boxShadow: `0 4px 12px ${card.color}40`
                }}
              >
                {card.icon}
              </div>
            </div>
            <p className="stat-card-value" style={{ color: card.color }}>
              {card.value}
            </p>
          </div>
        ))}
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
                <span 
                  className="status-item-status"
                  style={{ color: item.color }}
                >
                  {item.status}
                </span>
              </div>
              <div className="status-progress">
                <div 
                  className="status-progress-bar"
                  style={{ 
                    width: `${item.progress}%`,
                    background: item.color
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        
        <div className="info-section">
          <p className="info-item">
            <span className="info-label">后端服务：</span> http://localhost:3000
          </p>
          <p className="info-item">
            <span className="info-label">前端服务：</span> http://localhost:3001
          </p>
          <p className="info-item">
            <span className="info-label">系统状态：</span> 运行正常
          </p>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
