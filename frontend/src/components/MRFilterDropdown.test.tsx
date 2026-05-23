/**
 * MRFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染双栏布局（左栏搜索+候选，右栏已选）
 * 2. 搜索输入触发远程搜索
 * 3. 点击左栏选项添加到右栏，触发 onChange
 * 4. 已选项在左栏置灰不可点击
 * 5. 点击右栏删除按钮移除选项，触发 onChange
 * 6. 清空选项功能
 * 7. 已选 MR 回填
 * 8. 空状态展示
 */

import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MRFilterDropdown } from './MRFilterDropdown'

// 模拟 MR 服务
const mockMRs = [
  { id: 'mr-1', description: '性能优化MR' },
  { id: 'mr-2', description: 'bugfix修复' },
  { id: 'mr-3', description: '功能补齐' },
]

jest.mock('../services/mr.service', () => ({
  mrService: {
    getAll: jest.fn(async ({ keyword }: { keyword: string }) => {
      const results = mockMRs.filter(
        (m) => m.description.includes(keyword) || m.id.includes(keyword),
      )
      return { data: results }
    }),
    getById: jest.fn(async (id: string) => {
      return mockMRs.find((m) => m.id === id) || null
    }),
  },
}))

// 模拟 antd Empty
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')
  return {
    ...actual,
    Empty: ({ description }: any) => (
      <div data-testid="empty">{description}</div>
    ),
  }
})

describe('MRFilterDropdown', () => {
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    value: [],
    onChange: jest.fn(),
    placeholder: '搜索MR描述',
    width: 480,
  }

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  /**
   * 测试场景1：基础渲染
   */
  it('应正确渲染双栏布局', () => {
    render(<MRFilterDropdown {...defaultProps} />)

    expect(screen.getByPlaceholderText('搜索MR描述')).toBeInTheDocument()
    expect(screen.getByText('已选MR (0)')).toBeInTheDocument()
    expect(screen.getByText('暂无选中MR')).toBeInTheDocument()
    expect(screen.getByText('输入关键词搜索MR')).toBeInTheDocument()
  })

  /**
   * 测试场景2：搜索触发并显示结果
   */
  it('输入关键词应触发搜索并显示结果', async () => {
    render(<MRFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索MR描述')
    fireEvent.change(input, { target: { value: '性能' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })
  })

  /**
   * 测试场景3：点击左栏选项添加到右栏
   */
  it('点击左栏选项应添加到右栏并触发过滤', async () => {
    render(<MRFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索MR描述')
    fireEvent.change(input, { target: { value: '性能' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('性能优化MR (MR-mr-1)'))

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['mr-1'])
    expect(defaultProps.onChange).toHaveBeenCalledWith(['mr-1'])
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景4：已选项在左栏置灰不可点击
   */
  it('已选项在左栏应置灰且不可重复点击', async () => {
    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['mr-1']}
        value={['mr-1']}
      />,
    )

    const input = screen.getByPlaceholderText('搜索MR描述')
    fireEvent.change(input, { target: { value: '性能' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      const leftColumn = document.querySelector('.mfd-left')
      const leftItem = leftColumn?.querySelector('.mfd-item')
      expect(leftItem).toHaveClass('mfd-item-disabled')
    })

    jest.clearAllMocks()
    const leftColumn = document.querySelector('.mfd-left')
    const leftItem = leftColumn?.querySelector('.mfd-item')
    fireEvent.click(leftItem!)
    expect(defaultProps.onChange).not.toHaveBeenCalled()
  })

  /**
   * 测试场景5：点击右栏删除按钮移除选项
   */
  it('点击右栏删除按钮应移除选项', async () => {
    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['mr-1', 'mr-2']}
        value={['mr-1', 'mr-2']}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })

    const removeButtons = document.querySelectorAll('.mfd-remove')
    expect(removeButtons.length).toBeGreaterThan(0)

    fireEvent.click(removeButtons[0])

    expect(defaultProps.onChange).toHaveBeenCalled()
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景6：清空选项
   */
  it('点击清空选项应清除所有已选', async () => {
    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['mr-1']}
        value={['mr-1']}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })

    const clearLink = document.querySelector('.mfd-clear-link')
    expect(clearLink).toBeInTheDocument()
    fireEvent.click(clearLink!)

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
    expect(defaultProps.onChange).toHaveBeenCalledWith([])
  })

  /**
   * 测试场景7：已选 MR 回填
   */
  it('传入 selectedKeys 时应回填已选 MR 到右栏', async () => {
    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['mr-1']}
        value={['mr-1']}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })
  })

  /**
   * 测试场景8：搜索无结果
   */
  it('搜索无结果时应显示 Empty', async () => {
    render(<MRFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索MR描述')
    fireEvent.change(input, { target: { value: '不存在' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByTestId('empty')).toHaveTextContent('无匹配结果')
    })
  })

  /**
   * 测试场景9：未传入 onChange 时不报错
   */
  it('未传入 onChange 时不应报错', async () => {
    render(
      <MRFilterDropdown
        {...defaultProps}
        onChange={undefined as any}
      />,
    )

    const input = screen.getByPlaceholderText('搜索MR描述')
    await act(async () => {
      fireEvent.change(input, { target: { value: '性能' } })
      jest.advanceTimersByTime(300)
    })

    await waitFor(() => {
      expect(screen.getByText('性能优化MR (MR-mr-1)')).toBeInTheDocument()
    })

    expect(() => {
      fireEvent.click(screen.getByText('性能优化MR (MR-mr-1)'))
    }).not.toThrow()
  })
})
