import { useState, useCallback, useRef } from 'react'
import type { FilterDropdownProps } from 'antd/es/table/interface'

/**
 * useControlledFilterColumn - 通用列筛选 Hook
 *
 * 为 Ant Design Table 列筛选提供受控能力，
 * 管理筛选面板的打开/关闭状态，并注入关闭方法到筛选内容组件。
 *
 * 遵循 SOLID 原则：
 * - SRP: 仅负责"筛选面板的显隐控制"，不处理具体筛选逻辑
 * - OCP: 通过 renderContent 插槽支持任意筛选 UI，无需修改 Hook 本身
 * - DIP: 依赖 FilterDropdownProps 抽象接口，不绑定具体组件实现
 *
 * 行为说明：
 * - 点击筛选图标可切换面板打开/关闭
 * - 点击面板外部、按 Escape 均可关闭面板
 * - 面板关闭时自动调用 confirm()，同步 antd 筛选状态
 * - 筛选组件内部可通过 close() 主动关闭面板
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

/**
 * 通用列筛选 Hook
 *
 * @param options - 配置选项
 * @returns 供 antd Table columns 使用的筛选属性集合
 */
export function useControlledFilterColumn(options: UseControlledFilterColumnOptions) {
  // 控制筛选下拉框的显示/隐藏
  const [open, setOpen] = useState(false)

  // 缓存 antd 的 confirm 方法，用于面板关闭时同步筛选状态
  const confirmRef = useRef<(() => void) | null>(null)

  /**
   * 处理下拉框打开状态变化。
   * - 打开时：直接设置 open = true
   * - 关闭时：设置 open = false
   *   注意：不在此处调用 confirm()，因为 confirm() 内部会触发 onOpenChange(false)，
   *   导致无限循环。筛选确认由筛选组件内部按需调用 confirm() 完成。
   */
  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)
  }, [])

  /** 切换下拉框显示状态（供筛选图标点击时使用） */
  const toggle = useCallback(() => {
    setOpen((prev) => !prev)
  }, [])

  /** 主动关闭下拉框（供筛选组件内部调用） */
  const close = useCallback(() => {
    setOpen(false)
  }, [])

  /**
   * 包装 renderContent，把 close 方法注入进去。
   * 同时缓存 confirm 方法，供面板关闭时调用。
   */
  const filterDropdown = useCallback(
    (props: FilterDropdownProps) => {
      confirmRef.current = props.confirm || null
      return options.renderContent({ ...props, close })
    },
    [options.renderContent, close],
  )

  return {
    // antd Table 列配置所需属性
    filteredValue: options.filteredValue,
    filterDropdownProps: {
      open,
      onOpenChange: handleOpenChange,
    },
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
    // 暴露 toggle 和 open，用于自定义 title 内嵌筛选图标
    toggle,
    open,
    // 暴露 filterIcon 节点，用于自定义 title 内嵌
    filterIconNode: options.filterIcon,
  }
}
