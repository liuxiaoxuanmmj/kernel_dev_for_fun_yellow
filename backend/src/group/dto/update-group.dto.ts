import { IsOptional, IsBoolean, IsString, IsNumber } from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  xmteamId?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  active?: boolean;
}
