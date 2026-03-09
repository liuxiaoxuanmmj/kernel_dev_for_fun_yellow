import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../services/api'

interface User {
  id: string
  username: string
  email: string
  role: string
  displayName?: string
  avatar?: string
  department?: string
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
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      fetchUserInfo()
    }
  }, [token])

  const fetchUserInfo = async () => {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
    } catch (error) {
      console.error('Failed to fetch user info:', error)
      logout()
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
    // 清理本地状态
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    delete api.defaults.headers.common['Authorization']

    try {
      // 调用统一的 OAuth revoke 接口
      // 该接口会：
      // 1. 调用华为 OAuth 的 /revoke 接口使 token 失效
      // 2. 清理数据库中的 OAuth token
      // 3. 返回 logout URL 供前端重定向
      const response = await api.post('/auth/oauth/revoke')
      const { logoutUrl } = response.data

      if (logoutUrl) {
        // 重定向到 OAuth 退出地址，退出后再跳转回登录页面
        const loginUrl = '/login'
        window.location.href = `${logoutUrl}?redirect_uri=${encodeURIComponent(window.location.origin + loginUrl)}`
      } else {
        // 如果没有配置 OAuth 退出地址，直接跳转到登录页面
        window.location.href = '/login'
      }
    } catch (error) {
      console.error('Failed to logout:', error)
      // 出错时也跳转到登录页面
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
