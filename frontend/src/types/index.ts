export type Role = 'PL' | 'XM' | 'SE' | 'LOCAL_CHIEF_SE' | 'DEVELOPER' | 'TESTER' | 'CHIEF_ARCHITECT' | 'PRODUCT_PM' | 'ADMINISTRATOR' | 'PROJECT_MANAGER' | 'COMMERCIAL_REVIEW_SE' | 'PLATFORM_PM' | 'SECURITY_SE' | 'TSE'

export type BranchType = 'HIONE_DEV' | 'HIONE_MAIN' | 'COMMERCIAL' | 'INTERNAL'

export type BranchStatus = 'ACTIVE' | 'INACTIVE'

export type ProjectStatus = 'ACTIVE' | 'INACTIVE'

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type BuildStatus = 'PENDING' | 'BUILDING' | 'SUCCESS' | 'FAILED'

export type ImpactFactor = 'POWER' | 'PERFORMANCE' | 'SECURITY' | 'COMPATIBILITY' | 'CONSISTENCY'

export type MRType = 'PERFORMANCE_OPTIMIZATION' | 'POWER_OPTIMIZATION' | 'FEATURE_COMPLETION' | 'BUGFIX' | 'OTHER'

export type ProblemType = 'PENETRATION' | 'STABILITY' | 'PERFORMANCE' | 'CONSISTENCY'

export type ReviewStatus =
  | 'PENDING'
  | 'MOUSE_REVIEW_APPROVED'
  | 'MOUSE_REVIEW_REJECTED'
  | 'REVIEW_WITH_MOUSE_ONLY'
  | 'MOUSE_WAIT_RELEASE'
  | 'MOUSE_RELEASE_REJECTED'
  | 'MOUSE_RELEASE_APPROVED'
  | 'MOUSE_RELEASE_PARTIAL_APPROVED'
  | 'COMMERCIAL_PENDING'
  | 'COMMERCIAL_REVIEW_APPROVED'
  | 'COMMERCIAL_REVIEW_REJECTED'
  | 'COMMERCIAL_REVIEW_PARTIAL_APPROVED'
  | 'COMMERCIAL_MOUSE_WAIT_RELEASE'
  | 'COMMERCIAL_MOUSE_RELEASE_REJECTED'
  | 'COMMERCIAL_MOUSE_RELEASE_APPROVED'
  | 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED'
  | 'ARCHIVED'

export type TestStatus = 'PENDING' | 'TESTING' | 'PASSED' | 'FAILED'

export type TestType = 'CIDA' | 'CONSIST' | 'LONG_RUN' | 'MICRO_PERF' | 'SYSTEM_FUNC' | 'SYSTEM_STABILITY' | 'SYSTEM_PERF' | 'COMPATIBILITY' | 'FUZZING' | 'MODULE'

export interface User {
  id: string
  username: string
  email?: string
  role: Role
  createdAt?: string
  updatedAt?: string
  isPL?: boolean
  isSE?: boolean
  isMember?: boolean
  mrCount?: number
  pl?: { username: string; id: string } | null
  xm?: { username: string; id: string } | null
}

export interface Project {
  id: string
  name: string
  description?: string
  ownerId?: string
  owner?: User
  status: ProjectStatus
  createdAt?: string
  updatedAt?: string
  members?: User[]
  mrCount?: number
  memberCount?: number
}

/**
 * 分支-PM Owner关联接口（对应中间表）
 */
export interface BranchPMOwner {
  id: string
  branchId: string
  pmOwnerId: string
  pmOwner: User  // 关联的PM Owner用户信息
}

/**
 * 分支接口
 * 包含分支基本信息及多对多关联的PM Owner列表
 */
export interface Branch {
  id: string
  name: string                    // 分支俗称（如 HIONE_MAIN）
  branchName?: string             // Git代码仓中的分支名
  type: BranchType
  status: BranchStatus
  description?: string
  wikiUrl?: string
  repoUrl?: string                // 代码仓克隆地址（SSH或HTTPS）
  pmOwners?: BranchPMOwner[]      // 多对多关联的PM Owner列表（通过中间表）
  createdAt?: string
  updatedAt?: string
}

export interface MR {
  id: string
  arOrDtsNumbers: string[]
  projectId: string
  Project?: Project
  description: string
  mrUrl: string
  otherMrUrls?: Record<string, string>
  branchIds: string[]
  selfTestResult: string
  problemTagIds?: string[]
  createdBy: string
  User?: User
  impactFactors: string[]
  mrTypes: MRType[]
  performanceImpact?: string
  powerImpact?: string
  securityImpact?: string
  compatibilityImpact?: string
  consistencyImpact?: string
  plannedCommercialReviewDate?: string
  plannedMainReviewDate?: string
  reviewStatus: ReviewStatus
  createdAt?: string
  updatedAt?: string
}

export interface ReviewRecordReviewer {
  id: string
  reviewRecordId: string
  reviewerId: string
  reviewer?: User
}

export interface Review {
  id: string
  mrRecordId: string
  branchId: string
  MRRecord?: MR
  ReviewBranch?: Branch
  branchType: BranchType
  reviewers?: ReviewRecordReviewer[]
  status: ReviewStatus
  reviewTime?: string
  content?: string
  createdAt?: string
  updatedAt?: string
  /** 主干评审信息（商分评审页面使用） */
  mainBranchReview?: {
    reviewers?: ReviewRecordReviewer[]
    content?: string
  }
}

/**
 * 审批记录接口
 * 
 * 商分评审通过后的多级审批流程：
 * - 需要首席架构师和分支Owner都审批通过
 * - 任一方拒绝则整体拒绝
 */
export interface Approval {
  id: string
  mrRecordId: string
  // Prisma 返回的关联字段名与模型名一致，使用大写
  MRRecord?: {
    id: string
    description: string
    mrUrl: string
    createdBy: string
    User?: {
      id: string
      username: string
    }
  }
  reviewRecordId: string
  // Prisma 返回的关联字段名与模型名一致，使用大写
  ReviewRecord?: {
    id: string
    content?: string
    reviewTime?: string
    ReviewBranch?: {
      name: string
    }
    reviewers?: Array<{
      reviewer?: {
        id: string
        username: string
      }
    }>
  }
  
  // 整体审批状态
  status: ApprovalStatus
  
  // 架构师审批信息
  architectApproverId?: string
  architectApproved?: boolean
  architectComments?: string
  architectReviewedAt?: string
  ArchitectUser?: {
    id: string
    username: string
  }
  
  // 分支Owner审批信息
  ownerApproverId?: string
  ownerApproved?: boolean
  ownerComments?: string
  ownerReviewedAt?: string
  OwnerUser?: {
    id: string
    username: string
  }
  
  // 可审批的分支Owner列表（用于权限判断）
  branchOwnerIds?: string[]
  
  // 当前用户权限（后端计算返回）
  canCurrentUserReview?: {
    asArchitect: boolean
    asOwner: boolean
  }

  // 该审批记录关联的 ReviewRecord 对应的历史审批记录数量
  historyCount?: number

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
  versionType: BranchType
  testType: TestType
  deviceType?: string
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

export interface XMTeam {
  id: string
  name: string
  xmId?: string
  xm?: {
    id: string
    username: string
    displayName?: string
    email?: string
  }
  active: boolean
  description?: string
  createdAt?: string
  updatedAt?: string
}

export interface XMUser {
  id: string
  username: string
  displayName?: string
  email?: string
  department?: string
  teams?: XMTeam[]
}

export interface PlUser {
  id: string
  username: string
  displayName?: string
  email?: string
  groups?: Group[]
}

export interface SeUser {
  id: string
  username: string
  displayName?: string
  email?: string
  groups?: Group[]
}

export interface Group {
  id: string
  name: string
  plId?: string
  pl?: {
    id: string
    username: string
    displayName?: string
    email?: string
  }
  seId?: string
  se?: {
    id: string
    username: string
    displayName?: string
    email?: string
  }
  /** 属地SE用户邮箱 */
  localChiefSeId?: string
  /** 属地SE用户信息 */
  localChiefSe?: {
    id: string
    username: string
    displayName?: string
    email?: string
  }
  xmteamId?: string
  xmteam?: {
    id: string
    name: string
    xmId?: string
  }
  active: boolean
  description?: string
  memberCount?: number
  members?: User[]
  createdAt?: string
  updatedAt?: string
}

export interface ReviewScheduleUser {
  email: string
  username: string
  id: string
}

export interface ReviewSchedule {
  id: string
  scheduleDate: string
  isRoutineReview: boolean
  branchIds: string[]
  branches: Branch[]
  projectManager: ReviewScheduleUser[]
  platformPm: ReviewScheduleUser[]
  se: ReviewScheduleUser[]
  securitySe: ReviewScheduleUser[]
  tes: ReviewScheduleUser[]
  createdAt?: string
  updatedAt?: string
}

export interface CreateReviewScheduleDto {
  scheduleDate: string
  isRoutineReview?: boolean
  branchIds?: string[]
  projectManager?: string[]
  platformPm?: string[]
  se?: string[]
  securitySe?: string[]
  tes?: string[]
}

export interface UpdateReviewScheduleDto {
  scheduleDate?: string
  isRoutineReview?: boolean
  branchIds?: string[]
  projectManager?: string[]
  platformPm?: string[]
  se?: string[]
  securitySe?: string[]
  tes?: string[]
}

export interface ReviewScheduleQueryParams {
  startDate?: string
  endDate?: string
  isRoutineReview?: boolean[]
  branchId?: string[]
  projectManager?: string[]
  platformPm?: string[]
  se?: string[]
  securitySe?: string[]
  tes?: string[]
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface ReviewScheduleListResponse {
  data: ReviewSchedule[]
  total: number
  page: number
  pageSize: number
}

export interface ImportResult {
  success: boolean
  message: string
  data: {
    total: number
    successCount: number
    failedCount: number
    errors: ImportError[]
  }
}

export interface ImportError {
  row: number
  date?: string
  branch?: string
  reason: string
}

export interface XMTeamImportError {
  row: number
  teamName?: string
  reason: string
}

export interface XMTeamImportResult {
  success: boolean
  message: string
  data: {
    total: number
    successCount: number
    failedCount: number
    errors: XMTeamImportError[]
  }
}

export interface GroupImportError {
  row: number
  groupName?: string
  reason: string
}

export interface GroupImportResult {
  success: boolean
  message: string
  data: {
    total: number
    successCount: number
    failedCount: number
    errors: GroupImportError[]
  }
}

/**
 * 候选用户信息（用于PL/SE/属地SE字段搜索选择）
 */
export interface UserCandidate {
  /** 用户邮箱（作为主键，用于表单提交） */
  email: string
  /** 用户姓名 */
  username: string
  /** 用户工号 */
  id: string
  /** 用户角色 */
  role: string
  /** 用户所属组及其在各组中的角色 */
  groups: Array<{
    name: string
    roleInGroup: string
  }>
}
