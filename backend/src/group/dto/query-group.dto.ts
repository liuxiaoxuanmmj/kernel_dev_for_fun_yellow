import { IsOptional, IsNumber, IsString, IsArray } from 'class-validator';
import { Type, Transform } from 'class-transformer';

/**
 * 查询责任组DTO
 */
export class QueryGroupDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  pageSize?: number = 10;

  @IsOptional()
  @Transform(({ value }) => {
    // 处理数组参数: xmteamId=1&xmteamId=2 或 xmteamId=1,2
    if (!value) return undefined;
    if (Array.isArray(value)) {
      return value.map(v => Number(v));
    }
    if (typeof value === 'string') {
      return value.split(',').map(v => Number(v.trim()));
    }
    return [Number(value)];
  })
  @IsArray()
  xmteamId?: number[];

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return value.split(',').map(v => v.trim());
    return [value];
  })
  @IsArray()
  plId?: string[];

  @IsOptional()
  @IsString()
  seId?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return value.split(',').map(v => v.trim());
    return [value];
  })
  @IsArray()
  localChiefSeId?: string[];
}
