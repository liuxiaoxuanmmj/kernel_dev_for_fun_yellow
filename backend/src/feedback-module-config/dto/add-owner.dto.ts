import { IsEmail, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddOwnerDto {
  @ApiProperty({ description: '责任人邮箱' })
  @IsEmail()
  userEmail: string;

  @ApiPropertyOptional({ description: '是否主责任人', default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
