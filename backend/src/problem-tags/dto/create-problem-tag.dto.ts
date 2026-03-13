import { IsString, IsOptional, MaxLength, IsNotEmpty } from 'class-validator';

export class CreateProblemTagDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  description?: string;
}
