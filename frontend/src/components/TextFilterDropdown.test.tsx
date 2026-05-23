/**
 * TextFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染输入框
 * 2. 输入 ≥2 字符后 debounce 触发 onChange 并关闭面板
 * 3. 输入 <2 字符不触发
 * 4. 点击 allowClear 清空立即触发 onChange('') 并关闭面板
 * 5. 未传入 onChange 时不报错
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { TextFilterDropdown } from './TextFilterDropdown'

describe('TextFilterDropdown', () => {
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    placeholder: '搜索工号（≥2字自动搜索）',
    width: 200,
    onChange: jest.fn(),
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
  it('应正确渲染输入框', () => {
    render(<TextFilterDropdown {...defaultProps} />)

    expect(screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')).toBeInTheDocument()
  })

  /**
   * 测试场景2：输入 ≥2 字符后 debounce 触发过滤并关闭面板
   */
  it('输入 ≥2 字符后应 debounce 触发 onChange 并关闭面板', async () => {
    render(<TextFilterDropdown {...defaultProps} debounceMs={300} />)

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')
    fireEvent.change(input, { target: { value: 'ab' } })

    // 立即检查：不应触发
    expect(defaultProps.onChange).not.toHaveBeenCalled()

    // 快进 300ms
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith(['ab'])
      expect(defaultProps.onChange).toHaveBeenCalledWith('ab')
      expect(defaultProps.confirm).toHaveBeenCalled()
    })
  })

  /**
   * 测试场景3：输入 <2 字符不触发
   */
  it('输入 <2 字符不应触发 onChange', () => {
    render(<TextFilterDropdown {...defaultProps} debounceMs={300} />)

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')
    fireEvent.change(input, { target: { value: 'a' } })

    // 快进 300ms
    jest.advanceTimersByTime(300)

    expect(defaultProps.onChange).not.toHaveBeenCalled()
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景4：输入过程中继续输入会重置 timer
   */
  it('继续输入应重置 debounce timer', async () => {
    render(<TextFilterDropdown {...defaultProps} debounceMs={300} />)

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')
    fireEvent.change(input, { target: { value: 'ab' } })

    // 150ms 后继续输入
    jest.advanceTimersByTime(150)
    fireEvent.change(input, { target: { value: 'abc' } })

    // 再快进 150ms（总共 300ms 从第一次输入，但第二次输入重置了 timer）
    jest.advanceTimersByTime(150)

    // 此时不应触发，因为 timer 被重置了
    expect(defaultProps.onChange).not.toHaveBeenCalled()

    // 再快进 300ms（从第二次输入开始）
    jest.advanceTimersByTime(300)

    await waitFor(() => {
      expect(defaultProps.onChange).toHaveBeenCalledWith('abc')
    })
  })

  /**
   * 测试场景5：点击 allowClear 清空立即触发 onChange('') 并关闭面板
   */
  it('清空输入应触发 onChange(空字符串) 并关闭面板', () => {
    render(
      <TextFilterDropdown
        {...defaultProps}
        selectedKeys={['test123']}
      />,
    )

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）') as HTMLInputElement
    expect(input.value).toBe('test123')

    // 模拟清空输入（allowClear 的行为）
    fireEvent.change(input, { target: { value: '' } })

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
    expect(defaultProps.onChange).toHaveBeenCalledWith('')
    expect(defaultProps.confirm).toHaveBeenCalled()
  })

  /**
   * 测试场景6：未传入 onChange 时不报错
   */
  it('未传入 onChange 时不应报错', () => {
    render(
      <TextFilterDropdown
        {...defaultProps}
        onChange={undefined as any}
      />,
    )

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')

    expect(() => {
      fireEvent.change(input, { target: { value: 'ab' } })
      jest.advanceTimersByTime(300)
    }).not.toThrow()
  })

  /**
   * 测试场景7：中文输入法合成期间不触发搜索
   */
  it('中文输入法合成期间不应触发搜索', () => {
    render(<TextFilterDropdown {...defaultProps} debounceMs={300} />)

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')

    // 模拟输入法合成开始
    fireEvent.compositionStart(input)

    // 输入拼音（模拟中文输入法过程中的 change 事件）
    fireEvent.change(input, { target: { value: 'ceshi' } })

    // 快进 300ms
    jest.advanceTimersByTime(300)

    // 合成期间不应触发搜索
    expect(defaultProps.onChange).not.toHaveBeenCalled()
    expect(defaultProps.confirm).not.toHaveBeenCalled()
  })

  /**
   * 测试场景8：中文输入法合成结束后触发搜索
   */
  it('中文输入法合成结束后应触发搜索', async () => {
    render(<TextFilterDropdown {...defaultProps} debounceMs={300} />)

    const input = screen.getByPlaceholderText('搜索工号（≥2字自动搜索）')

    // 模拟输入法合成开始
    fireEvent.compositionStart(input)

    // 输入拼音
    fireEvent.change(input, { target: { value: 'ceshi' } })

    // 模拟输入法合成结束（用户选择了汉字）
    fireEvent.compositionEnd(input)

    // 合成结束时立即触发搜索（因为值已满足 minLength）
    await waitFor(() => {
      expect(defaultProps.onChange).toHaveBeenCalledWith('ceshi')
      expect(defaultProps.confirm).toHaveBeenCalled()
    })
  })
})
