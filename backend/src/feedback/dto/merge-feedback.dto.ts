import { IsString, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MergeFeedbackDto {
  @ApiProperty({ description: '目标意见ID' })
  @IsNumber()
  targetId: any; // 使用any类型,在Controller中会转换为bigint

  @ApiProperty({ description: '归并说明' })
  @IsString()
  note: string;
}
