/**
 * DateRangeFilterDropdown 组件单元测试
 *
 * 测试覆盖点：
 * 1. 渲染 RangePicker
 * 2. 选择完整日期范围后触发 setSelectedKeys + onChange
 * 3. 清空后触发 clearFilters + setSelectedKeys([]) + onChange(null)
 * 4. dateOnly 模式使用 YYYY-MM-DD 格式
 * 5. 不调用 confirm（保持面板打开）
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { DateRangeFilterDropdown } from './DateRangeFilterDropdown'

// 模拟 DatePicker.RangePicker，不依赖外部 dayjs
jest.mock('antd', () => {
  const actual = jest.requireActual('antd')

  // 简单的日期对象模拟，支持 format / toISOString / endOf
  const createMockDate = (dateStr: string) => ({
    format: (fmt: string) => dateStr,
    toISOString: () => `${dateStr}T00:00:00.000Z`,
    endOf: () => ({ toISOString: () => `${dateStr}T23:59:59.999Z` }),
  })

  const MockRangePicker = ({
    value: initialValue,
    onChange,
    placeholder,
    allowClear,
    showTime,
  }: any) => {
    const [internalValue, setInternalValue] = React.useState(initialValue)

    const startVal = internalValue?.[0]?.format?.('YYYY-MM-DD') || ''
    const endVal = internalValue?.[1]?.format?.('YYYY-MM-DD') || ''

    const handleStartChange = (e: any) => {
      const start = e.target.value ? createMockDate(e.target.value) : null
      const end = internalValue?.[1] || null
      if (start && end) {
        const newValue = [start, end]
        setInternalValue(newValue)
        onChange?.(newValue)
      } else {
        setInternalValue(start ? [start, null] : null)
      }
    }

    const handleEndChange = (e: any) => {
      const start = internalValue?.[0] || null
      const end = e.target.value ? createMockDate(e.target.value) : null
      if (start && end) {
        const newValue = [start, end]
        setInternalValue(newValue)
        onChange?.(newValue)
      } else {
        setInternalValue(end ? [null, end] : null)
      }
    }

    return (
      <div data-testid="range-picker">
        <input
          data-testid="range-start"
          placeholder={placeholder?.[0]}
          value={startVal}
          onChange={handleStartChange}
        />
        <input
          data-testid="range-end"
          placeholder={placeholder?.[1]}
          value={endVal}
          onChange={handleEndChange}
        />
        {allowClear && (
          <button
            data-testid="range-clear"
            onClick={() => {
              setInternalValue(null)
              onChange?.(null)
            }}
          >
            清除
          </button>
        )}
        {showTime && <span data-testid="show-time">showTime</span>}
      </div>
    )
  }

  return {
    ...actual,
    DatePicker: { ...actual.DatePicker, RangePicker: MockRangePicker },
  }
})

describe('DateRangeFilterDropdown', () => {
  const defaultProps = {
    setSelectedKeys: jest.fn(),
    selectedKeys: [],
    confirm: jest.fn(),
    clearFilters: jest.fn(),
    placeholder: ['开始日期', '结束日期'] as [string, string],
    width: 260,
    onChange: jest.fn(),
    close: jest.fn(),
    format: 'YYYY-MM-DD',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * 测试场景1：基础渲染
   */
  it('应正确渲染 RangePicker', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    expect(screen.getByTestId('range-picker')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('开始日期')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('结束日期')).toBeInTheDocument()
  })

  /**
   * 测试场景2：选择完整日期范围后触发过滤并关闭面板
   * 验证：setSelectedKeys -> onChange -> confirm -> close 依次调用
   */
  it('选择完整日期范围后应触发过滤并关闭面板', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    fireEvent.change(screen.getByTestId('range-start'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByTestId('range-end'), {
      target: { value: '2024-01-31' },
    })

    expect(defaultProps.setSelectedKeys).toHaveBeenCalled()
    expect(defaultProps.onChange).toHaveBeenCalled()
    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景3：清空后触发 onChange(null) 并关闭面板
   * 验证：clearFilters -> setSelectedKeys([]) -> onChange(null) -> confirm -> close
   */
  it('清空后应触发 onChange(null) 并关闭面板', () => {
    render(<DateRangeFilterDropdown {...defaultProps} />)

    fireEvent.click(screen.getByTestId('range-clear'))

    expect(defaultProps.clearFilters).toHaveBeenCalled()
    expect(defaultProps.setSelectedKeys).toHaveBeenCalledWith([])
    expect(defaultProps.onChange).toHaveBeenCalledWith(null)
    expect(defaultProps.confirm).toHaveBeenCalled()
    expect(defaultProps.close).toHaveBeenCalled()
  })

  /**
   * 测试场景4：dateOnly 模式使用 YYYY-MM-DD 格式
   */
  it('dateOnly 模式应使用 YYYY-MM-DD 格式', () => {
    render(<DateRangeFilterDropdown {...defaultProps} dateOnly />)

    fireEvent.change(screen.getByTestId('range-start'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByTestId('range-end'), {
      target: { value: '2024-01-31' },
    })

    const lastCall = defaultProps.setSelectedKeys.mock.calls.at(-1)
    expect(lastCall[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(lastCall[0][1]).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  /**
   * 测试场景5：showTime 模式透传配置
   */
  it('showTime 模式应透传配置', () => {
    render(<DateRangeFilterDropdown {...defaultProps} showTime />)
    expect(screen.getByTestId('show-time')).toBeInTheDocument()
  })

  /**
   * 测试场景6：未传入 onChange 时不报错
   */
  it('未传入 onChange 时不应报错', () => {
    render(
      <DateRangeFilterDropdown
        {...defaultProps}
        onChange={undefined as any}
      />,
    )

    expect(() => {
      fireEvent.change(screen.getByTestId('range-start'), {
        target: { value: '2024-01-01' },
      })
      fireEvent.change(screen.getByTestId('range-end'), {
        target: { value: '2024-01-31' },
      })
    }).not.toThrow()
  })
})
