import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RejectFeedbackDto {
  @ApiProperty({ description: '拒绝原因(至少10个字符)' })
  @IsString()
  @MinLength(10, { message: '拒绝原因至少需要10个字符' })
  reason: string;
}
