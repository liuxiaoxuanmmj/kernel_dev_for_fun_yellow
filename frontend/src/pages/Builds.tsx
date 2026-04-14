import { useState, useEffect, useRef, useCallback } from 'react'
import { Table, Button, Modal, Form, Select, message, Space, Tag, Popconfirm, Radio } from 'antd'
import { PlusOutlined, DeleteOutlined, LinkOutlined, SearchOutlined, FilterOutlined } from '@ant-design/icons'
import { buildsService } from '../services/builds.service'
import { mrService } from '../services/mr.service'
import type { Build, MR } from '../types'
import { BUILD_STATUS_OPTIONS, BRANCH_TYPE_OPTIONS } from '../utils/constants'
import { formatDate, getStatusColor, formatBuildStatus, formatBranchType } from '../utils/formatters'
import './Builds.css'
import { useAuth } from '@/contexts/AuthContext'

function useDebounce<T extends (...args: any[]) => any>(fn: T, delay: number): T {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  return useCallback((...args: Parameters<T>) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      fn(...args)
    }, delay)
  }, [fn, delay]) as T
}

function BuildsPage() {
  const [builds, setBuilds] = useState<Build[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [filterMR, setFilterMR] = useState<string | undefined>()
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [filterBuildType, setFilterBuildType] = useState<string | undefined>()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [form] = Form.useForm()
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const { user } = useAuth()
  
  const [mrOptions, setMrOptions] = useState<MR[]>([])
  const [mrLoading, setMrLoading] = useState(false)
  const [selectedMrInfo, setSelectedMrInfo] = useState<{ id: string; label: string } | null>(null)
  const [filterMrOption, setFilterMrOption] = useState<MR | null>(null)

  useEffect(() => {
    fetchBuilds()
  }, [currentPage, pageSize, filterMR, filterStatus, filterBuildType])

  useEffect(() => {
    const savedMode = localStorage.getItem('loginDarkMode')
    if (savedMode) {
      const mode = savedMode === 'true'
      setDarkMode(mode)
      darkModeRef.current = mode
    }

    const handleStorageChange = () => {
      const mode = localStorage.getItem('loginDarkMode')
      if (mode) {
        const newMode = mode === 'true'
        if (newMode !== darkModeRef.current) {
          darkModeRef.current = newMode
          setDarkMode(newMode)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const fetchBuilds = async () => {
    try {
      setLoading(true)
      const result = await buildsService.getAll({
        mrRecordId: filterMR,
        status: filterStatus,
        buildType: filterBuildType,
        page: currentPage,
        pageSize: pageSize,
      })
      setBuilds(result.data)
      setTotal(result.total)
    } catch (error) {
      message.error('获取构建列表失败')
    } finally {
      setLoading(false)
    }
  }

  const searchMRs = async (keyword: string) => {
    if (!keyword || keyword.trim().length < 1) {
      return
    }
    try {
      setMrLoading(true)
      const result = await mrService.getAll({ 
        keyword: keyword.trim(),
        pageSize: 20 
      })
      setMrOptions(result.data)
    } catch (error) {
      console.error('搜索MR失败:', error)
    } finally {
      setMrLoading(false)
    }
  }

  const debouncedSearchMR = useDebounce(searchMRs, 300)

  const handleMRSearch = (value: string) => {
    debouncedSearchMR(value)
  }

  const handleAdd = () => {
    form.resetFields()
    setMrOptions([])
    setSelectedMrInfo(null)
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await buildsService.delete(id)
      message.success('删除成功')
      fetchBuilds()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      await buildsService.create({
        mrRecordId: values.mrRecordId,
        buildType: values.buildType,
        createdBy: user?.email || '',
      })
      message.success('创建成功')
      setModalVisible(false)
      fetchBuilds()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const handlePaginationChange = (page: number, size: number) => {
    if (size !== pageSize) {
      setCurrentPage(1)
      setPageSize(size)
    } else {
      setCurrentPage(page)
    }
  }

  const columns = [
    {
      title: '关联MR',
      dataIndex: 'mrRecords',
      key: 'mrRecords',
      width: 180,
      filteredValue: filterMR ? [filterMR] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => {
        const displayOptions = filterMrOption 
          ? [filterMrOption, ...mrOptions.filter(m => m.id !== filterMrOption.id)]
          : mrOptions
        
        return (
          <div style={{ padding: 8, width: 280 }}>
            <Select
              placeholder="输入关键词搜索MR"
              style={{ width: '100%', marginBottom: 8 }}
              value={selectedKeys[0]}
              onChange={(value) => {
                setSelectedKeys(value ? [value] : [])
                if (value) {
                  const selectedMr = displayOptions.find(m => m.id === value)
                  if (selectedMr) {
                    setFilterMrOption(selectedMr)
                  }
                } else {
                  setFilterMrOption(null)
                }
              }}
              showSearch
              filterOption={false}
              onSearch={handleMRSearch}
              loading={mrLoading}
              allowClear
              notFoundContent={mrLoading ? '搜索中...' : '请输入关键词搜索'}
            >
              {displayOptions.map(m => (
                <Select.Option 
                  key={m.id} 
                  value={m.id}
                  title={`MR-${String(m.id).slice(-6)} - ${m.description || '无描述'}`}
                >
                  MR-{String(m.id).slice(-6)} - {m.description?.substring(0, 30) || '无描述'}
                </Select.Option>
              ))}
            </Select>
            <Space>
              <Button
                type="primary"
                onClick={() => {
                  confirm()
                  setFilterMR(selectedKeys[0])
                  setCurrentPage(1)
                }}
                icon={<SearchOutlined />}
                size="small"
                style={{ width: 90 }}
              >
                搜索
              </Button>
              <Button
                onClick={() => {
                  clearFilters()
                  setFilterMR(undefined)
                  setFilterMrOption(null)
                  setCurrentPage(1)
                }}
                size="small"
                style={{ width: 90 }}
              >
                重置
              </Button>
            </Space>
          </div>
        )
      },
      filterIcon: (filtered: boolean) => (
        <SearchOutlined style={{ color: filtered ? '#2563eb' : undefined }} />
      ),
      render: (mrRecords: any[]) => {
        if (!mrRecords || mrRecords.length === 0) return '-'
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {mrRecords.map((mrRecord: any) => {
              const mr = mrRecord.MRRecord
              if (!mr) return null
              return (
                <Tag key={mrRecord.id} color="blue" style={{ margin: 0 }}>
                  MR-{String(mr.id).slice(-6)}
                </Tag>
              )
            })}
          </div>
        )
      },
    },
    {
      title: '构建类型',
      dataIndex: 'buildType',
      key: 'buildType',
      width: 150,
      filters: BRANCH_TYPE_OPTIONS.map(opt => ({
        text: opt.label,
        value: opt.value,
      })),
      filteredValue: filterBuildType ? [filterBuildType] : null,
      onFilter: () => true,
      filterDropdown: ({ close }: any) => (
        <div style={{ padding: '8px' }}>
          <Radio.Group
            value={filterBuildType || 'all'}
            onChange={(e) => {
              const value = e.target.value === 'all' ? undefined : e.target.value
              setFilterBuildType(value)
              setCurrentPage(1)
              close()
            }}
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <Radio value="all" style={{ margin: '4px 0' }}>全部</Radio>
            {BRANCH_TYPE_OPTIONS.map(opt => (
              <Radio key={opt.value} value={opt.value} style={{ margin: '4px 0' }}>
                {opt.label}
              </Radio>
            ))}
          </Radio.Group>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined 
          style={{ color: filterBuildType ? '#2563eb' : undefined }} 
        />
      ),
      render: (type: string) => <Tag color="blue">{formatBranchType(type)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      filters: BUILD_STATUS_OPTIONS.map(opt => ({
        text: opt.label,
        value: opt.value,
      })),
      filteredValue: filterStatus ? [filterStatus] : null,
      onFilter: () => true,
      filterDropdown: ({ close }: any) => (
        <div style={{ padding: '8px' }}>
          <Radio.Group
            value={filterStatus || 'all'}
            onChange={(e) => {
              const value = e.target.value === 'all' ? undefined : e.target.value
              setFilterStatus(value)
              setCurrentPage(1)
              close()
            }}
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <Radio value="all" style={{ margin: '4px 0' }}>全部</Radio>
            {BUILD_STATUS_OPTIONS.map(opt => (
              <Radio key={opt.value} value={opt.value} style={{ margin: '4px 0' }}>
                {opt.label}
              </Radio>
            ))}
          </Radio.Group>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined 
          style={{ color: filterStatus ? '#2563eb' : undefined }} 
        />
      ),
      render: (status: string) => <Tag color={getStatusColor(status)}>{formatBuildStatus(status)}</Tag>,
    },
    {
      title: '构建URL',
      dataIndex: 'buildUrl',
      key: 'buildUrl',
      width: 150,
      render: (url: string) => url ? <a href={url} target="_blank" rel="noopener noreferrer" className="build-link"><LinkOutlined /> 查看构建</a> : '-',
    },
    {
      title: '创建人',
      dataIndex: 'User',
      key: 'User',
      width: 120,
      render: (user: any) => user?.username || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right' as const,
      render: (_: any, record: Build) => (
        <Space size="small">
          <Popconfirm title="确认删除" description="确定要删除这个构建任务吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger>
              <DeleteOutlined />
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
      </svg>
      <h3 className="empty-state-title">暂无构建记录</h3>
      <p className="empty-state-description">系统中还没有构建记录，点击下方按钮创建第一个构建任务</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增构建</span>
      </button>
    </div>
  )

  const hasFilters = filterMR || filterStatus || filterBuildType

  return (
    <div className={`builds-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="builds-header">
        <div className="builds-header-left">
          <svg className="builds-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
          </svg>
          <h1 className="builds-title">构建管理</h1>
        </div>
        <div className="builds-header-actions">
          <button className="add-build-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增构建</span>
          </button>
        </div>
      </div>

      <div className="builds-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : builds.length === 0 && !hasFilters ? (
          renderEmptyState()
        ) : (
          <Table
            className="builds-table"
            columns={columns}
            dataSource={builds}
            rowKey="id"
            loading={loading}
            locale={{
              emptyText: hasFilters ? '没有找到符合条件的数据，请尝试调整筛选条件' : '暂无数据'
            }}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{
              x: 1200,
              y: 'calc(100vh - 380px)',
            }}
          />
        )}
      </div>

      <Modal
        className="builds-modal"
        title="新增构建"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item label="MR" name="mrRecordId" rules={[{ required: true, message: '请选择MR' }]}>
            <Select 
              placeholder="请输入关键词搜索MR" 
              allowClear 
              showSearch 
              filterOption={false}
              onSearch={handleMRSearch}
              loading={mrLoading}
              notFoundContent={mrLoading ? '搜索中...' : '请输入关键词搜索'}
              optionLabelProp="title"
            >
              {mrOptions.map(m => (
                <Select.Option 
                  key={m.id} 
                  value={m.id}
                  title={`MR-${String(m.id).slice(-6)} - ${m.description || '无描述'}`}
                >
                  MR-{String(m.id).slice(-6)} - {m.description?.substring(0, 50) || '无描述'}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="构建类型" name="buildType" rules={[{ required: true, message: '请选择构建类型' }]}>
            <Select placeholder="请选择构建类型" allowClear>
              {BRANCH_TYPE_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default BuildsPage
