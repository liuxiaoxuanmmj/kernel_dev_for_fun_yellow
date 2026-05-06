import { ApiProperty } from '@nestjs/swagger'
import { QuantityDimensionDto } from './quantity-dimension.dto.js'
import { SpaceDimensionDto } from './space-dimension.dto.js'
import { FragmentationDimensionDto } from './fragmentation-dimension.dto.js'

export class OverviewDto {
  @ApiProperty({ description: '总文件数' })
  totalFiles: number

  @ApiProperty({ description: '总大小(字节)' })
  totalSize: number

  @ApiProperty({ description: '磁盘占用(字节)' })
  totalDiskUsage: number

  @ApiProperty({ description: '平均文件大小' })
  avgFileSize: number

  @ApiProperty({ description: '最大文件大小' })
  maxFileSize: number

  @ApiProperty({ description: '最小文件大小' })
  minFileSize: number

  @ApiProperty({ description: '碎片化率' })
  fragmentationRate: number
}

export class DistributionItemDto {
  @ApiProperty({ description: '名称' })
  name: string

  @ApiProperty({ description: '数量' })
  count: number
}

export class LargeFileDto {
  @ApiProperty({ description: '文件名' })
  filename: string

  @ApiProperty({ description: '文件大小' })
  fileSize: number

  @ApiProperty({ description: '文件路径' })
  filePath: string
}

export class DiskAnalysisDto {
  @ApiProperty({ description: '实际大小' })
  actualSize: number

  @ApiProperty({ description: '磁盘占用' })
  diskUsage: number

  @ApiProperty({ description: '浪费空间' })
  wastedSpace: number
}

export class AnalysisResultDto {
  @ApiProperty({ description: '概览统计' })
  overview: OverviewDto

  @ApiProperty({ description: '文件类型分布', type: [DistributionItemDto] })
  fileTypeDistribution: DistributionItemDto[]

  @ApiProperty({ description: '文件扩展名分布', type: [DistributionItemDto] })
  extensionDistribution: DistributionItemDto[]

  @ApiProperty({ description: '文件分类分布', type: [DistributionItemDto] })
  categoryDistribution: DistributionItemDto[]

  @ApiProperty({ description: '文件大小分布', type: [DistributionItemDto] })
  sizeDistribution: DistributionItemDto[]

  @ApiProperty({ description: '目录深度分布', type: [DistributionItemDto] })
  depthDistribution: DistributionItemDto[]

  @ApiProperty({ description: '磁盘使用分析' })
  diskAnalysis: DiskAnalysisDto

  @ApiProperty({ description: '大文件列表', type: [LargeFileDto] })
  largeFiles: LargeFileDto[]

  @ApiProperty({ description: '碎片化分布', type: [DistributionItemDto] })
  fragmentationDistribution: DistributionItemDto[]

  @ApiProperty({ description: '数量维度分析' })
  quantityDimension: QuantityDimensionDto

  @ApiProperty({ description: '空间维度分析' })
  spaceDimension: SpaceDimensionDto

  @ApiProperty({ description: '碎片情况分析' })
  fragmentationDimension: FragmentationDimensionDto
}
