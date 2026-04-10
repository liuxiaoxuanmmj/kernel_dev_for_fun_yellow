import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FeedbackPriority, FeedbackCategory } from '../../../generated/prisma';

export class CreateFeedbackDto {
  @ApiProperty({ description: '意见内容' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: '优先级', enum: FeedbackPriority })
  @IsEnum(FeedbackPriority)
  @IsOptional()
  priority?: FeedbackPriority;

  @ApiProperty({ description: '意见分类', enum: FeedbackCategory })
  @IsEnum(FeedbackCategory)
  category: FeedbackCategory;

  @ApiProperty({ description: '意见模块' })
  @IsString()
  module: string;
}
