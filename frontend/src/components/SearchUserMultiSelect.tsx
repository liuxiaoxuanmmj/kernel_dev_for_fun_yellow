import { useState, useEffect, useRef, useCallback } from 'react'
import { Select, Tag, Spin } from 'antd'
import type { UserCandidate } from '../types'
import { groupService } from '../services/group.service'
import { usersService } from '../services/users.service'

interface SearchUserMultiSelectProps {
  value?: string[]
  onChange?: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
}

export function SearchUserMultiSelect({
  value,
  onChange,
  placeholder = '请输入工号、姓名或邮箱搜索',
  disabled = false,
}: SearchUserMultiSelectProps) {
  const [options, setOptions] = useState<UserCandidate[]>([])
  const [loading, setLoading] = useState(false)
  const [userMap, setUserMap] = useState<Map<string, UserCandidate>>(new Map())
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const searchUsers = useCallback(async (keyword: string) => {
    try {
      setLoading(true)
      const response = await groupService.searchCandidates(keyword, 1, 20)
      setOptions(response.data)
      setUserMap((prev) => {
        const next = new Map(prev)
        response.data.forEach((u) => next.set(u.email, u))
        return next
      })
    } catch (error) {
      console.error('搜索用户失败:', error)
      setOptions([])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSearch = useCallback(
    (keyword: string) => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
      debounceTimer.current = setTimeout(() => {
        searchUsers(keyword)
      }, 300)
    },
    [searchUsers],
  )

  const handleChange = useCallback(
    (emails: string[]) => {
      onChange?.(emails)
      // 同步更新 userMap 中选中的用户（从 options 中补充）
      setUserMap((prev) => {
        const next = new Map(prev)
        emails.forEach((email) => {
          const user = options.find((u) => u.email === email)
          if (user && !next.has(email)) {
            next.set(email, user)
          }
        })
        return next
      })
    },
    [onChange, options],
  )

  // 回填未知用户信息
  useEffect(() => {
    if (!value || value.length === 0) return
    const unknownEmails = value.filter((e) => !userMap.has(e))
    if (unknownEmails.length === 0) return

    unknownEmails.forEach(async (email) => {
      try {
        const user = await usersService.getMiniProfile(email)
        if (user) {
          setUserMap((prev) => {
            if (prev.has(email)) return prev
            const next = new Map(prev)
            next.set(email, user)
            return next
          })
        }
      } catch (e) {
        // ignore
      }
    })
  }, [value])

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [])

  const tagRender = (props: any) => {
    const { value, closable, onClose } = props
    const user = userMap.get(value)
    return (
      <Tag
        closable={closable}
        onClose={onClose}
        style={{
          marginRight: 3,
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: '22px',
        }}
        title={user ? `${user.username} ${user.id}` : value}
      >
        {user ? `${user.username} ${user.id}` : value}
      </Tag>
    )
  }

  return (
    <Select
      mode="multiple"
      showSearch
      allowClear
      disabled={disabled}
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      onSearch={handleSearch}
      filterOption={false}
      notFoundContent={loading ? <Spin size="small" /> : '无匹配结果'}
      style={{ width: '100%' }}
      tagRender={tagRender}
      maxTagCount={Infinity}
    >
      {options.map((user) => (
        <Select.Option key={user.email} value={user.email}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 500 }}>{user.username}</span>
            <span style={{ color: '#666' }}>{user.id}</span>
            <Tag style={{ fontSize: 11, padding: '0 4px', lineHeight: '16px' }}>
              {user.role}
            </Tag>
          </div>
        </Select.Option>
      ))}
    </Select>
  )
}

export default SearchUserMultiSelect
