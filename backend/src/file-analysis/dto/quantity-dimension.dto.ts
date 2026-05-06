import { ApiProperty } from '@nestjs/swagger'

export class QuantityDimensionDto {
  @ApiProperty({ description: '文件类型数量分布', type: 'array' })
  fileTypeCount: { name: string; count: number }[]

  @ApiProperty({ description: '扩展名数量分布', type: 'array' })
  extensionCount: { name: string; count: number }[]

  @ApiProperty({ description: '文件分类数量分布', type: 'array' })
  categoryCount: { name: string; count: number }[]

  @ApiProperty({ description: '目录深度数量分布', type: 'array' })
  depthCount: { name: string; count: number }[]
}
