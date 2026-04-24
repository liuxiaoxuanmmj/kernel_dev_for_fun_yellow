import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

// 测试类型枚举 - 对应二级分类
export enum TestType {
  KERNEL_FUNC_MEMORY = 'KERNEL_FUNC_MEMORY',
  KERNEL_FUNC_STORAGE = 'KERNEL_FUNC_STORAGE',
  KERNEL_FUNC_NETWORK = 'KERNEL_FUNC_NETWORK',
  KERNEL_FUNC_DRIVER = 'KERNEL_FUNC_DRIVER',
  KERNEL_FUNC_SCHEDULE = 'KERNEL_FUNC_SCHEDULE',
  KERNEL_FUNC_POWER = 'KERNEL_FUNC_POWER',
  KERNEL_FUNC_DFX = 'KERNEL_FUNC_DFX',
  KERNEL_FUNC_SECURITY = 'KERNEL_FUNC_SECURITY',
  KERNEL_FUNC_MICROKERNEL = 'KERNEL_FUNC_MICROKERNEL',
  SYSTEM_FUNC = 'SYSTEM_FUNC',
  MICRO_PERF = 'MICRO_PERF',
  SYSTEM_PERF = 'SYSTEM_PERF',
  KERNEL_STABILITY = 'KERNEL_STABILITY',
  SYSTEM_STABILITY = 'SYSTEM_STABILITY',
  COMPAT_OPEN_SOURCE = 'COMPAT_OPEN_SOURCE',
  HMKCTS = 'HMKCTS',
  APP_COMPAT = 'APP_COMPAT',
  RHONGMENG = 'RHONGMENG',
  SYZKALLER = 'SYZKALLER',
  DT_FUZZ = 'DT_FUZZ',
  TRINITY = 'TRINITY',
  COCCINELLE = 'COCCINELLE',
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
