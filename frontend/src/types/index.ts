export type Role = 'PL' | 'XM' | 'SE' | 'LOCAL_CHIEF_SE' | 'DEVELOPER' | 'TESTER' | 'CHIEF_ARCHITECT' | 'PRODUCT_PM' | 'ADMINISTRATOR'

export type BranchType = 'HIONE_DEV' | 'HIONE_MAIN' | 'COMMERCIAL'

export type BranchStatus = 'ACTIVE' | 'INACTIVE'

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type BuildStatus = 'PENDING' | 'BUILDING' | 'SUCCESS' | 'FAILED'

export type ImpactFactor = 'POWER' | 'PERFORMANCE' | 'SECURITY'

export type ProblemType = 'PENETRATION' | 'STABILITY' | 'PERFORMANCE' | 'CONSISTENCY'
export type ProblemTypeOption = '2Cbeta' | 'weekly必解' | '主干' | '其他'

export type ReviewStatus = 'PENDING' | 'APPROVED_WITH_MOUSE' | 'APPROVED_AND_RELEASED' | 'REJECTED' | 'ARCHIVED'

export type TestStatus = 'PENDING' | 'TESTING' | 'PASSED' | 'FAILED'

export interface User {
  id: string
  username: string
  email?: string
  role: Role
  createdAt?: string
  updatedAt?: string
}

export interface Project {
  id: string
  name: string
  description?: string
  ownerId?: string
  owner?: User
  createdAt?: string
  updatedAt?: string
  members?: User[]
  mrCount?: number
}

export interface Branch {
  id: string
  name: string
  type: BranchType
  status: BranchStatus
  description?: string
  pmOwnerId?: string
  pmOwner?: User
  wikiUrl?: string
  createdAt?: string
  updatedAt?: string
}

export interface MRType {
  id: string
  name: string
}

export interface MRTypeRelation {
  id: string
  mrRecordId: string
  mrTypeId: string
  mrType: MRType
}

export interface MR {
  id: string
  arOrDtsNumbers: string[]
  projectId: string
  project?: Project
  description: string
  mrUrl: string
  branchType: BranchType[]
  selfTestResult: string
  problemType?: ProblemTypeOption
  createdBy: string
  creator?: User
  impactFactors: string[]
  performanceImpact?: string
  powerImpact?: string
  securityImpact?: string
  plannedReviewDate?: string
  reviewStatus: ReviewStatus
  createdAt?: string
  updatedAt?: string
  mrTypes?: MRTypeRelation[]
}

export interface Review {
  id: string
  mrRecordId: string
  mrRecord?: MR
  branchId?: string
  branch?: Branch
  reviewerId?: string
  reviewer?: User
  status: ReviewStatus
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
  status: ApprovalStatus
  comments?: string
  createdAt?: string
  updatedAt?: string
}

export interface Build {
  id: string
  mrRecordId: string
  mrRecord?: MR
  buildType: BranchType
  status: BuildStatus
  buildUrl?: string
  createdBy: string
  creator?: User
  createdAt?: string
  updatedAt?: string
}

export interface Test {
  id: string
  mrRecordId: string
  mrRecord?: MR
  testType: BranchType
  status: TestStatus
  testUrl?: string
  summary?: string
  createdBy: string
  creator?: User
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

export interface DashboardStats {
  totalUsers: number
  totalProjects: number
  totalBranches: number
  totalMRs: number
  pendingReviews: number
  pendingApprovals: number
  buildingCount: number
  testingCount: number
}
