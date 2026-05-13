import { DatePicker, Button } from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'
import dayjs, { type Dayjs } from 'dayjs'

/**
 * DateRangeFilterDropdown - 日期范围型列筛选下拉框
 *
 * 适用于创建时间、规划评审日期等需要选择日期/时间范围的列。
 * 特性：
 * - 支持日期范围选择（DatePicker.RangePicker）
 * - 支持是否显示时间（showTime）
 * - 确定/重置按钮自动调用 confirm 并关闭面板
 */

export interface DateRangeFilterDropdownProps extends FilterDropdownProps {
  /** 占位文本数组 [开始占位, 结束占位] */
  placeholder?: [string, string]

  /** 下拉框宽度，默认 260 */
  width?: number

  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入，在确定/重置后调用以关闭面板。
   */
  close: () => void

  /** 点击确定时的回调，参数为 [开始日期字符串, 结束日期字符串] */
  onConfirm?: (dates: [string, string] | null) => void

  /** 点击重置时的回调 */
  onReset?: () => void

  /** 是否显示时间选择 */
  showTime?: boolean | { format?: string }

  /** 日期/时间显示格式 */
  format?: string

  /** 是否仅使用日期字符串（YYYY-MM-DD），不转换为 ISO 格式 */
  dateOnly?: boolean

  /** 自定义弹窗挂载容器，默认挂载到触发元素父节点（解决表格内截断问题） */
  getPopupContainer?: (trigger: HTMLElement) => HTMLElement
}

export function DateRangeFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  placeholder = ['开始日期', '结束日期'],
  width = 260,
  onConfirm,
  onReset,
  showTime,
  format = 'YYYY-MM-DD',
  dateOnly = false,
  getPopupContainer = (trigger: HTMLElement) => trigger.parentElement as HTMLElement,
}: DateRangeFilterDropdownProps) {
  /** 处理确定：confirm -> 外部回调 -> 关闭面板 */
  const handleConfirm = () => {
    confirm?.()
    const vals = selectedKeys as string[]
    onConfirm?.(vals.length === 2 ? [vals[0], vals[1]] : null)
    close()
  }

  /** 处理重置：clearFilters -> confirm -> 外部回调 -> 关闭面板 */
  const handleReset = () => {
    clearFilters?.()
    confirm?.()
    onReset?.()
    close()
  }

  const currentValues =
    selectedKeys?.length === 2
      ? ([dayjs(selectedKeys[0] as string), dayjs(selectedKeys[1] as string)] as [Dayjs, Dayjs])
      : null

  return (
    <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
      <DatePicker.RangePicker
        value={currentValues}
        onChange={(dates) => {
          if (!dates || !dates[0] || !dates[1]) {
            setSelectedKeys?.([])
            return
          }
          if (dateOnly) {
            // 仅使用日期字符串（YYYY-MM-DD）
            setSelectedKeys?.([dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')])
          } else {
            // 结束日期设置为当天最后一毫秒，确保包含整天
            const endDate = dates[1].endOf('day')
            setSelectedKeys?.([dates[0].toISOString(), endDate.toISOString()])
          }
        }}
        style={{ width, marginBottom: 8 }}
        placeholder={placeholder}
        showTime={showTime}
        format={format}
        getPopupContainer={getPopupContainer}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <Button onClick={handleReset} size="small" style={{ width: 90 }}>
          重置
        </Button>
        <Button type="primary" onClick={handleConfirm} size="small" style={{ width: 90 }}>
          确定
        </Button>
      </div>
    </div>
  )
}

export default DateRangeFilterDropdown
