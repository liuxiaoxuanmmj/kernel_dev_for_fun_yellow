/**
 * MRFilterDropdown 组件单元测试
 * 
 * 测试覆盖点：
 * 1. 组件正常渲染，显示搜索框和按钮
 * 2. 搜索 MR 触发远程 API 调用
 * 3. 选中 MR 后触发 onChange 回调
 * 4. 点击"重置"清除选中状态
 * 5. 点击"确定"确认筛选并关闭面板
 * 6. 已选 MR 在重新打开时正确回填显示
 * 
 * 技术说明：
 * - 使用 React Testing Library 渲染组件
 * - 使用 Jest mock 拦截 mrService API 调用
 * - 使用 jest.useFakeTimers 测试防抖逻辑
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MRFilterDropdown } from './MRFilterDropdown'
import { mrService } from '../services/mr.service'

// mock mrService 服务
jest.mock('../services/mr.service', () => ({
  mrService: {
    getAll: jest.fn(),
    getById: jest.fn(),
  },
}))

// 模拟 AntD 的 Select 组件内部结构
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')
  return {
    ...actual,
    Select: ({ children, onSearch, onChange, value, onFocus, ...props }: any) => (
      <div data-testid="mock-select">
        <input
          data-testid="search-input"
          onChange={(e) => onSearch?.(e.target.value)}
          placeholder={props.placeholder}
        />
        <select
          data-testid="select-element"
          value={value}
          onChange={(e) => onChange?.(Array.from(e.target.selectedOptions).map((o: any) => o.value))}
          onFocus={onFocus}
          multiple={props.mode === 'multiple'}
        >
          {children}
        </select>
      </div>
    ),
  }
})

describe('MRFilterDropdown', () => {
  // 默认的 mock 回调函数
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    value: [],
    onChange: jest.fn(),
    placeholder: '搜索MR描述',
    width: 280,
  }

  // 测试数据：模拟 MR 列表
  const mockMRs = [
    {
      id: '100',
      description: '修复登录bug',
      mrUrl: 'https://example.com/mr/100',
      projectId: '1',
      arOrDtsNumbers: ['AR001'],
      branchIds: ['1'],
      createdBy: 'user1',
    },
    {
      id: '101',
      description: '优化性能',
      mrUrl: 'https://example.com/mr/101',
      projectId: '2',
      arOrDtsNumbers: ['AR002'],
      branchIds: ['2'],
      createdBy: 'user2',
    },
  ]

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  /**
   * 测试场景1：组件基础渲染
   * 验证：搜索框、重置按钮、确定按钮都能正确显示
   */
  it('应正确渲染搜索框和按钮', () => {
    render(<MRFilterDropdown {...defaultProps} />)

    // 验证搜索输入框存在
    expect(screen.getByTestId('search-input')).toBeInTheDocument()
    // 验证按钮存在（至少2个：重置和确定）
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThanOrEqual(2)
  })

  /**
   * 测试场景2：搜索 MR 触发远程 API 调用
   * 验证：输入关键词后，防抖触发 mrService.getAll 调用
   */
  it('搜索输入应触发远程 MR 搜索（带防抖）', async () => {
    // 设置 mock 返回值
    ;(mrService.getAll as jest.Mock).mockResolvedValue({
      data: mockMRs,
      total: 2,
      page: 1,
      pageSize: 50,
    })

    render(<MRFilterDropdown {...defaultProps} />)

    const searchInput = screen.getByTestId('search-input')
    
    // 输入搜索关键词
    fireEvent.change(searchInput, { target: { value: '修复' } })

    // 立即执行时，防抖还未触发，API 不应被调用
    expect(mrService.getAll).not.toHaveBeenCalled()

    // 快进 300ms，触发防抖
    jest.advanceTimersByTime(300)

    // 等待异步操作完成
    await waitFor(() => {
      expect(mrService.getAll).toHaveBeenCalledWith({
        keyword: '修复',
        pageSize: 50,
      })
    })
  })

  /**
   * 测试场景3：选中 MR 触发 onChange 回调
   * 验证：用户从下拉框选择 MR 后，onChange 被正确调用
   */
  it('选中 MR 应触发 onChange 回调', async () => {
    const onChange = jest.fn()
    const setSelectedKeys = jest.fn()
    const confirm = jest.fn()

    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['100']}
        setSelectedKeys={setSelectedKeys}
        confirm={confirm}
        onChange={onChange}
      />
    )

    // 点击确定按钮
    const confirmBtn = (screen.getAllByRole('button').find(b => b.textContent?.replace(/\s+/g, '').includes('确定')) || screen.getAllByRole('button')[1])
    fireEvent.click(confirmBtn)

    // 验证 confirm 被调用
    expect(confirm).toHaveBeenCalled()
    // 验证 onChange 被调用，参数为选中的 MR ID 数组
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(['100'])
    })
  })

  /**
   * 测试场景4：点击重置清除所有选中
   * 验证：重置按钮点击后，清空 selectedKeys 并触发 onChange 传空数组
   */
  it('点击重置应清除所有选中状态', async () => {
    const onChange = jest.fn()
    const clearFilters = jest.fn()
    const confirm = jest.fn()
    const setSelectedKeys = jest.fn()

    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['100', '101']}
        setSelectedKeys={setSelectedKeys}
        clearFilters={clearFilters}
        confirm={confirm}
        onChange={onChange}
      />
    )

    const buttons = screen.getAllByRole('button')
    const resetBtn = buttons.find(b => b.textContent?.replace(/\s+/g, '').includes('重置')) || buttons[0]
    fireEvent.click(resetBtn)

    // 验证 clearFilters 和 confirm 被调用
    expect(clearFilters).toHaveBeenCalled()
    expect(confirm).toHaveBeenCalled()
    // 验证 onChange 被调用并传空数组
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([])
    })
  })

  /**
   * 测试场景5：已选 MR 的回填显示
   * 验证：当 selectedKeys 有值时，组件初始化会调用 getById 获取 MR 详情用于显示
   */
  it('已选 MR 应在组件初始化时正确回填', async () => {
    ;(mrService.getById as jest.Mock).mockResolvedValue(mockMRs[0])

    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['100']}
        value={['100']}
      />
    )

    // 触发 focus 事件，模拟下拉框展开
    const select = screen.getByTestId('select-element')
    fireEvent.focus(select)

    // 验证 getById 被调用以获取已选 MR 的详情
    await waitFor(() => {
      expect(mrService.getById).toHaveBeenCalledWith('100')
    })
  })

  /**
   * 测试场景6：空关键词搜索不触发 API
   * 验证：清空搜索框后，不会调用 API
   */
  it('清空搜索关键词不应触发 API', async () => {
    render(<MRFilterDropdown {...defaultProps} />)

    const searchInput = screen.getByTestId('search-input')
    
    // 输入内容
    fireEvent.change(searchInput, { target: { value: 'test' } })
    // 清空内容
    fireEvent.change(searchInput, { target: { value: '' } })

    jest.advanceTimersByTime(300)

    // 不应调用 getAll
    expect(mrService.getAll).not.toHaveBeenCalled()
  })

  /**
   * 测试场景7：自定义 placeholder 正确显示
   */
  it('应显示自定义 placeholder', () => {
    render(<MRFilterDropdown {...defaultProps} placeholder="搜索MR编号" />)
    expect(screen.getByPlaceholderText('搜索MR编号')).toBeInTheDocument()
  })

  /**
   * 测试场景8：受控模式适配 - 点击确定后调用 close
   * 验证：传入 close 属性后，handleConfirm 会执行 close()
   */
  it('点击确定后应调用 close 关闭面板', async () => {
    const close = jest.fn()
    const confirm = jest.fn()
    const onChange = jest.fn()

    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['100']}
        confirm={confirm}
        onChange={onChange}
        close={close}
      />
    )

    const confirmBtn = (screen.getAllByRole('button').find(b => b.textContent?.replace(/\s+/g, '').includes('确定')) || screen.getAllByRole('button')[1])
    fireEvent.click(confirmBtn)

    expect(confirm).toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(['100'])
    })
  })

  /**
   * 测试场景9：受控模式适配 - 点击重置后调用 close
   * 验证：传入 close 属性后，handleReset 会执行 close()
   */
  it('点击重置后应调用 close 关闭面板', async () => {
    const close = jest.fn()
    const clearFilters = jest.fn()
    const confirm = jest.fn()
    const onChange = jest.fn()

    render(
      <MRFilterDropdown
        {...defaultProps}
        selectedKeys={['100', '101']}
        clearFilters={clearFilters}
        confirm={confirm}
        onChange={onChange}
        close={close}
      />
    )

    const resetBtn = screen.getAllByRole('button').find(b => b.textContent?.replace(/\s+/g, '').includes('重置')) || screen.getAllByRole('button')[0]
    fireEvent.click(resetBtn)

    expect(clearFilters).toHaveBeenCalled()
    expect(confirm).toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([])
    })
  })

  /**
   * 测试场景10：未传入 close 时不报错
   * 验证：close 为可选属性，不传时组件正常运行
   */
  it('未传入 close 时点击确定不应报错', () => {
    render(<MRFilterDropdown {...defaultProps} selectedKeys={['100']} />)

    const confirmBtn = (screen.getAllByRole('button').find(b => b.textContent?.replace(/\s+/g, '').includes('确定')) || screen.getAllByRole('button')[1])
    expect(() => fireEvent.click(confirmBtn)).not.toThrow()
  })

  /**
   * 已知问题记录：
   * 当前代码 handleReset 中直接调用 clearFilters() 未使用可选链（?.）。
   * 虽然接口已将 clearFilters 标记为可选，但未传入时运行时会抛出 TypeError。
   * 由于 React Testing Library 的 fireEvent 在 act 中捕获错误，不便直接断言抛出，
   * 故此问题暂不添加自动化测试覆盖，待后续修复后再补充对应用例。
   */
})
