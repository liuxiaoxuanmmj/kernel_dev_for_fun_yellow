import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsDateString } from 'class-validator';

export class CreateIssueGroupDto {
  @IsString()
  @IsNotEmpty()
  issueNumber: string;

  @IsString()
  @IsNotEmpty()
  problemVersion: string;

  @IsString()
  @IsOptional()
  reviewConclusion?: string;

  @IsDateString()
  @IsOptional()
  reviewTime?: string;

  @IsBoolean()
  @IsOptional()
  isWarning?: boolean;

  @IsString()
  @IsOptional()
  legacyIssue?: string;
}
