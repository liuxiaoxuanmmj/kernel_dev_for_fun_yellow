import {
  IsString,
  IsArray,
  IsBoolean,
  IsOptional,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

// 刷机选项类
export class FlashOptionsDto {
  @IsBoolean()
  @Transform(({ value, obj }) => obj.enable_flash || value)
  enableFlash: boolean;

  @IsString()
  @Transform(({ value, obj }) => obj.image_url || value)
  imageUrl: string;

  @IsOptional()
  @IsString()
  @Transform(({ value, obj }) => obj.hm_test_branch || value)
  hmTestBranch?: string;
}

export class RunTaskDto {
  // camelCase格式（后端使用）
  @IsString()
  deviceId: string;

  @IsString()
  deviceSn: string;

  @IsString()
  deviceIp: string;

  @IsArray()
  @IsString({ each: true })
  testCases: string[];

  @IsString()
  testType: string;

  @IsBoolean()
  isRemote: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => FlashOptionsDto)
  flashOptions?: FlashOptionsDto;

  @IsOptional()
  runDuration?: number;

  // snake_case格式（前端发送）
  @IsString()
  @IsOptional()
  device_id?: string;

  @IsString()
  @IsOptional()
  device_sn?: string;

  @IsString()
  @IsOptional()
  device_ip?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  test_cases?: string[];

  @IsString()
  @IsOptional()
  test_type?: string;

  @IsBoolean()
  @IsOptional()
  is_remote?: boolean;

  @IsOptional()
  flash_options?: any;

  @IsOptional()
  run_duration?: number;

  // 命令参数（snake_case格式）
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  command_args?: string[];

  // 设备类型
  @IsOptional()
  @IsEnum(['local', 'remote'])
  deviceType?: 'local' | 'remote';

  @IsOptional()
  @IsEnum(['local', 'remote'])
  device_type?: 'local' | 'remote';

  // 处理字段映射
  public getDeviceId(): string {
    return this.deviceId || this.device_id || '';
  }

  public getDeviceSn(): string {
    return this.deviceSn || this.device_sn || '';
  }

  public getDeviceIp(): string {
    return this.deviceIp || this.device_ip || '';
  }

  public getTestCases(): string[] {
    return this.testCases || this.test_cases || [];
  }

  public getTestType(): string {
    return this.testType || this.test_type || '';
  }

  public getIsRemote(): boolean {
    return this.isRemote || this.is_remote || false;
  }

  public getFlashOptions(): any {
    return this.flashOptions || this.flash_options;
  }

  public getRunDuration(): number {
    return this.runDuration || this.run_duration || 3600;
  }

  public getCommandArgs(): string[] {
    return this.command_args || [];
  }

  public getDeviceType(): 'local' | 'remote' {
    return this.deviceType || this.device_type || (this.getIsRemote() ? 'remote' : 'local');
  }
}
