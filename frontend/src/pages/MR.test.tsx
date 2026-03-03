import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../contexts/AuthContext'
import MRPage from './MR'
import { mrService } from '../services/mr.service'
import { projectsService } from '../services/projects.service'
import { usersService } from '../services/users.service'

// Mock the api service to avoid import.meta.env issues
jest.mock('../services/api', () => {
  return {
    default: {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      interceptors: {
        request: {
          use: jest.fn()
        },
        response: {
          use: jest.fn()
        }
      }
    }
  }
})

// Mock the services
jest.mock('../services/mr.service')
jest.mock('../services/projects.service')
jest.mock('../services/users.service')

// Mock the services implementations
const mockMRs = [
  {
    id: '1',
    arOrDtsNumbers: ['AR123', 'DTS456'],
    projectId: 'proj1',
    description: 'Test MR',
    mrUrl: 'http://example.com/mr/1',
    branchType: ['HIONE_DEV'],
    selfTestResult: 'Test passed',
    problemType: '2Cbeta',
    createdBy: 'user1',
    impactFactors: ['PERFORMANCE'],
    mrTypes: ['BUGFIX', 'PERFORMANCE_OPTIMIZATION'],
    performanceImpact: 'No impact',
    reviewStatus: 'PENDING'
  }
]

const mockProjects = [
  { id: 'proj1', name: 'Test Project' }
]



const mockUsers = [
  { id: 'user1', username: 'testuser', role: 'DEVELOPER' }
]

describe('MRPage Edit Functionality', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks()
    
    // Mock the service calls
    (mrService.getAll as jest.Mock).mockResolvedValue(mockMRs)
    (projectsService.getAll as jest.Mock).mockResolvedValue(mockProjects)
    (usersService.getAll as jest.Mock).mockResolvedValue(mockUsers)
    (mrService.update as jest.Mock).mockResolvedValue({})
  })

  it('should open edit modal when edit button is clicked', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MRPage />
        </AuthProvider>
      </MemoryRouter>
    )

    // Wait for the MRs to be loaded
    await waitFor(() => expect(mrService.getAll).toHaveBeenCalled())

    // Click the edit button
    const editButton = screen.getAllByText('编辑')[0]
    fireEvent.click(editButton)

    // Check if the edit modal is open
    expect(screen.getByText('编辑评审')).toBeInTheDocument()
  })

  it('should prefill form fields with MR data when edit modal opens', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MRPage />
        </AuthProvider>
      </MemoryRouter>
    )

    // Wait for the MRs to be loaded
    await waitFor(() => expect(mrService.getAll).toHaveBeenCalled())

    // Click the edit button
    const editButton = screen.getAllByText('编辑')[0]
    fireEvent.click(editButton)

    // Wait for the modal to open
    await waitFor(() => expect(screen.getByText('编辑评审')).toBeInTheDocument())

    // Check if form fields are prefilled
    expect(screen.getByText('Test MR')).toBeInTheDocument()
    expect(screen.getByText('http://example.com/mr/1')).toBeInTheDocument()
  })

  it('should update MR when edit form is submitted', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MRPage />
        </AuthProvider>
      </MemoryRouter>
    )

    // Wait for the MRs to be loaded
    await waitFor(() => expect(mrService.getAll).toHaveBeenCalled())

    // Click the edit button
    const editButton = screen.getAllByText('编辑')[0]
    fireEvent.click(editButton)

    // Wait for the modal to open
    await waitFor(() => expect(screen.getByText('编辑评审')).toBeInTheDocument())

    // Change some form fields
    const descriptionTextarea = screen.getByLabelText('描述')
    fireEvent.change(descriptionTextarea, { target: { value: 'Updated MR Description' } })

    // Submit the form
    const saveButton = screen.getByText('保存')
    fireEvent.click(saveButton)

    // Wait for the update to be called
    await waitFor(() => expect(mrService.update).toHaveBeenCalled())

    // Check if update was called with the correct data
    expect(mrService.update).toHaveBeenCalledWith('1', expect.objectContaining({
      description: 'Updated MR Description'
    }))
  })

  it('should close edit modal when cancel button is clicked', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MRPage />
        </AuthProvider>
      </MemoryRouter>
    )

    // Wait for the MRs to be loaded
    await waitFor(() => expect(mrService.getAll).toHaveBeenCalled())

    // Click the edit button
    const editButton = screen.getAllByText('编辑')[0]
    fireEvent.click(editButton)

    // Wait for the modal to open
    await waitFor(() => expect(screen.getByText('编辑评审')).toBeInTheDocument())

    // Click the cancel button
    const cancelButton = screen.getByText('取消')
    fireEvent.click(cancelButton)

    // Check if the modal is closed
    await waitFor(() => expect(screen.queryByText('编辑评审')).not.toBeInTheDocument())
  })
})
