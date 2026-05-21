/**
 * UserFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染双栏布局（左栏搜索+候选，右栏已选）
 * 2. 搜索输入 ≥2 字符触发远程搜索
 * 3. 点击左栏选项添加到右栏，触发 onChange
 * 4. 已选项在左栏置灰不可点击
 * 5. 点击右栏删除按钮移除选项，触发 onChange
 * 6. 清空选项功能
 * 7. 已选用户回填（selectedKeys 变化时加载详情）
 * 8. 空状态展示
 */

import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { UserFilterDropdown } from './UserFilterDropdown'

// 模拟用户服务
const mockUsers = [
  { email: 'zhangsan@test.com', username: '张三', id: '10086' },
  { email: 'lisi@test.com', username: '李四', id: '10087' },
  { email: 'wangwu@test.com', username: '王五', id: '10088' },
]

jest.mock('../services/users.service', () => ({
  usersService: {
    getAll: jest.fn(async ({ keyword }: { keyword: string }) => {
      // 模拟搜索：匹配 username、id 或 email
      const results = mockUsers.filter(
        (u) =>
          u.username.includes(keyword) ||
          u.id.includes(keyword) ||
          u.email.includes(keyword),
      )
      return { data: results }
    }),
  },
}))

// 模拟 antd Empty
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')
  return {
    ...actual,
    Empty: ({ description }: any) => <div data-testid="empty">{description}</div>,
  }
})

describe('UserFilterDropdown', () => {
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    value: [],
    onChange: jest.fn(),
    placeholder: '搜索姓名或工号',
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
   * 验证：左栏搜索框、右栏标题、空状态均正确渲染
   */
  it('应正确渲染双栏布局', () => {
    render(<UserFilterDropdown {...defaultProps} />)

    expect(screen.getByPlaceholderText('搜索姓名或工号')).toBeInTheDocument()
    expect(screen.getByText('已选用户 (0)')).toBeInTheDocument()
    expect(screen.getByText('暂无选中用户')).toBeInTheDocument()
    expect(screen.getByText('输入关键词搜索用户')).toBeInTheDocument()
  })

  /**
   * 测试场景2：搜索触发规则
   * 验证：< 2 字符不触发搜索，≥ 2 字符 300ms 防抖后触发
   */
  it('输入小于2个字符不应触发搜索', () => {
    render(<UserFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    fireEvent.change(input, { target: { value: '张' } })

    expect(screen.getByText('输入至少 2 个字符开始搜索')).toBeInTheDocument()
  })

  /**
   * 测试场景3：搜索触发并显示结果
   * 验证：≥2 字符触发搜索，结果显示在左栏
   */
  it('输入≥2个字符应触发搜索并显示结果', async () => {
    render(<UserFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    fireEvent.change(input, { target: { value: '张三' } })

    // 快进 300ms 防抖
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })
  })

  /**
   * 测试场景4：点击左栏选项添加到右栏
   * 验证：setSelectedKeys -> setSelectedUsers -> onChange 依次调用
   * confirm 不应被调用（保持面板打开）
   */
  it('点击左栏选项应添加到右栏并触发过滤', async () => {
    render(<UserFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    fireEvent.change(input, { target: { value: '张三' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('张三 10086'))

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['zhangsan@test.com'])
    expect(defaultProps.onChange).toHaveBeenCalledWith(['zhangsan@test.com'])
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景5：已选项在左栏置灰不可点击
   * 验证：已选中的用户左栏显示置灰样式，再次点击不触发选择
   */
  it('已选项在左栏应置灰且不可重复点击', async () => {
    render(
      <UserFilterDropdown
        {...defaultProps}
        selectedKeys={['zhangsan@test.com']}
        value={['zhangsan@test.com']}
      />
    )

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    fireEvent.change(input, { target: { value: '张三' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      // 左栏中应有两个"张三 10086"（一个在搜索结果，一个在已选）
      // 选择左栏（ufd-left）中的项检查是否置灰
      const leftColumn = document.querySelector('.ufd-left')
      const leftItem = leftColumn?.querySelector('.ufd-item')
      expect(leftItem).toHaveClass('ufd-item-disabled')
    })

    // 再次点击左栏置灰项不应触发 onChange
    jest.clearAllMocks()
    const leftColumn = document.querySelector('.ufd-left')
    const leftItem = leftColumn?.querySelector('.ufd-item')
    fireEvent.click(leftItem!)
    expect(defaultProps.onChange).not.toHaveBeenCalled()
  })

  /**
   * 测试场景6：点击右栏删除按钮移除选项
   * 验证：从右栏移除，触发 onChange，不调用 confirm
   */
  it('点击右栏删除按钮应移除选项', async () => {
    const { rerender } = render(
      <UserFilterDropdown
        {...defaultProps}
        selectedKeys={['zhangsan@test.com', 'lisi@test.com']}
        value={['zhangsan@test.com', 'lisi@test.com']}
      />
    )

    // 等待已选用户加载
    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })

    // 模拟后端加载已选用户详情后 selectedUsers 更新
    // 这里通过 rerender 模拟 props 更新后的状态
    rerender(
      <UserFilterDropdown
        {...defaultProps}
        selectedKeys={['zhangsan@test.com', 'lisi@test.com']}
        value={['zhangsan@test.com', 'lisi@test.com']}
      />
    )

    // 找到删除按钮并点击（CloseOutlined 渲染为 svg）
    const removeButtons = document.querySelectorAll('.ufd-remove')
    expect(removeButtons.length).toBeGreaterThan(0)

    fireEvent.click(removeButtons[0])

    expect(defaultProps.onChange).toHaveBeenCalled()
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景7：清空选项
   * 验证：clearFilters -> setSelectedKeys([]) -> onChange([])
   */
  it('点击清空选项应清除所有已选', async () => {
    render(
      <UserFilterDropdown
        {...defaultProps}
        selectedKeys={['zhangsan@test.com']}
        value={['zhangsan@test.com']}
      />
    )

    // 等待已选用户加载到右栏，清空选项才会显示
    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })

    const clearLink = document.querySelector('.ufd-clear-link')
    expect(clearLink).toBeInTheDocument()
    fireEvent.click(clearLink!)

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
    expect(defaultProps.onChange).toHaveBeenCalledWith([])
  })

  /**
   * 测试场景8：已选用户回填
   * 验证：selectedKeys 传入时，右栏应加载并显示用户详情
   */
  it('传入 selectedKeys 时应回填已选用户到右栏', async () => {
    render(
      <UserFilterDropdown
        {...defaultProps}
        selectedKeys={['zhangsan@test.com']}
        value={['zhangsan@test.com']}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })
  })

  /**
   * 测试场景9：搜索无结果
   */
  it('搜索无结果时应显示 Empty', async () => {
    render(<UserFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    fireEvent.change(input, { target: { value: '不存在' } })
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(screen.getByTestId('empty')).toHaveTextContent('无匹配结果')
    })
  })

  /**
   * 测试场景10：未传入 onChange 时不报错
   */
  it('未传入 onChange 时不应报错', async () => {
    const { container } = render(
      <UserFilterDropdown
        {...defaultProps}
        onChange={undefined as any}
      />
    )

    const input = screen.getByPlaceholderText('搜索姓名或工号')
    await act(async () => {
      fireEvent.change(input, { target: { value: '张三' } })
      jest.advanceTimersByTime(300)
    })

    await waitFor(() => {
      expect(screen.getByText('张三 10086')).toBeInTheDocument()
    })

    expect(() => {
      fireEvent.click(screen.getByText('张三 10086'))
    }).not.toThrow()
  })
})
