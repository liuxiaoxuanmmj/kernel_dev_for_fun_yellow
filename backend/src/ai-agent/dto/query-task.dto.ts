import { IsOptional, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { AIAgentType, AITaskStatus } from '../../../generated/prisma/index.js';

export class QueryAIAgentTaskDto {
  @IsOptional()
  @IsEnum(AIAgentType)
  agentType?: AIAgentType;

  @IsOptional()
  @IsEnum(AITaskStatus)
  status?: AITaskStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;
}
