import { IsString, IsEnum, IsOptional, MaxLength } from 'class-validator';
import { FeedbackStatus } from '../../../generated/prisma';

export class UpdateFeedbackDto {
  @IsEnum(FeedbackStatus)
  @IsOptional()
  status?: FeedbackStatus;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  processNote?: string;
}
