import { IsEnum, IsNumber } from 'class-validator';
import { AIAgentType } from '../../../generated/prisma/index.js';

/**
 * 智能体状态DTO
 * 用于API响应的数据传输对象
 */
export class AgentStatusDto {
  /** 智能体类型 */
  @IsEnum(AIAgentType, {
    message: 'agentType must be a valid AIAgentType value',
  })
  agentType: AIAgentType;

  /** 运行状态 */
  @IsEnum(['running', 'stopped'], {
    message: 'status must be either "running" or "stopped"',
  })
  status: 'running' | 'stopped';

  /** 运行中的任务数量 */
  @IsNumber({}, { message: 'taskCount must be a number' })
  taskCount: number;
}
