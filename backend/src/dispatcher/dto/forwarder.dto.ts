import { IsString, IsNumber, IsOptional, IsArray } from 'class-validator';

export class ForwarderDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  name: string;

  @IsString()
  host: string;

  @IsNumber()
  port: number;

  @IsNumber()
  supertestPort: number;

  @IsString()
  callbackUrl: string;

  @IsOptional()
  @IsArray()
  devices?: any[];
}

export class ForwarderHeartbeatDto {
  @IsString()
  forwarderId: string;

  @IsOptional()
  @IsArray()
  devices?: any[];
}
