import { IsEnum, IsOptional, IsInt, Min, IsString } from 'class-validator';
import { FeedbackStatus, FeedbackPriority, FeedbackCategory } from '../../../generated/prisma';
import { Type } from 'class-transformer';

export class QueryFeedbackDto {
  @IsEnum(FeedbackStatus)
  @IsOptional()
  status?: FeedbackStatus;

  @IsEnum(FeedbackPriority)
  @IsOptional()
  priority?: FeedbackPriority;

  @IsEnum(FeedbackCategory)
  @IsOptional()
  category?: FeedbackCategory;

  @IsString()
  @IsOptional()
  module?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;
}
