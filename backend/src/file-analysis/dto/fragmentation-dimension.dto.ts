import { ApiProperty } from '@nestjs/swagger'

export class FragmentationDimensionDto {
  @ApiProperty({ description: 'extents数量分布', type: 'array' })
  extentsCountDistribution: { name: string; count: number }[]
}
