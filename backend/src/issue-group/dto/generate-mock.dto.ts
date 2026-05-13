import { IsNumber, IsBoolean, IsOptional, Min } from 'class-validator';

export class GenerateMockDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  issueCount?: number = 10;

  @IsNumber()
  @Min(1)
  @IsOptional()
  groupCount?: number = 20;

  @IsBoolean()
  @IsOptional()
  overwrite?: boolean = false;
}
