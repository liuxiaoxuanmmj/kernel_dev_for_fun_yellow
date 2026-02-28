import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { act } from 'react-dom/test-utils'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../contexts/AuthContext'
import MRPage from './MR'
import { mrService, mrTypeService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'

// Mock services
jest.mock('../services/mr.service')
jest.mock('../services/projects.service')

const mockMRs = [
  {
    id: '1',
    arOrDtsNumbers: ['AR123', 'DTS456'],
    projectId: '1',
    project: { id: '1', name: 'Project 1' },
    description: 'MR 1 description',
    mrUrl: 'https://example.com/mr1?change_id=123',
    branchType: ['HIONE_DEV'],
    mrTypes: [{ id: '1', mrTypeId: '1', mrType: { id: '1', name: 'bugfix' } }],
    selfTestResult: 'Passed',
    problemType: '2Cbeta',
    isPenetrationProblem: false,
    performanceImpact: 'None',
    powerImpact: 'None',
    plannedReviewDate: '2023-12-01',
    reviewStatus: 'PENDING',
    createdBy: 'user1',
    createdAt: '2023-11-01',
  },
  {
    id: '2',
    arOrDtsNumbers: [],
    projectId: '2',
    project: { id: '2', name: 'Project 2' },
    description: 'MR 2 description',
    mrUrl: 'https://example.com/mr2?change_id=456',
    branchType: ['COMMERCIAL'],
    mrTypes: [{ id: '2', mrTypeId: '2', mrType: { id: '2', name: 'feature' } }],
    selfTestResult: 'Passed',
    problemType: undefined,
    isPenetrationProblem: true,
    performanceImpact: undefined,
    powerImpact: undefined,
    plannedReviewDate: undefined,
    reviewStatus: 'APPROVED',
    createdBy: 'user1',
    createdAt: '2023-11-02',
  },
]

const mockProjects = [
  { id: '1', name: 'Project 1' },
  { id: '2', name: 'Project 2' },
]

const mockMRTypes = [
  { id: '1', name: 'bugfix' },
  { id: '2', name: 'feature' },
  { id: '3', name: 'dfx' },
  { id: '4', name: '功能补齐' },
  { id: '5', name: '其他' },
]

const mockUser = {
  id: 'user1',
  username: 'testuser',
  email: 'test@example.com',
  role: 'DEVELOPER',
}

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('MRPage', () => {
  beforeEach(() => {
    // Mock Auth context
    jest.spyOn(require('../contexts/AuthContext'), 'useAuth').mockReturnValue({
      user: mockUser,
      token: 'test-token',
      login: jest.fn(),
      logout: jest.fn(),
      loading: false,
    })

    // Mock API responses
    ;(mrService.getAll as jest.Mock).mockResolvedValue(mockMRs)
    ;(projectsService.getAll as jest.Mock).mockResolvedValue(mockProjects)
    ;(mrTypeService.getAll as jest.Mock).mockResolvedValue(mockMRTypes)
    ;(mrService.create as jest.Mock).mockResolvedValue(mockMRs[0])
    ;(mrService.delete as jest.Mock).mockResolvedValue({})
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  test('renders MR management page', async () => {
    renderWithProviders(<MRPage />)
    
    await waitFor(() => {
      expect(screen.getByText('MR管理')).toBeInTheDocument()
    })
    
    expect(screen.getByText('MR编号')).toBeInTheDocument()
    expect(screen.getByText('项目')).toBeInTheDocument()
    expect(screen.getByText('描述')).toBeInTheDocument()
    expect(screen.getByText('分支类型')).toBeInTheDocument()
    expect(screen.getByText('MR类型')).toBeInTheDocument()
    expect(screen.getByText('问题类型')).toBeInTheDocument()
    expect(screen.getByText('是否渗透问题')).toBeInTheDocument()
    expect(screen.getByText('状态')).toBeInTheDocument()
    expect(screen.getByText('创建时间')).toBeInTheDocument()
    expect(screen.getByText('操作')).toBeInTheDocument()
  })

  test('fetches MR list on load', async () => {
    renderWithProviders(<MRPage />)
    
    await waitFor(() => {
      expect(mrService.getAll).toHaveBeenCalledTimes(1)
    })
    
    expect(screen.getByText('MR-1')).toBeInTheDocument()
    expect(screen.getByText('MR-2')).toBeInTheDocument()
  })

  test('filters MRs by project', async () => {
    renderWithProviders(<MRPage />)
    
    await waitFor(() => {
      expect(screen.getByText('MR-1')).toBeInTheDocument()
      expect(screen.getByText('MR-2')).toBeInTheDocument()
    })
    
    // Select Project 1
    const projectSelect = screen.getByPlaceholderText('筛选项目')
    fireEvent.mouseDown(projectSelect)
    const projectOption = screen.getByText('Project 1')
    fireEvent.click(projectOption)
    
    await waitFor(() => {
      expect(screen.getByText('MR-1')).toBeInTheDocument()
      expect(screen.queryByText('MR-2')).not.toBeInTheDocument()
    })
  })

  test('filters MRs by status', async () => {
    renderWithProviders(<MRPage />)
    
    await waitFor(() => {
      expect(screen.getByText('MR-1')).toBeInTheDocument()
      expect(screen.getByText('MR-2')).toBeInTheDocument()
    })
    
    // Select PENDING status
    const statusSelect = screen.getByPlaceholderText('筛选状态')
    fireEvent.mouseDown(statusSelect)
    const statusOption = screen.getByText('PENDING')
    fireEvent.click(statusOption)
    
    await waitFor(() => {
      expect(screen.getByText('MR-1')).toBeInTheDocument()
      expect(screen.queryByText('MR-2')).not.toBeInTheDocument()
    })
  })

  test('creates new MR with all required fields and no optional fields', async () => {
    renderWithProviders(<MRPage />)
    
    // Open create modal
    const addButton = screen.getByText('新增MR')
    fireEvent.click(addButton)
    
    await waitFor(() => {
      expect(screen.getByText('新增MR')).toBeInTheDocument()
    })
    
    // Fill required fields
    const projectSelect = screen.getAllByPlaceholderText('请选择项目')[0]
    fireEvent.mouseDown(projectSelect)
    const projectOption = screen.getByText('Project 1')
    fireEvent.click(projectOption)
    
    const descriptionInput = screen.getByPlaceholderText('请输入MR描述')
    fireEvent.change(descriptionInput, { target: { value: 'Test MR description' } })
    
    const mrUrlInput = screen.getByPlaceholderText('请输入带change_id的MR链接')
    fireEvent.change(mrUrlInput, { target: { value: 'https://example.com/mr?change_id=789' } })
    
    // Select branch type
    const branchTypeCheckbox = screen.getByText('HIONE_DEV')
    fireEvent.click(branchTypeCheckbox)
    
    // Select MR type
    const mrTypeSelect = screen.getByPlaceholderText('请选择MR类型')
    fireEvent.mouseDown(mrTypeSelect)
    const mrTypeOption = screen.getByText('bugfix')
    fireEvent.click(mrTypeOption)
    
    const selfTestInput = screen.getByPlaceholderText('请输入自测结果')
    fireEvent.change(selfTestInput, { target: { value: 'Passed' } })
    
    const penetrationRadio = screen.getByText('否')
    fireEvent.click(penetrationRadio)
    
    // Submit form
    const submitButton = screen.getByText('创建')
    fireEvent.click(submitButton)
    
    await waitFor(() => {
      expect(mrService.create).toHaveBeenCalledWith({
        projectId: '1',
        arOrDtsNumbers: [],
        description: 'Test MR description',
        mrUrl: 'https://example.com/mr?change_id=789',
        branchType: ['HIONE_DEV'],
        mrType: ['1'],
        selfTestResult: 'Passed',
        isPenetrationProblem: false,
        createdBy: 'user1',
      })
    })
  })

  test('creates new MR with all fields filled', async () => {
    renderWithProviders(<MRPage />)
    
    // Open create modal
    const addButton = screen.getByText('新增MR')
    fireEvent.click(addButton)
    
    await waitFor(() => {
      expect(screen.getByText('新增MR')).toBeInTheDocument()
    })
    
    // Fill all fields
    const projectSelect = screen.getAllByPlaceholderText('请选择项目')[0]
    fireEvent.mouseDown(projectSelect)
    const projectOption = screen.getByText('Project 1')
    fireEvent.click(projectOption)
    
    const arDtsInput = screen.getByPlaceholderText('请输入AR/DTS编号，用英文逗号分割')
    fireEvent.change(arDtsInput, { target: { value: 'AR123, DTS456' } })
    
    const descriptionInput = screen.getByPlaceholderText('请输入MR描述')
    fireEvent.change(descriptionInput, { target: { value: 'Test MR description' } })
    
    const mrUrlInput = screen.getByPlaceholderText('请输入带change_id的MR链接')
    fireEvent.change(mrUrlInput, { target: { value: 'https://example.com/mr?change_id=789' } })
    
    // Select branch type
    const branchTypeCheckbox = screen.getByText('HIONE_DEV')
    fireEvent.click(branchTypeCheckbox)
    
    // Select MR type
    const mrTypeSelect = screen.getByPlaceholderText('请选择MR类型')
    fireEvent.mouseDown(mrTypeSelect)
    const mrTypeOption1 = screen.getByText('bugfix')
    const mrTypeOption2 = screen.getByText('feature')
    fireEvent.click(mrTypeOption1)
    fireEvent.click(mrTypeOption2)
    
    const selfTestInput = screen.getByPlaceholderText('请输入自测结果')
    fireEvent.change(selfTestInput, { target: { value: 'Passed' } })
    
    // Select problem type
    const problemTypeSelect = screen.getByPlaceholderText('请选择问题类型')
    fireEvent.mouseDown(problemTypeSelect)
    const problemTypeOption = screen.getByText('2Cbeta')
    fireEvent.click(problemTypeOption)
    
    const penetrationRadio = screen.getByText('是')
    fireEvent.click(penetrationRadio)
    
    const performanceInput = screen.getByPlaceholderText('请输入性能影响')
    fireEvent.change(performanceInput, { target: { value: 'None' } })
    
    const powerInput = screen.getByPlaceholderText('请输入功耗影响')
    fireEvent.change(powerInput, { target: { value: 'None' } })
    
    // Submit form
    const submitButton = screen.getByText('创建')
    fireEvent.click(submitButton)
    
    await waitFor(() => {
      expect(mrService.create).toHaveBeenCalledWith({
        projectId: '1',
        arOrDtsNumbers: ['AR123', 'DTS456'],
        description: 'Test MR description',
        mrUrl: 'https://example.com/mr?change_id=789',
        branchType: ['HIONE_DEV'],
        mrType: ['1', '2'],
        selfTestResult: 'Passed',
        problemType: '2Cbeta',
        isPenetrationProblem: true,
        performanceImpact: 'None',
        powerImpact: 'None',
        createdBy: 'user1',
      })
    })
  })

  test('deletes MR', async () => {
    renderWithProviders(<MRPage />)
    
    await waitFor(() => {
      expect(screen.getByText('MR-1')).toBeInTheDocument()
    })
    
    // Find delete button for MR-1
    const deleteButtons = screen.getAllByText('删除')
    fireEvent.click(deleteButtons[0])
    
    // Confirm deletion
    const confirmButton = screen.getByText('确定')
    fireEvent.click(confirmButton)
    
    await waitFor(() => {
      expect(mrService.delete).toHaveBeenCalledWith('1')
    })
  })
})
