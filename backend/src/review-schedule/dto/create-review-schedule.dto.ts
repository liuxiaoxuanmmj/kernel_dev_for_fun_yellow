import {
  IsDateString,
  IsBoolean,
  IsOptional,
  IsArray,
  IsString,
  IsNotEmpty,
} from 'class-validator';

export class CreateReviewScheduleDto {
  @IsDateString()
  @IsNotEmpty()
  scheduleDate: string;

  @IsBoolean()
  @IsOptional()
  isRoutineReview?: boolean;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  branchIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  projectManager?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  platformPm?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  se?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  securitySe?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tes?: string[];
}
