import { useState, useMemo, useCallback } from 'react'
import { Input, Checkbox, Empty } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { FilterDropdownProps } from 'antd/es/table/interface'
import './MultiSelectFilterDropdown.css'

/**
 * MultiSelectFilterDropdown - 多选勾选式列筛选面板
 *
 * 基于 Checkbox 列表的实时过滤组件，点击即触发过滤，无需确定/重置按钮。
 *
 * 遵循 SOLID 原则：
 * - SRP: 单一职责，仅负责"多选项实时筛选面板"的渲染与交互
 * - OCP: 通过 props 扩展行为（placeholder/width/maxHeight/showSearch 等），
 *         不修改内部逻辑即可适配不同场景
 * - ISP: 接口按职责拆分，配置型 props 与回调型 props 分离
 * - DIP: 不依赖具体业务过滤逻辑，通过 onChange 抽象回调通知外部
 *
 * 特性：
 * - 顶部搜索框支持本地模糊搜索选项
 * - 选项平铺展示，左侧带 Checkbox
 * - 点击整行或 Checkbox 立即触发过滤
 * - 限制最大高度，溢出显示滚动条
 * - 已选数量提示 + 一键清空
 * - 无匹配结果展示 Empty 状态
 */

/** 单个筛选选项的数据结构 */
export interface MultiSelectFilterDropdownOption {
  /** 选项显示文本 */
  label: React.ReactNode
  /** 选项唯一值 */
  value: string
}

/** 组件 Props 接口 */
export interface MultiSelectFilterDropdownProps extends FilterDropdownProps {
  /** 搜索框占位文本 */
  placeholder?: string

  /** 选项列表 */
  options: MultiSelectFilterDropdownOption[]

  /** 面板宽度，默认 260px */
  width?: number

  /** 选项列表最大高度，默认 280px */
  maxHeight?: number

  /** 是否显示搜索框，默认 true */
  showSearch?: boolean

  /**
   * 选中值变化时的回调。
   * 每次勾选/取消勾选都会触发，参数为当前所有选中值的数组。
   */
  onChange?: (values: string[]) => void
}

/**
 * 多选勾选式筛选面板
 *
 * @param props - 组件属性
 * @returns 筛选面板 JSX
 */
export function MultiSelectFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  placeholder = '搜索...',
  options,
  width = 260,
  maxHeight = 280,
  showSearch = true,
  onChange,
}: MultiSelectFilterDropdownProps) {
  /** 搜索文本状态 */
  const [searchText, setSearchText] = useState('')

  /** 当前选中的值数组 */
  const currentValues = (selectedKeys as string[]) || []

  /** 选中值集合，用于 O(1) 查找 */
  const selectedSet = useMemo(() => new Set(currentValues), [currentValues])

  /**
   * 根据搜索文本过滤选项
   * 支持大小写不敏感的模糊匹配
   */
  const filteredOptions = useMemo(() => {
    if (!showSearch || !searchText.trim()) {
      return options
    }
    const lowerQuery = searchText.toLowerCase()
    return options.filter((opt) =>
      String(opt.label).toLowerCase().includes(lowerQuery),
    )
  }, [options, searchText, showSearch])

  /**
   * 切换选项的选中状态
   *
   * 点击即触发过滤流程：
   * 1. 更新 antd Table 内部 selectedKeys（驱动筛选图标高亮）
   * 2. 调用 onChange 通知业务层执行实际数据请求
   *
   * 注意：不调用 confirm()，避免面板在勾选时自动关闭，
   * 让用户可以连续勾选多个选项。
   * confirm() 在面板真正关闭时由 useControlledFilterColumn 统一调用。
   *
   * @param value - 被点击的选项值
   */
  const toggleOption = useCallback(
    (value: string) => {
      const newValues = selectedSet.has(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value]

      // 同步 antd Table 内部状态（仅更新图标高亮）
      setSelectedKeys?.(newValues as React.Key[])
      // 通知业务层执行过滤请求
      onChange?.(newValues)
    },
    [selectedSet, currentValues, setSelectedKeys, onChange],
  )

  /**
   * 清空所有已选项并关闭面板
   *
   * 调用 antd 的 clearFilters 清除内部状态，
   * 通过 onChange 同步外部状态，然后关闭面板。
   */
  const handleClearAll = useCallback(() => {
    clearFilters?.()
    onChange?.([])
    close?.()
  }, [clearFilters, onChange, close])

  return (
    <div
      style={{ padding: '8px 0', width }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {/* ========== 搜索框区域 ========== */}
      {showSearch && (
        <div style={{ padding: '0 12px', marginBottom: 8 }}>
          <Input
            size="small"
            prefix={<SearchOutlined />}
            placeholder={placeholder}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
        </div>
      )}

      {/* ========== 已选统计与清空 ========== */}
      <div
        style={{
          padding: '0 12px',
          marginBottom: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 12, color: '#666' }}>
          已选 {currentValues.length} 项
        </span>
        {currentValues.length > 0 && (
          <a style={{ fontSize: 12 }} onClick={handleClearAll}>
            清空选项
          </a>
        )}
      </div>

      {/* ========== 选项列表（限制高度 + 滚动条） ========== */}
      <div
        style={{
          maxHeight,
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {filteredOptions.length > 0 ? (
          filteredOptions.map((opt) => (
            <div
              key={opt.value}
              className="msfd-option-row"
              onClick={() => toggleOption(opt.value)}
            >
              <Checkbox
                checked={selectedSet.has(opt.value)}
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggleOption(opt.value)}
              />
              <span
                className="msfd-option-label"
                title={String(opt.label)}
              >
                {opt.label}
              </span>
            </div>
          ))
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="无匹配结果"
            style={{ padding: '16px 0' }}
          />
        )}
      </div>
    </div>
  )
}

export default MultiSelectFilterDropdown
