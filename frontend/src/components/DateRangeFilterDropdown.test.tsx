/**
 * DateRangeFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染 RangePicker、重置/确定按钮
 * 2. 选择日期范围（默认 dateOnly=false）：结束日期自动 endOf('day')，输出 ISO 字符串
 * 3. dateOnly=true：输出纯日期字符串 YYYY-MM-DD
 * 4. 清空日期：setSelectedKeys 被传空数组
 * 5. 点击确定：confirm -> onConfirm -> close
 * 6. 点击重置：clearFilters -> confirm -> onReset -> close
 * 7. placeholder、format、showTime 正确透传
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { DateRangeFilterDropdown } from './DateRangeFilterDropdown'

// 取消 setupTests.ts 中对 dayjs 的全局 mock，使用真实 dayjs 实例
jest.unmock('dayjs')
import dayjs from 'dayjs'

// 模拟 AntD DatePicker.RangePicker，使用真实 dayjs 对象触发 onChange
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')
  return {
    ...actual,
    DatePicker: {
      ...actual.DatePicker,
      RangePicker: ({ value, onChange, placeholder, showTime, format }: any) => {
        return (
          <div data-testid="mock-range-picker">
            <input data-testid="range-start" value={value ? value[0]?.toISOString?.() || value[0] : ''} readOnly />
            <input data-testid="range-end" value={value ? value[1]?.toISOString?.() || value[1] : ''} readOnly />
            <button
              data-testid="range-select"
              onClick={() => {
                // 模拟用户选择了 2026-04-01 至 2026-04-02
                onChange?.([dayjs('2026-04-01T00:00:00.000Z'), dayjs('2026-04-02T00:00:00.000Z')])
              }}
            >
              模拟选择日期
            </button>
            <button data-testid="range-clear" onClick={() => onChange?.(null)}>
              清空
            </button>
            <span data-testid="range-placeholder">{JSON.stringify(placeholder)}</span>
            <span data-testid="range-showTime">{String(showTime)}</span>
            <span data-testid="range-format">{format}</span>
          </div>
        )
      },
    },
  }
})

describe('DateRangeFilterDropdown', () => {
  // 默认 mock 属性
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    close: jest.fn(),
    placeholder: ['开始日期', '结束日期'] as [string, string],
    width: 260,
    showTime: false,
    format: 'YYYY-MM-DD',
    dateOnly: false,
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * 测试场景1：基础渲染
   * 验证：RangePicker 模拟元素、重置按钮、确定按钮均存在
   */
  it('应正确渲染 RangePicker 和按钮', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    expect(screen.getByTestId('mock-range-picker')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button')
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('重置'))).toBe(true)
    expect(buttons.some((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))).toBe(true)
  })

  /**
   * 测试场景2：选择日期范围（dateOnly=false）
   * 验证：setSelectedKeys 被调用，结束日期自动设为 endOf('day')
   */
  it('选择日期范围时结束日期应自动设为当天最后一毫秒', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    fireEvent.click(screen.getByTestId('range-select'))

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledTimes(1)
    const calledArgs = defaultProps.setSelectedKeys.mock.calls[0][0]
    expect(calledArgs).toHaveLength(2)
    // 开始日期为 ISO 格式
    expect(calledArgs[0]).toContain('2026-04-01')
    // 结束日期应为 2026-04-02T23:59:59.999Z（endOf("day")）
    expect(calledArgs[1]).toBe(dayjs('2026-04-02T00:00:00.000Z').endOf('day').toISOString())
  })

  /**
   * 测试场景3：dateOnly=true 时输出纯日期字符串
   * 验证：setSelectedKeys 输出 YYYY-MM-DD 格式
   */
  it('dateOnly=true 时应输出 YYYY-MM-DD 格式', () => {
    render(<DateRangeFilterDropdown {...defaultProps} dateOnly={true} />)

    fireEvent.click(screen.getByTestId('range-select'))

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([
      '2026-04-01',
      '2026-04-02',
    ])
  })

  /**
   * 测试场景4：清空日期
   * 验证：点击清空后 setSelectedKeys 被传空数组
   */
  it('清空日期应将 selectedKeys 设为空数组', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    fireEvent.click(screen.getByTestId('range-clear'))

    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
  })

  /**
   * 测试场景5：点击确定按钮
   * 验证：confirm -> onConfirm -> close 依次调用，参数为当前 selectedKeys
   */
  it('点击确定应触发 confirm、onConfirm 和 close', () => {
    const onConfirm = jest.fn()
    const startISO = dayjs('2026-04-01T00:00:00.000Z').toISOString()
    const endISO = dayjs('2026-04-02T00:00:00.000Z').toISOString()

    render(
      <DateRangeFilterDropdown
        {...defaultProps}
        selectedKeys={[startISO, endISO]}
        onConfirm={onConfirm}
      />
    )

    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)

    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(onConfirm).toHaveBeenCalledWith([startISO, endISO])
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景6：点击确定但无选中值时传 null
   * 验证：onConfirm 被调用并传 null
   */
  it('无选中值时点击确定 onConfirm 应传 null', () => {
    const onConfirm = jest.fn()
    render(<DateRangeFilterDropdown {...defaultProps} onConfirm={onConfirm} />)

    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.replace(/\s+/g, '').includes('确定'))!)

    expect(onConfirm).toHaveBeenCalledWith(null)
  })

  /**
   * 测试场景7：点击重置按钮
   * 验证：clearFilters -> confirm -> onReset -> close 依次调用
   */
  it('点击重置应触发 clearFilters、confirm、onReset 和 close', () => {
    const onReset = jest.fn()
    render(
      <DateRangeFilterDropdown
        {...defaultProps}
        selectedKeys={['2026-04-01', '2026-04-02']}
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
   * 测试场景8：placeholder、format、showTime 正确透传
   * 验证：RangePicker 接收到正确的 props
   */
  it('应正确透传 placeholder、format 和 showTime', () => {
    render(
      <DateRangeFilterDropdown
        {...defaultProps}
        placeholder={['开始', '结束']}
        format="YYYY-MM-DD HH:mm"
        showTime={{ format: 'HH:mm' }}
      />
    )

    expect(screen.getByTestId('range-placeholder')).toHaveTextContent('["开始","结束"]')
    expect(screen.getByTestId('range-format')).toHaveTextContent('YYYY-MM-DD HH:mm')
    expect(screen.getByTestId('range-showTime')).toHaveTextContent('[object Object]')
  })

  /**
   * 测试场景9：已有选中值时正确回填显示
   * 验证：RangePicker 的 value 被正确设置
   */
  it('已有选中值时应正确回填到 RangePicker', () => {
    const startISO = dayjs('2026-04-01T00:00:00.000Z').toISOString()
    const endISO = dayjs('2026-04-02T00:00:00.000Z').toISOString()

    render(
      <DateRangeFilterDropdown
        {...defaultProps}
        selectedKeys={[startISO, endISO]}
      />
    )

    expect(screen.getByTestId('range-start')).toHaveValue(startISO)
    expect(screen.getByTestId('range-end')).toHaveValue(endISO)
  })
})
