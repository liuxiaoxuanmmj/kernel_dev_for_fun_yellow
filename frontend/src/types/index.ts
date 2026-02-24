export interface User {
  id: string
  username: string
  email: string
  role: string
  createdAt?: string
  updatedAt?: string
}

export interface Project {
  id: string
  name: string
  description?: string
  owner?: User
  members?: User[]
  createdAt?: string
  updatedAt?: string
}

export interface Branch {
  id: string
  name: string
  type: string
  status: string
  description?: string
  pmOwner?: User
  wikiUrl?: string
  createdAt?: string
  updatedAt?: string
}

export interface MR {
  id: string
  arOrDtsNumbers: string[]
  projectId: string
  project?: Project
  description: string
  mrUrl: string
  mrType: string[]
  selfTestResult: string
  problemType: string
  impactFactors: string[]
  createdBy: User
  plannedReviewDate?: string
  reviewType: string
  reviewStatus: string
  createdAt?: string
  updatedAt?: string
}

export interface Review {
  id: string
  mrRecordId: string
  mrRecord?: MR
  branchId?: string
  branch?: Branch
  reviewerId?: string
  reviewer?: User
  status: string
  reviewTime?: string
  content?: string
  createdAt?: string
  updatedAt?: string
}

export interface Approval {
  id: string
  mrRecordId: string
  mrRecord?: MR
  reviewRecordId?: string
  reviewRecord?: Review
  approverId: string
  approver?: User
  status: string
  comments?: string
  createdAt?: string
  updatedAt?: string
}

export interface Build {
  id: string
  mrRecordId: string
  mrRecord?: MR
  buildType: string
  status: string
  buildUrl?: string
  createdBy: User
  createdAt?: string
  updatedAt?: string
}

export interface Test {
  id: string
  mrRecordId: string
  mrRecord?: MR
  testType: string
  status: string
  testUrl?: string
  summary?: string
  createdBy: User
  createdAt?: string
  updatedAt?: string
}

export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}
