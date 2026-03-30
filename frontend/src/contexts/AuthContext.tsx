import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../services/api'

// 模块级变量，用于防止 StrictMode 导致的重复请求
let globalIsFetchingUser = false

interface UserGroup {
  id: number
  name: string
  role?: string
}

interface XMTeam {
  id: number
  name: string
}

interface User {
  id: string
  username: string
  email: string
  role: string
  displayName?: string
  avatar?: string
  department?: string
  employeeNumber?: string
  groups?: UserGroup[]
  xmTeams?: XMTeam[]
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setToken: (token: string) => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (token && !globalIsFetchingUser) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      fetchUserInfo()
    }
  }, [token])

  const fetchUserInfo = async () => {
    if (globalIsFetchingUser) return
    globalIsFetchingUser = true
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
    } catch (error) {
      console.error('Failed to fetch user info:', error)
      logout()
    } finally {
      globalIsFetchingUser = false
    }
  }

  const login = async (username: string, password: string) => {
    setLoading(true)
    try {
      const response = await api.post('/auth/login', { username, password })
      const { access_token, user } = response.data
      
      setToken(access_token)
      setUser(user)
      localStorage.setItem('token', access_token)
      api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      // 先调用后端的退出接口,此时 JWT token 还在
      // 该接口会：
      // 1. 调用华为 OAuth 的 /revoke 接口使 token 失效
      // 2. 清理数据库中的 OAuth token
      // 3. 返回 logout URL 供前端重定向
      const response = await api.post('/auth/oauth/revoke')
      const { logoutUrl } = response.data

      // 调用成功后,再清理本地状态
      setUser(null)
      setToken(null)
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']

      if (logoutUrl) {
        // 后端已经构建了完整的 logout URL (包含 clientId 和 redirect 参数)
        // 直接重定向到该地址
        window.location.href = logoutUrl
      } else {
        // 如果没有配置 OAuth 退出地址，直接跳转到登录页面
        window.location.href = '/login'
      }
    } catch (error) {
      console.error('Failed to logout:', error)

      // 出错时也要清理本地状态
      setUser(null)
      setToken(null)
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']

      // 然后跳转到登录页面
      window.location.href = '/login'
    }
  }

  const handleSetToken = (newToken: string) => {
    setToken(newToken)
    localStorage.setItem('token', newToken)
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, setToken: handleSetToken, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
