/**
 * MultiSelectFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染 Select、重置/确定按钮
 * 2. 选择选项后正确调用 setSelectedKeys
 * 3. 点击确定：调用 confirm、onConfirm、close
 * 4. 点击重置：调用 clearFilters、confirm、onReset、close
 * 5. maxTagCount=1 折叠标签行为（通过 style/class 断言）
 * 6. placeholder、options 自定义
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { MultiSelectFilterDropdown } from './MultiSelectFilterDropdown'

// 模拟 AntD Select 组件，简化测试
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')

  const MockSelect = ({ children, onChange, value, placeholder, mode, maxTagCount, ...props }: any) => (
    <div data-testid="mock-select">
      <select
        data-testid="select-element"
        value={value || []}
        onChange={(e) =>
          onChange?.(Array.from(e.target.selectedOptions).map((o: any) => o.value))
        }
        multiple={mode === 'multiple'}
      >
        {children}
      </select>
      <span data-testid="max-tag-count">{maxTagCount}</span>
      <span data-testid="placeholder">{placeholder}</span>
    </div>
  )
  // 为 MockSelect 添加 Option 子组件，避免 MultiSelectFilterDropdown 中 Select.Option 为 undefined
  ;(MockSelect as any).Option = ({ children, value }: any) => <option value={value}>{children}</option>

  return {
    ...actual,
    Select: MockSelect,
  }
})

describe('MultiSelectFilterDropdown', () => {
  // 默认 mock 属性
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    close: jest.fn(),
    placeholder: '请选择状态',
    options: [
      { label: '待处理', value: 'PENDING' },
      { label: '已通过', value: 'APPROVED' },
      { label: '已拒绝', value: 'REJECTED' },
    ],
    width: 260,
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * 测试场景1：基础渲染
   * 验证：Select 元素、重置按钮、确定按钮均存在
   */
  it('应正确渲染 Select 和按钮', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    expect(screen.getByTestId('select-element')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button')
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))).toBe(true)
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))).toBe(true)
  })

  /**
   * 测试场景2：选项渲染
   * 验证：options 中的选项正确渲染为 Select.Option
   */
  it('应正确渲染传入的选项列表', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(3)
    expect(options[0]).toHaveTextContent('待处理')
    expect(options[1]).toHaveValue('APPROVED')
    expect(options[2]).toHaveValue('REJECTED')
  })

  /**
   * 测试场景3：选择选项后同步到 selectedKeys
   * 验证：onChange 后 setSelectedKeys 被调用
   */
  it('选择选项应同步到 selectedKeys', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    const select = screen.getByTestId('select-element') as HTMLSelectElement
    const options = select.querySelectorAll('option')
    // 模拟多选：选中前两个选项
    ;(options[0] as HTMLOptionElement).selected = true
    ;(options[1] as HTMLOptionElement).selected = true
    fireEvent.change(select)

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['PENDING', 'APPROVED'])
  })

  /**
   * 测试场景4：点击确定按钮
   * 验证：confirm -> onConfirm -> close 依次调用，参数为当前选中值
   */
  it('点击确定按钮应触发 confirm、onConfirm 和 close', () => {
    const onConfirm = jest.fn()
    render(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['PENDING']}
        onConfirm={onConfirm}
      />
    )

    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)

    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(onConfirm).toHaveBeenCalledWith(['PENDING'])
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景5：点击重置按钮
   * 验证：clearFilters -> confirm -> onReset -> close 依次调用
   */
  it('点击重置按钮应触发 clearFilters、confirm、onReset 和 close', () => {
    const onReset = jest.fn()
    render(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['PENDING', 'APPROVED']}
        onReset={onReset}
      />
    )

    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))!)

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(onReset).toHaveBeenCalled()
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景6：maxTagCount 配置
   * 验证：Select 的 maxTagCount 被设为 1，用于折叠过多标签
   */
  it('应设置 maxTagCount 为 1 以折叠标签', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)
    expect(screen.getByTestId('max-tag-count')).toHaveTextContent('1')
  })

  /**
   * 测试场景7：自定义 placeholder 和宽度
   * 验证：placeholder 正确透传给 Select
   */
  it('应支持自定义 placeholder', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} placeholder="选择角色" />)
    expect(screen.getByTestId('placeholder')).toHaveTextContent('选择角色')
  })

  /**
   * 测试场景8：无回调时不报错
   * 验证：未传入 onConfirm / onReset 时点击按钮不会抛异常
   */
  it('未传入 onConfirm 和 onReset 时不应报错', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    expect(() => {
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))!)
    }).not.toThrow()
  })
})
