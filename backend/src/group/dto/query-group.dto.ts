import { IsOptional, IsBoolean, IsNumber, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

  /**
   * 是否有效筛选
   * 支持单值：true 或 false
   * 支持多值：[true, false] 表示全部
   * 不传表示查询全部
   */
  @IsOptional()
  @Transform(({ value }) => {
    // 处理数组格式：active=true&active=false
    if (Array.isArray(value)) {
      return value.map((v) => {
        if (v === 'true') return true;
        if (v === 'false') return false;
        return v;
      }).filter((v) => typeof v === 'boolean');
    }
    // 处理单值格式：active=true
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean({ each: true })
  active?: boolean | boolean[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  xmteamId?: number;
}
