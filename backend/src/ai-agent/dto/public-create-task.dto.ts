import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AIAgentType, AITaskSource } from '../../../generated/prisma/index.js';

export class PublicCreateTaskDto {
  @IsEnum(AIAgentType)
  agentType: AIAgentType;

  @IsOptional()
  @IsEnum(AITaskSource)
  source?: AITaskSource;

  @IsOptional()
  @IsString()
  result?: string;

  @IsString()
  username: string;

  @IsString()
  password: string;
}
