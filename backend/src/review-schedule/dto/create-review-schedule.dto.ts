import {
  IsDateString,
  IsArray,
  IsString,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class CreateReviewScheduleDto {
  @IsDateString()
  @IsNotEmpty()
  scheduleDate: string;

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  branchIds: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  projectManager: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  platformPm?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  se: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  securitySe?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tes?: string[];
}
