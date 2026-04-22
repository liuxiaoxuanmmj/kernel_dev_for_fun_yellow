import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';

// 测试类型一级分类枚举
export enum TestTypeLevel1 {
  FUNCTIONAL = 'FUNCTIONAL',
  PERFORMANCE = 'PERFORMANCE',
  STABILITY = 'STABILITY',
  COMPATIBILITY = 'COMPATIBILITY',
  RELIABILITY = 'RELIABILITY',
  SECURITY = 'SECURITY',
}

// 测试类型二级分类枚举
export enum TestTypeLevel2 {
  KERNEL_FUNC = 'KERNEL_FUNC',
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

// 测试类型三级分类枚举（最细粒度）
export enum TestType {
  // 功能测试 - 内核功能
  KERNEL_FUNC_MEMORY = 'KERNEL_FUNC_MEMORY',
  KERNEL_FUNC_STORAGE = 'KERNEL_FUNC_STORAGE',
  KERNEL_FUNC_NETWORK = 'KERNEL_FUNC_NETWORK',
  KERNEL_FUNC_DRIVER = 'KERNEL_FUNC_DRIVER',
  KERNEL_FUNC_SCHEDULE = 'KERNEL_FUNC_SCHEDULE',
  KERNEL_FUNC_POWER = 'KERNEL_FUNC_POWER',
  KERNEL_FUNC_DFX = 'KERNEL_FUNC_DFX',
  KERNEL_FUNC_SECURITY = 'KERNEL_FUNC_SECURITY',
  KERNEL_FUNC_MICROKERNEL = 'KERNEL_FUNC_MICROKERNEL',
  // 功能测试 - 整机功能
  SYSTEM_FUNC_GENERAL = 'SYSTEM_FUNC_GENERAL',
  // 性能测试 - 微观性能
  MICRO_PERF_HMBENCHMARK = 'MICRO_PERF_HMBENCHMARK',
  MICRO_PERF_MUSL_BENCHMARK = 'MICRO_PERF_MUSL_BENCHMARK',
  MICRO_PERF_LMBENCH = 'MICRO_PERF_LMBENCH',
  MICRO_PERF_NETPERF = 'MICRO_PERF_NETPERF',
  MICRO_PERF_FIO = 'MICRO_PERF_FIO',
  MICRO_PERF_FS_MARK = 'MICRO_PERF_FS_MARK',
  MICRO_PERF_IOZONE = 'MICRO_PERF_IOZONE',
  MICRO_PERF_IPERF = 'MICRO_PERF_IPERF',
  MICRO_PERF_LIBMICRO = 'MICRO_PERF_LIBMICRO',
  MICRO_PERF_SYSBENCH = 'MICRO_PERF_SYSBENCH',
  MICRO_PERF_RT_TESTS = 'MICRO_PERF_RT_TESTS',
  MICRO_PERF_MIMALLOC_BENCH = 'MICRO_PERF_MIMALLOC_BENCH',
  MICRO_PERF_LIBC_BENCH = 'MICRO_PERF_LIBC_BENCH',
  MICRO_PERF_VIRTUALIZATION = 'MICRO_PERF_VIRTUALIZATION',
  // 性能测试 - 整机性能
  SYSTEM_PERF_STORAGE_AGING = 'SYSTEM_PERF_STORAGE_AGING',
  SYSTEM_PERF_LONG_RELOAD = 'SYSTEM_PERF_LONG_RELOAD',
  SYSTEM_PERF_DYNAMIC = 'SYSTEM_PERF_DYNAMIC',
  SYSTEM_PERF_STATIC = 'SYSTEM_PERF_STATIC',
  SYSTEM_PERF_MEMORY_NOISE = 'SYSTEM_PERF_MEMORY_NOISE',
  SYSTEM_PERF_LOAD_REDUCTION = 'SYSTEM_PERF_LOAD_REDUCTION',
  SYSTEM_PERF_POWER_DYNAMIC = 'SYSTEM_PERF_POWER_DYNAMIC',
  // 稳定性测试 - 内核压测
  KERNEL_STABILITY_STORAGE = 'KERNEL_STABILITY_STORAGE',
  KERNEL_STABILITY_WHITEBOX = 'KERNEL_STABILITY_WHITEBOX',
  KERNEL_STABILITY_MEMORY = 'KERNEL_STABILITY_MEMORY',
  KERNEL_STABILITY_NETWORK = 'KERNEL_STABILITY_NETWORK',
  KERNEL_STABILITY_DRIVER = 'KERNEL_STABILITY_DRIVER',
  KERNEL_STABILITY_SCHEDULE = 'KERNEL_STABILITY_SCHEDULE',
  KERNEL_STABILITY_FILESYSTEM = 'KERNEL_STABILITY_FILESYSTEM',
  // 稳定性测试 - 整机压测
  SYSTEM_STABILITY_KINGKONG = 'SYSTEM_STABILITY_KINGKONG',
  SYSTEM_STABILITY_MTBF = 'SYSTEM_STABILITY_MTBF',
  SYSTEM_STABILITY_REBOOT = 'SYSTEM_STABILITY_REBOOT',
  SYSTEM_STABILITY_SLEEP_WAKE = 'SYSTEM_STABILITY_SLEEP_WAKE',
  // 兼容性测试 - 开源兼容
  COMPAT_OPEN_SOURCE_XTS = 'COMPAT_OPEN_SOURCE_XTS',
  COMPAT_OPEN_SOURCE_LIBC_TEST = 'COMPAT_OPEN_SOURCE_LIBC_TEST',
  COMPAT_OPEN_SOURCE_VTS_LTP = 'COMPAT_OPEN_SOURCE_VTS_LTP',
  // 兼容性测试 - HM-KCTS
  HMKCTS_MEMORY = 'HMKCTS_MEMORY',
  HMKCTS_STORAGE = 'HMKCTS_STORAGE',
  HMKCTS_NETWORK = 'HMKCTS_NETWORK',
  HMKCTS_DRIVER = 'HMKCTS_DRIVER',
  HMKCTS_SCHEDULE = 'HMKCTS_SCHEDULE',
  HMKCTS_POWER = 'HMKCTS_POWER',
  HMKCTS_DFX = 'HMKCTS_DFX',
  HMKCTS_SECURITY = 'HMKCTS_SECURITY',
  HMKCTS_MICROKERNEL = 'HMKCTS_MICROKERNEL',
  // 兼容性测试 - 应用兼容性
  APP_COMPAT_DONGHU = 'APP_COMPAT_DONGHU',
  // 可靠性测试
  RHONGMENG_GENERAL = 'RHONGMENG_GENERAL',
  // 安全测试 - syzkaller
  SYZKALLER_HM_FUZZ_TEST = 'SYZKALLER_HM_FUZZ_TEST',
  SYZKALLER_HM_SYZKALLER = 'SYZKALLER_HM_SYZKALLER',
  // 安全测试 - dt-fuzz
  DT_FUZZ_GENERAL = 'DT_FUZZ_GENERAL',
  // 安全测试 - trinity
  TRINITY_GENERAL = 'TRINITY_GENERAL',
  // 安全测试 - coccinelle
  COCCINELLE_GENERAL = 'COCCINELLE_GENERAL',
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
