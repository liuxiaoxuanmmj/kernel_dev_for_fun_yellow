import {
  IsOptional,
  IsDateString,
  IsBoolean,
  IsArray,
  IsString,
  IsNumber,
  Min,
  IsIn,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class QueryReviewScheduleDto {
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    if (typeof value === 'boolean') return [value];
    if (typeof value === 'string') {
      if (value === 'true') return [true];
      if (value === 'false') return [false];
      return value.split(',').map((v) => v === 'true');
    }
    return value;
  })
  isRoutineReview?: boolean[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  branchId?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  projectManager?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  platformPm?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  se?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  securitySe?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').filter((v) => v.length > 0);
    }
    return value;
  })
  tes?: string[];

  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  pageSize?: number;

  @IsOptional()
  @IsIn(['scheduleDate', 'createdAt', 'updatedAt'])
  sortBy?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
