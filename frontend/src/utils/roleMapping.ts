export type Role = 'PL' | 'XM' | 'SE' | 'LOCAL_CHIEF_SE' | 'DEVELOPER' | 'TESTER' | 'CHIEF_ARCHITECT' | 'PRODUCT_PM' | 'ADMINISTRATOR'

export interface RoleOption {
  value: Role
  label: string
}

export const ROLE_LABELS: Record<Role, string> = {
  PL: 'PL',
  XM: 'XM',
  SE: 'SE',
  LOCAL_CHIEF_SE: '属地首席SE',
  DEVELOPER: '开发人员',
  TESTER: '测试人员',
  CHIEF_ARCHITECT: '首席架构师',
  PRODUCT_PM: '产品经理PM',
  ADMINISTRATOR: '系统管理员'
}

export const ROLE_OPTIONS: RoleOption[] = [
  { value: 'PL', label: 'PL' },
  { value: 'XM', label: 'XM' },
  { value: 'SE', label: 'SE' },
  { value: 'LOCAL_CHIEF_SE', label: '属地首席SE' },
  { value: 'DEVELOPER', label: '开发人员' },
  { value: 'TESTER', label: '测试人员' },
  { value: 'CHIEF_ARCHITECT', label: '首席架构师' },
  { value: 'PRODUCT_PM', label: '产品经理PM' },
  { value: 'ADMINISTRATOR', label: '系统管理员' }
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
    DEVELOPER: 'default',
    TESTER: 'orange',
    CHIEF_ARCHITECT: 'purple',
    PRODUCT_PM: 'cyan'
  }
  return colorMap[role] || 'default'
}
