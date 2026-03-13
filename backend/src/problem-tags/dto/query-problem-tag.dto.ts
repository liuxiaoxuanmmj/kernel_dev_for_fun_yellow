import { IsOptional, IsString } from 'class-validator';

export class QueryProblemTagDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  page?: string;

  @IsOptional()
  pageSize?: string;
}
