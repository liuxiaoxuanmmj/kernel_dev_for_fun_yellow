import { IsOptional, IsEnum, IsInt, Min, IsString, IsDateString, IsArray } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { AIAgentType, AITaskStatus, AITaskSource, AITaskReviewResult } from '../../../generated/prisma/index.js';

function toArray(value: any): any[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (Array.isArray(value)) return value;
  return [value];
}

export class QueryAIAgentTaskDto {
  @IsOptional()
  @IsString()
  taskId?: string;

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(AIAgentType, { each: true })
  agentType?: AIAgentType[];

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(AITaskSource, { each: true })
  source?: AITaskSource[];

  @IsOptional()
  @IsEnum(AITaskStatus)
  status?: AITaskStatus;

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(AITaskReviewResult, { each: true })
  reviewResult?: AITaskReviewResult[];

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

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
