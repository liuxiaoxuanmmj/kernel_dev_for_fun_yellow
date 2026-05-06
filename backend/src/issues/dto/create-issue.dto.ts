import { IsString, IsNotEmpty, IsEmail, IsDateString, IsEnum, IsOptional } from 'class-validator';
import { IssueDomainType, IssueSourceType } from '../../../generated/prisma';

export class CreateIssueDto {
  @IsString()
  @IsNotEmpty()
  issueNumber: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(IssueSourceType)
  @IsOptional()
  source?: IssueSourceType;

  @IsEnum(IssueDomainType)
  @IsNotEmpty()
  domain: IssueDomainType;

  @IsString()
  @IsNotEmpty()
  rVersion: string;

  @IsString()
  @IsNotEmpty()
  bVersion: string;

  @IsEmail()
  @IsNotEmpty()
  assigneeId: string;

  @IsDateString()
  @IsNotEmpty()
  plannedResolutionTime: string;
}
