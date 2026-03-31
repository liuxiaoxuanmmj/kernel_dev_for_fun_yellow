import { useState, useEffect, useRef, useCallback } from 'react'
import { Select, Tag, Spin } from 'antd'
import type { UserCandidate } from '../types'
import { groupService } from '../services/group.service'
import { usersService } from '../services/users.service'

/**
 * 用户搜索选择组件
 * 用于PL/SE/属地SE字段的选择，支持远程搜索、防抖、自定义选项显示
 * 
 * 特性：
 * - 输入即搜索，300ms防抖
 * - 下拉选项显示：姓名 ID + 角色标签 + 所属组信息
 * - 选中后显示：姓名 ID
 * - 表单提交值：邮箱（主键）
 * - 支持编辑回填
 */

interface SearchUserSelectProps {
  /** 当前值（邮箱） */
  value?: string
  /** 值变化回调 */
  onChange?: (value: string | undefined) => void
  /** 占位文本 */
  placeholder?: string
  /** 是否允许清除 */
  allowClear?: boolean
  /** 是否禁用 */
  disabled?: boolean
}

/**
 * 用户搜索选择组件
 */
export function SearchUserSelect({
  value,
  onChange,
  placeholder = '请输入工号、姓名或邮箱搜索',
  allowClear = true,
  disabled = false,
}: SearchUserSelectProps) {
  // 搜索关键词
  const [searchKeyword, setSearchKeyword] = useState('')
  // 搜索结果列表
  const [options, setOptions] = useState<UserCandidate[]>([])
  // 加载状态
  const [loading, setLoading] = useState(false)
  // 已选用户信息（用于编辑回填）
  const [selectedUser, setSelectedUser] = useState<UserCandidate | null>(null)
  // 防抖定时器
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /**
   * 搜索用户
   * 调用后端接口搜索候选用户
   */
  const searchUsers = useCallback(async (keyword: string) => {
    try {
      setLoading(true)
      const response = await groupService.searchCandidates(keyword, 1, 20)
      setOptions(response.data)
    } catch (error) {
      console.error('搜索用户失败:', error)
      setOptions([])
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * 获取用户简要信息（用于编辑回填）
   * 当传入value但options中没有时，调接口获取用户信息
   */
  const fetchUserProfile = useCallback(async (email: string) => {
    try {
      const user = await usersService.getMiniProfile(email)
      setSelectedUser(user)
    } catch (error) {
      console.error('获取用户信息失败:', error)
      setSelectedUser(null)
    }
  }, [])

  /**
   * 处理搜索输入变化
   * 使用300ms防抖避免频繁请求
   */
  const handleSearch = useCallback((keyword: string) => {
    setSearchKeyword(keyword)

    // 清除之前的定时器
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    // 设置新的定时器，300ms后执行搜索
    debounceTimer.current = setTimeout(() => {
      searchUsers(keyword)
    }, 300)
  }, [searchUsers])

  /**
   * 处理选择变化
   */
  const handleChange = useCallback((selectedValue: string | undefined) => {
    onChange?.(selectedValue)
    
    // 更新已选用户信息
    if (selectedValue) {
      const user = options.find((u) => u.email === selectedValue)
      if (user) {
        setSelectedUser(user)
      }
    } else {
      setSelectedUser(null)
    }
  }, [onChange, options])

  /**
   * 处理下拉框展开
   * 展开时如果搜索词为空且没有选项，则加载一些数据
   */
  const handleDropdownVisibleChange = useCallback((open: boolean) => {
    if (open && options.length === 0 && !searchKeyword) {
      searchUsers('')
    }
  }, [options.length, searchKeyword, searchUsers])

  /**
   * 组件卸载时清除定时器
   */
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [])

  /**
   * 当value变化时，如果本地没有该用户信息，则获取
   */
  useEffect(() => {
    if (value && !options.find((u) => u.email === value) && selectedUser?.email !== value) {
      fetchUserProfile(value)
    }
  }, [value, options, selectedUser?.email, fetchUserProfile])

  /**
   * 渲染下拉选项
   * 显示格式：
   * - 第一行：姓名 ID [角色标签]
   * - 第二行：所属组信息（如有）
   */
  const renderOption = (user: UserCandidate) => {
    // 选中后显示的文本：姓名 ID
    const label = `${user.username} ${user.id}`

    return (
      <Select.Option
        key={user.email}
        value={user.email}
        label={label}
      >
        <div style={{ padding: '4px 0' }}>
          {/* 第一行：姓名 ID + 角色标签 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 500 }}>{user.username}</span>
            <span style={{ color: '#666' }}>{user.id}</span>
            <Tag style={{ fontSize: 11, padding: '0 4px', lineHeight: '16px' }}>{user.role}</Tag>
          </div>
          {/* 第二行：所属组信息 */}
          {user.groups.length > 0 && (
            <div
              style={{
                fontSize: 12,
                color: '#666',
                marginTop: 4,
                whiteSpace: 'normal',
                lineHeight: 1.5,
              }}
            >
              {user.groups.map((g) => `${g.name}(${g.roleInGroup})`).join(', ')}
            </div>
          )}
        </div>
      </Select.Option>
    )
  }

  return (
    <Select
      showSearch
      allowClear={allowClear}
      disabled={disabled}
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      onSearch={handleSearch}
      onDropdownVisibleChange={handleDropdownVisibleChange}
      filterOption={false} // 关闭前端过滤，使用后端搜索
      notFoundContent={loading ? <Spin size="small" /> : '无匹配结果'}
      style={{ width: '100%' }}
      optionLabelProp="label" // 选中后显示label属性
    >
      {/* 优先显示已选用户（编辑回填场景） */}
      {selectedUser && !options.find((u) => u.email === selectedUser.email) && (
        renderOption(selectedUser)
      )}
      {/* 搜索结果 */}
      {options.map((user) => renderOption(user))}
    </Select>
  )
}

export default SearchUserSelect
