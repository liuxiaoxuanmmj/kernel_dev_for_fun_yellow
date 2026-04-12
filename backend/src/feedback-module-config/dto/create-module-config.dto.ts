import { IsString, IsOptional, IsBoolean, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateModuleConfigDto {
  @ApiProperty({ description: '模块名称', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: '模块描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '是否启用', default: true })
  @IsBoolean()
  isEnabled: boolean;
}
