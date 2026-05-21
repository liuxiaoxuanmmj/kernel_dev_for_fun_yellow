import { DatePicker } from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'
import dayjs, { type Dayjs } from 'dayjs'

/**
 * DateRangeFilterDropdown - 日期范围型实时筛选面板
 *
 * 适用于创建时间、规划评审日期等需要选择日期/时间范围的列。
 * 选择完整日期范围后即触发过滤，无需确定/重置按钮。
 *
 * 遵循 SOLID 原则：
 * - SRP: 单一职责，仅负责"日期范围实时筛选面板"
 * - OCP: 通过 props 扩展行为（placeholder/width/format/showTime/dateOnly）
 * - ISP: 配置型 props 与回调型 props 分离
 * - DIP: 不依赖具体业务过滤逻辑，通过 onChange 抽象回调通知外部
 *
 * 交互特性：
 * - RangePicker 选择完整范围后实时触发过滤
 * - 点击清除图标清空筛选
 * - 不调用 confirm，面板保持打开
 * - 面板关闭时由 useControlledFilterColumn 统一调用 confirm
 */

export interface DateRangeFilterDropdownProps extends FilterDropdownProps {
  /** 占位文本数组 [开始占位, 结束占位] */
  placeholder?: [string, string]

  /** 下拉框宽度，默认 260 */
  width?: number

  /**
   * 日期范围变化时的回调。
   * 选择完整范围或清空时触发，参数为 [开始日期, 结束日期] 或 null。
   */
  onChange?: (dates: [string, string] | null) => void

  /** 是否显示时间选择 */
  showTime?: boolean | { format?: string }

  /** 日期/时间显示格式 */
  format?: string

  /** 是否仅使用日期字符串（YYYY-MM-DD），不转换为 ISO 格式 */
  dateOnly?: boolean

  /** 自定义弹窗挂载容器，默认挂载到触发元素父节点（解决表格内截断问题） */
  getPopupContainer?: (trigger: HTMLElement) => HTMLElement
}

/**
 * 日期范围实时筛选面板
 *
 * @param props - 组件属性
 * @returns 筛选面板 JSX
 */
export function DateRangeFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  placeholder = ['开始日期', '结束日期'],
  width = 260,
  onChange,
  showTime,
  format = 'YYYY-MM-DD',
  dateOnly = false,
  getPopupContainer = (trigger: HTMLElement) =>
    trigger.parentElement as HTMLElement,
}: DateRangeFilterDropdownProps) {
  /**
   * 处理日期范围变化
   *
   * - 清空（dates 为 null 或部分为空）：调用 clearFilters，触发 onChange(null)，关闭面板
   * - 选择完整范围：设置 selectedKeys，触发 onChange([start, end])，关闭面板
   *
   * @param dates - 日期范围 [开始, 结束]，可能为 null
   */
  const handleDateChange = (
    dates: [Dayjs | null, Dayjs | null] | null,
  ) => {
    if (!dates || !dates[0] || !dates[1]) {
      clearFilters?.()
      setSelectedKeys?.([])
      onChange?.(null)
      confirm?.()
      close?.()
      return
    }

    let keys: string[]
    if (dateOnly) {
      keys = [dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')]
    } else {
      // 结束日期设置为当天最后一毫秒，确保包含整天
      const endDate = dates[1].endOf('day')
      keys = [dates[0].toISOString(), endDate.toISOString()]
    }

    setSelectedKeys?.(keys)
    onChange?.([keys[0], keys[1]])
    confirm?.()
    close?.()
  }

  /** 当前日期范围的 dayjs 值 */
  const currentValues =
    selectedKeys?.length === 2
      ? ([dayjs(selectedKeys[0] as string), dayjs(selectedKeys[1] as string)] as [
          Dayjs,
          Dayjs,
        ])
      : null

  return (
    <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
      <DatePicker.RangePicker
        value={currentValues}
        onChange={handleDateChange}
        style={{ width }}
        placeholder={placeholder}
        showTime={showTime}
        format={format}
        getPopupContainer={getPopupContainer}
        allowClear
      />
    </div>
  )
}

export default DateRangeFilterDropdown
