import { useState, useEffect } from 'react'
import { Button, Modal, Form, Input, message, Checkbox, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ProjectOutlined, UserOutlined, TeamOutlined, FileTextOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { projectsService } from '../services/projects.service'
import { mrService } from '../services/mr.service'
import type { Project, MR } from '../types'
import './Projects.css'

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [form] = Form.useForm()
  const [searchText, setSearchText] = useState('')
  const [filterOwner, setFilterOwner] = useState('')
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])
  const [batchMode, setBatchMode] = useState(false)
  const [projectMRs, setProjectMRs] = useState<Record<string, MR[]>>({})
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    fetchProjects()
    const isDark = document.documentElement.classList.contains('dark')
    setDarkMode(isDark)
  }, [])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const data = await projectsService.getAll()
      
      const projectMRData: Record<string, MR[]> = {}
      for (const project of data) {
        try {
          const mrs = await mrService.getMRsByProject(project.id)
          projectMRData[project.id] = mrs
        } catch (error) {
          projectMRData[project.id] = []
        }
      }
      
      setProjectMRs(projectMRData)
      
      const projectsWithStats = data.map(project => ({
        ...project,
        mrCount: projectMRData[project.id]?.length || 0,
        memberCount: project.members?.length || 0
      }))
      
      setProjects(projectsWithStats)
    } catch (error) {
      message.error('获取项目列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingProject(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (project: Project, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    setEditingProject(project)
    form.setFieldsValue(project)
    setModalVisible(true)
  }

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    try {
      await projectsService.delete(id)
      message.success('删除成功')
      fetchProjects()
      setSelectedProjects(prev => prev.filter(pId => pId !== id))
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingProject) {
        await projectsService.update(editingProject.id, values)
        message.success('更新成功')
      } else {
        await projectsService.create(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchProjects()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const handleSelectProject = (projectId: string, checked: boolean) => {
    if (checked) {
      setSelectedProjects(prev => [...prev, projectId])
    } else {
      setSelectedProjects(prev => prev.filter(id => id !== projectId))
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProjects(filteredProjects.map(p => p.id))
    } else {
      setSelectedProjects([])
    }
  }

  const handleBatchDelete = async () => {
    try {
      await Promise.all(selectedProjects.map(id => projectsService.delete(id)))
      message.success(`成功删除 ${selectedProjects.length} 个项目`)
      setSelectedProjects([])
      setBatchMode(false)
      fetchProjects()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) {
      return '今天'
    } else if (diffDays === 1) {
      return '昨天'
    } else if (diffDays < 7) {
      return `${diffDays}天前`
    } else if (diffDays < 30) {
      return `${Math.floor(diffDays / 7)}周前`
    } else {
      return date.toLocaleDateString()
    }
  }

  const filteredProjects = projects.filter(project => {
    const matchSearch = !searchText || 
      project.name.toLowerCase().includes(searchText.toLowerCase()) ||
      project.description?.toLowerCase().includes(searchText.toLowerCase())
    const matchOwner = !filterOwner || 
      project.owner?.username?.toLowerCase().includes(filterOwner.toLowerCase()) ||
      project.ownerId?.toLowerCase().includes(filterOwner.toLowerCase())
    return matchSearch && matchOwner
  })

  const stats = {
    total: projects.length,
    totalMRs: projects.reduce((sum, p) => sum + (p.mrCount || 0), 0),
    totalMembers: projects.reduce((sum, p) => sum + (p.memberCount || 0), 0),
    activeProjects: projects.filter(p => {
      const mrs = projectMRs[p.id] || []
      const recentMRs = mrs.filter(mr => {
        const created = new Date(mr.createdAt || '')
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        return created > weekAgo
      })
      return recentMRs.length > 0
    }).length
  }

  return (
    <div className={`projects-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="projects-header">
        <div className="projects-header-left">
          <svg className="projects-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
          <h1 className="projects-title">项目管理</h1>
        </div>
        <div className="projects-header-actions">
          {selectedProjects.length > 0 && batchMode && (
            <Popconfirm
              title="批量删除"
              description={`确定要删除选中的 ${selectedProjects.length} 个项目吗？`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
            >
              <Button className="batch-action-btn active" danger>
                <DeleteOutlined />
                删除选中 ({selectedProjects.length})
              </Button>
            </Popconfirm>
          )}
          <Button 
            className={`batch-action-btn ${batchMode ? 'active' : ''}`}
            onClick={() => {
              setBatchMode(!batchMode)
              setSelectedProjects([])
            }}
          >
            {batchMode ? '取消批量操作' : '批量操作'}
          </Button>
          <Button className="add-project-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增项目</span>
          </Button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon projects">
            <ProjectOutlined />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">项目总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon mrs">
            <FileTextOutlined />
          </div>
          <div className="stat-value">{stats.totalMRs}</div>
          <div className="stat-label">MR总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon members">
            <TeamOutlined />
          </div>
          <div className="stat-value">{stats.totalMembers}</div>
          <div className="stat-label">成员总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon active">
            <ThunderboltOutlined />
          </div>
          <div className="stat-value">{stats.activeProjects}</div>
          <div className="stat-label">活跃项目</div>
        </div>
      </div>

      <div className="filter-wrapper">
        <div className="filter-row">
          <div className="filter-item">
            <div className="filter-label">搜索项目</div>
            <input
              className="filter-input"
              placeholder="搜索项目名称或描述..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <div className="filter-item">
            <div className="filter-label">负责人</div>
            <input
              className="filter-input"
              placeholder="筛选负责人..."
              value={filterOwner}
              onChange={(e) => setFilterOwner(e.target.value)}
            />
          </div>
          {batchMode && filteredProjects.length > 0 && (
            <div className="filter-item" style={{ minWidth: 'auto', flex: '0 0 auto' }}>
              <div className="filter-label">全选</div>
              <Checkbox
                checked={selectedProjects.length === filteredProjects.length}
                onChange={(e) => handleSelectAll(e.target.checked)}
              >
                选择全部 ({filteredProjects.length})
              </Checkbox>
            </div>
          )}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📁</div>
          <div className="empty-text">暂无项目</div>
          <div className="empty-hint">点击"新增项目"按钮创建第一个项目</div>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project, index) => (
            <div 
              key={project.id} 
              className={`project-card ${selectedProjects.includes(project.id) ? 'selected' : ''}`}
              style={{ animationDelay: `${index * 0.05}s` }}
              onClick={() => {
                if (batchMode) {
                  handleSelectProject(project.id, !selectedProjects.includes(project.id))
                }
              }}
            >
              <div className="project-card-header">
                <div className="project-name">
                  {batchMode && (
                    <Checkbox
                      className="project-checkbox"
                      checked={selectedProjects.includes(project.id)}
                      onChange={(e) => handleSelectProject(project.id, e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  {project.name}
                </div>
              </div>
              
              <div className="project-description">
                {project.description || '暂无描述'}
              </div>

              <div className="project-stats">
                <div className="project-stat-item">
                  <div className="project-stat-value">{project.mrCount || 0}</div>
                  <div className="project-stat-label">MR数量</div>
                </div>
                <div className="project-stat-item">
                  <div className="project-stat-value">{project.memberCount || 0}</div>
                  <div className="project-stat-label">成员数</div>
                </div>
                <div className="project-stat-item">
                  <div className="project-stat-value">
                    {projectMRs[project.id]?.filter(mr => mr.reviewStatus === 'PENDING').length || 0}
                  </div>
                  <div className="project-stat-label">待评审</div>
                </div>
              </div>

              <div className="project-footer">
                <div className="project-owner">
                  <div className="owner-avatar">
                    <UserOutlined />
                  </div>
                  <span>{project.owner?.username || project.ownerId || '未分配'}</span>
                </div>
                {!batchMode && (
                  <div className="project-actions">
                    <button 
                      className="action-btn edit"
                      onClick={(e) => handleEdit(project, e)}
                    >
                      <EditOutlined /> 编辑
                    </button>
                    <Popconfirm
                      title="确认删除"
                      description="确定要删除这个项目吗？"
                      onConfirm={(e) => handleDelete(project.id, e as any)}
                      okText="确定"
                      cancelText="取消"
                    >
                      <button 
                        className="action-btn delete"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DeleteOutlined /> 删除
                      </button>
                    </Popconfirm>
                  </div>
                )}
              </div>
              
              <div className="project-updated" style={{ marginTop: '12px', textAlign: 'right' }}>
                更新于 {formatDate(project.updatedAt || project.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        title={editingProject ? '编辑项目' : '新增项目'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="项目名称"
            name="name"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>
          <Form.Item
            label="项目描述"
            name="description"
          >
            <Input.TextArea placeholder="请输入项目描述" rows={4} />
          </Form.Item>
          <Form.Item
            label="负责人工号"
            name="ownerId"
          >
            <Input placeholder="请输入负责人工号" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingProject ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProjectsPage
