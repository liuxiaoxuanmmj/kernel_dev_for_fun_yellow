import { IsString, IsOptional, IsNumber, IsArray } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  plId?: string;

  @IsOptional()
  @IsString()
  seId?: string;

  /** 属地SE用户邮箱（外键关联User），非必填 */
  @IsOptional()
  @IsString()
  localChiefSeId?: string;

  @IsOptional()
  @IsNumber()
  xmteamId?: number;

  /** 群号，用于通知接收方（非必填） */
  @IsOptional()
  @IsString()
  groupNum?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];
}
