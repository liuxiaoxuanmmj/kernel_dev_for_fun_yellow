import { IsString, IsNotEmpty } from 'class-validator';

export class QueryIssueGroupDto {
  @IsString()
  @IsNotEmpty()
  family: string;
}
