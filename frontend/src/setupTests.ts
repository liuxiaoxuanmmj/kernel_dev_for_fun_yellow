import '@testing-library/jest-dom'
import { act } from 'react-dom/test-utils'
import { TextEncoder, TextDecoder } from 'util';

// Mock TextEncoder and TextDecoder for older jsdom versions
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Mock window.scrollTo
window.scrollTo = jest.fn()

// Mock ResizeObserver
window.ResizeObserver = jest.fn(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock dayjs with extend method
jest.mock('dayjs', () => {
  const dayjs = jest.requireActual('dayjs').default;
  const mockDayjs = jest.fn((date?: any) => dayjs(date))
  mockDayjs.extend = jest.fn(() => mockDayjs)
  mockDayjs.format = jest.fn(() => '2026-03-04')
  mockDayjs.isAfter = jest.fn(() => false)
  mockDayjs.isBefore = jest.fn(() => false)
  mockDayjs.diff = jest.fn(() => 0)
  mockDayjs.add = jest.fn(() => mockDayjs)
  mockDayjs.subtract = jest.fn(() => mockDayjs)
  mockDayjs.startOf = jest.fn(() => mockDayjs)
  mockDayjs.endOf = jest.fn(() => mockDayjs)
  return mockDayjs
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
