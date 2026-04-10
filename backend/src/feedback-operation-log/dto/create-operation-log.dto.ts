import {
  IsNumber,
  IsEnum,
  IsString,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FeedbackOperationType } from '../../../generated/prisma';

export class CreateOperationLogDto {
  @ApiProperty({ description: '意见ID' })
  @IsNumber()
  feedbackId: any; // 使用any类型,在Service中会转换为bigint

  @ApiProperty({ description: '操作类型', enum: FeedbackOperationType })
  @IsEnum(FeedbackOperationType)
  operationType: FeedbackOperationType;

  @ApiProperty({ description: '操作人' })
  @IsString()
  operator: string;

  @ApiPropertyOptional({ description: '操作说明' })
  @IsOptional()
  @IsString()
  operationNote?: string;

  @ApiPropertyOptional({ description: '变更前的值(JSON格式)' })
  @IsOptional()
  @IsString()
  oldValue?: string;

  @ApiPropertyOptional({ description: '变更后的值(JSON格式)' })
  @IsOptional()
  @IsString()
  newValue?: string;
}
