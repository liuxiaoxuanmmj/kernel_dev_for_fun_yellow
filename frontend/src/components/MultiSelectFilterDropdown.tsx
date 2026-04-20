import { Select, Button } from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'

/**
 * MultiSelectFilterDropdown - 多选下拉型列筛选下拉框
 *
 * 适用于角色、状态等固定选项且需要多选筛选的列。
 * 特性：
 * - 支持多选（mode="multiple"）
 * - 支持输入文字进行本地过滤（showSearch）
 * - 支持自定义占位文本
 * - 确定/重置按钮自动调用 confirm 并关闭面板
 */

export interface MultiSelectFilterDropdownOption {
  /** 选项显示文本 */
  label: React.ReactNode
  /** 选项值 */
  value: string
}

export interface MultiSelectFilterDropdownProps extends FilterDropdownProps {
  /** 下拉框占位文本 */
  placeholder?: string

  /** 选项列表 */
  options: MultiSelectFilterDropdownOption[]

  /** 下拉框宽度，默认 240 */
  width?: number

  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入，在确定/重置后调用以关闭面板。
   */
  close: () => void

  /** 点击确定时的回调，参数为当前选中的值数组 */
  onConfirm?: (values: string[]) => void

  /** 点击重置时的回调 */
  onReset?: () => void
}

export function MultiSelectFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  placeholder = '请选择',
  options,
  width = 260,
  onConfirm,
  onReset,
}: MultiSelectFilterDropdownProps) {
  /** 处理确定：confirm -> 外部回调 -> 关闭面板 */
  const handleConfirm = (values: string[]) => {
    confirm?.()
    onConfirm?.(values)
    close()
  }

  /** 处理重置：clearFilters -> confirm -> 外部回调 -> 关闭面板 */
  const handleReset = () => {
    clearFilters?.()
    confirm?.()
    onReset?.()
    close()
  }

  // 确保 selectedKeys 始终是字符串数组
  const currentValues = (selectedKeys as string[]) || []

  return (
    <>
      {/**
       * 强制 Select 多选标签不换行，确保下拉箭头始终与标签在同一行。
       * antd 默认 flex-wrap: wrap，标签一多就会把 suffix（箭头+清除图标）挤到第二行。
       */}
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Select
          placeholder={placeholder}
          mode="multiple"
          allowClear
          showSearch
          // 本地过滤选项，支持大小写不敏感匹配
          filterOption={(input, option) =>
            String(option?.children)
              .toLowerCase()
              .includes(input.toLowerCase())
          }
          // 最多只显示一个标签，其余折叠为 +N，避免标签过多把 suffix 挤到另一行
          maxTagCount={1}
          maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
          value={currentValues}
          onChange={(values) => setSelectedKeys?.(values as string[])}
          // 注意：antd 6.x 的 Select 默认是 inline-flex，如果改成 display: block
          // 会导致内部的 .ant-select-suffix（下拉箭头）被推到第二行，所以这里只保留 width
          style={{ width, marginBottom: 8 }}
        >
        {options.map((item) => (
          <Select.Option key={item.value} value={item.value}>
            {item.label}
          </Select.Option>
        ))}
      </Select>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <Button onClick={handleReset} size="small" style={{ width: 90 }}>
          重置
        </Button>
        <Button
          type="primary"
          onClick={() => handleConfirm(currentValues)}
          size="small"
          style={{ width: 90 }}
        >
          确定
        </Button>
      </div>
    </div>
  </>
  )
}

export default MultiSelectFilterDropdown
