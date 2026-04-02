import { IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryXmTeamDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  pageSize?: number = 10;
}
