import { IsEnum, IsOptional, IsInt, Min, IsString, IsArray } from 'class-validator';
import { FeedbackStatus, FeedbackPriority, FeedbackCategory } from '../../../generated/prisma';
import { Type, Transform } from 'class-transformer';

// 将各种格式的参数转换为数组
function toArray(value: any): any[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (Array.isArray(value)) return value;
  return [value];
}

export class QueryFeedbackDto {
  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(FeedbackStatus, { each: true })
  status?: FeedbackStatus[];

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(FeedbackPriority, { each: true })
  priority?: FeedbackPriority[];

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(FeedbackCategory, { each: true })
  category?: FeedbackCategory[];

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsString({ each: true })
  module?: string[];

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsString({ each: true })
  createdBy?: string[];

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
