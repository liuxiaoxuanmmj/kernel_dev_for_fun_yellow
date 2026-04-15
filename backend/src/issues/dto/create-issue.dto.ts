import { IsString, IsNotEmpty, IsEmail, IsDateString } from 'class-validator';

export class CreateIssueDto {
  @IsString()
  @IsNotEmpty()
  issueNumber: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsNotEmpty()
  domain: string;

  @IsString()
  @IsNotEmpty()
  version: string;

  @IsEmail()
  @IsNotEmpty()
  assigneeId: string;

  @IsDateString()
  @IsNotEmpty()
  plannedResolutionTime: string;
}
