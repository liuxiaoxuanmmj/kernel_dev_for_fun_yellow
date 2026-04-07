export type Role = 'PL' | 'XM' | 'SE' | 'LOCAL_CHIEF_SE' | 'DEVELOPER' | 'TESTER' | 'CHIEF_ARCHITECT' | 'PRODUCT_PM' | 'ADMINISTRATOR' | 'PROJECT_MANAGER' | 'COMMERCIAL_REVIEW_SE' | 'PLATFORM_PM' | 'SECURITY_SE' | 'TSE'

export interface RoleOption {
  value: Role
  label: string
}

export const ROLE_LABELS: Record<Role, string> = {
  PL: 'PL',
  XM: 'XM',
  SE: 'SE',
  TSE: 'TSE',
  DEVELOPER: '开发人员',
  TESTER: '测试人员',
  ADMINISTRATOR: '系统管理员',
  PROJECT_MANAGER: '项目经理PM',
  COMMERCIAL_REVIEW_SE: '商分评审SE',
  PLATFORM_PM: '基础平台项目经理',
  SECURITY_SE: '安全SE',
  LOCAL_CHIEF_SE: '属地首席SE',
  CHIEF_ARCHITECT: '首席架构师',
  PRODUCT_PM: '产品经理PM'
}

export const ROLE_OPTIONS: RoleOption[] = [
  { value: 'PL', label: 'PL' },
  { value: 'XM', label: 'XM' },
  { value: 'SE', label: 'SE' },
  { value: 'TSE', label: 'TSE' },
  { value: 'DEVELOPER', label: '开发人员' },
  { value: 'TESTER', label: '测试人员' },
  { value: 'ADMINISTRATOR', label: '系统管理员' },
  { value: 'PROJECT_MANAGER', label: '项目经理PM' },
  { value: 'COMMERCIAL_REVIEW_SE', label: '商分评审SE' },
  { value: 'PLATFORM_PM', label: '基础平台项目经理' },
  { value: 'SECURITY_SE', label: '安全SE' },
  { value: 'LOCAL_CHIEF_SE', label: '属地首席SE' },
  { value: 'CHIEF_ARCHITECT', label: '首席架构师' },
  { value: 'PRODUCT_PM', label: '产品经理PM' }
]

export function getRoleLabel(role: Role): string {
  return ROLE_LABELS[role] || role
}

export function getRoleColor(role: Role): string {
  const colorMap: Record<Role, string> = {
    ADMINISTRATOR: 'red',
    PL: 'blue',
    XM: 'blue',
    SE: 'green',
    LOCAL_CHIEF_SE: 'green',
    DEVELOPER: 'green',
    TESTER: 'orange',
    CHIEF_ARCHITECT: 'purple',
    PRODUCT_PM: 'cyan',
    PROJECT_MANAGER: 'volcano',
    COMMERCIAL_REVIEW_SE: 'lime',
    PLATFORM_PM: 'geekblue',
    SECURITY_SE: 'red',
    TSE: 'green'
  }
  return colorMap[role] || 'default'
}
