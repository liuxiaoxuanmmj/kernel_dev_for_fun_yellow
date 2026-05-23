import { useState, useEffect, useRef, useCallback } from 'react'
import { Input } from 'antd'
import type { FilterDropdownProps } from 'antd/es/table/interface'

/**
 * TextFilterDropdown - 文本输入型实时筛选面板
 *
 * 适用于工号、用户名、名称等需要输入关键字进行筛选的列。
 * 输入 ≥2 个字符后自动触发过滤（300ms debounce），清空时立即触发。
 *
 * 遵循 SOLID 原则：
 * - SRP: 单一职责，仅负责"文本输入实时筛选面板"
 * - OCP: 通过 placeholder/width/minLength 等 props 扩展
 * - ISP: 配置型 props 与回调型 props 分离
 * - DIP: 不依赖具体业务过滤逻辑，通过 onChange 抽象回调通知外部
 *
 * 交互特性：
 * - 输入框实时输入，≥2 字符且停顿 300ms 后自动触发过滤并关闭面板
 * - 点击输入框的 × 清空内容，立即触发清空并关闭面板
 */

export interface TextFilterDropdownProps extends FilterDropdownProps {
  /** 输入框占位文本 */
  placeholder?: string

  /** 输入框宽度，默认 200 */
  width?: number

  /**
   * 输入值变化时的回调。
   * 满足最小字符数或清空时触发，参数为当前输入值或空字符串。
   */
  onChange?: (value: string) => void

  /** 最小触发字符数，默认 2 */
  minLength?: number

  /** debounce 延迟毫秒数，默认 300 */
  debounceMs?: number
}

/**
 * 文本输入型实时筛选面板
 *
 * @param props - 组件属性
 * @returns 筛选面板 JSX
 */
export function TextFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  clearFilters,
  confirm,
  placeholder = '请输入',
  width = 280,
  onChange,
  minLength = 2,
  debounceMs = 300,
}: TextFilterDropdownProps) {
  /** 内部输入值状态，与用户输入实时同步 */
  const [inputValue, setInputValue] = useState(
    (selectedKeys?.[0] as string) || '',
  )

  /** debounce timer ref */
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** 输入法合成状态 ref，中文输入时避免拼音阶段触发搜索 */
  const isComposingRef = useRef(false)

  /** 同步外部 selectedKeys 变化 */
  useEffect(() => {
    setInputValue((selectedKeys?.[0] as string) || '')
  }, [selectedKeys])

  /** 清理 timer */
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  /**
   * 触发过滤变更
   */
  const triggerFilter = useCallback((value: string) => {
    setSelectedKeys?.(value ? [value] : [])
    onChange?.(value)
    confirm?.()
  }, [setSelectedKeys, onChange, confirm])

  /**
   * 执行过滤逻辑（考虑合成状态）
   */
  const doFilter = useCallback((value: string) => {
    // 清空时立即触发
    if (!value) {
      clearFilters?.()
      triggerFilter('')
      return
    }

    // 不足最小字符数，不触发
    if (value.length < minLength) {
      return
    }

    // 满足条件，debounce 触发
    timerRef.current = setTimeout(() => {
      triggerFilter(value)
    }, debounceMs)
  }, [clearFilters, triggerFilter, minLength, debounceMs])

  /**
   * 处理输入变化
   * - 清空时立即触发
   * - 输入 ≥minLength 字符后 debounce 触发
   * - 不足 minLength 时取消待触发的 timer
   * - 中文输入法合成期间不触发搜索，待选词完成后再触发
   *
   * @param value - 输入框当前值
   */
  const handleInputChange = (value: string) => {
    setInputValue(value)

    // 取消之前的 timer
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    // 中文输入法合成期间不触发搜索
    if (isComposingRef.current) {
      return
    }

    doFilter(value)
  }

  /**
   * 输入法合成开始（拼音输入阶段）
   */
  const handleCompositionStart = () => {
    isComposingRef.current = true
    // 取消可能 pending 的搜索
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  /**
   * 输入法合成结束（汉字已选定）
   * 此时用最终值触发搜索
   */
  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false
    const value = e.currentTarget.value
    setInputValue(value)
    doFilter(value)
  }

  return (
    <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
      <Input
        placeholder={placeholder}
        value={inputValue}
        onChange={(e) => handleInputChange(e.target.value)}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        allowClear
        style={{ width }}
      />
    </div>
  )
}

export default TextFilterDropdown
