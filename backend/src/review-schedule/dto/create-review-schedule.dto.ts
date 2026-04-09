import {
  IsDateString,
  IsArray,
  IsString,
  IsNotEmpty,
} from 'class-validator';

export class CreateReviewScheduleDto {
  @IsDateString()
  @IsNotEmpty()
  scheduleDate: string;

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  branchIds: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  projectManager: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  platformPm: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  se: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  securitySe: string[];

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  tes: string[];
}
