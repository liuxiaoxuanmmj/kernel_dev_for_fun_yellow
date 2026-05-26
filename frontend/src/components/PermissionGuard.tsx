import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Result, Spin } from 'antd'
import { useAuth } from '../contexts/AuthContext'
import { userPermissionsService } from '../services/user-permissions.service'
import { getMenuKeyByPath } from '../config/routeConfig'

interface PermissionGuardProps {
  menuKey?: string
  children: React.ReactNode
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({ menuKey: propMenuKey, children }) => {
  const { user } = useAuth()
  const location = useLocation()
  const [checking, setChecking] = useState(true)
  const [hasPermission, setHasPermission] = useState(true)

  useEffect(() => {
    const checkPermission = async () => {
      if (!user?.email) {
        setChecking(false)
        setHasPermission(false)
        return
      }

      if (user.role === 'ADMINISTRATOR') {
        setChecking(false)
        setHasPermission(true)
        return
      }

      const path = location.pathname.slice(1).split('/')[0]
      const menuKey = propMenuKey || getMenuKeyByPath(path)
      
      if (!menuKey) {
        setChecking(false)
        setHasPermission(true)
        return
      }

      try {
        const access = await userPermissionsService.checkPermission(user.email, menuKey)
        setHasPermission(access)
      } catch (error) {
        console.error('Permission check failed:', error)
        setHasPermission(false)
      } finally {
        setChecking(false)
      }
    }

    checkPermission()
  }, [user?.email, user?.role, propMenuKey, location.pathname])

  if (checking) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" description="检查访问权限..." />
      </div>
    )
  }

  if (!hasPermission) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Result
          status="403"
          title="无访问权限"
          subTitle="您暂无访问权限，请联系管理员"
        />
      </div>
    )
  }

  return <>{children}</>
}

export default PermissionGuard
