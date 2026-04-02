import { IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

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
  @Type(() => Number)
  @IsNumber()
  xmteamId?: number;
}
