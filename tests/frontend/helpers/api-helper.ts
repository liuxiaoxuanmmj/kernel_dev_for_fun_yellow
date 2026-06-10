/**
 * API 辅助工具函数
 *
 * 用于 E2E 测试中的数据准备、状态验证和清理。
 * 所有函数通过 API 直接操作，绕过前端 UI，提高测试效率。
 *
 * 健壮性设计：
 * - 所有验证函数支持重试轮询，避免后端异步处理延迟导致偶发失败
 * - API 调用支持自动重试，应对网络抖动
 * - MR URL 和版本链接使用时间戳+随机数，避免多次执行冲突
 * - 清理函数尽力而为，不因清理失败影响测试结果
 *
 * 主要功能：
 * - ensureSchedule: 确保指定日期有评审排班
 * - deleteMR: 删除测试 MR（清理用）
 * - createMRViaAPI: 通过 API 创建 MR
 * - reviewViaAPI: 通过 API 提交评审结论
 * - createExportVersionViaAPI: 通过 API 创建准出版本
 * - approveViaAPI: 通过 API 执行审批
 * - verifyReviewRecords: 验证 ReviewRecord 数量和状态（支持重试）
 * - verifyMRStatus: 验证 MR 的 reviewStatus（支持重试）
 * - prepareMRToMainReviewApproved: 准备 MR 到主干评审通过状态
 * - prepareMRToCommercialPending: 准备 MR 到商分待评审状态
 * - prepareMRToApproval: 准备 MR 到审批阶段
 */

import { apiLogin, API_URL, USERS } from './login.js'

export { apiLogin }

// ==================== 测试环境自包含准备 ====================

let isEnvironmentReady = false
let envSetupPromise: Promise<void> | null = null

/**
 * [2026-05-12] 确保测试环境已准备（自包含，不依赖 seed 数据）
 *
 * 在空数据库上运行时自动创建：
 * 1. 5 个测试用户（固定邮箱/密码/角色）
 * 2. 测试项目
 * 3. 测试分支（HIONE_MAIN + 2个 COMMERCIAL，含 PM Owner）
 * 4. 测试 XM 团队
 * 5. 测试组并分配用户（确保属地 SE 关系）
 *
 * 幂等设计：如果 seed 已运行或数据已存在，则跳过创建。
 */
export function resetTestEnvironment(): void {
  isEnvironmentReady = false
  envSetupPromise = null
}

export async function setupTestEnvironment(): Promise<void> {
  if (isEnvironmentReady) return
  if (envSetupPromise) return envSetupPromise

  envSetupPromise = (async () => {
    await ensureTestUsers()
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    await ensureTestProject(testuserToken)
    await ensureTestBranches(testuserToken)
    const xmteamId = await ensureTestXmTeam(testuserToken)
    await ensureTestGroups(testuserToken, xmteamId)
    // 强制更新所有未来排班，确保SE角色正确
    await ensureTestSchedules(testuserToken)
    // 标记环境已就绪
    isEnvironmentReady = true
  })()

  return envSetupPromise
}

async function ensureTestUsers(): Promise<void> {
  const usersToCreate = [
    { email: 'testuser@example.com', password: 'test123456', username: 'testuser', role: 'ADMINISTRATOR', id: 'testuser' },
    { email: 'developer@example.com', password: 'test123456', username: 'developer', role: 'DEVELOPER', id: 'DEVELOPER001' },
    { email: 'localchiefse@example.com', password: 'test123456', username: 'localchiefse', role: 'LOCAL_CHIEF_SE', id: 'LOCALCHIEFSE001' },
    { email: 'architect@example.com', password: 'test123456', username: 'architect', role: 'CHIEF_ARCHITECT', id: 'CHIEF_ARCHITECT001' },
    { email: 'branchowner@example.com', password: 'test123456', username: 'branchowner', role: 'PRODUCT_PM', id: 'BRANCH_OWNER001' },
    { email: 'seuser@example.com', password: 'test123456', username: 'seuser', role: 'SE', id: 'SEUSER001' },
    { email: 'productpm@example.com', password: 'test123456', username: 'productpm', role: 'PRODUCT_PM', id: 'PRODUCTPM001' },
    { email: 'pluser@example.com', password: 'test123456', username: 'pluser', role: 'PL', id: 'PLUSER001' },
    { email: 'xmuser@example.com', password: 'test123456', username: 'xmuser', role: 'XM', id: 'XMUSER001' },
    { email: 'securityse@example.com', password: 'test123456', username: 'securityse', role: 'SECURITY_SE', id: 'SECURITYSE001' },
    { email: 'tse@example.com', password: 'test123456', username: 'tse', role: 'TSE', id: 'TSE001' },
  ]

  for (const user of usersToCreate) {
    try {
      const token = await apiLogin(user.email, user.password, 2)
      continue
    } catch {
      // 用户不存在，尝试注册
    }

    try {
      const resp = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      })
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}))
        if (resp.status === 409 || data.message?.includes('Unique constraint') || data.message?.includes('already exists')) {
          continue
        }
        throw new Error(`注册测试用户 ${user.email} 失败: ${JSON.stringify(data)}`)
      }
      console.log(`[TestEnv] 注册用户: ${user.email}`)
    } catch (regErr: any) {
      // 可能是并发冲突，忽略
    }
    // 注册后等待一下让数据库同步
    await new Promise(resolve => setTimeout(resolve, 200))
  }
  // 最后统一验证所有用户能登录
  for (const user of usersToCreate) {
    try {
      await apiLogin(user.email, user.password, 3)
    } catch {
      // 如果某个用户登录失败，再试一次注册
      try {
        await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user),
        })
      } catch {}
      await apiLogin(user.email, user.password, 3)
    }
  }
}

async function ensureTestProject(token: string): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  if (data.data?.length > 0) return

  const createResp = await fetchWithRetry(`${API_URL}/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'E2E-Test-Project',
      description: 'Auto-created by E2E test setup',
    }),
  })

  if (createResp.ok) {
    console.log('[TestEnv] 创建测试项目')
    return
  }

  // 并发冲突（409）时重新检查
  if (createResp.status === 409 || createResp.status === 400) {
    const recheck = await fetchWithRetry(`${API_URL}/projects`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const recheckData = await recheck.json()
    if (recheckData.data?.length > 0) {
      console.log('[TestEnv] 项目已被其他 worker 创建')
      return
    }
  }

  const errData = await createResp.json().catch(() => ({}))
  throw new Error(`创建项目失败: ${createResp.status} - ${JSON.stringify(errData)}`)
}

async function ensureTestBranches(token: string): Promise<void> {
  let allBranches = await getBranches(token)

  const branchesToCreate = [
    { name: 'hione_dev', branchName: 'dev', type: 'HIONE_DEV', description: 'HIONE开发分支' },
    { name: 'hione_main', branchName: 'master', type: 'HIONE_MAIN', description: 'HIONE主线分支' },
    { name: 'e2e_commercial_1', branchName: 'release/v1', type: 'COMMERCIAL', description: 'E2E测试商分分支1' },
    { name: 'e2e_commercial_2', branchName: 'release/v2', type: 'COMMERCIAL', description: 'E2E测试商分分支2' },
    { name: 'e2e_commercial_3', branchName: 'release/v3', type: 'COMMERCIAL', description: 'E2E测试商分分支3' },
  ]

  for (const branchDef of branchesToCreate) {
    const exists = allBranches.some((b: any) => b.name === branchDef.name)
    if (exists) continue

    try {
      const createResp = await fetchWithRetry(`${API_URL}/branches`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...branchDef,
          pmOwnerIds: ['branchowner@example.com'],
        }),
      })
      if (createResp.ok) {
        console.log(`[TestEnv] 创建分支: ${branchDef.name}`)
      } else {
        const errData = await createResp.json().catch(() => ({}))
        const isConflict = createResp.status === 409 || createResp.status === 400 || (createResp.status === 500 && JSON.stringify(errData).includes('Unique constraint'))
        if (!isConflict) {
          throw new Error(`创建分支 ${branchDef.name} 失败: ${createResp.status} - ${JSON.stringify(errData)}`)
        }
      }
    } catch (e: any) {
      if (!e.message?.includes('Unique constraint')) throw e
    }

    allBranches = await getBranches(token)
  }
}

async function ensureTestXmTeam(token: string): Promise<number> {
  const resp = await fetchWithRetry(`${API_URL}/xmteams?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  if (data.data?.length > 0) {
    return data.data[0].id
  }

  const createResp = await fetchWithRetry(`${API_URL}/xmteams`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'E2E-Test-Team',
      description: 'Auto-created by E2E test setup',
    }),
  })

  if (createResp.ok) {
    const createData = await createResp.json()
    const xmteamId = createData.id || createData.data?.id
    console.log(`[TestEnv] 创建 XM 团队: ${xmteamId}`)
    return xmteamId
  }

  // 并发冲突时重新查询
  if (createResp.status === 409 || createResp.status === 400) {
    const recheck = await fetchWithRetry(`${API_URL}/xmteams?pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const recheckData = await recheck.json()
    if (recheckData.data?.length > 0) {
      console.log('[TestEnv] XM 团队已被其他 worker 创建')
      return recheckData.data[0].id
    }
  }

  const errData = await createResp.json().catch(() => ({}))
  throw new Error(`创建 XM 团队失败: ${createResp.status} - ${JSON.stringify(errData)}`)
}

async function ensureTestGroups(token: string, xmteamId: number): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/groups?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  if (data.data?.length > 0) return

  const createResp = await fetchWithRetry(`${API_URL}/groups`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'E2E-Test-Group',
      plId: 'testuser@example.com',
      seId: 'developer@example.com',
      localChiefSeId: 'localchiefse@example.com',
      xmteamId,
      memberIds: [
        'testuser@example.com',
        'developer@example.com',
        'localchiefse@example.com',
        'architect@example.com',
        'branchowner@example.com',
        'productpm@example.com',
        'seuser@example.com',
      ],
      description: 'Auto-created by E2E test setup',
    }),
  })

  if (createResp.ok) {
    console.log('[TestEnv] 创建测试组')
    return
  }

  if (createResp.status === 409 || createResp.status === 400) {
    const recheck = await fetchWithRetry(`${API_URL}/groups?pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const recheckData = await recheck.json()
    if (recheckData.data?.length > 0) {
      console.log('[TestEnv] 测试组已被其他 worker 创建')
      return
    }
  }

  const errData = await createResp.json().catch(() => ({}))
  throw new Error(`创建测试组失败: ${createResp.status} - ${JSON.stringify(errData)}`)
}

async function ensureTestSchedules(token: string): Promise<void> {
  const today = new Date()
  for (let offset = 1; offset <= 14; offset++) {
    const date = new Date(today)
    date.setDate(date.getDate() + offset)
    const dateStr = date.toISOString().split('T')[0]
    try {
      await ensureSchedule(dateStr, token)
    } catch (e) {
      // 排班创建/更新失败不阻塞环境准备，打印日志
      console.log(`[ensureTestSchedules] 排班 ${dateStr} 处理失败:`, e)
    }
  }
}

/**
 * [2026-05-07] Mock Jenkins 补丁集校验回调
 *
 * 主干评审结论为 APPROVED / REVIEW_WITH_MOUSE_ONLY 后，MR 状态变为 CHECKING。
 * 测试需要模拟 Jenkins 回调为 pass，使 MR 进入 CHECK_PASS 状态，才能继续准出/商分流程。
 *
 * @param mrUrl MR 的 URL，格式：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
 * @param result 回调结果：'pass' | 'fail'，默认 'pass'
 * @param reason 失败原因（result='fail' 时必填）
 */
export async function mockJenkinsCallback(
  mrUrl: string,
  result: 'pass' | 'fail' = 'pass',
  reason?: string,
): Promise<void> {
  const changeIdMatch = mrUrl.match(/change_id=([a-zA-Z0-9]+)/)
  const changeId = changeIdMatch ? changeIdMatch[1] : null
  if (!changeId) {
    throw new Error(`无法从 mrUrl 中提取 change_id: ${mrUrl}`)
  }

  const payload: any = { change_id: changeId, result }
  if (result === 'fail' && reason) {
    payload.reason = reason
  }

  const resp = await fetch(`${API_URL}/jenkins/patchset-check-result`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!resp.ok) {
    const data = await resp.json()
    throw new Error(`Mock Jenkins 回调失败: ${JSON.stringify(data)}`)
  }
}

// ==================== 常量配置 ====================

/** 轮询等待的最大重试次数（增大到20，总等待约16秒，覆盖后端并发处理延迟） */
const MAX_RETRIES = 20

/** 每次轮询的间隔时间（毫秒）（增大到800ms，给后端更多处理时间） */
const RETRY_INTERVAL = 800

/** API 调用的最大重试次数 */
const API_MAX_RETRIES = 3

/** API 调用重试间隔（毫秒） */
const API_RETRY_INTERVAL = 1000

// ==================== 通用工具函数 ====================

/**
 * 带重试的 API 请求
 *
 * 网络抖动或后端临时不可用时自动重试，
 * 避免因偶发网络问题导致测试失败。
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries: number = API_MAX_RETRIES,
): Promise<Response> {
  let lastError: Error | null = null
  for (let i = 0; i < retries; i++) {
    try {
      const resp = await fetch(url, options)
      // 5xx 服务端错误才重试，4xx 客户端错误不重试
      if (resp.status >= 500 && i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, API_RETRY_INTERVAL))
        continue
      }
      return resp
    } catch (e: any) {
      lastError = e
      // 网络错误（ECONNREFUSED、ETIMEDOUT 等）重试
      if (i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, API_RETRY_INTERVAL))
      }
    }
  }
  throw lastError || new Error(`API 请求失败: ${url}`)
}

/**
 * 轮询等待条件满足
 *
 * 后端异步操作（如创建商分ReviewRecord、创建审批记录）需要时间，
 * 使用轮询代替硬编码 setTimeout，提高测试稳定性。
 *
 * @param conditionFn 条件函数，返回 true 表示条件满足，返回字符串表示失败原因
 * @param maxRetries 最大重试次数
 * @param interval 重试间隔（毫秒）
 * @param description 描述信息，用于错误提示
 */
async function waitForCondition(
  conditionFn: () => Promise<boolean | string>,
  maxRetries: number = MAX_RETRIES,
  interval: number = RETRY_INTERVAL,
  description: string = '条件',
): Promise<void> {
  let lastReason = ''
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await conditionFn()
      if (result === true) return
      if (typeof result === 'string') lastReason = result
    } catch (e) {
      // 条件函数内部错误不中断轮询，继续重试
    }
    await new Promise(resolve => setTimeout(resolve, interval))
  }
  throw new Error(`等待${description}超时（${maxRetries}次重试，间隔${interval}ms）${lastReason ? ' - ' + lastReason : ''}`)
}

/**
 * 生成唯一标识符
 *
 * 使用时间戳+随机数，确保多次执行不会冲突
 */
function generateUniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
}

// ==================== 数据准备函数 ====================

/**
 * 确保指定日期有评审排班
 *
 * 创建MR和商分评审时需要排班数据，此函数先检查是否已有排班，
 * 如果没有则自动创建一条（关联第一个COMMERCIAL分支）。
 *
 * 健壮性设计：
 * - 先检查后创建，幂等操作
 * - 并发时可能多个测试同时创建排班，后端可能返回冲突错误
 *   此时忽略错误（因为排班已存在），不影响测试执行
 */
export async function ensureSchedule(date: string, token: string): Promise<void> {
  const checkResp = await fetchWithRetry(
    `${API_URL}/review-schedules?startDate=${date}&endDate=${date}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const checkData = await checkResp.json()
  
  // 如果排班已存在，检查是否包含必要的评审人（localchiefse@example.com）
  // 注意：API返回的是se字段（数组），不是participants字段
  if (checkData.data && checkData.data.length > 0) {
    const schedule = checkData.data[0]
    const hasRequiredReviewer = schedule.se?.some(
      (p: any) => p.email === 'localchiefse@example.com'
    )
    if (hasRequiredReviewer) {
      return
    }
    // 排班存在但不包含必要评审人，需要更新
    const scheduleId = String(schedule.id)
    try {
      await fetchWithRetry(`${API_URL}/review-schedules/${scheduleId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectManager: ['branchowner@example.com'],
          platformPm: ['branchowner@example.com'],
          se: ['localchiefse@example.com'],
          securitySe: ['localchiefse@example.com'],
          tes: ['developer@example.com'],
        }),
      })
      return
    } catch (e) {
      // 更新失败，继续尝试创建新排班
    }
  }

  const branchResp = await fetchWithRetry(`${API_URL}/branches?pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const branchData = await branchResp.json()
  const commercialBranch = branchData.data?.find((b: any) => b.type === 'COMMERCIAL')

  // 并发创建排班时后端可能返回冲突错误（同一天已存在排班），忽略此错误
  try {
    await fetchWithRetry(`${API_URL}/review-schedules`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        scheduleDate: date,
        isRoutineReview: true,
        branchIds: commercialBranch ? [String(commercialBranch.id)] : ['3'],
        projectManager: ['branchowner@example.com'],
        platformPm: ['branchowner@example.com'],
        se: ['localchiefse@example.com'],
        securitySe: ['localchiefse@example.com'],
        tes: ['developer@example.com'],
      }),
    })
  } catch (e) {
    // 创建失败可能是并发冲突（其他测试已创建），再次检查确认排班存在且包含必要评审人
    const recheckResp = await fetchWithRetry(
      `${API_URL}/review-schedules?startDate=${date}&endDate=${date}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    const recheckData = await recheckResp.json()
    if (recheckData.data && recheckData.data.length > 0) {
      const schedule = recheckData.data[0]
      const hasRequiredReviewer = schedule.se?.some(
        (p: any) => p.email === 'localchiefse@example.com'
      )
      if (hasRequiredReviewer) {
        return
      }
    }
    // 排班确实不存在或不包含必要评审人，且创建失败，抛出异常
    throw e
  }
}

/**
 * 删除 MR（清理用）
 *
 * 尽力而为，不因删除失败抛出异常影响测试结果。
 * 多次执行时确保清理旧数据。
 */
export async function deleteMR(mrId: string, token: string): Promise<void> {
  try {
    await fetchWithRetry(`${API_URL}/mr/${mrId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (e) {
    // 清理失败不影响测试结果，仅打印日志
    console.log(`[清理] 删除MR ${mrId} 失败:`, e)
  }
}

/**
 * 生成指定长度的随机 change_id
 *
 * 用于构造合法的 MR URL（kirin-ci 格式）
 */
export function generateChangeId(length: number = 41): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 生成 MR URL（kirin-ci 格式）
 *
 * 使用时间戳+随机数确保唯一性，避免多次执行冲突
 */
export function generateMrUrl(): string {
  const changeId = generateChangeId(41)
  return `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${changeId}`
}

/**
 * 生成唯一的版本链接
 *
 * 用于准出记录的 versionLink 和 remark，避免多次执行冲突
 */
export function generateVersionUrl(prefix: string): string {
  return `https://example.com/version/${prefix}-${generateUniqueId()}`
}

/**
 * 生成唯一的测试表格链接
 */
export function generateTestUrl(prefix: string): string {
  return `https://example.com/test/${prefix}-${generateUniqueId()}`
}

/**
 * 获取项目列表中的第一个项目ID
 */
export async function getFirstProjectId(token: string): Promise<string> {
  // [2026-05-12] 空数据库时自动准备测试环境
  await setupTestEnvironment()

  const resp = await fetchWithRetry(`${API_URL}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  const projectId = data.data?.[0]?.id
  if (!projectId) throw new Error('无法获取项目ID')
  return String(projectId)
}

/**
 * 获取所有分支信息
 *
 * 返回分支列表，用于选择 HIONE_MAIN 和 COMMERCIAL 分支
 */
export async function getBranches(token: string): Promise<any[]> {
  const resp = await fetchWithRetry(`${API_URL}/branches?pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  return data.data || []
}

/**
 * 获取指定类型的分支列表
 */
export async function getBranchesByType(token: string, type: string): Promise<any[]> {
  const branches = await getBranches(token)
  return branches.filter((b: any) => b.type === type && b.status === 'ACTIVE')
}

/**
 * 获取排序后的商分分支列表（优先选择包含 branchowner@example.com 的分支）
 *
 * 确保审批测试中 branchowner 可以操作，这是测试健壮性的关键：
 * 如果选择了不包含 branchowner 的分支，Owner 审批会失败。
 */
export async function getSortedCommercialBranches(token: string): Promise<any[]> {
  // [2026-05-12] 空数据库时自动准备测试环境
  await setupTestEnvironment()

  const allBranches = await getBranchesByType(token, 'COMMERCIAL')
  const withOwner = allBranches.filter((b: any) =>
    b.pmOwners?.some((pmo: any) => pmo.pmOwnerId === 'branchowner@example.com'),
  )
  const withoutOwner = allBranches.filter((b: any) =>
    !b.pmOwners?.some((pmo: any) => pmo.pmOwnerId === 'branchowner@example.com'),
  )
  return [...withOwner, ...withoutOwner]
}

// ==================== API 操作函数 ====================

/**
 * 通过 API 创建 MR
 *
 * @param token 用户 token
 * @param options 创建参数
 * @returns 创建的 MR ID
 */
export async function createMRViaAPI(
  token: string,
  options: {
    projectId: string
    description: string
    mrUrl: string
    commercialBranchUrls?: Record<string, string>
    plannedMainReviewDate?: string
    plannedCommercialReviewDate?: string
    mrTypes?: string[]
  },
): Promise<string> {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)

  const body: any = {
    projectId: options.projectId,
    arOrDtsNumbers: [`E2E-${generateUniqueId()}`],
    plannedMainReviewDate: options.plannedMainReviewDate || `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
    plannedCommercialReviewDate: options.plannedCommercialReviewDate || `${tomorrow.toISOString().split('T')[0]}T00:00:00.000Z`,
    mrTypes: options.mrTypes || ['BUGFIX'],
    description: options.description,
    selfTestResult: '自测通过',
    mrUrl: options.mrUrl,
  }

  if (options.commercialBranchUrls) {
    body.otherMrUrls = options.commercialBranchUrls
  }

  const resp = await fetchWithRetry(`${API_URL}/mr`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await resp.json()
  const mrId = String(data.id || data.data?.id)
  if (!mrId || mrId === 'undefined') {
    throw new Error(`API 创建 MR 失败: ${JSON.stringify(data)}`)
  }
  return mrId
}

/**
 * 通过 API 提交评审结论
 *
 * @param reviewId ReviewRecord ID
 * @param token 用户 token
 * @param status 评审结论（MOUSE_REVIEW_APPROVED / MOUSE_REVIEW_REJECTED / REVIEW_WITH_MOUSE_ONLY / COMMERCIAL_REVIEW_APPROVED / COMMERCIAL_REVIEW_REJECTED）
 * @param content 评审意见
 */
export async function reviewViaAPI(
  reviewId: string,
  token: string,
  status: string,
  content: string,
): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/reviews/${reviewId}/review`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status, content }),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 评审失败: ${JSON.stringify(data)}`)
  }
}

/**
 * 通过 API 修改评审结论
 *
 * 修改结论不会修改原记录，而是新建一条 ReviewRecord
 */
export async function modifyConclusionViaAPI(
  reviewId: string,
  token: string,
  status: string,
  content: string,
): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/reviews/${reviewId}/modify-conclusion`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status, content }),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 修改结论失败: ${JSON.stringify(data)}`)
  }
}

/**
 * 通过 API 手动创建商分评审记录
 *
 * 为指定 MR 的所有商分分支创建 COMMERCIAL_PENDING 的 ReviewRecord
 * 返回创建的评审记录数组
 */
export async function createCommercialReviewViaAPI(
  mrId: string,
  reviewerIds: string[],
  token: string,
): Promise<any[]> {
  const resp = await fetchWithRetry(`${API_URL}/reviews/commercial`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ mrRecordId: mrId, reviewerIds }),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 创建商分评审失败: ${JSON.stringify(data)}`)
  }
  return Array.isArray(data) ? data : [data]
}

/**
 * 通过 API 撤回评审
 *
 * 撤回会产生"拒绝标记+新PENDING"两条记录
 */
export async function withdrawReviewViaAPI(
  reviewId: string,
  token: string,
  comments?: string,
): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/reviews/${reviewId}/withdraw`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ comments: comments || 'E2E测试-撤回评审' }),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 撤回评审失败: ${JSON.stringify(data)}`)
  }
}

/**
 * 通过 API 创建准出版本
 *
 * @param token 用户 token
 * @param options 创建参数
 */
export async function createExportVersionViaAPI(
  token: string,
  options: {
    branchType: string
    exportStatus: string
    versionLink: string
    remark: string
    allowedMrUrls?: string[]
    rejectedMrUrls?: string[]
    reviewComments?: string
    versionTime?: string
  },
): Promise<string> {
  const body: any = {
    branchType: options.branchType,
    exportStatus: options.exportStatus,
    versionLink: options.versionLink,
    remark: options.remark,
    // 【兼容】自动补充版本日期，旧测试未传时默认使用当天
    versionTime: options.versionTime || new Date().toISOString().split('T')[0],
  }
  if (options.allowedMrUrls && options.allowedMrUrls.length > 0) {
    body.allowedMrUrls = options.allowedMrUrls
  }
  if (options.rejectedMrUrls && options.rejectedMrUrls.length > 0) {
    body.rejectedMrUrls = options.rejectedMrUrls
  }
  if (options.reviewComments) {
    body.reviewComments = options.reviewComments
  }

  const resp = await fetchWithRetry(`${API_URL}/export-versions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await resp.json()
  const id = String(data.id || data.data?.id)
  if (!id || id === 'undefined') {
    throw new Error(`API 创建准出版本失败: ${JSON.stringify(data)}`)
  }
  return id
}

/**
 * 通过 API 执行审批
 */
export async function approveViaAPI(
  approvalId: string,
  token: string,
  approve: boolean,
  comments?: string,
): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/approvals/${approvalId}/review`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ approve, comments }),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 审批失败: ${JSON.stringify(data)}`)
  }
}

/**
 * 通过 API 编辑 MR
 *
 * @param mrId MR ID
 * @param token 用户 token
 * @param updateData 需要更新的字段
 */
export async function updateMRViaAPI(
  mrId: string,
  token: string,
  updateData: Record<string, any>,
): Promise<void> {
  const resp = await fetchWithRetry(`${API_URL}/mr/${mrId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updateData),
  })
  const data = await resp.json()
  if (!resp.ok) {
    throw new Error(`API 编辑MR失败: ${JSON.stringify(data)}`)
  }
}

// ==================== 查询函数 ====================

/**
 * 查询 MR 关联的所有 ReviewRecord
 */
export async function getReviewRecords(mrId: string, token: string): Promise<any[]> {
  const resp = await fetchWithRetry(`${API_URL}/reviews/mr/${mrId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return await resp.json()
}

/**
 * 查询 MR 详情
 */
export async function getMRDetail(mrId: string, token: string): Promise<any> {
  const resp = await fetchWithRetry(`${API_URL}/mr/${mrId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return await resp.json()
}

/**
 * 查询审批列表（按MR筛选）
 */
export async function getApprovalsByMR(mrId: string, token: string): Promise<any[]> {
  const resp = await fetchWithRetry(`${API_URL}/approvals?mrRecordIds=${mrId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await resp.json()
  return data.list || data.data || []
}

// ==================== 验证函数（带重试） ====================

/**
 * 验证 MR 的 reviewStatus（带重试轮询）
 *
 * 后端异步操作（如准出后创建商分ReviewRecord）需要时间，
 * 使用轮询等待状态更新，避免硬编码 setTimeout 导致偶发失败。
 */
export async function verifyMRStatus(
  mrId: string,
  token: string,
  expectedStatus: string,
): Promise<boolean> {
  await waitForCondition(
    async () => {
      const mr = await getMRDetail(mrId, token)
      const actual = mr.reviewStatus || mr.data?.reviewStatus
      if (actual === expectedStatus) return true
      return `实际status=${actual}(期望${expectedStatus})`
    },
    MAX_RETRIES,
    RETRY_INTERVAL,
    `MR状态变为${expectedStatus}`,
  )
  return true
}

/**
 * 验证 ReviewRecord 数量和最新状态（带重试轮询）
 *
 * @param mrId MR ID
 * @param token 用户 token
 * @param expectations 验证期望
 *   - branchType: 分支类型（HIONE_MAIN / COMMERCIAL）
 *   - expectedCount: 期望的 ReviewRecord 总数
 *   - expectedLatestStatus: 期望的最新一条 ReviewRecord 状态
 *   - branchId: 可选，指定分支ID（商分评审需要按分支区分）
 */
export async function verifyReviewRecords(
  mrId: string,
  token: string,
  expectations: {
    branchType: string
    expectedCount?: number
    expectedLatestStatus?: string
    branchId?: string
  },
): Promise<boolean> {
  await waitForCondition(
    async () => {
      const records = await getReviewRecords(mrId, token)

      let filtered = records.filter((r: any) => r.branchType === expectations.branchType)
      if (expectations.branchId) {
        filtered = filtered.filter((r: any) => String(r.branchId) === String(expectations.branchId))
      }

      if (expectations.expectedCount !== undefined && filtered.length !== expectations.expectedCount) {
        return `实际count=${filtered.length}(期望${expectations.expectedCount}), statuses=[${filtered.map((r: any) => r.status).join(',')}]`
      }

      if (expectations.expectedLatestStatus !== undefined && filtered.length > 0) {
        // 按 ID 降序排序，取 ID 最大的（最新创建的）记录验证状态
        const sorted = [...filtered].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        const latest = sorted[0]
        if (latest.status !== expectations.expectedLatestStatus) {
          return `最新status=${latest.status}(期望${expectations.expectedLatestStatus}), allStatuses=[${filtered.map((r: any) => r.status).join(',')}]`
        }
      }

      return true
    },
    MAX_RETRIES,
    RETRY_INTERVAL,
    `ReviewRecord验证(${expectations.branchType}, count=${expectations.expectedCount}, status=${expectations.expectedLatestStatus})`,
  )
  return true
}

/**
 * 验证 ApprovalRecord 状态（带重试轮询）
 *
 * 如果传入 approvalId，则直接查询该审批记录验证；
 * 否则查询 MR 关联的所有审批记录，验证最新一条。
 */
export async function verifyApprovalStatus(
  mrId: string,
  token: string,
  expectedStatus: string,
  approvalId?: string,
): Promise<boolean> {
  await waitForCondition(
    async () => {
      if (approvalId) {
        const resp = await fetchWithRetry(`${API_URL}/approvals/${approvalId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await resp.json()
        if (data.status === expectedStatus) return true
        return `实际approvalStatus=${data.status}(期望${expectedStatus})`
      }

      const approvals = await getApprovalsByMR(mrId, token)
      if (approvals.length === 0) {
        if (expectedStatus === 'NONE') return true
        return `无审批记录(期望${expectedStatus})`
      }
      const latest = approvals[approvals.length - 1]
      if (latest.status === expectedStatus) return true
      return `最新approvalStatus=${latest.status}(期望${expectedStatus})`
    },
    MAX_RETRIES,
    RETRY_INTERVAL,
    `审批状态变为${expectedStatus}`,
  )
  return true
}

/**
 * 验证不存在 ApprovalRecord（带重试轮询）
 */
export async function verifyNoApproval(mrId: string, token: string): Promise<boolean> {
  await waitForCondition(
    async () => {
      const approvals = await getApprovalsByMR(mrId, token)
      if (approvals.length === 0) return true
      return `仍有${approvals.length}条审批记录`
    },
    MAX_RETRIES,
    RETRY_INTERVAL,
    '无审批记录',
  )
  return true
}

/**
 * 等待后端异步操作完成
 *
 * 用于创建准出记录后等待商分ReviewRecord/审批记录创建。
 * 使用轮询代替硬编码 setTimeout，更稳定可靠。
 *
 * @param checkFn 检查函数，返回需要等待的数据
 * @param expectedCount 期望的数据条数
 */
export async function waitForAsyncOperation(
  checkFn: () => Promise<any[]>,
  expectedCount: number,
): Promise<any[]> {
  let result: any[] = []
  await waitForCondition(
    async () => {
      result = await checkFn()
      if (result.length >= expectedCount) return true
      return `实际${result.length}条(期望${expectedCount}条)`
    },
    MAX_RETRIES,
    RETRY_INTERVAL,
    `异步操作完成(期望${expectedCount}条数据)`,
  )
  return result
}

// ==================== 状态准备函数 ====================

/**
 * 准备 MR 到主干评审通过状态（MOUSE_REVIEW_APPROVED）
 *
 * 步骤：创建MR → 确保排班 → 主干评审通过
 *
 * @returns mrId, mainReviewId, mrUrl, commercialBranchIds, testuserToken
 */
export async function prepareMRToMainReviewApproved(options?: {
  commercialBranchCount?: number
  noCommercialBranch?: boolean
}): Promise<{
  mrId: string
  mrUrl: string
  mainReviewId: string
  commercialBranchIds: string[]
  testuserToken: string
  devToken: string
}> {
  const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)

  const projectId = await getFirstProjectId(devToken)
  const commercialBranches = await getSortedCommercialBranches(devToken)

  const branchCount = options?.noCommercialBranch ? 0 : (options?.commercialBranchCount || 2)
  const selectedCommercialBranches = commercialBranches.slice(0, branchCount)
  const commercialBranchIds = selectedCommercialBranches.map((b: any) => String(b.id))

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const scheduleDate = tomorrow.toISOString().split('T')[0]

  await ensureSchedule(scheduleDate, testuserToken)

  const mrUrl = generateMrUrl()
  const commercialBranchUrls: Record<string, string> = {}
  for (const branch of selectedCommercialBranches) {
    commercialBranchUrls[String(branch.id)] = generateMrUrl()
  }

  const mrId = await createMRViaAPI(devToken, {
    projectId,
    description: `E2E-PREPARE-${generateUniqueId()}`,
    mrUrl,
    commercialBranchUrls: Object.keys(commercialBranchUrls).length > 0 ? commercialBranchUrls : undefined,
    plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
    plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
  })

  // 主干评审通过
  const reviews = await getReviewRecords(mrId, devToken)
  const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
  if (!mainReview) throw new Error('找不到主干评审记录')

  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
  await reviewViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-主干评审通过')

  // [2026-05-07] 主干评审通过后，模拟 Jenkins 回调使 MR 进入 CHECK_PASS 状态
  await mockJenkinsCallback(mrUrl, 'pass')

  return { mrId, mrUrl, mainReviewId: String(mainReview.id), commercialBranchIds, testuserToken, devToken }
}

/**
 * 准备 MR 到商分待评审状态（COMMERCIAL_PENDING）
 *
 * 步骤：prepareMRToMainReviewApproved → 主干准出通过
 * 前提：MR 必须有关联商分分支
 */
export async function prepareMRToCommercialPending(options?: {
  commercialBranchCount?: number
}): Promise<{
  mrId: string
  mrUrl: string
  commercialBranchIds: string[]
  commercialReviewIds: string[]
  testuserToken: string
  devToken: string
}> {
  const { mrId, mrUrl, commercialBranchIds, testuserToken, devToken } =
    await prepareMRToMainReviewApproved({ commercialBranchCount: options?.commercialBranchCount || 2 })

  if (commercialBranchIds.length === 0) {
    throw new Error('准备商分待评审状态需要MR关联商分分支')
  }

  // 主干准出通过（全部准出），触发创建商分ReviewRecord
  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
  await createExportVersionViaAPI(archToken, {
    branchType: 'HIONE_MAIN',
    exportStatus: 'ALL_ALLOWED',
    versionLink: generateVersionUrl('e2e-main'),
    remark: generateTestUrl('e2e-main'),
    allowedMrUrls: [mrUrl],
  })

  // 使用轮询等待商分ReviewRecord创建完成
  const commercialReviews = await waitForAsyncOperation(
    async () => {
      const reviews = await getReviewRecords(mrId, devToken)
      return reviews.filter((r: any) => r.branchType === 'COMMERCIAL')
    },
    commercialBranchIds.length,
  )
  const commercialReviewIds = commercialReviews.map((r: any) => String(r.id))

  return { mrId, mrUrl, commercialBranchIds, commercialReviewIds, testuserToken, devToken }
}

/**
 * 准备 MR 到审批阶段（COMMERCIAL_MOUSE_RELEASE_APPROVED + ApprovalRecord已创建）
 *
 * 步骤：prepareMRToCommercialPending → 商分评审通过 → 商分准出通过
 */
export async function prepareMRToApproval(): Promise<{
  mrId: string
  mrUrl: string
  commercialBranchIds: string[]
  approvalId: string
  testuserToken: string
  devToken: string
}> {
  const { mrId, mrUrl, commercialBranchIds, commercialReviewIds, testuserToken, devToken } =
    await prepareMRToCommercialPending()

  // 商分评审通过（所有分支）
  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
  for (const reviewId of commercialReviewIds) {
    await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-商分评审通过')
  }

  // 商分准出通过
  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
  await createExportVersionViaAPI(archToken, {
    branchType: 'COMMERCIAL',
    exportStatus: 'ALL_ALLOWED',
    versionLink: generateVersionUrl('e2e-comm'),
    remark: generateTestUrl('e2e-comm'),
    allowedMrUrls: [mrUrl],
  })

  // 使用轮询等待审批记录创建完成
  const approvals = await waitForAsyncOperation(
    () => getApprovalsByMR(mrId, testuserToken),
    1,
  )

  // 优先选择包含 branchowner@example.com 的审批记录，确保 Owner 可以审批
  const approvalWithOwner = approvals.find((a: any) => a.branchOwnerIds?.includes('branchowner@example.com'))
  const approvalId = approvalWithOwner
    ? String(approvalWithOwner.id)
    : (approvals.length > 0 ? String(approvals[0].id) : '')

  return { mrId, mrUrl, commercialBranchIds, approvalId, testuserToken, devToken }
}

/**
 * 准备 MR 到仅带小白鼠+准出通过状态（MOUSE_RELEASE_APPROVED，无商分ReviewRecord）
 */
export async function prepareMRToMouseOnlyReleaseApproved(): Promise<{
  mrId: string
  mrUrl: string
  mainReviewId: string
  commercialBranchIds: string[]
  testuserToken: string
  devToken: string
}> {
  const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)

  const projectId = await getFirstProjectId(devToken)
  const commercialBranches = await getSortedCommercialBranches(devToken)
  const selectedCommercialBranches = commercialBranches.slice(0, 2)
  const commercialBranchIds = selectedCommercialBranches.map((b: any) => String(b.id))

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const scheduleDate = tomorrow.toISOString().split('T')[0]

  await ensureSchedule(scheduleDate, testuserToken)

  const mrUrl = generateMrUrl()
  const commercialBranchUrls: Record<string, string> = {}
  for (const branch of selectedCommercialBranches) {
    commercialBranchUrls[String(branch.id)] = generateMrUrl()
  }

  const mrId = await createMRViaAPI(devToken, {
    projectId,
    description: `E2E-MOUSEONLY-${generateUniqueId()}`,
    mrUrl,
    commercialBranchUrls,
    plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
    plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
  })

  // 主干评审：仅带小白鼠
  const reviews = await getReviewRecords(mrId, devToken)
  const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
  if (!mainReview) throw new Error('找不到主干评审记录')

  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
  await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-仅带小白鼠')

  // [2026-05-07] 主干评审（仅带小白鼠）后，模拟 Jenkins 回调使 MR 进入 CHECK_PASS 状态
  await mockJenkinsCallback(mrUrl, 'pass')

  // 主干准出通过
  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
  await createExportVersionViaAPI(archToken, {
    branchType: 'HIONE_MAIN',
    exportStatus: 'ALL_ALLOWED',
    versionLink: generateVersionUrl('e2e-mouseonly'),
    remark: generateTestUrl('e2e-mouseonly'),
    allowedMrUrls: [mrUrl],
  })

  // [2026-05-27] REVIEW_WITH_MOUSE_ONLY 准出后，有商分分支则自动创建商分评审，MR状态=COMMERCIAL_PENDING
  await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

  return { mrId, mrUrl, mainReviewId: String(mainReview.id), commercialBranchIds, testuserToken, devToken }
}

/**
 * 准备 MR 到主干准出通过状态（无商分分支，MOUSE_RELEASE_APPROVED）
 */
export async function prepareMRToMainReleaseApprovedNoCommercial(): Promise<{
  mrId: string
  mrUrl: string
  testuserToken: string
  devToken: string
}> {
  const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)

  const projectId = await getFirstProjectId(devToken)

  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)

  const mrUrl = generateMrUrl()

  // 不关联商分分支
  const mrId = await createMRViaAPI(devToken, {
    projectId,
    description: `E2E-NOCOMM-${generateUniqueId()}`,
    mrUrl,
    plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
  })

  // 主干评审通过
  const reviews = await getReviewRecords(mrId, devToken)
  const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
  if (!mainReview) throw new Error('找不到主干评审记录')

  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
  await reviewViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-主干评审通过')

  // [2026-05-07] 主干评审通过后，模拟 Jenkins 回调使 MR 进入 CHECK_PASS 状态
  await mockJenkinsCallback(mrUrl, 'pass')

  // 主干准出通过
  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
  await createExportVersionViaAPI(archToken, {
    branchType: 'HIONE_MAIN',
    exportStatus: 'ALL_ALLOWED',
    versionLink: generateVersionUrl('e2e-nocomm'),
    remark: generateTestUrl('e2e-nocomm'),
    allowedMrUrls: [mrUrl],
  })

  // 使用轮询等待MR状态更新
  await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')

  return { mrId, mrUrl, testuserToken, devToken }
}

// ==================== 构建任务辅助函数 ====================

/**
 * 通过 API 创建构建任务
 *
 * @param token 用户 token
 * @param options 创建参数
 * @returns 构建任务 ID
 */
export async function createBuildTaskViaAPI(
  token: string,
  options: {
    mrRecordIds: string[]
    remark?: string
  },
): Promise<string> {
  const resp = await fetchWithRetry(`${API_URL}/builds`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      mrRecordIds: options.mrRecordIds,
      remark: options.remark || '',
    }),
  })
  const data = await resp.json()
  const buildTaskId = String(data.id || data.data?.id)
  if (!buildTaskId || buildTaskId === 'undefined') {
    throw new Error(`API 创建构建任务失败: ${JSON.stringify(data)}`)
  }
  return buildTaskId
}

/**
 * 通过 API 删除构建任务
 *
 * 清理用：尽力而为，不因删除失败影响测试结果。
 *
 * @param buildTaskId 构建任务 ID
 * @param token 用户 token
 */
export async function deleteBuildTask(buildTaskId: string, token: string): Promise<void> {
  try {
    await fetchWithRetry(`${API_URL}/builds/${buildTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (e) {
    // 清理失败不影响测试结果，仅打印日志
    console.log(`[清理] 删除构建任务 ${buildTaskId} 失败:`, e)
  }
}
