import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateXmTeamDto {
  @IsString()
  @IsNotEmpty({ message: '团队名称不能为空' })
  name: string;

  @IsString()
  @IsOptional()
  xmId?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
