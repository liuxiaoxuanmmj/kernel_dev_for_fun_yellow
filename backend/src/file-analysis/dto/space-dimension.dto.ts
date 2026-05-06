import { ApiProperty } from '@nestjs/swagger'

export class SizeRangeDistributionDto {
  @ApiProperty({ description: '大小范围名称' })
  name: string

  @ApiProperty({ description: '数量' })
  count: number

  @ApiProperty({ description: '容量（字节）' })
  size: number
}

export class FileTypeCapacityDto {
  @ApiProperty({ description: '名称' })
  name: string

  @ApiProperty({ description: '文件数量' })
  count: number

  @ApiProperty({ description: '容量（字节）' })
  size: number
}

export class LargeFileWithOwnerDto {
  @ApiProperty({ description: '文件名' })
  filename: string

  @ApiProperty({ description: '文件大小' })
  fileSize: number

  @ApiProperty({ description: '文件路径' })
  filePath: string

  @ApiProperty({ description: '用户ID', required: false })
  uid?: number

  @ApiProperty({ description: '组ID', required: false })
  gid?: number
}

export class SpaceDimensionDto {
  @ApiProperty({ description: '文件大小范围数量分布', type: [SizeRangeDistributionDto] })
  sizeRangeCount: SizeRangeDistributionDto[]

  @ApiProperty({ description: '文件大小范围容量分布', type: [SizeRangeDistributionDto] })
  sizeRangeCapacity: SizeRangeDistributionDto[]

  @ApiProperty({ description: '文件类别容量分布', type: [FileTypeCapacityDto] })
  categoryCapacity: FileTypeCapacityDto[]

  @ApiProperty({ description: '文件扩展名容量分布', type: [FileTypeCapacityDto] })
  extensionCapacity: FileTypeCapacityDto[]

  @ApiProperty({ description: '大文件排行Top20', type: [LargeFileWithOwnerDto] })
  largeFilesTop20: LargeFileWithOwnerDto[]
}
