/**
 * MultiSelectFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染搜索框、选项列表、Checkbox
 * 2. 点击选项行/Checkbox 立即触发 setSelectedKeys + confirm + onChange
 * 3. 搜索过滤选项（本地模糊搜索）
 * 4. 已选数量提示与清空链接
 * 5. 无匹配结果展示 Empty
 * 6. 多选状态正确维护
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { MultiSelectFilterDropdown } from './MultiSelectFilterDropdown'

// 模拟 antd Empty 组件
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')
  return {
    ...actual,
    Empty: ({ description }: any) => <div data-testid="empty">{description}</div>,
  }
})

describe('MultiSelectFilterDropdown', () => {
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    placeholder: '搜索项目',
    options: [
      { label: '项目A', value: 'A' },
      { label: '项目B', value: 'B' },
      { label: '性能优化', value: 'PERF' },
    ],
    width: 260,
    maxHeight: 280,
    onChange: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * 测试场景1：基础渲染
   * 验证：搜索框、选项行、Checkbox 均正确渲染
   */
  it('应正确渲染搜索框和选项列表', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    expect(screen.getByPlaceholderText('搜索项目')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(screen.getByText('项目A')).toBeInTheDocument()
    expect(screen.getByText('项目B')).toBeInTheDocument()
    expect(screen.getByText('性能优化')).toBeInTheDocument()
  })

  /**
   * 测试场景2：点击选项行立即触发过滤
   * 验证：setSelectedKeys -> onChange 依次调用，但不调用 confirm（保持面板打开）
   */
  it('点击选项行应立即触发过滤回调且不关闭面板', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    // 点击"项目A"所在行
    const optionA = screen.getByText('项目A').closest('.msfd-option-row')
    fireEvent.click(optionA!)

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['A'])
    expect(defaultProps.onChange).toHaveBeenCalledWith(['A'])
    // confirm 不应被调用，否则面板会关闭，不利于连续多选
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景3：点击 Checkbox 也能触发过滤
   */
  it('点击 Checkbox 也应触发过滤', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[1]) // 点击"项目B"的 Checkbox

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['B'])
    expect(defaultProps.onChange).toHaveBeenCalledWith(['B'])
    // confirm 不应被调用，保持面板打开
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景4：多选状态正确维护
   * 验证：连续勾选多个选项，onChange 收到合并后的值
   *
   * 注意：需要 rerender 更新 selectedKeys，模拟真实使用中
   * setSelectedKeys 更新后 props 同步的过程。
   */
  it('连续勾选多个选项应维护多选状态', () => {
    const { rerender } = render(<MultiSelectFilterDropdown {...defaultProps} />)

    const optionA = screen.getByText('项目A').closest('.msfd-option-row')
    fireEvent.click(optionA!)
    expect(defaultProps.onChange).toHaveBeenCalledWith(['A'])

    // 模拟 props 更新：setSelectedKeys 后 selectedKeys 变为 ['A']
    rerender(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['A']}
      />
    )

    const optionB = screen.getByText('项目B').closest('.msfd-option-row')
    fireEvent.click(optionB!)
    expect(defaultProps.onChange).toHaveBeenLastCalledWith(['A', 'B'])
  })

  /**
   * 测试场景5：取消勾选应从选中列表移除
   */
  it('再次点击已选项应取消勾选', () => {
    render(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['A', 'B']}
      />
    )

    const optionA = screen.getByText('项目A').closest('.msfd-option-row')
    fireEvent.click(optionA!)

    expect(defaultProps.onChange).toHaveBeenCalledWith(['B'])
  })

  /**
   * 测试场景6：搜索过滤选项
   * 验证：输入搜索词后只显示匹配项
   */
  it('搜索框应支持本地模糊过滤', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText('搜索项目')
    fireEvent.change(searchInput, { target: { value: '性能' } })

    // 搜索后应只剩"性能优化"一项
    expect(screen.getByText('性能优化')).toBeInTheDocument()
    expect(screen.queryByText('项目A')).not.toBeInTheDocument()
    expect(screen.queryByText('项目B')).not.toBeInTheDocument()
  })

  /**
   * 测试场景7：无匹配结果展示 Empty
   */
  it('搜索无结果时应显示 Empty', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText('搜索项目')
    fireEvent.change(searchInput, { target: { value: '不存在的项目' } })

    expect(screen.getByTestId('empty')).toHaveTextContent('无匹配结果')
  })

  /**
   * 测试场景8：已选数量提示始终显示，清空链接有条件显示
   */
  it('已选数量提示始终显示，清空链接仅在已选时显示', () => {
    // 未选时：显示"已选 0 项"，不显示清空
    const { rerender } = render(<MultiSelectFilterDropdown {...defaultProps} />)
    expect(screen.getByText('已选 0 项')).toBeInTheDocument()
    expect(screen.queryByText('清空选项')).not.toBeInTheDocument()

    // 已选时：显示数量 + 清空链接
    rerender(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['A', 'B']}
      />
    )
    expect(screen.getByText('已选 2 项')).toBeInTheDocument()
    expect(screen.getByText('清空选项')).toBeInTheDocument()
  })

  /**
   * 测试场景9：点击清空应清除所有选中
   * 验证：clearFilters -> onChange([])，不调用 confirm（保持面板打开）
   */
  it('点击清空应清除所有选中并触发过滤', () => {
    render(
      <MultiSelectFilterDropdown
        {...defaultProps}
        selectedKeys={['A', 'B']}
      />
    )

    fireEvent.click(screen.getByText('清空选项'))

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.onChange).toHaveBeenCalledWith([])
    // confirm 不应被调用，保持面板打开
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景10：无回调时不报错
   */
  it('未传入 onChange 时不应报错', () => {
    const { container } = render(
      <MultiSelectFilterDropdown
        {...defaultProps}
        onChange={undefined}
      />
    )

    expect(() => {
      const option = container.querySelector('.msfd-option-row')
      fireEvent.click(option!)
    }).not.toThrow()
  })

  /**
   * 测试场景11：支持隐藏搜索框
   */
  it('showSearch=false 时应隐藏搜索框', () => {
    render(<MultiSelectFilterDropdown {...defaultProps} showSearch={false} />)

    expect(screen.queryByPlaceholderText('搜索项目')).not.toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  })
})
