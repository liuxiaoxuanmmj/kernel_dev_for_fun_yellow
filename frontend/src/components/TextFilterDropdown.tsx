import { Input, Button, Space } from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'

/**
 * TextFilterDropdown - 文本输入型列筛选下拉框
 *
 * 适用于工号、用户名、名称等需要输入关键字进行筛选的列。
 * 特性：
 * - 支持输入框占位提示
 * - 支持回车键快捷确认
 * - 确定/重置按钮自动调用 confirm 并关闭面板
 */

export interface TextFilterDropdownProps extends FilterDropdownProps {
  /** 输入框占位文本 */
  placeholder?: string

  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入，在确定/重置后调用以关闭面板。
   */
  close: () => void

  /** 点击确定或按下回车时的回调，参数为当前输入值 */
  onConfirm?: (value: string) => void

  /** 点击重置时的回调 */
  onReset?: () => void
}

export function TextFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  placeholder = '请输入',
  onConfirm,
  onReset,
}: TextFilterDropdownProps) {
  /** 处理确定：confirm -> 外部回调 -> 关闭面板 */
  const handleConfirm = (value: string) => {
    confirm?.()
    onConfirm?.(value)
    close()
  }

  /** 处理重置：clearFilters -> confirm -> 外部回调 -> 关闭面板 */
  const handleReset = () => {
    clearFilters?.()
    confirm?.()
    onReset?.()
    close()
  }

  const currentValue = (selectedKeys?.[0] as string) || ''

  return (
    <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
      <Input
        placeholder={placeholder}
        value={currentValue}
        onChange={(e) => setSelectedKeys?.(e.target.value ? [e.target.value] : [])}
        onPressEnter={() => handleConfirm(currentValue)}
        style={{ marginBottom: 8, display: 'block' }}
      />
      <Space>
        <Button onClick={handleReset} size="small" style={{ width: 90 }}>
          重置
        </Button>
        <Button type="primary" onClick={() => handleConfirm(currentValue)} size="small" style={{ width: 90 }}>
          确定
        </Button>
      </Space>
    </div>
  )
}

export default TextFilterDropdown
