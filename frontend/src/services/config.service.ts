import api from './api'

/**
 * 公共运行时配置对象
 *
 * 由后端 /api/config/public 接口返回，
 * 包含无需认证即可访问的系统级公共配置项。
 */
export interface PublicConfig {
  /** 主干TAG链接，用于主干评审页面跳转 */
  mainbranchTag?: string
}

/**
 * ConfigService - 配置服务
 *
 * 遵循单一职责原则(SRP)：
 * - 只负责与配置相关的 API 调用和数据转换，不处理 UI 逻辑。
 *
 * 遵循依赖倒置原则(DIP)：
 * - 上层页面组件依赖此抽象服务，而非直接调用 axios。
 */
export const configService = {
  /**
   * 获取公共运行时配置
   *
   * 调用后端 GET /api/config/public 接口，
   * 返回前端可用的公共配置项（如外部链接、功能开关等）。
   *
   * @returns PublicConfig 公共配置对象
   */
  async getPublicConfig(): Promise<PublicConfig> {
    const response = await api.get<{ data: PublicConfig }>('/config/public')
    return response.data.data
  },
}
