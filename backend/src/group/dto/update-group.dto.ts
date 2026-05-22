import { IsOptional, IsString, IsNumber, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateGroupDto {
  @IsOptional()
  @IsString()
  name?: string;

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
  @Type(() => Number)
  @IsNumber()
  xmteamId?: number;

  /** 群号，用于通知接收方（非必填） */
  @IsOptional()
  @IsString()
  groupNum?: string;

  @IsOptional()
  @IsString()
  description?: string;

  /** 成员邮箱列表（非必填），提交时会与PL/SE合并去重后替换成员列表 */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];
}
