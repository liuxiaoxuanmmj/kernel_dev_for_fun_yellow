import {
  IsString,
  IsArray,
  IsBoolean,
  IsOptional,
  IsEnum,
} from 'class-validator';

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

export class RunTaskDto {
  @IsString()
  deviceId: string;

  @IsString()
  deviceSn: string;

  @IsString()
  deviceIp: string;

  @IsArray()
  @IsString({ each: true })
  testCases: string[];

  @IsEnum(TestType)
  testType: TestType;

  @IsBoolean()
  isRemote: boolean;

  @IsOptional()
  flashOptions?: {
    enableFlash: boolean;
    imageUrl: string;
  };

  @IsOptional()
  runDuration?: number;
}
