import axios from 'axios'

// 根据环境自动选择 API 地址
// 开发环境使用 VITE_API_URL_DEV，生产环境使用 VITE_API_URL_PROD
const getBaseURL = () => {
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_API_URL_DEV || 'http://localhost:3000/api'
  }
  return import.meta.env.VITE_API_URL_PROD || '/api'
}

const API_BASE_URL = getBaseURL()

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
