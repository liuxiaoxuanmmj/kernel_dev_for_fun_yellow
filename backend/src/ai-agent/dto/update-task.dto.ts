import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AITaskStatus } from '../../../generated/prisma/index.js';

export class UpdateAIAgentTaskDto {
  @IsOptional()
  @IsEnum(AITaskStatus)
  status?: AITaskStatus;

  @IsOptional()
  @IsString()
  result?: string;
}
