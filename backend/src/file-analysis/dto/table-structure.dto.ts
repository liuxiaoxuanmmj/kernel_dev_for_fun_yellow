import { ApiProperty } from '@nestjs/swagger'

export class ColumnInfoDto {
  @ApiProperty({ description: '列序号' })
  cid: number

  @ApiProperty({ description: '列名' })
  name: string

  @ApiProperty({ description: '列类型' })
  type: string

  @ApiProperty({ description: '是否非空' })
  notnull: number

  @ApiProperty({ description: '默认值' })
  dflt_value: string | null

  @ApiProperty({ description: '是否主键' })
  pk: number
}

export class TableStructureDto {
  @ApiProperty({ description: '表名' })
  name: string

  @ApiProperty({ description: '表类型' })
  type: string

  @ApiProperty({ description: '列信息', type: [ColumnInfoDto] })
  columns: ColumnInfoDto[]

  @ApiProperty({ description: '记录数' })
  rowCount: number

  @ApiProperty({ description: '建表SQL', required: false })
  sql?: string
}

export class TableDataDto {
  @ApiProperty({ description: '表名' })
  tableName: string

  @ApiProperty({ description: '列名', type: [String] })
  columns: string[]

  @ApiProperty({ description: '数据行' })
  rows: Record<string, unknown>[]

  @ApiProperty({ description: '总记录数' })
  total: number

  @ApiProperty({ description: '当前页' })
  page: number

  @ApiProperty({ description: '每页数量' })
  pageSize: number
}
