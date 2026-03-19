import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AIAgentType, AITaskSource } from '../../../generated/prisma/index.js';

export class CreateAIAgentTaskDto {
  @IsEnum(AIAgentType)
  agentType: AIAgentType;

  @IsOptional()
  @IsEnum(AITaskSource)
  source?: AITaskSource;

  @IsOptional()
  @IsString()
  result?: string;
}
