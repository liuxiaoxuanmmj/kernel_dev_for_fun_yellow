import { IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CloseFeedbackDto {
  @ApiProperty({ description: '修复MR链接' })
  @IsUrl()
  mrLink: string;

  @ApiProperty({ description: '修复描述' })
  @IsString()
  description: string;
}
