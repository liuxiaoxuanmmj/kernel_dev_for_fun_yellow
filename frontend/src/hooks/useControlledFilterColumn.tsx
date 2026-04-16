import { useState, useCallback } from 'react'
import type { FilterDropdownProps } from 'antd/es/table/interface'

/**
 * useControlledFilterColumn - 通用受控列筛选 Hook
 *
 * 解决的问题：Ant Design Table 默认点击筛选面板外部会自动关闭。
 * 该 Hook 将筛选下拉框转为受控模式，屏蔽外部点击关闭，
 * 只允许通过调用 close() 或点击筛选图标来关闭。
 *
 * 使用场景：
 * - 需要精确控制筛选面板关闭时机的表格列
 * - 后端过滤场景下，避免用户误触外部导致筛选条件丢失
 */

export interface UseControlledFilterColumnOptions {
  /**
   * 当前列的筛选值，用于控制筛选图标高亮状态。
   * 格式需与 antd Table 的 filteredValue 保持一致。
   */
  filteredValue?: any

  /**
   * 渲染下拉框内部 UI 的函数。
   * 接收 antd 原始的 FilterDropdownProps，并额外注入 close 方法。
   */
  renderContent: (props: FilterDropdownProps & { close: () => void }) => React.ReactNode

  /** 筛选图标，通常根据是否有筛选值显示不同颜色 */
  filterIcon: React.ReactNode
}

export function useControlledFilterColumn(options: UseControlledFilterColumnOptions) {
  // 控制筛选下拉框的显示/隐藏
  const [open, setOpen] = useState(false)

  /**
   * 处理下拉框打开状态变化。
   * 关键逻辑：antd 触发的关闭（如点击外部）会被忽略，只响应打开事件。
   */
  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (nextOpen) {
      setOpen(true)
    }
    // nextOpen === false 时什么都不做，完全屏蔽外部点击关闭
  }, [])

  /** 切换下拉框显示状态（供筛选图标点击时使用） */
  const toggle = useCallback(() => {
    setOpen((prev) => !prev)
  }, [])

  /** 主动关闭下拉框（供确定/重置按钮内部调用） */
  const close = useCallback(() => {
    setOpen(false)
  }, [])

  /**
   * 包装 renderContent，把 close 方法注入进去。
   * 调用方在确定/重置逻辑里执行完 confirm() 后再调用 close() 即可关闭面板。
   */
  const filterDropdown = useCallback(
    (props: FilterDropdownProps) => options.renderContent({ ...props, close }),
    [options.renderContent, close]
  )

  return {
    // antd Table 列配置所需属性
    filteredValue: options.filteredValue,
    filterDropdownOpen: open,
    onFilterDropdownOpenChange: handleOpenChange,
    filterDropdown,
    filterIcon: () => (
      <span
        onClick={(e) => {
          // 阻止事件冒泡，防止触发 antd 默认的打开逻辑
          e.stopPropagation()
          toggle()
        }}
        style={{ cursor: 'pointer' }}
      >
        {options.filterIcon}
      </span>
    ),
  }
}
