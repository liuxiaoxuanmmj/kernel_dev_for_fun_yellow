import { useState, useCallback, useEffect, useRef } from 'react'
import { Select, Button, Spin } from 'antd'
import { FilterOutlined } from '@ant-design/icons'
import type { User } from '../types'
import { usersService } from '../services/users.service'

/**
 * 用户筛选下拉框组件
 * 用于 Ant Design Table 列头的用户筛选，支持远程搜索、多选
 * 
 * 使用场景：
 * - MR列表页的创建人筛选
 * - 主干评审页的创建人、评审人筛选
 * 
 * 特性：
 * - 输入即搜索，300ms防抖
 * - 支持多选用户
 * - 显示格式：姓名 (工号)
 * - 表单提交值：邮箱数组（主键）
 * - 已选用户回填时正确显示姓名而非邮箱
 */

export interface UserFilterDropdownProps {
  /** AntD Table filterDropdown 参数：设置选中的key */
  setSelectedKeys: (selectedKeys: React.Key[]) => void
  /** AntD Table filterDropdown 参数：当前选中的key */
  selectedKeys: React.Key[]
  /** AntD Table filterDropdown 参数：确认筛选 */
  confirm: () => void
  /** AntD Table filterDropdown 参数：清除筛选 */
  clearFilters?: () => void
  /** 当前筛选值（邮箱数组） */
  value: string[]
  /** 筛选值变化回调 */
  onChange: (value: string[]) => void
  /** 占位文本 */
  placeholder?: string
  /** 下拉框宽度 */
  width?: number
  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入，在确定/重置后调用以关闭面板。
   */
  close?: () => void
}

/**
 * 用户筛选下拉框组件
 * 
 * 修复问题：
 * 1. 搜索文本在点击后保持可见
 * 2. 已选用户正确显示为"姓名 (ID)"而不是邮箱
 * 
 * @param props - 组件属性
 * @returns 用户筛选下拉框
 */
export function UserFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  value,
  onChange,
  placeholder = '搜索姓名或工号',
  width = 260,
  close,
}: UserFilterDropdownProps) {
  // 搜索结果列表（从后端获取的用户列表）
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  
  // 已选用户列表（用于回填显示，确保选中的用户始终有对应的Option）
  const [selectedUsers, setSelectedUsers] = useState<User[]>([])
  
  // 加载状态
  const [loading, setLoading] = useState(false)
  
  // 防抖定时器引用
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /**
   * 搜索用户
   * 调用后端接口根据关键词搜索用户
   * 
   * @param keyword - 搜索关键词（姓名、工号或邮箱）
   */
  const searchUsers = useCallback(async (keyword: string) => {
    if (!keyword || keyword.length < 1) {
      setFilteredUsers([])
      return
    }
    try {
      setLoading(true)
      // 增加 pageSize 以确保搜索结果完整，避免模糊匹配时结果被截断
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
   * 【修改】根据邮箱列表获取用户详细信息
   * 用于回填已选用户的显示信息（仅在搜索结果中找不到时调用）
   * 
   * @param emails - 邮箱列表
   */
  const fetchSelectedUsers = useCallback(async (emails: string[]) => {
    if (emails.length === 0) {
      setSelectedUsers([])
      return
    }
    try {
      // 【优化】只查询不在搜索结果中的用户
      const missingEmails = emails.filter(
        email => !filteredUsers.find(u => u.email === email)
      )
      
      if (missingEmails.length === 0) return
      
      setLoading(true)
      const users: User[] = []
      // 逐个获取用户信息（因为后端可能没有提供批量查询接口）
      for (const email of missingEmails) {
        try {
          // 使用邮箱作为关键词搜索用户
          const result = await usersService.getAll({ keyword: email })
          const user = result.data.find((u: User) => u.email === email)
          if (user) {
            users.push(user)
          }
        } catch (error) {
          console.error(`获取用户信息失败: ${email}`, error)
        }
      }
      // 【修改】追加到已有用户列表，而不是覆盖
      setSelectedUsers(prev => {
        const existingEmails = new Set(prev.map(u => u.email))
        const newUsers = users.filter(u => !existingEmails.has(u.email))
        return [...prev, ...newUsers]
      })
    } catch (error) {
      console.error('获取已选用户失败:', error)
    } finally {
      setLoading(false)
    }
    // 【依赖】添加 filteredUsers，确保能正确判断哪些用户已在搜索结果中
  }, [filteredUsers])

  /**
   * 处理搜索输入变化
   * 使用300ms防抖避免频繁请求后端
   * 
   * @param keyword - 输入的关键词
   */
  const handleSearch = useCallback((keyword: string) => {
    // 清除之前的定时器
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    
    // 设置新的定时器，300ms后执行搜索
    searchTimeoutRef.current = setTimeout(() => {
      searchUsers(keyword)
    }, 300)
  }, [searchUsers])

  /**
   * 处理下拉框展开/聚焦事件
   * 当用户打开下拉框时，如果已经有选中的用户，需要加载这些用户的详细信息
   * 以确保Select能正确显示"姓名 (ID)"而不是邮箱
   */
  const handleFocus = useCallback(() => {
    const currentSelectedKeys = selectedKeys as string[]
    if (currentSelectedKeys.length > 0) {
      // 加载已选用户的详细信息用于回填显示
      fetchSelectedUsers(currentSelectedKeys)
    }
  }, [selectedKeys, fetchSelectedUsers])

  /**
   * 处理确定按钮点击
   * 确认筛选并触发onChange回调
   */
  /**
   * 处理确定按钮点击
   * 确认筛选并触发onChange回调，同时关闭面板
   */
  const handleConfirm = useCallback(() => {
    confirm()
    onChange(selectedKeys as string[])
    close?.()
  }, [confirm, onChange, selectedKeys, close])

  /**
   * 处理重置按钮点击
   * 清空筛选并触发onChange回调，同时关闭面板
   */
  const handleReset = useCallback(() => {
    clearFilters()
    confirm()
    onChange([])
    setFilteredUsers([])
    setSelectedUsers([])
    close?.()
  }, [clearFilters, confirm, onChange, close])

  /**
   * 组件挂载时清理定时器
   */
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  /**
   * 【修改】当选中的keys变化时，更新已选用户列表
   * 
   * 问题修复：原代码每次选中都会调用 fetchSelectedUsers 逐个查询已选邮箱，
   * 导致用户点击搜索结果时产生额外的 API 请求。
   * 
   * 解决方案：
   * 1. 首先检查缺失的用户是否已经在搜索结果（filteredUsers）中
   * 2. 如果搜索结果中已有，直接使用，不再发起 API 请求
   * 3. 只有不在搜索结果中的用户，才调用 fetchSelectedUsers
   */
  useEffect(() => {
    const currentSelectedKeys = selectedKeys as string[]
    
    // 找出还没有加载详细信息的用户
    const missingUsers = currentSelectedKeys.filter(
      email => !selectedUsers.find(u => u.email === email)
    )
    
    if (missingUsers.length === 0) return
    
    // 【优化】先从搜索结果中补充已存在的用户信息
    // 避免不必要的 API 请求
    const usersFromSearch = missingUsers
      .map(email => filteredUsers.find(u => u.email === email))
      .filter((u): u is User => u !== undefined)
    
    if (usersFromSearch.length > 0) {
      setSelectedUsers(prev => [...prev, ...usersFromSearch])
    }
    
    // 剩余不在搜索结果中的用户，才需要调用 API 查询
    const remainingMissing = missingUsers.filter(
      email => !filteredUsers.find(u => u.email === email)
    )
    
    if (remainingMissing.length > 0) {
      fetchSelectedUsers(currentSelectedKeys)
    }
  }, [selectedKeys, selectedUsers, filteredUsers, fetchSelectedUsers])

  /**
   * 渲染下拉选项
   * 显示格式：姓名 (工号)
   * 使用label属性确保选中后显示正确的文本
   * 
   * @param user - 用户对象
   * @returns Select.Option组件
   */
  const renderOption = (user: User) => {
    const label = `${user.username} ${user.id}`
    return (
      <Select.Option key={user.email} value={user.email} label={label}>
        {label}
      </Select.Option>
    )
  }

  return (
    <div style={{ padding: 8 }}>
      <Select
        placeholder={placeholder}
        mode="multiple"
        allowClear
        // showSearch配置：关闭前端过滤，选中后自动清空搜索框
        showSearch={{
          filterOption: false,
          autoClearSearchValue: true,
        }}
        // 指定选中后显示的属性为label（修复显示邮箱问题）
        optionLabelProp="label"
        maxTagCount={1}
        maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
        value={selectedKeys as string[]}
        onChange={(values) => setSelectedKeys(values as React.Key[])}
        onSearch={handleSearch}
        onFocus={handleFocus}
        loading={loading}
        style={{ width, marginBottom: 8 }}
        notFoundContent={loading ? <Spin size="small" /> : '无匹配结果'}
      >
        {/* 
          渲染选项列表：
          1. 首先渲染已选用户（确保已选用户始终有Option，能正确显示label）
          2. 然后渲染搜索结果（排除已选用户避免重复）
        */}
        {selectedUsers
          .filter(user => !filteredUsers.find(u => u.email === user.email))
          .map(renderOption)}
        {filteredUsers.map(renderOption)}
      </Select>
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

/**
 * 获取用户筛选图标
 * 根据是否有筛选值显示不同颜色（蓝色表示有筛选值）
 * 
 * @param hasValue - 是否有筛选值
 * @returns FilterOutlined图标组件
 */
export function getUserFilterIcon(hasValue: boolean) {
  return <FilterOutlined style={{ color: hasValue ? '#2563eb' : undefined }} />
}

export default UserFilterDropdown
