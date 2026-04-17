/**
 * useControlledFilterColumn Hook 单元测试
 *
 * 测试覆盖点：
 * 1. 初始状态：filterDropdownOpen 为 false
 * 2. 点击筛选图标：toggle 切换 open 状态
 * 3. 调用 close()：filterDropdownOpen 变为 false
 * 4. onFilterDropdownOpenChange 在 nextOpen=true 时打开，在 nextOpen=false 时忽略（核心行为）
 * 5. filterDropdown 正确注入 close 方法到 renderContent
 * 6. filterIcon 点击阻止事件冒泡并切换状态
 */

import React from 'react'
import { renderHook, act } from '@testing-library/react'
import { render, screen, fireEvent } from '@testing-library/react'
import { useControlledFilterColumn } from './useControlledFilterColumn'

describe('useControlledFilterColumn', () => {
  /**
   * 测试场景1：初始化状态验证
   * 验证：刚渲染时 filterDropdownOpen 应为 false
   */
  it('初始状态 filterDropdownOpen 应为 false', () => {
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: null,
        filterIcon: <span>icon</span>,
        renderContent: () => <div>content</div>,
      })
    )

    expect(result.current.filterDropdownOpen).toBe(false)
    expect(result.current.filteredValue).toBeNull()
  })

  /**
   * 测试场景2：点击筛选图标切换状态
   * 验证：filterIcon 被点击后 open 状态应在 true/false 之间切换
   */
  it('点击筛选图标应切换 filterDropdownOpen 状态', () => {
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: null,
        filterIcon: <span data-testid="filter-icon">icon</span>,
        renderContent: () => <div>content</div>,
      })
    )

    // 渲染 filterIcon 并模拟点击
    const { container } = render(<>{result.current.filterIcon()}</>)
    const iconSpan = container.querySelector('span')
    expect(iconSpan).toBeInTheDocument()

    // 第一次点击：打开
    fireEvent.click(iconSpan!)
    expect(result.current.filterDropdownOpen).toBe(true)

    // 第二次点击：关闭
    fireEvent.click(iconSpan!)
    expect(result.current.filterDropdownOpen).toBe(false)
  })

  /**
   * 测试场景3：点击外部不自动关闭（核心行为）
   * 验证：onFilterDropdownOpenChange 在 nextOpen=false 时忽略，保持状态不变
   */
  it('点击面板外部不应自动关闭下拉框', () => {
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: null,
        filterIcon: <span>icon</span>,
        renderContent: () => <div>content</div>,
      })
    )

    // 先打开
    act(() => {
      result.current.onFilterDropdownOpenChange(true)
    })
    expect(result.current.filterDropdownOpen).toBe(true)

    // 模拟 antd 因点击外部触发的关闭事件
    act(() => {
      result.current.onFilterDropdownOpenChange(false)
    })
    // 关键断言：状态应保持为 true，不被关闭
    expect(result.current.filterDropdownOpen).toBe(true)
  })

  /**
   * 测试场景4：close() 主动关闭下拉框
   * 验证：子组件调用 close 后状态变为 false
   */
  it('调用 close() 应主动关闭下拉框', () => {
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: null,
        filterIcon: <span>icon</span>,
        renderContent: ({ close }) => (
          <button data-testid="close-btn" onClick={close}>
            关闭
          </button>
        ),
      })
    )

    // 先打开
    act(() => {
      result.current.onFilterDropdownOpenChange(true)
    })
    expect(result.current.filterDropdownOpen).toBe(true)

    // 渲染 filterDropdown 并点击内部的关闭按钮
    render(<>{result.current.filterDropdown({ setSelectedKeys: jest.fn(), selectedKeys: [], confirm: jest.fn() })}</>)
    fireEvent.click(screen.getByTestId('close-btn'))

    expect(result.current.filterDropdownOpen).toBe(false)
  })

  /**
   * 测试场景5：filterIcon 点击阻止事件冒泡
   * 验证：点击图标时父元素不应收到点击事件（间接证明调用了 e.stopPropagation）
   */
  it('filterIcon 点击应阻止事件冒泡', () => {
    const parentClick = jest.fn()
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: null,
        filterIcon: <span>icon</span>,
        renderContent: () => <div>content</div>,
      })
    )

    const { container } = render(
      <div onClick={parentClick}>{result.current.filterIcon()}</div>
    )
    const iconSpan = container.querySelector('span')

    fireEvent.click(iconSpan!)
    expect(parentClick).not.toHaveBeenCalled()
  })

  /**
   * 测试场景6：filteredValue 正确透传
   * 验证：传入的 filteredValue 原样返回
   */
  it('filteredValue 应正确透传', () => {
    const { result } = renderHook(() =>
      useControlledFilterColumn({
        filteredValue: ['value1', 'value2'],
        filterIcon: <span>icon</span>,
        renderContent: () => <div>content</div>,
      })
    )

    expect(result.current.filteredValue).toEqual(['value1', 'value2'])
  })
})
