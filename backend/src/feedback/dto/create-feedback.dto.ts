import { IsString, IsEnum, IsOptional, MaxLength } from 'class-validator';
import { FeedbackPriority, FeedbackCategory, FeedbackModule } from '../../../generated/prisma';

export class CreateFeedbackDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  content: string;

  @IsEnum(FeedbackPriority)
  @IsOptional()
  priority?: FeedbackPriority;

  @IsEnum(FeedbackCategory)
  category: FeedbackCategory;

  @IsEnum(FeedbackModule)
  module: FeedbackModule;
}
