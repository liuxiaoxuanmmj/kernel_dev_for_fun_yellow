import { IsString, IsNotEmpty, IsArray, ArrayMinSize, ArrayMaxSize, IsOptional } from 'class-validator'

export class FilesComparisonConfigDto {
  @IsString()
  @IsNotEmpty()
  baselineDbId: string

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @IsString({ each: true })
  targetDbIds: string[]

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  dimensions?: string[]
}
