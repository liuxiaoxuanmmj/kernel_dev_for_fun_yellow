import { IsEnum, IsOptional, IsInt, Min } from 'class-validator';
import { FeedbackStatus, FeedbackPriority, FeedbackCategory, FeedbackModule } from '../../../generated/prisma';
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

  @IsEnum(FeedbackModule)
  @IsOptional()
  module?: FeedbackModule;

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
