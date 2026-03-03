import '@testing-library/jest-dom'
import { act } from 'react-dom/test-utils'

// TextEncoder and TextDecoder are available in jsdom environment

// Mock window.scrollTo
window.scrollTo = jest.fn()

// Mock ResizeObserver
window.ResizeObserver = jest.fn(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock dayjs
jest.mock('dayjs', () => {
  const dayjs = jest.requireActual('dayjs')
  return jest.fn((date?: any) => dayjs(date))
})

// Mock Ant Design components that might cause issues
jest.mock('antd', () => {
  const antd = jest.requireActual('antd')
  return {
    ...antd,
    Modal: {
      ...antd.Modal,
      useModal: () => ({
        modal: { confirm: jest.fn(), warning: jest.fn(), error: jest.fn(), info: jest.fn(), success: jest.fn() },
        contextHolder: null,
      }),
    },
  }
})
