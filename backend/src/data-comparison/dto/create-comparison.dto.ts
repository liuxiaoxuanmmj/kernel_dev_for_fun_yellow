import { IsArray, IsString, IsOptional, IsBoolean, IsNumber, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'
import { ApiProperty } from '@nestjs/swagger'

export class ContentConfigDto {
  @ApiProperty({ description: '差异阈值(数值字段)', required: false })
  @IsOptional()
  @IsNumber()
  diffThreshold?: number

  @ApiProperty({ description: '采样率', required: false })
  @IsOptional()
  @IsNumber()
  sampleRate?: number

  @ApiProperty({ description: '忽略字段列表', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ignoreFields?: string[]
}

export class QualityConfigDto {
  @ApiProperty({ description: '完整性权重', required: false })
  @IsOptional()
  @IsNumber()
  completenessWeight?: number

  @ApiProperty({ description: '一致性权重', required: false })
  @IsOptional()
  @IsNumber()
  consistencyWeight?: number

  @ApiProperty({ description: '准确性权重', required: false })
  @IsOptional()
  @IsNumber()
  accuracyWeight?: number
}

export class StatisticsConfigDto {
  @ApiProperty({ description: '统计字段列表', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fields?: string[]

  @ApiProperty({ description: '是否执行显著性检验', required: false })
  @IsOptional()
  @IsBoolean()
  significanceTest?: boolean
}

export class ComparisonConfigDto {
  @ApiProperty({ description: '对比维度', enum: ['structure', 'content', 'quality', 'statistics'] })
  @IsArray()
  @IsString({ each: true })
  dimensions: string[]

  @ApiProperty({ description: '内容对比配置', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContentConfigDto)
  contentConfig?: ContentConfigDto

  @ApiProperty({ description: '质量对比配置', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => QualityConfigDto)
  qualityConfig?: QualityConfigDto

  @ApiProperty({ description: '统计对比配置', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => StatisticsConfigDto)
  statisticsConfig?: StatisticsConfigDto
}

export class CreateComparisonDto {
  @ApiProperty({ description: '基准数据库ID' })
  @IsString()
  baselineDbId: string

  @ApiProperty({ description: '目标数据库ID列表', type: [String] })
  @IsArray()
  @IsString({ each: true })
  targetDbIds: string[]

  @ApiProperty({ description: '对比配置' })
  @ValidateNested()
  @Type(() => ComparisonConfigDto)
  config: ComparisonConfigDto
}
