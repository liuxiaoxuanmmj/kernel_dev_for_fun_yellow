import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AITaskStatus, AITaskReviewResult } from '../../../generated/prisma/index.js';

export class UpdateAIAgentTaskDto {
  @IsOptional()
  @IsEnum(AITaskStatus)
  status?: AITaskStatus;

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsEnum(AITaskReviewResult)
  reviewResult?: AITaskReviewResult;
}
