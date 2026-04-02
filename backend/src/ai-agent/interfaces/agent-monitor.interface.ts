import { AIAgentType } from '../../../generated/prisma/index.js';

/**
 * 智能体状态接口
 */
export interface AgentStatus {
  /** 智能体类型 */
  agentType: AIAgentType;
  /** 运行状态：running-运行中, stopped-已停止 */
  status: 'running' | 'stopped';
  /** 运行中的任务数量 */
  taskCount: number;
}

/**
 * 智能体状态数据接口
 * 继承AgentStatus，添加时间戳信息
 */
export interface AgentStatusData extends AgentStatus {
  /** 最后活动时间（ISO字符串） */
  lastActivityTime?: string;
  /** 状态更新时间（ISO字符串） */
  updatedAt: string;
}
