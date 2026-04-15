import { IsString, IsOptional, IsDateString, IsArray, IsEnum, IsNumber } from 'class-validator';

enum IssueCriticalType {
  PERFORMANCE_POWER = 'PERFORMANCE_POWER',
  TWO_D = 'TWO_D',
  STABILITY = 'STABILITY',
}

export class UpdateIssueDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  domain?: string;

  @IsOptional()
  @IsString()
  severity?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsDateString()
  plannedResolutionTime?: string;

  @IsOptional()
  @IsEnum(IssueCriticalType)
  criticalType?: IssueCriticalType;

  @IsOptional()
  @IsString()
  impactScope?: string;

  @IsOptional()
  @IsString()
  rootCause?: string;

  @IsOptional()
  @IsString()
  progress?: string;
}
