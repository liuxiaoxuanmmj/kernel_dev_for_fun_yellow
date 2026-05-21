import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { Input, Empty, Spin } from 'antd'
import { SearchOutlined, CloseOutlined, FilterOutlined } from '@ant-design/icons'
import type { User } from '../types'
import { usersService } from '../services/users.service'
import './UserFilterDropdown.css'

/**
 * UserFilterDropdown - 用户双栏穿梭式筛选面板
 *
 * 左栏提供远程搜索候选用户，右栏展示已选用户。
 * 点击左栏选项立即添加到右栏并触发过滤，已选项在左栏置灰不可重复选择。
 *
 * 遵循 SOLID 原则：
 * - SRP: 单一职责，仅负责"用户双栏筛选面板"的渲染与交互
 * - OCP: 通过 placeholder/width 等 props 扩展，不改内部逻辑
 * - ISP: 接口按职责拆分，antd 参数与业务回调分离
 * - DIP: 不依赖具体业务过滤逻辑，通过 onChange 抽象回调通知外部
 *
 * 交互特性：
 * - 输入 ≥2 字符触发远程搜索，300ms 防抖
 * - 选中即触发过滤，面板保持打开（不调用 confirm）
 * - 已选用户在左栏置灰，不可重复点击
 * - 右栏每项可单独删除
 * - 面板关闭时由 useControlledFilterColumn 统一调用 confirm
 */

export interface UserFilterDropdownProps {
  /** AntD Table filterDropdown 参数：设置选中的 key */
  setSelectedKeys: (selectedKeys: React.Key[]) => void
  /** AntD Table filterDropdown 参数：当前选中的 key */
  selectedKeys: React.Key[]
  /** AntD Table filterDropdown 参数：确认筛选 */
  confirm: () => void
  /** AntD Table filterDropdown 参数：清除筛选 */
  clearFilters?: () => void
  /** 当前筛选值（邮箱数组） */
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
 * 用户双栏穿梭式筛选面板
 *
 * @param props - 组件属性
 * @returns 筛选面板 JSX
 */
export function UserFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  clearFilters,
  close,
  value,
  onChange,
  placeholder = '搜索姓名或工号',
  width = 480,
}: UserFilterDropdownProps) {
  /** 搜索文本状态 */
  const [searchText, setSearchText] = useState('')

  /** 远程搜索结果列表 */
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])

  /** 已选用户详情列表（用于右栏展示） */
  const [selectedUsers, setSelectedUsers] = useState<User[]>([])

  /** 搜索加载状态 */
  const [loading, setLoading] = useState(false)

  /** 搜索防抖定时器引用 */
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** 当前选中的邮箱数组 */
  const currentSelectedEmails = (selectedKeys as string[]) || []

  /** 已选邮箱集合，用于 O(1) 判断 */
  const selectedEmailSet = useMemo(
    () => new Set(currentSelectedEmails),
    [currentSelectedEmails],
  )

  /**
   * 远程搜索用户
   * 调用后端接口根据关键词搜索用户的 username、id、email
   *
   * @param keyword - 搜索关键词
   */
  const searchUsers = useCallback(async (keyword: string) => {
    try {
      setLoading(true)
      const result = await usersService.getAll({ keyword, pageSize: 100 })
      setFilteredUsers(result.data)
    } catch (error) {
      console.error('搜索用户失败:', error)
      setFilteredUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * 根据邮箱列表获取用户详细信息
   * 用于面板打开时回填已选用户到右栏展示
   *
   * @param emails - 邮箱列表
   */
  const fetchSelectedUsers = useCallback(async (emails: string[]) => {
    if (emails.length === 0) {
      setSelectedUsers([])
      return
    }
    try {
      setLoading(true)
      const users: User[] = []
      for (const email of emails) {
        try {
          const result = await usersService.getAll({ keyword: email })
          const user = result.data.find((u: User) => u.email === email)
          if (user) users.push(user)
        } catch (error) {
          console.error(`获取用户信息失败: ${email}`, error)
        }
      }
      setSelectedUsers(users)
    } catch (error) {
      console.error('获取已选用户失败:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * 搜索输入变化处理
   * - < 2 字符：清空结果
   * - ≥ 2 字符：300ms 防抖后触发远程搜索
   *
   * @param text - 输入文本
   */
  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchText(text)
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
      if (text.length >= 2) {
        searchTimeoutRef.current = setTimeout(() => {
          searchUsers(text)
        }, 300)
      } else {
        setFilteredUsers([])
      }
    },
    [searchUsers],
  )

  /**
   * 选中用户：从左栏移到右栏
   *
   * 同步 antd Table 内部状态 + 更新右栏展示 + 通知业务层过滤
   * 不调用 confirm，保持面板打开以便连续选择
   *
   * @param user - 被选中的用户
   */
  const handleSelect = useCallback(
    (user: User) => {
      if (selectedEmailSet.has(user.email)) return
      const newEmails = [...currentSelectedEmails, user.email]
      const newUsers = [...selectedUsers, user]

      setSelectedKeys?.(newEmails as React.Key[])
      setSelectedUsers(newUsers)
      onChange?.(newEmails)
    },
    [
      selectedEmailSet,
      currentSelectedEmails,
      selectedUsers,
      setSelectedKeys,
      onChange,
    ],
  )

  /**
   * 移除用户：从右栏移除
   *
   * @param user - 要移除的用户
   */
  const handleRemove = useCallback(
    (user: User) => {
      const newEmails = currentSelectedEmails.filter(
        (e) => e !== user.email,
      )
      const newUsers = selectedUsers.filter((u) => u.email !== user.email)

      setSelectedKeys?.(newEmails as React.Key[])
      setSelectedUsers(newUsers)
      onChange?.(newEmails)
    },
    [currentSelectedEmails, selectedUsers, setSelectedKeys, onChange],
  )

  /**
   * 清空所有已选用户
   *
   * 仅清空选中项，保留搜索文本，方便用户在搜索结果中重新选择
   */
  const handleClearAll = useCallback(() => {
    clearFilters?.()
    setSelectedKeys?.([])
    setSelectedUsers([])
    onChange?.([])
    close?.()
  }, [clearFilters, setSelectedKeys, onChange, close])

  /**
   * 当选中的 keys 变化时，同步已选用户详情列表
   *
   * 1. 从当前 selectedUsers 中移除已取消选中的用户
   * 2. 加载新增选中用户的详细信息
   */
  useEffect(() => {
    const emails = selectedKeys as string[]

    // 移除已不在选中列表中的用户
    setSelectedUsers((prev) => prev.filter((u) => emails.includes(u.email)))

    // 加载新增选中用户的详情
    const missingEmails = emails.filter(
      (e) => !selectedUsers.find((u) => u.email === e),
    )
    if (missingEmails.length > 0) {
      fetchSelectedUsers(missingEmails)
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

  /** 渲染用户显示标签 */
  const renderUserLabel = (user: User) => `${user.username} ${user.id}`

  return (
    <div
      className="ufd-panel"
      style={{ width }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {/* ========== 双栏布局 ========== */}
      <div className="ufd-columns">
        {/* ----- 左栏：搜索 + 候选列表 ----- */}
        <div className="ufd-column ufd-left">
          <div className="ufd-search">
            <Input
              size="small"
              prefix={<SearchOutlined />}
              placeholder={placeholder}
              value={searchText}
              onChange={(e) => handleSearchChange(e.target.value)}
              allowClear
            />
          </div>
          <div className="ufd-list">
            {loading ? (
              <div className="ufd-loading">
                <Spin size="small" />
              </div>
            ) : searchText.length > 0 && searchText.length < 2 ? (
              <div className="ufd-hint">输入至少 2 个字符开始搜索</div>
            ) : filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const isSelected = selectedEmailSet.has(user.email)
                return (
                  <div
                    key={user.email}
                    className={`ufd-item ${isSelected ? 'ufd-item-disabled' : ''}`}
                    onClick={() => !isSelected && handleSelect(user)}
                  >
                    <span className="ufd-radio">
                      {isSelected ? '●' : '○'}
                    </span>
                    <span className="ufd-label" title={renderUserLabel(user)}>
                      {renderUserLabel(user)}
                    </span>
                  </div>
                )
              })
            ) : searchText.length >= 2 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="无匹配结果"
              />
            ) : (
              <div className="ufd-hint">输入关键词搜索用户</div>
            )}
          </div>
        </div>

        {/* ----- 右栏：已选列表 ----- */}
        <div className="ufd-column ufd-right">
          <div className="ufd-header">
            <span>已选用户 ({selectedUsers.length})</span>
            {selectedUsers.length > 0 && (
              <a className="ufd-clear-link" onClick={handleClearAll}>清空选项</a>
            )}
          </div>
          <div className="ufd-list">
            {selectedUsers.length > 0 ? (
              selectedUsers.map((user) => (
                <div key={user.email} className="ufd-item">
                  <span
                    className="ufd-label"
                    title={renderUserLabel(user)}
                  >
                    {renderUserLabel(user)}
                  </span>
                  <CloseOutlined
                    className="ufd-remove"
                    onClick={() => handleRemove(user)}
                  />
                </div>
              ))
            ) : (
              <div className="ufd-empty">暂无选中用户</div>
            )}
          </div>
        </div>
      </div>


    </div>
  )
}

/**
 * 获取用户筛选图标
 * 根据是否有筛选值显示不同颜色（蓝色表示有筛选值）
 *
 * @param hasValue - 是否有筛选值
 * @returns FilterOutlined 图标组件
 */
export function getUserFilterIcon(hasValue: boolean) {
  return <FilterOutlined style={{ color: hasValue ? '#2563eb' : undefined }} />
}

export default UserFilterDropdown
