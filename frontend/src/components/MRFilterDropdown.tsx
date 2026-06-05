import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { Input, Empty, Spin } from 'antd'
import { SearchOutlined, CloseOutlined, FilterOutlined } from '@ant-design/icons'
import type { MR } from '../types'
import { mrService } from '../services/mr.service'
import './MRFilterDropdown.css'

/**
 * MRFilterDropdown - MR 双栏穿梭式筛选面板
 *
 * 左栏提供远程搜索候选 MR，右栏展示已选 MR。
 * 点击左栏选项立即添加到右栏并触发过滤，已选项在左栏置灰不可重复选择。
 *
 * 遵循 SOLID 原则：
 * - SRP: 单一职责，仅负责"MR 双栏筛选面板"的渲染与交互
 * - OCP: 通过 placeholder/width 等 props 扩展，不改内部逻辑
 * - ISP: 接口按职责拆分，antd 参数与业务回调分离
 * - DIP: 不依赖具体业务过滤逻辑，通过 onChange 抽象回调通知外部
 *
 * 交互特性：
 * - 输入 ≥1 字符触发远程搜索，300ms 防抖
 * - 选中即触发过滤，面板保持打开（不调用 confirm）
 * - 已选 MR 在左栏置灰，不可重复点击
 * - 右栏每项可单独删除
 * - 面板关闭时由 useControlledFilterColumn 统一调用 confirm
 */

export interface MRFilterDropdownProps {
  /** AntD Table filterDropdown 参数：设置选中的 key */
  setSelectedKeys: (selectedKeys: React.Key[]) => void
  /** AntD Table filterDropdown 参数：当前选中的 key */
  selectedKeys: React.Key[]
  /** AntD Table filterDropdown 参数：确认筛选 */
  confirm: () => void
  /** AntD Table filterDropdown 参数：清除筛选 */
  clearFilters?: () => void
  /** 当前筛选值（MR ID 数组） */
  value: string[]
  /** 筛选值变化回调 */
  onChange: (value: string[]) => void
  /** 搜索框占位文本 */
  placeholder?: string
  /** 面板宽度，默认 480px */
  width?: number
  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入。
   */
  close?: () => void
}

/**
 * MR 双栏穿梭式筛选面板
 *
 * @param props - 组件属性
 * @returns 筛选面板 JSX
 */
export function MRFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  clearFilters,
  close,
  value,
  onChange,
  placeholder = '搜索MR描述或链接',
  width = 480,
}: MRFilterDropdownProps) {
  /** 搜索文本状态 */
  const [searchText, setSearchText] = useState('')

  /** 远程搜索结果列表 */
  const [filteredMRs, setFilteredMRs] = useState<MR[]>([])

  /** 已选 MR 详情列表（用于右栏展示） */
  const [selectedMRs, setSelectedMRs] = useState<MR[]>([])

  /** 搜索加载状态 */
  const [loading, setLoading] = useState(false)

  /** 搜索防抖定时器引用 */
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** 当前选中的 MR ID 数组 */
  const currentSelectedIds = (selectedKeys as string[]) || []

  /** 已选 ID 集合，用于 O(1) 判断 */
  const selectedIdSet = useMemo(
    () => new Set(currentSelectedIds),
    [currentSelectedIds],
  )

  /**
   * 远程搜索 MR
   * 调用后端接口根据关键词搜索 MR 描述
   *
   * @param keyword - 搜索关键词
   */
  const searchMRs = useCallback(async (keyword: string) => {
    try {
      setLoading(true)
      const result = await mrService.getAll({ keyword, pageSize: 50 })
      setFilteredMRs(result.data)
    } catch (error) {
      console.error('搜索MR失败:', error)
      setFilteredMRs([])
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * 根据 ID 列表获取 MR 详细信息
   * 用于面板打开时回填已选 MR 到右栏展示
   *
   * @param ids - MR ID 列表
   */
  const fetchSelectedMRs = useCallback(async (ids: string[]) => {
    if (ids.length === 0) {
      setSelectedMRs([])
      return
    }
    try {
      setLoading(true)
      const mrs: MR[] = []
      for (const id of ids) {
        try {
          const mr = await mrService.getById(id)
          if (mr) mrs.push(mr)
        } catch (error) {
          console.error(`获取MR信息失败: ${id}`, error)
        }
      }
      setSelectedMRs(mrs)
    } catch (error) {
      console.error('获取已选MR失败:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * 搜索输入变化处理
   * - < 1 字符：清空结果
   * - ≥ 1 字符：300ms 防抖后触发远程搜索
   *
   * @param text - 输入文本
   */
  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchText(text)
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
      if (text.length >= 1) {
        searchTimeoutRef.current = setTimeout(() => {
          searchMRs(text)
        }, 300)
      } else {
        setFilteredMRs([])
      }
    },
    [searchMRs],
  )

  /**
   * 选中 MR：从左栏移到右栏
   *
   * 同步 antd Table 内部状态 + 更新右栏展示 + 通知业务层过滤
   * 不调用 confirm，保持面板打开以便连续选择
   *
   * @param mr - 被选中的 MR
   */
  const handleSelect = useCallback(
    (mr: MR) => {
      if (selectedIdSet.has(mr.id)) return
      const newIds = [...currentSelectedIds, mr.id]
      const newMRs = [...selectedMRs, mr]

      setSelectedKeys?.(newIds as React.Key[])
      setSelectedMRs(newMRs)
      onChange?.(newIds)
    },
    [
      selectedIdSet,
      currentSelectedIds,
      selectedMRs,
      setSelectedKeys,
      onChange,
    ],
  )

  /**
   * 移除 MR：从右栏移除
   *
   * @param mr - 要移除的 MR
   */
  const handleRemove = useCallback(
    (mr: MR) => {
      const newIds = currentSelectedIds.filter((id) => id !== mr.id)
      const newMRs = selectedMRs.filter((m) => m.id !== mr.id)

      setSelectedKeys?.(newIds as React.Key[])
      setSelectedMRs(newMRs)
      onChange?.(newIds)
    },
    [currentSelectedIds, selectedMRs, setSelectedKeys, onChange],
  )

  /**
   * 清空所有已选 MR
   *
   * 仅清空选中项，保留搜索文本，方便用户在搜索结果中重新选择
   */
  const handleClearAll = useCallback(() => {
    clearFilters?.()
    setSelectedKeys?.([])
    setSelectedMRs([])
    onChange?.([])
    close?.()
  }, [clearFilters, setSelectedKeys, onChange, close])

  /**
   * 当选中的 keys 变化时，同步已选 MR 详情列表
   */
  useEffect(() => {
    const ids = selectedKeys as string[]

    // 移除已不在选中列表中的 MR
    setSelectedMRs((prev) => prev.filter((m) => ids.includes(m.id)))

    // 加载新增选中 MR 的详情
    const missingIds = ids.filter(
      (id) => !selectedMRs.find((m) => m.id === id),
    )
    if (missingIds.length > 0) {
      fetchSelectedMRs(missingIds)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKeys])

  /**
   * 组件卸载时清理定时器
   */
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  /** 渲染 MR 显示标签 */
  const renderMRLabel = (mr: MR) => {
    const description = mr.description || `MR-${String(mr.id).slice(-6)}`
    return `${description} (MR-${String(mr.id).slice(-6)})`
  }

  return (
    <div
      className="mfd-panel"
      style={{ width }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {/* ========== 双栏布局 ========== */}
      <div className="mfd-columns">
        {/* ----- 左栏：搜索 + 候选列表 ----- */}
        <div className="mfd-column mfd-left">
          <div className="mfd-search">
            <Input
              size="small"
              prefix={<SearchOutlined />}
              placeholder={placeholder}
              value={searchText}
              onChange={(e) => handleSearchChange(e.target.value)}
              allowClear
            />
          </div>
          <div className="mfd-list">
            {loading ? (
              <div className="mfd-loading">
                <Spin size="small" />
              </div>
            ) : searchText.length > 0 && searchText.length < 1 ? (
              <div className="mfd-hint">输入至少 1 个字符开始搜索</div>
            ) : filteredMRs.length > 0 ? (
              filteredMRs.map((mr) => {
                const isSelected = selectedIdSet.has(mr.id)
                return (
                  <div
                    key={mr.id}
                    className={`mfd-item ${isSelected ? 'mfd-item-disabled' : ''}`}
                    onClick={() => !isSelected && handleSelect(mr)}
                  >
                    <span className="mfd-radio">
                      {isSelected ? '●' : '○'}
                    </span>
                    <span
                      className="mfd-label"
                      title={renderMRLabel(mr)}
                    >
                      {renderMRLabel(mr)}
                    </span>
                  </div>
                )
              })
            ) : searchText.length >= 1 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="无匹配结果"
              />
            ) : (
              <div className="mfd-hint">输入关键词搜索MR</div>
            )}
          </div>
        </div>

        {/* ----- 右栏：已选列表 ----- */}
        <div className="mfd-column mfd-right">
          <div className="mfd-header">
            <span>已选MR ({selectedMRs.length})</span>
            {selectedMRs.length > 0 && (
              <a className="mfd-clear-link" onClick={handleClearAll}>
                清空选项
              </a>
            )}
          </div>
          <div className="mfd-list">
            {selectedMRs.length > 0 ? (
              selectedMRs.map((mr) => (
                <div key={mr.id} className="mfd-item">
                  <span
                    className="mfd-label"
                    title={renderMRLabel(mr)}
                  >
                    {renderMRLabel(mr)}
                  </span>
                  <CloseOutlined
                    className="mfd-remove"
                    onClick={() => handleRemove(mr)}
                  />
                </div>
              ))
            ) : (
              <div className="mfd-empty">暂无选中MR</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 获取 MR 筛选图标
 * 根据是否有筛选值显示不同颜色（蓝色表示有筛选值）
 *
 * @param hasValue - 是否有筛选值
 * @returns FilterOutlined 图标组件
 */
export function getMRFilterIcon(hasValue: boolean) {
  return <FilterOutlined style={{ color: hasValue ? '#2563eb' : undefined }} />
}

export default MRFilterDropdown
