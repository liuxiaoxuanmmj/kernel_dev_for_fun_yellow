import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsString, IsNotEmpty, ArrayNotEmpty, IsOptional, IsIn } from 'class-validator'

export class UIDDistributionDto {
  @ApiProperty({ description: 'UID' })
  uid: number

  @ApiProperty({ description: '数量' })
  count: number

  @ApiProperty({ description: '容量（字节）' })
  size: number

  @ApiProperty({ description: '百分比' })
  percentage: number
}

export class GIDDistributionDto {
  @ApiProperty({ description: 'GID' })
  gid: number

  @ApiProperty({ description: '数量' })
  count: number

  @ApiProperty({ description: '容量（字节）' })
  size: number

  @ApiProperty({ description: '百分比' })
  percentage: number
}

export class MatchedFileDto {
  @ApiProperty({ description: '文件名' })
  filename: string

  @ApiProperty({ description: '文件路径' })
  filePath: string

  @ApiProperty({ description: '文件大小' })
  fileSize: number

  @ApiProperty({ description: '磁盘占用' })
  diskUsage: number

  @ApiProperty({ description: '用户ID', required: false })
  uid?: number

  @ApiProperty({ description: '组ID', required: false })
  gid?: number

  @ApiProperty({ description: '文件类型' })
  file_type: string

  @ApiProperty({ description: '文件扩展名' })
  file_extension: string
}

export class AnalyzeByKeywordsRequestDto {
  @ApiProperty({ description: '关键词数组', type: [String] })
  @IsArray()
  @ArrayNotEmpty({ message: '关键词数组不能为空' })
  @IsString({ each: true, message: '每个关键词必须是字符串' })
  keywords: string[]

  @ApiProperty({ 
    description: '搜索字段名', 
    default: 'file_path',
    enum: ['filename', 'file_path', 'file_type', 'file_extension', 'owner', 'vendor', 'uid']
  })
  @IsOptional()
  @IsIn(['filename', 'file_path', 'file_type', 'file_extension', 'owner', 'vendor', 'uid'], { 
    message: '字段必须是 filename, file_path, file_type, file_extension, owner, vendor 或 uid' 
  })
  searchField?: string
}

export class ApplicationAnalysisResultDto {
  @ApiProperty({ description: '匹配到的文件数量' })
  matchedFiles: number

  @ApiProperty({ description: '匹配到的文件总大小' })
  matchedSize: number

  @ApiProperty({ description: 'UID维度数量分布', type: [UIDDistributionDto] })
  uidCountDistribution: UIDDistributionDto[]

  @ApiProperty({ description: 'UID维度容量分布', type: [UIDDistributionDto] })
  uidCapacityDistribution: UIDDistributionDto[]

  @ApiProperty({ description: 'GID维度数量分布', type: [GIDDistributionDto] })
  gidCountDistribution: GIDDistributionDto[]

  @ApiProperty({ description: 'GID维度容量分布', type: [GIDDistributionDto] })
  gidCapacityDistribution: GIDDistributionDto[]

  @ApiProperty({ description: '匹配的文件列表', type: [MatchedFileDto] })
  matchedFilesList: MatchedFileDto[]
}
