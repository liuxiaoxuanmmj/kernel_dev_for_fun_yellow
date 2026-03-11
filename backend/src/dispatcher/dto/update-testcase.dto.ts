import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

// 测试类型枚举
export enum TestType {
  CIDE = 'CIDE',
  CONSIST = 'CONSIST',
  LONG_RUN = 'LONG_RUN',
  MICRO_PERF = 'MICRO_PERF',
  SYSTEM_FUNC = 'SYSTEM_FUNC',
  SYSTEM_STABILITY = 'SYSTEM_STABILITY',
  SYSTEM_PERF = 'SYSTEM_PERF',
  COMPATIBILITY = 'COMPATIBILITY',
  FUZZING = 'FUZZING',
  MODULE = 'MODULE',
}

export class UpdateTestcaseDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  suiteName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  cidaId?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  timeout?: string;

  @IsOptional()
  @IsString()
  owner?: string;

  @IsOptional()
  @IsBoolean()
  auto?: boolean;

  @IsOptional()
  @IsEnum(TestType)
  testType?: TestType;

  @IsOptional()
  @IsString()
  command?: string;

  @IsOptional()
  @IsString()
  commandArgs?: string;
}
