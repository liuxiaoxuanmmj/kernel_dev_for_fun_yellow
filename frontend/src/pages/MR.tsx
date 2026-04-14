import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Table, Button, Modal, Form, Input, Select, message, notification, Space, Tag, Popconfirm, DatePicker, Row, Col, Upload, Grid, Alert } from 'antd'
import { PlusOutlined, DeleteOutlined, EyeOutlined, EditOutlined, SearchOutlined, UploadOutlined, FilterOutlined } from '@ant-design/icons'
import { UserFilterDropdown, getUserFilterIcon } from '../components/UserFilterDropdown'
import dayjs from 'dayjs'
import { mrService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'
import { usersService } from '../services/users.service'
import { branchesService } from '../services/branches.service'
import { problemTagService, type ProblemTag } from '../services/problemTag.service'
import { uploadService } from '../services/upload.service'
import type { MR, Project, User, MRType, Branch, BranchType, ReviewStatus } from '../types'
import { REVIEW_STATUS_OPTIONS, IMPACT_FACTOR_OPTIONS } from '../utils/constants'
import { formatDate, formatDateOnly, getStatusColor, formatArOrDtsNumbers } from '../utils/formatters'
import './MR.css'

// ============================================
// MR URL 校验规则常量定义
// ============================================

/** 
 * 内部(INTERNAL)分支及hmcc MR URL前缀规则 
 * 适用于：INTERNAL 类型的分支、以及名称为hmcc的分支
 */
const INTERNAL_BRANCH_URL_PREFIX = 'https://codehub-y.huawei.com/HongMengOS';

/** 
 * 内部(INTERNAL)分支及hmcc MR URL校验正则
 * 要求以 https://codehub-y.huawei.com/HongMengOS 开头
 */
const INTERNAL_BRANCH_URL_PATTERN = /^https:\/\/codehub-y\.huawei\.com\/HongMengOS/;

/**
 * 商业版(COMMERCIAL)及其他分支MR URL校验正则
 * 适用于：COMMERCIAL、HIONE_DEV、HIONE_MAIN 类型的分支
 */
const COMMERCIAL_BRANCH_URL_PATTERN = /^https:\/\/kirin-ci\.hisi\.huawei\.com\/#\/report\/report\?change_id=[a-zA-Z0-9]{41}$/;

// 按需导入 Markdown 编辑器
import MDEditor from '@uiw/react-md-editor'
import * as commands from '@uiw/react-md-editor/commands'
import type { RefMDEditor } from '@uiw/react-md-editor'

// Markdown 编辑器组件属性
interface MarkdownEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  height?: number;
}

// Markdown 渲染组件属性
interface MarkdownPreviewProps {
  source?: string;
}

// Markdown 编辑器组件（支持文件上传）
const MarkdownEditor: React.FC<MarkdownEditorProps> = ({ value = '', onChange, placeholder, height = 200 }) => {
  const editorRef = useRef<RefMDEditor>(null);
  const [uploading, setUploading] = useState(false);

  // 处理文件上传
  const handleFileUpload = async (file: File): Promise<boolean> => {
    try {
      setUploading(true);
      const result = await uploadService.uploadFile(file);
      
      // 判断是否为图片
      const isImage = uploadService.isImageByMimetype(result.mimetype);
      
      // 构建完整的文件 URL（使用后端地址）
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
      const fullUrl = result.url.startsWith('http') ? result.url : `${baseUrl}${result.url}`;
      
      // 对文件名进行转义，避免破坏 Markdown 语法（特别是中文和特殊字符）
      const escapeMarkdown = (text: string): string => {
        return text
          .replace(/\[/g, '\\[')
          .replace(/\]/g, '\\]')
          .replace(/\(/g, '\\(')
          .replace(/\)/g, '\\)');
      };
      const safeFilename = escapeMarkdown(result.filename);
      
      // 构建 Markdown 插入内容
      const insertText = isImage 
        ? `![${safeFilename}](${fullUrl})`
        : `[${safeFilename}](${fullUrl})`;
      
      // 在当前光标位置插入内容
      const currentValue = value || '';
      const newValue = currentValue ? `${currentValue}\n${insertText}\n` : `${insertText}\n`;
      
      onChange?.(newValue);
      message.success(`文件 "${result.filename}" 上传成功`);
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || '上传失败';
      message.error(`上传失败: ${errorMessage}`);
      return false;
    } finally {
      setUploading(false);
    }
  };

  // 自定义上传命令（中文）
  const uploadCommand: commands.ICommand = {
    name: 'upload',
    keyCommand: 'upload',
    buttonProps: { 'aria-label': '上传文件', title: '上传文件' },
    icon: (
      <Upload
        showUploadList={false}
        beforeUpload={handleFileUpload}
        accept="*/*"
        disabled={uploading}
      >
        <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <UploadOutlined style={{ fontSize: 14 }} />
        </span>
      </Upload>
    ),
  };

  // 创建带有中文标题的命令
  const createChineseCommand = (cmd: commands.ICommand, title: string): commands.ICommand => {
    const newCmd = { ...cmd };
    newCmd.buttonProps = { ...(cmd.buttonProps || {}), title };
    return newCmd;
  };

  // 自定义多级标题命令组
  const titleCommand = commands.group(
    [
      {
        name: 'title1',
        keyCommand: 'title1',
        buttonProps: { 'aria-label': '插入一级标题', title: '一级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H1</span>,
        execute: (state: any, api: any) => {
          const modifyText = `# ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title2',
        keyCommand: 'title2',
        buttonProps: { 'aria-label': '插入二级标题', title: '二级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H2</span>,
        execute: (state: any, api: any) => {
          const modifyText = `## ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title3',
        keyCommand: 'title3',
        buttonProps: { 'aria-label': '插入三级标题', title: '三级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H3</span>,
        execute: (state: any, api: any) => {
          const modifyText = `### ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title4',
        keyCommand: 'title4',
        buttonProps: { 'aria-label': '插入四级标题', title: '四级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H4</span>,
        execute: (state: any, api: any) => {
          const modifyText = `#### ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
    ],
    {
      name: 'title',
      groupName: 'title',
      buttonProps: { 'aria-label': '插入标题', title: '插入标题' },
      icon: (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
          <path d="M3 4h2v5h8V4h2v16h-2v-7H5v7H3V4zm14 0h2v16h-2V4z"/>
        </svg>
      ),
    }
  );

  // 中文工具栏命令配置（去掉全屏功能，使用简单预览模式）
  const toolbarCommands = [
    createChineseCommand(commands.bold, '粗体 (Ctrl+B)'),
    createChineseCommand(commands.italic, '斜体 (Ctrl+I)'),
    createChineseCommand(commands.strikethrough, '删除线'),
    createChineseCommand(commands.hr, '分隔线'),
    titleCommand,
    commands.divider,
    createChineseCommand(commands.link, '链接'),
    createChineseCommand(commands.quote, '引用'),
    createChineseCommand(commands.code, '行内代码'),
    createChineseCommand(commands.codeBlock, '代码块'),
    createChineseCommand(commands.image, '图片'),
    commands.divider,
    createChineseCommand(commands.unorderedListCommand, '无序列表'),
    createChineseCommand(commands.orderedListCommand, '有序列表'),
    createChineseCommand(commands.checkedListCommand, '任务列表'),
    commands.divider,
    uploadCommand,
  ];

  // 预览模式切换
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview' | 'live'>('edit');

  // 预览切换按钮
  const previewToggleCommand: commands.ICommand = {
    name: 'preview-toggle',
    keyCommand: 'preview-toggle',
    buttonProps: { 'aria-label': '切换预览模式', title: '切换预览模式' },
    icon: (
      <span style={{ fontSize: 12 }}>
        {previewMode === 'edit' ? '👁️ 预览' : previewMode === 'live' ? '✏️ 编辑' : '👁️ 实时'}
      </span>
    ),
    execute: () => {
      setPreviewMode(prev => prev === 'edit' ? 'live' : prev === 'live' ? 'preview' : 'edit');
    },
  };

  return (
    <div data-color-mode="light" className="markdown-editor-wrapper">
      <MDEditor
        ref={editorRef}
        value={value}
        onChange={(val) => onChange?.(val || '')}
        height={height}
        preview={previewMode}
        hideToolbar={false}
        toolbarHeight={40}
        textareaProps={{
          placeholder: placeholder || '请输入内容，支持 Markdown 格式，可拖拽或点击上传文件',
        }}
        commands={[...toolbarCommands, commands.divider, previewToggleCommand] as commands.ICommand[]}
        extraCommands={[]} // 清空额外命令（去掉全屏等）
      />
      {uploading && (
        <div style={{ 
          position: 'absolute', 
          top: 40, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          background: 'rgba(255,255,255,0.8)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          zIndex: 10,
        }}>
          <span>上传中...</span>
        </div>
      )}
    </div>
  );
};

// Markdown 预览组件
const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({ source = '' }) => {
  if (!source) {
    return <span style={{ color: '#999' }}>-</span>;
  }
  
  return (
    <div data-color-mode="light" className="markdown-preview-wrapper">
      <MDEditor.Markdown source={source} />
    </div>
  );
};

// 其他MR URL项的接口
interface OtherMrUrlItem {
  branchId: string
  url: string
}

/**
 * 获取 MR 最新 HIONE_MAIN 评审记录的状态，用于控制编辑权限
 * [2026-04-14] 提取为模块级函数，方便单元测试
 */
export function getMainBranchReviewStatus(mr: MR): ReviewStatus | undefined {
  if (!mr.ReviewRecord || mr.ReviewRecord.length === 0) return undefined
  const mainReviews = mr.ReviewRecord.filter(r => r.branchType === 'HIONE_MAIN')
  if (mainReviews.length === 0) return undefined
  // 按 createdAt 降序取最新一条
  return mainReviews.sort((a, b) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  )[0].status
}

function MRPage() {
  const { user } = useAuth()
  const [mrs, setMRs] = useState<MR[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [allProjects, setAllProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [problemTags, setProblemTags] = useState<ProblemTag[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [editVisible, setEditVisible] = useState(false)
  const [viewingMR, setViewingMR] = useState<MR | null>(null)
  const [editingMR, setEditingMR] = useState<MR | null>(null)
  // 筛选状态 - 集成到表头
  const [filters, setFilters] = useState({
    projectIds: [] as string[],
    branchIds: [] as string[],
    reviewStatuses: [] as string[],
    mrTypes: [] as string[],
    problemTagIds: [] as string[],
    createdByIds: [] as string[],
    plannedMainReviewDateRange: null as [dayjs.Dayjs, dayjs.Dayjs] | null,
    plannedCommercialReviewDateRange: null as [dayjs.Dayjs, dayjs.Dayjs] | null,
    createdAtRange: null as [dayjs.Dayjs, dayjs.Dayjs] | null,
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [form] = Form.useForm()
  const [impactFactors, setImpactFactors] = useState<string[]>([])
  const [otherMrUrls, setOtherMrUrls] = useState<OtherMrUrlItem[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const darkModeRef = useRef(false)
  const isFirstRender = useRef(true)
  const pendingPageReset = useRef(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableKey, setTableKey] = useState(0)

  // 响应式断点
  const screens = Grid.useBreakpoint()
  const isMobile = !screens.md

  // 监听窗口缩放,强制重新渲染表格以修复固定列对齐问题
  useEffect(() => {
    const handleResize = () => {
      // 使用防抖,避免频繁触发
      setTimeout(() => {
        setTableKey(prev => prev + 1)
      }, 100)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 当Modal打开/关闭时控制body滚动
  useEffect(() => {
    if (modalVisible || editVisible || detailVisible) {
      document.body.classList.add('modal-open')
      document.documentElement.style.overflow = 'hidden'
    } else {
      document.body.classList.remove('modal-open')
      document.documentElement.style.overflow = ''
    }
    return () => {
      document.body.classList.remove('modal-open')
      document.documentElement.style.overflow = ''
    }
  }, [modalVisible, editVisible, detailVisible])

  const MR_TYPE_OPTIONS = [
    { value: 'PERFORMANCE_OPTIMIZATION', label: '性能优化' },
    { value: 'POWER_OPTIMIZATION', label: '功耗优化' },
    { value: 'FEATURE_COMPLETION', label: '功能补齐' },
    { value: 'BUGFIX', label: 'bugfix' },
    { value: 'OTHER', label: '其他' },
  ]

  // 初始加载数据
  useEffect(() => {
    fetchMRs(1, pageSize)
    isFirstRender.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 分页变化时获取数据
  useEffect(() => {
    if (isFirstRender.current) {
      return
    }
    fetchMRs(currentPage, pageSize)
  }, [currentPage, pageSize])

  useEffect(() => {
    fetchProjects()
    fetchUsers()
    fetchBranches()
    fetchProblemTags()
  }, [])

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

  const fetchMRs = async (page = currentPage, size = pageSize, customFilters?: typeof filters) => {
    const activeFilters = customFilters || filters
    try {
      setLoading(true)
      const result = await mrService.getAll({
        projectIds: activeFilters.projectIds.length > 0 ? activeFilters.projectIds : undefined,
        branchIds: activeFilters.branchIds.length > 0 ? activeFilters.branchIds : undefined,
        reviewStatuses: activeFilters.reviewStatuses.length > 0 ? activeFilters.reviewStatuses : undefined,
        mrTypes: activeFilters.mrTypes.length > 0 ? activeFilters.mrTypes : undefined,
        problemTagIds: activeFilters.problemTagIds.length > 0 ? activeFilters.problemTagIds : undefined,
        createdByIds: activeFilters.createdByIds.length > 0 ? activeFilters.createdByIds : undefined,
        plannedMainReviewDateStart: activeFilters.plannedMainReviewDateRange?.[0]?.toISOString(),
        plannedMainReviewDateEnd: activeFilters.plannedMainReviewDateRange?.[1]?.toISOString(),
        plannedCommercialReviewDateStart: activeFilters.plannedCommercialReviewDateRange?.[0]?.toISOString(),
        plannedCommercialReviewDateEnd: activeFilters.plannedCommercialReviewDateRange?.[1]?.toISOString(),
        createdAtStart: activeFilters.createdAtRange?.[0]?.toISOString(),
        createdAtEnd: activeFilters.createdAtRange?.[1]?.toISOString(),
        page,
        pageSize: size,
      })
      setMRs(result.data)
      setTotal(result.total)
      setCurrentPage(result.page)
    } catch (error) {
      message.error('获取MR列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchProblemTags = async () => {
    try {
      const result = await problemTagService.getProblemTags({ pageSize: 1000 })
      setProblemTags(result.data)
    } catch (error) {
      message.error('获取问题标签列表失败')
    }
  }

  // 搜索问题标签（带防抖）
  const handlePaginationChange = (page: number, size: number) => {
    // 注意：不要在这里直接调用 fetchMRs
    // 因为 setCurrentPage 和 setPageSize 会触发 useEffect（第65-68行）自动获取数据
    setCurrentPage(page)
    setPageSize(size)
  }

  const fetchUsers = async () => {
    try {
      const result = await usersService.getAll({ pageSize: 1000 })
      setUsers(result.data)
    } catch (error) {
      message.error('获取用户列表失败')
    }
  }

  /**
   * 获取分支列表
   * 注意：branchesService.getAll() 返回格式为 { data, total, page, pageSize }
   */
  const fetchBranches = async () => {
    try {
      const result = await branchesService.getAll()
      setBranches(result.data)
    } catch (error) {
      message.error('获取分支列表失败')
    }
  }

  const fetchProjects = async () => {
    try {
      // 获取活跃项目（用于筛选条件和新增/编辑弹窗）
      const activeResponse = await projectsService.getAll({ page: 1, pageSize: 1000, status: 'ACTIVE' })
      setProjects(activeResponse.data)
      
      // 获取所有项目（包括归档的，用于表格显示）
      const allResponse = await projectsService.getAll({ page: 1, pageSize: 1000 })
      setAllProjects(allResponse.data)
    } catch (error) {
      message.error('获取项目列表失败')
    }
  }

  const handleAdd = () => {
    (form as any).resetFields()
    setImpactFactors([])
    // 自动添加一行其他分支MR（用户可自行删除）
    setOtherMrUrls([{ branchId: '', url: '' }])
    setEditingMR(null)
    // 设置默认值：规划主干评审日期为当天，规划商评日期为一周后
    form.setFieldsValue({
      plannedMainReviewDate: dayjs(),
      plannedCommercialReviewDate: dayjs().add(7, 'day')
    })
    setModalVisible(true)
  }

  const handleView = (mr: MR) => {
    setViewingMR(mr)
    setDetailVisible(true)
  }

  const handleEdit = (mr: MR) => {
    setEditingMR(mr);
    
    // 转换 otherMrUrls 为数组格式
    const otherMrUrlsArray: OtherMrUrlItem[] = []
    if (mr.otherMrUrls) {
      for (const [branchId, url] of Object.entries(mr.otherMrUrls)) {
        otherMrUrlsArray.push({ branchId, url })
      }
    }
    
    // 处理 hmcc 值（从 otherMrUrls 中提取）
    const hmccBranchItem = getHmccBranch()
    let hmccUrlValue = ''
    if (hmccBranchItem && mr.otherMrUrls) {
      const branchIdStr = String(hmccBranchItem.id)
      hmccUrlValue = mr.otherMrUrls[branchIdStr] || ''
    }
    
    (form as any).setFieldsValue({
      projectId: mr.projectId,
      arOrDtsNumbers: mr.arOrDtsNumbers?.join(', ') || '',
      description: mr.description,
      mrUrl: mr.mrUrl,
      hmccMrUrl: hmccUrlValue,  // 设置 hmcc 独立输入框的值
      mrTypes: mr.mrTypes || [],
      selfTestResult: mr.selfTestResult,
      problemTagIds: mr.problemTagIds || [],
      impactFactors: mr.impactFactors || [],
      performanceImpact: mr.performanceImpact,
      powerImpact: mr.powerImpact,
      securityImpact: mr.securityImpact,
      compatibilityImpact: mr.compatibilityImpact,
      consistencyImpact: mr.consistencyImpact,
      plannedCommercialReviewDate: mr.plannedCommercialReviewDate ? dayjs(mr.plannedCommercialReviewDate) : null,
      plannedMainReviewDate: mr.plannedMainReviewDate ? dayjs(mr.plannedMainReviewDate) : null,
    });
    setImpactFactors(mr.impactFactors || []);
    setOtherMrUrls(otherMrUrlsArray);
    setEditVisible(true);
  }

  const handleDelete = async (id: string) => {
    try {
      await mrService.delete(id)
      message.success('删除成功')
      fetchMRs()
      setEditVisible(false)
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const formImpactFactors = values.impactFactors || []
      
      // ============================================
      // 其他分支MR URL 校验
      // 根据分支类型采用不同的校验规则：
      // - INTERNAL 类型：使用 codehub-y 前缀
      // - COMMERCIAL 类型：使用 kirin-ci 格式
      // ============================================
      const hmccBranch = getHmccBranch()
      
      for (let i = 0; i < otherMrUrls.length; i++) {
        const item = otherMrUrls[i]
        
        // 跳过hmcc分支（因为它有独立的输入框）
        if (item.branchId === hmccBranch?.id) continue
        
        // 1. 非空校验：如果选择了分支但没有填写MR链接
        if (item.branchId && !item.url.trim()) {
          message.error({
            content: `其他分支MR第${i + 1}行：请填写MR链接`,
            style: { zIndex: 1100 },
          }, 5)
          return
        }
        
        // 2. 根据分支类型进行URL格式校验
        if (item.branchId && item.url.trim()) {
          const branch = getBranchById(item.branchId)
          if (!branch) continue
          
          const validationRule = getMrUrlValidationRule(branch.type)
          
          if (!validationRule.pattern.test(item.url.trim())) {
            message.error({
              content: `其他分支MR第${i + 1}行（${branch.name}）：${validationRule.message}`,
              style: { zIndex: 1100 },
            }, 5)
            return
          }
        }
      }
      
      // 转换 otherMrUrls 为对象格式 { [branchId]: url }
      const otherMrUrlsObj: Record<string, string> = {}
      
      // 1. 先添加 hmcc 的值（从独立输入框获取）
      if (hmccBranch && values.hmccMrUrl?.trim()) {
        otherMrUrlsObj[hmccBranch.id] = values.hmccMrUrl.trim()
      }
      
      // 2. 再添加其他分支的URL（排除hmcc，避免重复）
      for (const item of otherMrUrls) {
        if (item.branchId && item.url && item.branchId !== hmccBranch?.id) {
          otherMrUrlsObj[item.branchId] = item.url
        }
      }
      
      const submitData = {
        ...values,
        arOrDtsNumbers: values.arOrDtsNumbers?.split(',').map((s: string) => s.trim()).filter((s: string) => s) || [],
        mrTypes: values.mrTypes || [],
        otherMrUrls: otherMrUrlsObj,
        impactFactors: formImpactFactors,
        problemTagIds: values.problemTagIds || [],
        plannedCommercialReviewDate: values.plannedCommercialReviewDate ? values.plannedCommercialReviewDate.toISOString() : null,
        plannedMainReviewDate: values.plannedMainReviewDate ? values.plannedMainReviewDate.toISOString() : null,
        performanceImpact: formImpactFactors.includes('PERFORMANCE') ? values.performanceImpact : null,
        powerImpact: formImpactFactors.includes('POWER') ? values.powerImpact : null,
        securityImpact: formImpactFactors.includes('SECURITY') ? values.securityImpact : null,
        compatibilityImpact: formImpactFactors.includes('COMPATIBILITY') ? values.compatibilityImpact : null,
        consistencyImpact: formImpactFactors.includes('CONSISTENCY') ? values.consistencyImpact : null,
        createdBy: user?.id,
      }
      // 移除前端临时字段
      delete (submitData as any).hmccMrUrl
      
      if (editingMR) {
        let updateData: any
        if (isLimitedEdit) {
          // MOUSE_REVIEW_APPROVED 状态下仅允许编辑商分评审时间和其他分支信息
          updateData = {
            otherMrUrls: otherMrUrlsObj,
            plannedCommercialReviewDate: submitData.plannedCommercialReviewDate,
          }
        } else {
          updateData = {
            ...submitData,
            projectId: submitData.projectId?.toString(),
            plannedCommercialReviewDate: submitData.plannedCommercialReviewDate,
            plannedMainReviewDate: submitData.plannedMainReviewDate
          }
        }
        await mrService.update(editingMR.id, updateData)
        message.success('编辑成功')
        setEditVisible(false)
      } else {
        await mrService.create(submitData)
        message.success('创建成功')
        setModalVisible(false)
      }
      fetchMRs()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || '操作失败'
      message.error(errorMessage)
    }
  }

  const handleAddOtherMrUrl = () => {
    setOtherMrUrls([...otherMrUrls, { branchId: '', url: '' }])
  }

  const handleRemoveOtherMrUrl = (index: number) => {
    const newUrls = [...otherMrUrls]
    newUrls.splice(index, 1)
    setOtherMrUrls(newUrls)
  }

  const handleOtherMrUrlBranchChange = (index: number, branchId: string) => {
    const newUrls = [...otherMrUrls]
    newUrls[index] = { ...newUrls[index], branchId }
    setOtherMrUrls(newUrls)
  }

  const handleOtherMrUrlChange = (index: number, url: string) => {
    const newUrls = [...otherMrUrls]
    newUrls[index] = { ...newUrls[index], url }
    setOtherMrUrls(newUrls)
  }

  // 获取 hmcc 分支
  const getHmccBranch = () => branches.find(b => b.name === 'hmcc')

  /**
   * 根据分支ID获取分支信息
   * @param branchId 分支ID
   * @returns 分支对象或undefined
   */
  const getBranchById = (branchId: string): Branch | undefined => {
    return branches.find(b => b.id === branchId);
  };

  /**
   * 获取分支对应的MR URL校验规则
   * 根据分支类型返回不同的校验规则：
   * - INTERNAL 类型：使用 codehub-y 前缀
   * - COMMERCIAL, HIONE_DEV, HIONE_MAIN 类型：使用 kirin-ci 格式
   * @param branchType 分支类型
   * @returns 校验规则对象 { pattern: 正则表达式, message: 错误提示 }
   */
  const getMrUrlValidationRule = (branchType: BranchType) => {
    if (branchType === 'INTERNAL') {
      return {
        pattern: INTERNAL_BRANCH_URL_PATTERN,
        message: `内部分支的MR URL必须以 ${INTERNAL_BRANCH_URL_PREFIX} 开头`
      };
    } else {
      // COMMERCIAL, HIONE_DEV, HIONE_MAIN 都使用kirin-ci格式
      return {
        pattern: COMMERCIAL_BRANCH_URL_PATTERN,
        message: 'URL格式必须为：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx（其中xxx为41位数字字母混合）'
      };
    }
  };
  
  // 获取可用于其他MR URL的分支
  // 排除逻辑：
  // 1. 只显示状态为 ACTIVE 的分支
  // 2. 排除分支类型为 HIONE_DEV 和 HIONE_MAIN 的分支（它们有独立处理逻辑）
  // 3. 排除名为 hmcc 的分支（它有独立的输入框）
  // 注意：上生产后分支名可能变化，但分支类型是固定的，所以通过类型排除更可靠
  const getAvailableBranchesForOtherMr = () => {
    return branches.filter(b => 
      b.status === 'ACTIVE' && 
      b.type !== 'HIONE_DEV' && 
      b.type !== 'HIONE_MAIN' && 
      b.name !== 'hmcc'
    )
  }

  // 获取已被其他MR URL使用的分支ID（排除hmcc）
  const getUsedBranchIds = () => {
    const hmccBranch = getHmccBranch()
    return otherMrUrls
      .map(item => item.branchId)
      .filter(id => id && id !== hmccBranch?.id)
  }

  /**
   * 根据分支ID获取分支名称
   * 用于处理ID类型不匹配问题（BigInt转String）
   * @param branchId 分支ID（可能是字符串或数字）
   * @returns 分支名称，如果找不到则返回ID本身
   */
  const getBranchNameById = (branchId: string): string => {
    // 尝试精确匹配
    const branch = branches.find(b => b.id === branchId)
    if (branch) return branch.name
    // 尝试数字转换匹配（处理BigInt字符串问题）
    const branchByNumber = branches.find(b => String(b.id) === String(branchId))
    if (branchByNumber) return branchByNumber.name
    return branchId
  }
  
  // 获取 hmcc MR URL 的值
  const getHmccMrUrl = () => {
    const hmccBranch = getHmccBranch()
    if (!hmccBranch) return ''
    const item = otherMrUrls.find(item => item.branchId === hmccBranch.id)
    return item?.url || ''
  }
  
  // 设置 hmcc MR URL 的值
  const setHmccMrUrl = (url: string) => {
    const hmccBranch = getHmccBranch()
    if (!hmccBranch) return
    
    const newUrls = otherMrUrls.filter(item => item.branchId !== hmccBranch.id)
    if (url.trim()) {
      newUrls.push({ branchId: hmccBranch.id, url: url.trim() })
    }
    setOtherMrUrls(newUrls)
  }
  
  // 编辑时初始化 hmcc 值到独立输入框
  const initHmccFromOtherMrUrls = (urls: OtherMrUrlItem[]) => {
    const hmccBranch = getHmccBranch()
    if (!hmccBranch) return urls
    
    // 从 otherMrUrls 中提取 hmcc
    const hmccItem = urls.find(item => item.branchId === hmccBranch.id)
    if (hmccItem) {
      // 保留在 otherMrUrls 中，但编辑时会在独立输入框显示
      return urls
    }
    return urls
  }

  // 当前编辑 MR 的主线评审状态
  const editingMainBranchStatus = editingMR ? getMainBranchReviewStatus(editingMR) : undefined
  // 是否为受限编辑模式（仅允许编辑商分评审时间和其他分支信息）
  const isLimitedEdit = editingMainBranchStatus === 'MOUSE_REVIEW_APPROVED'
  // 是否为只读模式（REVIEW_WITH_MOUSE_ONLY 状态下所有字段禁止编辑）
  const isReadOnlyEdit = editingMainBranchStatus === 'REVIEW_WITH_MOUSE_ONLY'
  // [2026-04-14] 商分评审锁定：已通过或评审中禁止编辑
  const isCommercialLockedEdit = editingMR && (
    editingMR.reviewStatus === 'COMMERCIAL_REVIEW_APPROVED' ||
    editingMR.reviewStatus === 'COMMERCIAL_PENDING'
  )

  // 获取问题标签名称
  const getProblemTagNames = (tagIds: string[] | undefined) => {
    if (!tagIds || tagIds.length === 0) return '-'
    return tagIds.map(id => {
      const tag = problemTags.find(t => t.id === id)
      return tag?.name || id
    })
  }

  const columns = [
    {
      title: '项目',
      dataIndex: 'projectId',
      key: 'projectId',
      width: 140,
      filteredValue: filters.projectIds.length > 0 ? filters.projectIds : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => {
        return (
          <div style={{ padding: 8 }}>
            <Select
              placeholder="选择项目"
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="children"
              maxTagCount="responsive"
              value={selectedKeys}
              onChange={(values) => setSelectedKeys(values)}
              style={{ width: 260, marginBottom: 8 }}
            >
              {allProjects.map(p => (
                <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
              ))}
            </Select>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <Button
                onClick={() => {
                  clearFilters()
                  confirm()
                  const newFilters = { ...filters, projectIds: [] }
                  setFilters(newFilters)
                  setCurrentPage(1)
                  fetchMRs(1, pageSize, newFilters)
                }}
                size="small"
                style={{ width: 90 }}
              >
                重置
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  confirm()
                  const newFilters = { ...filters, projectIds: selectedKeys || [] }
                  setFilters(newFilters)
                  setCurrentPage(1)
                  fetchMRs(1, pageSize, newFilters)
                }}
                size="small"
                style={{ width: 90 }}
              >
                确定
              </Button>
            </div>
          </div>
        )
      },
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.projectIds.length > 0 ? '#2563eb' : undefined }} />
      ),
      render: (projectId: string) => {
        const project = allProjects.find(p => p.id === projectId)
        return project?.name || '-'
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: 200,
      render: (description: string, record: MR) => (
        <a href={record.mrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb' }}>
          {description}
        </a>
      ),
    },
    {
      title: '分支',
      dataIndex: 'branchIds',
      key: 'branchIds',
      width: 150,
      filteredValue: filters.branchIds.length > 0 ? filters.branchIds : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择分支"
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="children"
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 260, marginBottom: 8 }}
          >
            {branches.filter(b => b.status === 'ACTIVE').map(b => (
              <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, branchIds: [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, branchIds: selectedKeys || [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.branchIds.length > 0 ? '#2563eb' : undefined }} />
      ),
      render: (branchIds: string[]) => {
        if (!branchIds || branchIds.length === 0) return '-'
        return branchIds.map(id => {
          const branch = branches.find(b => b.id === id)
          return branch ? <Tag key={id} color="blue">{branch.name}</Tag> : null
        })
      },
    },
    {
      title: 'MR类型',
      dataIndex: 'mrTypes',
      key: 'mrTypes',
      width: 150,
      filteredValue: filters.mrTypes.length > 0 ? filters.mrTypes : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择MR类型"
            mode="multiple"
            allowClear
            maxTagCount={1}
            maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 260, marginBottom: 8 }}
          >
            {MR_TYPE_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, mrTypes: [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, mrTypes: selectedKeys || [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.mrTypes.length > 0 ? '#2563eb' : undefined }} />
      ),
      render: (types: string[]) => {
        if (!types || types.length === 0) return '-';
        return types.map(type => {
          const option = MR_TYPE_OPTIONS.find(opt => opt.value === type);
          return <Tag key={type} color="green">{option?.label || type}</Tag>;
        });
      },
    },
    // 问题标签列已删除
    {
      title: '状态',
      dataIndex: 'reviewStatus',
      key: 'reviewStatus',
      width: 160,
      filteredValue: filters.reviewStatuses.length > 0 ? filters.reviewStatuses : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="选择状态"
            mode="multiple"
            allowClear
            maxTagCount={1}
            maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}`}
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 260, marginBottom: 8 }}
          >
            {REVIEW_STATUS_OPTIONS.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, reviewStatuses: [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, reviewStatuses: selectedKeys || [] }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.reviewStatuses.length > 0 ? '#2563eb' : undefined }} />
      ),
      render: (status: string) => {
        const option = REVIEW_STATUS_OPTIONS.find(opt => opt.value === status);
        return <Tag color={getStatusColor(status)}>{option?.label || status}</Tag>;
      },
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 150,
      filteredValue: filters.createdByIds.length > 0 ? filters.createdByIds : null,
      filterDropdown: (props: any) => (
        <UserFilterDropdown
          {...props}
          value={filters.createdByIds}
          onChange={(values) => {
            const newFilters = { ...filters, createdByIds: values }
            setFilters(newFilters)
            setCurrentPage(1)
            fetchMRs(1, pageSize, newFilters)
          }}
          placeholder="搜索姓名或工号"
        />
      ),
      filterIcon: () => getUserFilterIcon(filters.createdByIds.length > 0),
      render: (createdBy: string, record: MR) => {
        const creator = (record as any).User;
        if (creator) {
          return `${creator.username} ${creator.id}`;
        }
        return createdBy || '-';
      },
    },
    {
      title: '规划主干评审日期',
      dataIndex: 'plannedMainReviewDate',
      key: 'plannedMainReviewDate',
      width: 170,
      filteredValue: filters.plannedMainReviewDateRange ? [filters.plannedMainReviewDateRange[0].toISOString(), filters.plannedMainReviewDateRange[1].toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <DatePicker.RangePicker
            value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.plannedMainReviewDateRange}
            onChange={(dates) => {
              if (!dates) {
                setSelectedKeys([])
                return
              }
              // 结束日期设置为当天最后一毫秒，确保包含整天
              const endDate = dates[1].endOf('day')
              setSelectedKeys([dates[0].toISOString(), endDate.toISOString()])
            }}
            style={{ width: 260, marginBottom: 8 }}
            placeholder={['开始日期(含)', '结束日期(含)']}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, plannedMainReviewDateRange: null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, plannedMainReviewDateRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] as [dayjs.Dayjs, dayjs.Dayjs] : null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.plannedMainReviewDateRange ? '#2563eb' : undefined }} />
      ),
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '规划商评日期',
      dataIndex: 'plannedCommercialReviewDate',
      key: 'plannedCommercialReviewDate',
      width: 130,
      filteredValue: filters.plannedCommercialReviewDateRange ? [filters.plannedCommercialReviewDateRange[0].toISOString(), filters.plannedCommercialReviewDateRange[1].toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <DatePicker.RangePicker
            value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.plannedCommercialReviewDateRange}
            onChange={(dates) => {
              if (!dates) {
                setSelectedKeys([])
                return
              }
              // 结束日期设置为当天最后一毫秒，确保包含整天
              const endDate = dates[1].endOf('day')
              setSelectedKeys([dates[0].toISOString(), endDate.toISOString()])
            }}
            style={{ width: 260, marginBottom: 8 }}
            placeholder={['开始日期(含)', '结束日期(含)']}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, plannedCommercialReviewDateRange: null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, plannedCommercialReviewDateRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] as [dayjs.Dayjs, dayjs.Dayjs] : null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.plannedCommercialReviewDateRange ? '#2563eb' : undefined }} />
      ),
      render: (date: string) => formatDateOnly(date),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      filteredValue: filters.createdAtRange ? [filters.createdAtRange[0].toISOString(), filters.createdAtRange[1].toISOString()] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <DatePicker.RangePicker
            value={selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] : filters.createdAtRange}
            onChange={(dates) => {
              if (!dates) {
                setSelectedKeys([])
                return
              }
              // 结束日期设置为当天最后一毫秒，确保包含整天
              const endDate = dates[1].endOf('day')
              setSelectedKeys([dates[0].toISOString(), endDate.toISOString()])
            }}
            style={{ width: 320, marginBottom: 8 }}
            placeholder={['开始时间(含)', '结束时间(含)']}
            showTime
            format="YYYY-MM-DD HH:mm"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                clearFilters()
                confirm()
                const newFilters = { ...filters, createdAtRange: null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                confirm()
                const newFilters = { ...filters, createdAtRange: selectedKeys?.length === 2 ? [dayjs(selectedKeys[0]), dayjs(selectedKeys[1])] as [dayjs.Dayjs, dayjs.Dayjs] : null }
                setFilters(newFilters)
                setCurrentPage(1)
                fetchMRs(1, pageSize, newFilters)
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      filterIcon: () => (
        <FilterOutlined style={{ color: filters.createdAtRange ? '#2563eb' : undefined }} />
      ),
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right' as const,
      render: (_: any, record: MR) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            查看
          </Button>
          {(user?.role === 'ADMINISTRATOR' || user?.email === record.createdBy) && (
            <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
            </Button>
          )}
        </Space>
      ),
    },
  ]

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="skeleton-row" style={{ animationDelay: `${index * 0.1}s` }}>
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '10%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '12%' }} />
          <div className="skeleton-cell" style={{ width: '15%' }} />
        </div>
      ))}
    </div>
  )

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
      </svg>
      <h3 className="empty-state-title">暂无评审记录</h3>
      <p className="empty-state-description">系统中还没有评审记录，点击下方按钮创建第一个评审</p>
      <button className="empty-state-btn" onClick={handleAdd}>
        <PlusOutlined />
        <span>新增评审</span>
      </button>
    </div>
  )

  return (
    <div className={`mr-container ${darkMode ? 'dark' : 'light'}`}>
      <div className="mr-header">
        <div className="mr-header-left">
          <svg className="mr-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="mr-title">创建评审</h1>
        </div>
        <div className="mr-header-actions">
          <button className="add-mr-btn" onClick={handleAdd}>
            <PlusOutlined />
            <span>新增评审</span>
          </button>
        </div>
      </div>

      <div className="mr-table-wrapper" ref={tableRef}>
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            key={tableKey}
            className="mr-table"
            columns={columns}
            dataSource={mrs}
            rowKey="id"
            loading={false}
            size="small"
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: handlePaginationChange,
            }}
            scroll={{ x: 1800, y: 'calc(100vh - 380px)' }}
            locale={{ emptyText: renderEmptyState() }}
          />
        )}
      </div>

      {/* 新增评审弹窗 */}
      <Modal
        className="mr-modal"
        title=" "
        zIndex={1000}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={{ xs: '95%', sm: '90%', md: 1200 }}
        style={{ maxWidth: '95vw', top: '3vh' }}
        
        mask={{ closable: false }}
        closable={true}
      >
        <Form 
          form={form} 
          layout="vertical"
          size="middle"
          onFinish={handleSubmit}
        >
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item label="项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
                <Select placeholder="请选择项目" allowClear>
                  {projects.map(p => (
                    <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="AR/DTS编号" name="arOrDtsNumbers">
                <Input placeholder="请输入AR/DTS编号，用英文逗号分割" allowClear />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={6}>
              <Form.Item 
                label="规划主干评审日期" 
                name="plannedMainReviewDate"
                rules={[{ required: true, message: '请选择规划主干评审日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item 
                label="规划商评日期" 
                name="plannedCommercialReviewDate"
                rules={[{ required: true, message: '请选择规划商评日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="描述" 
                name="description" 
                rules={[{ required: true, message: '请输入描述' }]}
              >
                <Input.TextArea placeholder="请输入MR描述" autoSize={{ minRows: 5, maxRows: 6 }} allowClear />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="自测结果" 
                name="selfTestResult" 
                rules={[{ required: true, message: '请输入自测结果' }]}
              >
                <MarkdownEditor placeholder="请输入自测结果，支持 Markdown 格式，可拖拽或点击工具栏上传文件" height={120} />
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="hione主干&dev" 
                name="mrUrl" 
                rules={[
                  { required: true, message: '请输入hione_dev MR URL' }, 
                  { 
                    pattern: /^https:\/\/kirin-ci\.hisi\.huawei\.com\/#\/report\/report\?change_id=[a-zA-Z0-9]{41}$/, 
                    message: 'URL格式必须为：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx（其中xxx为41位数字字母混合）' 
                  }
                ]}
              >
                <Input placeholder="请输入带change_id的MR链接" allowClear />
              </Form.Item>
            </Col>
            {/* hmcc MR URL - 独立必填输入框 */}
            {getHmccBranch() && (
              <Col span={12}>
                <Form.Item 
                  label="hmcc MR URL" 
                  name="hmccMrUrl"
                  rules={[
                    { required: true, message: '请输入hmcc分支的MR链接' },
                    // hmcc使用内部分支的URL前缀规则
                    { 
                      pattern: INTERNAL_BRANCH_URL_PATTERN, 
                      message: `hmcc MR URL必须以 ${INTERNAL_BRANCH_URL_PREFIX} 开头` 
                    }
                  ]}
                >
                  <Input placeholder={`请输入hmcc分支的MR链接，以 ${INTERNAL_BRANCH_URL_PREFIX} 开头`} allowClear />
                </Form.Item>
              </Col>
            )}
          </Row>
          
          {/* 其他分支MR - 排除hmcc，内部滚动 */}
          <Form.Item label="其他分支MR">
            <div className="other-mr-scroll-container">
              <Space direction="vertical" style={{ width: '100%' }}>
                {/* 
                  渲染其他分支MR列表（排除hmcc分支）
                  注意：这里不能使用filter后再map，因为需要使用原始数组的索引来更新数据
                  所以改用map配合条件渲染，保持原始索引不变
                */}
                {otherMrUrls.map((item, originalIndex) => {
                  // 跳过hmcc分支（它有独立输入框）
                  if (item.branchId === getHmccBranch()?.id) return null
                  
                  const usedBranchIds = getUsedBranchIds()
                  
                  /**
                   * 获取Select的options列表
                   * 包含可用分支列表，同时确保已选中的分支也在列表中（即使它现在不可用）
                   * 这样才能正确显示已选分支的名称而不是ID
                   */
                  const getSelectOptions = () => {
                    const availableBranches = getAvailableBranchesForOtherMr()
                    const options = [...availableBranches]
                    
                    // 如果当前选中的分支不在可用列表中，添加它（用于正确显示名称）
                    if (item.branchId) {
                      const isBranchInOptions = options.some(b => String(b.id) === String(item.branchId))
                      if (!isBranchInOptions) {
                        const selectedBranch = getBranchById(item.branchId)
                        if (selectedBranch) {
                          options.push(selectedBranch)
                        }
                      }
                    }
                    
                    return options
                  }
                  
                  return (
                    <div key={originalIndex} style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'flex-start' }}>
                      <Form.Item style={{ marginBottom: 0, width: 180, flexShrink: 0 }}>
                        <Select
                          value={item.branchId || undefined}
                          onChange={(value) => handleOtherMrUrlBranchChange(originalIndex, value)}
                          placeholder="选择分支"
                          allowClear
                          disabled={isReadOnlyEdit}
                        >
                          {getSelectOptions().map(b => (
                            <Select.Option 
                              key={b.id} 
                              value={b.id}
                              disabled={usedBranchIds.includes(b.id) && b.id !== item.branchId}
                            >
                              {b.name}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item style={{ marginBottom: 0, flex: 1 }}>
                        <Input
                          value={item.url}
                          onChange={(e) => handleOtherMrUrlChange(originalIndex, e.target.value)}
                          placeholder="请输入对应所选分支的MR链接"
                          disabled={isReadOnlyEdit}
                        />
                      </Form.Item>
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        style={{ flexShrink: 0, marginTop: 4 }}
                        onClick={() => handleRemoveOtherMrUrl(originalIndex)}
                        disabled={isReadOnlyEdit}
                      />
                    </div>
                  )
                })}
                <Button type="dashed" onClick={handleAddOtherMrUrl} icon={<PlusOutlined />} disabled={isReadOnlyEdit}>
                  添加其他分支MR
                </Button>
              </Space>
            </div>
          </Form.Item>
          
          <Form.Item label="影响因素" name="impactFactors">
            <Select 
              placeholder="请选择影响因素" 
              mode="multiple"
              onChange={(values) => setImpactFactors(values)}
              allowClear
            >
              {IMPACT_FACTOR_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          {impactFactors.includes('PERFORMANCE') && (
            <Form.Item label="性能影响" name="performanceImpact">
              <Input.TextArea placeholder="请输入性能影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('POWER') && (
            <Form.Item label="功耗影响" name="powerImpact">
              <Input.TextArea placeholder="请输入功耗影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('SECURITY') && (
            <Form.Item label="安全性影响" name="securityImpact">
              <Input.TextArea placeholder="请输入安全性影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('COMPATIBILITY') && (
            <Form.Item label="兼容性影响" name="compatibilityImpact">
              <Input.TextArea placeholder="请输入兼容性影响" rows={2} allowClear />
            </Form.Item>
          )}
          {impactFactors.includes('CONSISTENCY') && (
            <Form.Item label="一致性影响" name="consistencyImpact">
              <Input.TextArea placeholder="请输入一致性影响" rows={2} allowClear />
            </Form.Item>
          )}
          
          <Form.Item>
            <Space style={{ float: 'right' }}>
              <Button type="primary" htmlType="submit" loading={loading}>
                创建
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑评审弹窗 */}
      <Modal
        className="mr-modal"
        title=" "
        zIndex={1000}
        open={editVisible}
        onCancel={() => setEditVisible(false)}
        footer={null}
        width={{ xs: '95%', sm: '90%', md: 1200 }}
        style={{ maxWidth: '95vw', top: '3vh' }}
        
        mask={{ closable: false }}
        closable={true}
      >
        <Form 
          form={form} 
          layout="vertical"
          size="middle"
          onFinish={handleSubmit}
        >
          {isReadOnlyEdit && (
            <Alert
              message="该MR评审结论为“评审仅带小白鼠”，不支持编辑任何内容"
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}
          {isCommercialLockedEdit && (
            <Alert
              message={`该MR当前处于"${
                REVIEW_STATUS_OPTIONS.find(o => o.value === editingMR?.reviewStatus)?.label || editingMR?.reviewStatus
              }"状态，不支持编辑`}
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item label="项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
                <Select placeholder="请选择项目" allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit}>
                  {projects.map(p => (
                    <Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="AR/DTS编号" name="arOrDtsNumbers">
                <Input placeholder="请输入AR/DTS编号，用英文逗号分割" allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={24}>
            <Col span={6}>
              <Form.Item 
                label="规划主干评审日期" 
                name="plannedMainReviewDate"
                rules={[{ required: true, message: '请选择规划主干评审日期' }]}
              >
                <DatePicker style={{ width: '100%' }} disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item 
                label="规划商评日期" 
                name="plannedCommercialReviewDate"
                rules={[{ required: true, message: '请选择规划商评日期' }]}
              >
                <DatePicker style={{ width: '100%' }} disabled={isReadOnlyEdit || isCommercialLockedEdit} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="MR类型" name="mrTypes" rules={[{ required: true, message: '请选择MR类型' }]}>
                <Select placeholder="请选择MR类型" mode="multiple" allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit}>
                  {MR_TYPE_OPTIONS.map(option => (
                    <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="描述" 
                name="description" 
                rules={[{ required: true, message: '请输入描述' }]}
              >
                <Input.TextArea placeholder="请输入MR描述" autoSize={{ minRows: 5, maxRows: 6 }} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                label="自测结果" 
                name="selfTestResult" 
                rules={isReadOnlyEdit || isLimitedEdit ? undefined : [{ required: true, message: '请输入自测结果' }]}
              >
                {isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit ? (
                  <MarkdownPreview source={form.getFieldValue('selfTestResult')} />
                ) : (
                  <MarkdownEditor placeholder="请输入自测结果，支持 Markdown 格式，可拖拽或点击工具栏上传文件" height={120} />
                )}
              </Form.Item>
            </Col>
          </Row>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item 
                label="hione_dev MR URL" 
                name="mrUrl" 
                rules={[
                  { required: true, message: '请输入hione_dev MR URL' }, 
                  { 
                    pattern: /^https:\/\/kirin-ci\.hisi\.huawei\.com\/#\/report\/report\?change_id=[a-zA-Z0-9]{41}$/, 
                    message: 'URL格式必须为：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx（其中xxx为41位数字字母混合）' 
                  }
                ]}
              >
                <Input placeholder="请输入带change_id的hione dev&hione主干MR链接" allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
              </Form.Item>
            </Col>
            {/* hmcc MR URL - 独立必填输入框 */}
            {getHmccBranch() && (
              <Col span={12}>
                <Form.Item 
                  label="hmcc MR URL" 
                  name="hmccMrUrl"
                  rules={[
                    { required: true, message: '请输入hmcc分支的MR链接' },
                    // hmcc使用内部分支的URL前缀规则
                    { 
                      pattern: INTERNAL_BRANCH_URL_PATTERN, 
                      message: `hmcc MR URL必须以 ${INTERNAL_BRANCH_URL_PREFIX} 开头` 
                    }
                  ]}
                >
                  <Input placeholder={`请输入hmcc分支的MR链接，以 ${INTERNAL_BRANCH_URL_PREFIX} 开头`} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
                </Form.Item>
              </Col>
            )}
          </Row>
          
          {/* 其他分支MR - 排除hmcc，内部滚动 */}
          <Form.Item label="其他分支MR">
            <div className="other-mr-scroll-container">
              <Space direction="vertical" style={{ width: '100%' }}>
                {/* 
                  渲染其他分支MR列表（排除hmcc分支）
                  注意：这里不能使用filter后再map，因为需要使用原始数组的索引来更新数据
                  所以改用map配合条件渲染，保持原始索引不变
                */}
                {otherMrUrls.map((item, originalIndex) => {
                  // 跳过hmcc分支（它有独立输入框）
                  if (item.branchId === getHmccBranch()?.id) return null
                  
                  const usedBranchIds = getUsedBranchIds()
                  
                  /**
                   * 获取Select的options列表
                   * 包含可用分支列表，同时确保已选中的分支也在列表中（即使它现在不可用）
                   * 这样才能正确显示已选分支的名称而不是ID
                   */
                  const getSelectOptions = () => {
                    const availableBranches = getAvailableBranchesForOtherMr()
                    const options = [...availableBranches]
                    
                    // 如果当前选中的分支不在可用列表中，添加它（用于正确显示名称）
                    if (item.branchId) {
                      const isBranchInOptions = options.some(b => String(b.id) === String(item.branchId))
                      if (!isBranchInOptions) {
                        const selectedBranch = getBranchById(item.branchId)
                        if (selectedBranch) {
                          options.push(selectedBranch)
                        }
                      }
                    }
                    
                    return options
                  }
                  
                  return (
                    <div key={originalIndex} style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'flex-start' }}>
                      <Form.Item style={{ marginBottom: 0, width: 180, flexShrink: 0 }}>
                        <Select
                          value={item.branchId || undefined}
                          onChange={(value) => handleOtherMrUrlBranchChange(originalIndex, value)}
                          placeholder="选择分支"
                          allowClear
                          disabled={isReadOnlyEdit || isCommercialLockedEdit}
                        >
                          {getSelectOptions().map(b => (
                            <Select.Option 
                              key={b.id} 
                              value={b.id}
                              disabled={usedBranchIds.includes(b.id) && b.id !== item.branchId}
                            >
                              {b.name}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item style={{ marginBottom: 0, flex: 1 }}>
                        <Input
                          value={item.url}
                          onChange={(e) => handleOtherMrUrlChange(originalIndex, e.target.value)}
                          placeholder="请输入对应所选分支的MR链接"
                          disabled={isReadOnlyEdit || isCommercialLockedEdit}
                        />
                      </Form.Item>
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        style={{ flexShrink: 0, marginTop: 4 }}
                        onClick={() => handleRemoveOtherMrUrl(originalIndex)}
                        disabled={isReadOnlyEdit || isCommercialLockedEdit}
                      />
                    </div>
                  )
                })}
                <Button type="dashed" onClick={handleAddOtherMrUrl} icon={<PlusOutlined />} disabled={isReadOnlyEdit || isCommercialLockedEdit}>
                  添加其他分支MR
                </Button>
              </Space>
            </div>
          </Form.Item>
          
          <Form.Item label="影响因素" name="impactFactors">
            <Select 
              placeholder="请选择影响因素" 
              mode="multiple"
              onChange={(values) => setImpactFactors(values)}
              allowClear
              disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit}
            >
              {IMPACT_FACTOR_OPTIONS.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          {impactFactors.includes('PERFORMANCE') && (
            <Form.Item label="性能影响" name="performanceImpact">
              <Input.TextArea placeholder="请输入性能影响" rows={2} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
            </Form.Item>
          )}
          {impactFactors.includes('POWER') && (
            <Form.Item label="功耗影响" name="powerImpact">
              <Input.TextArea placeholder="请输入功耗影响" rows={2} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
            </Form.Item>
          )}
          {impactFactors.includes('SECURITY') && (
            <Form.Item label="安全性影响" name="securityImpact">
              <Input.TextArea placeholder="请输入安全性影响" rows={2} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
            </Form.Item>
          )}
          {impactFactors.includes('COMPATIBILITY') && (
            <Form.Item label="兼容性影响" name="compatibilityImpact">
              <Input.TextArea placeholder="请输入兼容性影响" rows={2} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
            </Form.Item>
          )}
          {impactFactors.includes('CONSISTENCY') && (
            <Form.Item label="一致性影响" name="consistencyImpact">
              <Input.TextArea placeholder="请输入一致性影响" rows={2} allowClear disabled={isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit} />
            </Form.Item>
          )}
          
          <Form.Item>
            <Space style={{ float: 'right' }}>
              {!isReadOnlyEdit && !isCommercialLockedEdit && (
                <Button type="primary" htmlType="submit" loading={loading}>
                  保存
                </Button>
              )}
              <Button onClick={() => setEditVisible(false)}>
                {isReadOnlyEdit || isCommercialLockedEdit ? '关闭' : '取消'}
              </Button>
              {!isReadOnlyEdit && !isCommercialLockedEdit && editingMR && (user?.role === 'ADMINISTRATOR' || user?.email === editingMR.createdBy) && (
                <Popconfirm title="确认删除" description="确定要删除这个MR吗？" onConfirm={() => handleDelete(editingMR.id)} okText="确定" cancelText="取消">
                  <Button danger>
                    删除
                  </Button>
                </Popconfirm>
              )}
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal
        className="mr-modal"
        title="MR详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={800}
      >
        {viewingMR && (
          <div className="mr-detail">
            <div className="mr-detail-item">
              <div className="mr-detail-label">MR编号</div>
              <div className="mr-detail-value">MR-{viewingMR.id}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">项目</div>
              <div className="mr-detail-value">
                {(() => {
                  const project = allProjects.find(p => p.id === viewingMR.projectId)
                  return project?.name || '-'  
                })()}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">AR/DTS编号</div>
              <div className="mr-detail-value">{formatArOrDtsNumbers(viewingMR.arOrDtsNumbers)}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">描述</div>
              <div className="mr-detail-value">{viewingMR.description}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">hione_dev MR链接</div>
              <div className="mr-detail-value">
                <a href={viewingMR.mrUrl} target="_blank" rel="noopener noreferrer" className="mr-detail-link">
                  {viewingMR.mrUrl}
                </a>
              </div>
            </div>
            {viewingMR.otherMrUrls && Object.keys(viewingMR.otherMrUrls).length > 0 && (
              <div className="mr-detail-item">
                <div className="mr-detail-label">其他分支MR</div>
                <div className="mr-detail-value">
                  {Object.entries(viewingMR.otherMrUrls).map(([branchId, url]) => {
                    const branch = branches.find(b => b.id === branchId)
                    return (
                      <div key={branchId} style={{ marginBottom: 8 }}>
                        <Tag color="blue">{branch?.name || branchId}</Tag>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="mr-detail-link" style={{ marginLeft: 8 }}>
                          {url}
                        </a>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="mr-detail-item">
              <div className="mr-detail-label">分支</div>
              <div className="mr-detail-value">
                {viewingMR.branchIds?.map(id => {
                  const branch = branches.find(b => b.id === id)
                  return branch?.name || id
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">MR类型</div>
              <div className="mr-detail-value">
                {viewingMR.mrTypes?.map(type => {
                  const option = MR_TYPE_OPTIONS.find(opt => opt.value === type);
                  return option?.label || type;
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">自测结果</div>
              <div className="mr-detail-value">
                <MarkdownPreview source={viewingMR.selfTestResult} />
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">问题标签</div>
              <div className="mr-detail-value">
                {viewingMR.problemTagIds && viewingMR.problemTagIds.length > 0 ? (
                  <Space size="small" wrap>
                    {viewingMR.problemTagIds.map(id => {
                      const tag = problemTags.find(t => t.id === id);
                      return <Tag key={id} color="orange">{tag?.name || id}</Tag>;
                    })}
                  </Space>
                ) : '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">影响因素</div>
              <div className="mr-detail-value">
                {viewingMR.impactFactors?.map(f => {
                  const option = IMPACT_FACTOR_OPTIONS.find(opt => opt.value === f)
                  return option?.label || f
                }).join(', ') || '-'}
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">性能影响</div>
              <div className="mr-detail-value">{viewingMR.performanceImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">功耗影响</div>
              <div className="mr-detail-value">{viewingMR.powerImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">安全性影响</div>
              <div className="mr-detail-value">{viewingMR.securityImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">兼容性影响</div>
              <div className="mr-detail-value">{viewingMR.compatibilityImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">一致性影响</div>
              <div className="mr-detail-value">{viewingMR.consistencyImpact || '-'}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">规划商评日期</div>
              <div className="mr-detail-value">{formatDateOnly(viewingMR.plannedCommercialReviewDate)}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">规划主干评审日期</div>
              <div className="mr-detail-value">{formatDateOnly(viewingMR.plannedMainReviewDate)}</div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">状态</div>
              <div className="mr-detail-value">
                <Tag color={getStatusColor(viewingMR.reviewStatus)}>
                  {REVIEW_STATUS_OPTIONS.find(opt => opt.value === viewingMR.reviewStatus)?.label || viewingMR.reviewStatus}
                </Tag>
              </div>
            </div>
            <div className="mr-detail-item">
              <div className="mr-detail-label">创建时间</div>
              <div className="mr-detail-value">{formatDate(viewingMR.createdAt)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default MRPage
