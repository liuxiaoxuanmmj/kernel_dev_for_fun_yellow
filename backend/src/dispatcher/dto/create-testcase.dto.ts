import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';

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

export class CreateTestcaseDto {
  @IsString()
  @Transform(({ value, obj }) => obj.name || obj.name)
  name: string;

  @IsString()
  @Transform(({ value, obj }) => obj.suite_name || obj.suiteName || value)
  suiteName: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.description || value)
  description?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.cidaId || value)
  cidaId?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.level || value)
  level?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.location || value)
  location?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.timeout || value)
  timeout?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.owner || value)
  owner?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value, obj }) => obj.auto || value)
  auto?: boolean;

  @IsEnum(TestType)
  @Transform(({ value, obj }) => obj.testType || obj.test_type || value)
  testType: TestType;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.command || value)
  command?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.commandArgs || obj.command_args || value)
  commandArgs?: string;

  // 额外的蛇形命名字段，用于前端传入
  @IsOptional()
  suite_name?: string;

  @IsOptional()
  test_type?: string;

  @IsOptional()
  command_args?: string;
}
