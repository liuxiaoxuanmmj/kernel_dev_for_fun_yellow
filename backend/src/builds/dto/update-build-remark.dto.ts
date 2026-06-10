import { IsString, IsOptional, MaxLength } from 'class-validator';

/**
 * 更新构建备注专用 DTO
 *
 * 遵循单一职责原则（SRP）：该 DTO 仅负责备注字段的校验，
 * 与通用的 UpdateBuildDto 分离，防止越权修改 status、buildUrl 等敏感字段。
 */
export class UpdateBuildRemarkDto {
  /**
   * 构建备注信息
   * - 可选字段：允许清空备注
   * - 最大长度 500 字符：防止数据库溢出及前端显示异常
   */
  @IsString({ message: '备注必须是字符串' })
  @IsOptional()
  @MaxLength(500, { message: '备注长度不能超过 500 个字符' })
  remark?: string;
}
