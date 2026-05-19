import { mrService } from '../services/mr.service'

/**
 * MR URL 校验运行时配置接口
 * 从后端 /api/mr/url-config 接口动态获取
 */
interface MRUrlRuntimeConfig {
  /** 外部 URL 允许的前缀列表（COMMERCIAL / HIONE_DEV / HIONE_MAIN 类型） */
  externalPrefixes: string[]
  /** change_id 长度 */
  changeIdLength: number
  /** change_id 允许的字符集（正则字符类） */
  changeIdChars: string
}

/**
 * 默认配置（向后兼容）
 * 在从后端获取到配置前使用，确保表单校验不中断
 */
const DEFAULT_CONFIG: MRUrlRuntimeConfig = {
  externalPrefixes: [
    'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=',
    'https://report-platform.hisi.huawei.com/#/trigger/info?change_id=',
  ],
  changeIdLength: 41,
  changeIdChars: 'a-zA-Z0-9',
}

/**
 * 运行时配置存储
 * 单例模式，全局共享一份配置
 */
let runtimeConfig: MRUrlRuntimeConfig = { ...DEFAULT_CONFIG }

/**
 * 转义正则特殊字符，将字符串安全嵌入正则表达式
 */
const escapeRegExp = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * 从后端加载 MR URL 校验配置
 * 通常在应用启动或页面加载时调用一次
 *
 * @returns 是否成功加载
 */
export async function loadMrUrlConfig(): Promise<boolean> {
  try {
    const config = await mrService.getUrlConfig()
    if (config?.externalPrefixes?.length) {
      runtimeConfig = {
        externalPrefixes: config.externalPrefixes,
        changeIdLength: config.changeIdLength ?? DEFAULT_CONFIG.changeIdLength,
        changeIdChars: config.changeIdChars ?? DEFAULT_CONFIG.changeIdChars,
      }
      return true
    }
  } catch (error) {
    // 静默失败，使用默认配置，避免阻塞页面渲染
    console.warn('加载 MR URL 校验配置失败，使用默认配置', error)
  }
  return false
}

/**
 * 获取当前运行时配置
 * @returns 当前生效的 MR URL 校验配置（只读副本）
 */
export function getMrUrlConfig(): Readonly<MRUrlRuntimeConfig> {
  return { ...runtimeConfig }
}

/**
 * 构建外部 MR URL 校验正则
 * 基于当前运行时配置，支持多前缀联合匹配
 */
export function buildExternalUrlPattern(): RegExp {
  const { externalPrefixes, changeIdLength, changeIdChars } = runtimeConfig
  const escapedPrefixes = externalPrefixes.map(escapeRegExp)
  return new RegExp(
    `^(?:${escapedPrefixes.join('|')})[${changeIdChars}]{${changeIdLength}}$`
  )
}

/**
 * 构建外部 MR URL 校验错误提示信息
 * 动态列出所有允许的 URL 前缀示例
 */
export function getExternalUrlValidationMessage(): string {
  const { externalPrefixes, changeIdLength } = runtimeConfig
  const examples = externalPrefixes.map((p) => `${p}xxx`).join(' 或 ')
  return `URL格式必须为：${examples}（其中xxx为${changeIdLength}位数字字母混合）`
}
