import { useState, useCallback, useEffect, useRef } from 'react'
import { Select, Button, Spin } from 'antd'
import { FilterOutlined } from '@ant-design/icons'
import type { MR } from '../types'
import { mrService } from '../services/mr.service'

export interface MRFilterDropdownProps {
  setSelectedKeys: (selectedKeys: React.Key[]) => void
  selectedKeys: React.Key[]
  confirm: () => void
  clearFilters?: () => void
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  width?: number
  /**
   * 关闭下拉框的方法。
   * 由 useControlledFilterColumn 注入，在确定/重置后调用以关闭面板。
   */
  close?: () => void
}

export function MRFilterDropdown({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  value,
  onChange,
  placeholder = '搜索MR描述',
  width = 280,
  close,
}: MRFilterDropdownProps) {
  const [filteredMRs, setFilteredMRs] = useState<MR[]>([])
  const [selectedMRs, setSelectedMRs] = useState<MR[]>([])
  const [loading, setLoading] = useState(false)
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const searchMRs = useCallback(async (keyword: string) => {
    if (!keyword || keyword.length < 1) {
      setFilteredMRs([])
      return
    }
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
          if (mr) {
            mrs.push(mr)
          }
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

  const handleSearch = useCallback((keyword: string) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    searchTimeoutRef.current = setTimeout(() => {
      searchMRs(keyword)
    }, 300)
  }, [searchMRs])

  const handleFocus = useCallback(() => {
    const currentSelectedKeys = selectedKeys as string[]
    if (currentSelectedKeys.length > 0) {
      fetchSelectedMRs(currentSelectedKeys)
    }
  }, [selectedKeys, fetchSelectedMRs])

  const handleConfirm = useCallback(() => {
    confirm()
    onChange(selectedKeys as string[])
    close?.()
  }, [confirm, onChange, selectedKeys, close])

  const handleReset = useCallback(() => {
    clearFilters()
    confirm()
    onChange([])
    setFilteredMRs([])
    setSelectedMRs([])
    close?.()
  }, [clearFilters, confirm, onChange, close])

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const currentSelectedKeys = selectedKeys as string[]
    const missingMRs = currentSelectedKeys.filter(
      id => !selectedMRs.find(m => m.id === id)
    )
    if (missingMRs.length > 0) {
      fetchSelectedMRs(currentSelectedKeys)
    }
  }, [selectedKeys, selectedMRs, fetchSelectedMRs])

  const renderOption = (mr: MR) => {
    const description = mr.description || `MR-${String(mr.id).slice(-6)}`
    const label = `${description} (MR-${String(mr.id).slice(-6)})`
    return (
      <Select.Option key={mr.id} value={mr.id} label={label}>
        <div style={{ lineHeight: '1.4' }}>
          <div style={{ fontWeight: 500 }}>{description}</div>
          <div style={{ fontSize: 12, color: '#888' }}>MR-{String(mr.id).slice(-6)}</div>
        </div>
      </Select.Option>
    )
  }

  return (
    <div style={{ padding: 8 }}>
      <Select
        placeholder={placeholder}
        mode="multiple"
        allowClear
        showSearch={{
          filterOption: false,
          autoClearSearchValue: true,
        }}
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
        {selectedMRs
          .filter(mr => !filteredMRs.find(m => m.id === mr.id))
          .map(renderOption)}
        {filteredMRs.map(renderOption)}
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

export function getMRFilterIcon(hasValue: boolean) {
  return <FilterOutlined style={{ color: hasValue ? '#2563eb' : undefined }} />
}

export default MRFilterDropdown
