/**
 * TextFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染输入框、重置/确定按钮
 * 2. 输入文本后正确调用 setSelectedKeys
 * 3. 回车键快捷确认：调用 confirm、onConfirm、close
 * 4. 点击确定：调用 confirm、onConfirm、close
 * 5. 点击重置：调用 clearFilters、confirm、onReset、close
 * 6. placeholder 自定义显示
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { TextFilterDropdown } from './TextFilterDropdown'

describe('TextFilterDropdown', () => {
  // 默认 mock 属性
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    close: jest.fn(),
    placeholder: '请输入关键字',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * 测试场景1：基础渲染
   * 验证：Input、重置按钮、确定按钮均存在
   */
  it('应正确渲染输入框和按钮', () => {
    render(<TextFilterDropdown {...defaultProps} />)

    expect(screen.getByPlaceholderText('请输入关键字')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button')
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))).toBe(true)
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))).toBe(true)
  })

  /**
   * 测试场景2：输入文本同步到 selectedKeys
   * 验证：onChange 后 setSelectedKeys 被调用，传数组 [value]
   */
  it('输入文本应同步到 selectedKeys', () => {
    render(<TextFilterDropdown {...defaultProps} />)

    const input = screen.getByPlaceholderText('请输入关键字')
    fireEvent.change(input, { target: { value: '测试文本' } })

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['测试文本'])
  })

  /**
   * 测试场景3：清空输入时 selectedKeys 为空数组
   * 验证：输入空字符串后 setSelectedKeys 被调用传 []
   */
  it('清空输入应将 selectedKeys 设为空数组', () => {
    render(<TextFilterDropdown {...defaultProps} selectedKeys={['已有值']} />)

    const input = screen.getByDisplayValue('已有值')
    fireEvent.change(input, { target: { value: '' } })

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
  })

  /**
   * 测试场景4：回车键确认
   * 验证：按下 Enter 后依次调用 confirm -> onConfirm -> close
   */
  it('按下回车应触发 confirm、onConfirm 和 close', () => {
    const onConfirm = jest.fn()
    render(
      <TextFilterDropdown
        {...defaultProps}
        selectedKeys={['关键字']}
        onConfirm={onConfirm}
      />
    )

    const input = screen.getByDisplayValue('关键字')
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })

    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(onConfirm).toHaveBeenCalledWith('关键字')
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景5：点击确定按钮
   * 验证：confirm、onConfirm、close 被正确调用
   */
  it('点击确定按钮应触发 confirm、onConfirm 和 close', () => {
    const onConfirm = jest.fn()
    render(
      <TextFilterDropdown
        {...defaultProps}
        selectedKeys={['筛选值']}
        onConfirm={onConfirm}
      />
    )

    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)

    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(onConfirm).toHaveBeenCalledWith('筛选值')
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景6：点击重置按钮
   * 验证：clearFilters -> confirm -> onReset -> close 依次调用
   */
  it('点击重置按钮应触发 clearFilters、confirm、onReset 和 close', () => {
    const onReset = jest.fn()
    render(
      <TextFilterDropdown
        {...defaultProps}
        selectedKeys={['已有值']}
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
   * 测试场景7：自定义 placeholder
   * 验证：传入的 placeholder 正确显示在 Input 上
   */
  it('应支持自定义 placeholder', () => {
    render(<TextFilterDropdown {...defaultProps} placeholder="搜索工号" />)
    expect(screen.getByPlaceholderText('搜索工号')).toBeInTheDocument()
  })

  /**
   * 测试场景8：无回调时不报错
   * 验证：未传入 onConfirm / onReset 时点击按钮不会抛异常
   */
  it('未传入 onConfirm 和 onReset 时不应报错', () => {
    render(<TextFilterDropdown {...defaultProps} />)

    expect(() => {
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))!)
    }).not.toThrow()
  })
})
