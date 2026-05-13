import { IsString, IsNotEmpty, IsDefined } from 'class-validator';

export class UpdateIssueGroupDto {
  @IsString()
  @IsNotEmpty()
  field: string;

  @IsDefined()
  value: any;
}
