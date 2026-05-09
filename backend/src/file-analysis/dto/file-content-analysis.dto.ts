import { ApiProperty } from '@nestjs/swagger'

export class DuplicateFileItemDto {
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

  @ApiProperty({ description: 'Owner', required: false })
  owner?: string

  @ApiProperty({ description: 'Vendor', required: false })
  vendor?: string
}

export class FileHashGroupDto {
  @ApiProperty({ description: '文件哈希值' })
  fileHash: string

  @ApiProperty({ description: '重复次数' })
  count: number

  @ApiProperty({ description: '文件大小（字节）' })
  fileSize: number

  @ApiProperty({ description: '磁盘占用（字节）' })
  diskUsage: number

  @ApiProperty({ description: '是否满足条件1（频次超过10）' })
  meetsCondition1: boolean

  @ApiProperty({ description: '是否满足条件2（频次超过2且文件大小超过2M）' })
  meetsCondition2: boolean

  @ApiProperty({ description: '代表文件信息' })
  representativeFile: DuplicateFileItemDto

  @ApiProperty({ description: '所有相同hash的文件列表', type: [DuplicateFileItemDto] })
  files: DuplicateFileItemDto[]
}

export class FileContentAnalysisResultDto {
  @ApiProperty({ description: '满足条件的hash组总数' })
  totalGroups: number

  @ApiProperty({ description: '重复文件总数' })
  totalDuplicateFiles: number

  @ApiProperty({ description: '浪费的磁盘空间（字节）' })
  wastedSpace: number

  @ApiProperty({ description: 'hash分组列表', type: [FileHashGroupDto] })
  hashGroups: FileHashGroupDto[]
}
