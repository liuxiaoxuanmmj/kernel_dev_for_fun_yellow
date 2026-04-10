import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { FeedbackStatus, FeedbackPriority, FeedbackCategory } from '../../../generated/prisma';

export class UpdateFeedbackDto {
  @ApiPropertyOptional({ description: '意见内容' })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({ description: '意见分类', enum: FeedbackCategory })
  @IsEnum(FeedbackCategory)
  @IsOptional()
  category?: FeedbackCategory;

  @ApiPropertyOptional({ description: '优先级', enum: FeedbackPriority })
  @IsEnum(FeedbackPriority)
  @IsOptional()
  priority?: FeedbackPriority;

  @ApiPropertyOptional({ description: '意见模块' })
  @IsString()
  @IsOptional()
  module?: string;

  @ApiPropertyOptional({ description: '状态', enum: FeedbackStatus })
  @IsEnum(FeedbackStatus)
  @IsOptional()
  status?: FeedbackStatus;

  @ApiPropertyOptional({ description: '处理备注' })
  @IsString()
  @IsOptional()
  processNote?: string;
}
