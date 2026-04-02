import { IsOptional, IsString } from 'class-validator';

export class UpdateXmTeamDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  xmId?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
