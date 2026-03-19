import { IsString, IsOptional, IsBoolean, IsNotEmpty } from 'class-validator';

export class CreateXmTeamDto {
  @IsString()
  @IsNotEmpty({ message: '团队名称不能为空' })
  name: string;

  @IsString()
  @IsOptional()
  xmId?: string;

  @IsBoolean()
  @IsOptional()
  active?: boolean;

  @IsString()
  @IsOptional()
  description?: string;
}
