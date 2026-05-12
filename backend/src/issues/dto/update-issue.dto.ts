import { IsString, IsOptional, IsDateString, IsArray, IsEnum, IsNumber } from 'class-validator';
import { IssueCriticalType as PrismaIssueCriticalType, IssueDomainType } from '../../../generated/prisma';

export class UpdateIssueDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(IssueDomainType)
  domain?: IssueDomainType;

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
  @IsNumber()
  versionId?: number;

  @IsOptional()
  @IsString()
  bVersion?: string;

  @IsOptional()
  @IsDateString()
  plannedResolutionTime?: string;

  @IsOptional()
  @IsEnum(PrismaIssueCriticalType)
  criticalType?: PrismaIssueCriticalType;

  @IsOptional()
  @IsString()
  impactScope?: string;

  @IsOptional()
  @IsString()
  rootCause?: string;

  @IsOptional()
  @IsString()
  progress?: string;

  @IsOptional()
  @IsString()
  fourElements?: string;
}
