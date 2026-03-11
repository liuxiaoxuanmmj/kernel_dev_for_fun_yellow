import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
} from 'class-validator';

export class TaskCallbackDto {
  @IsString()
  taskId: string;

  @IsString()
  status: string;

  @IsOptional()
  @IsNumber()
  progress?: number;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsString()
  currentTest?: string;

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsString()
  logLink?: string;
}

export class DeviceCallbackDto {
  @IsString()
  deviceId: string;

  @IsString()
  status: string;

  @IsOptional()
  @IsString()
  ip?: string;

  @IsOptional()
  @IsString()
  sn?: string;
}

export class ForwarderCallbackDto {
  @IsString()
  forwarderId: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsArray()
  devices?: any[];
}
