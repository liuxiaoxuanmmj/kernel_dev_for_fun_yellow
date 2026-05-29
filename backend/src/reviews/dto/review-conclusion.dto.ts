import { IsString, IsOptional, IsInt, IsIn } from 'class-validator';

/**
 * 评审结论提交 DTO
 *
 * 用于首次评审（review）和修改结论（modifyConclusion）两个接口，
 * 遵循单一职责原则（SRP）：将评审结论相关的数据结构与控制器解耦。
 *
 * 注意：项目全局启用了 ValidationPipe（whitelist: true），
 * DTO 中的所有字段必须添加 class-validator 装饰器，否则会被自动剔除。
 */
export class ReviewConclusionDto {
  /**
   * 评审结论状态
   * 例如：MOUSE_REVIEW_APPROVED、MOUSE_REVIEW_REJECTED、REVIEW_WITH_MOUSE_ONLY 等
   */
  @IsString()
  status: string;

  /**
   * 评审意见内容
   * 可选，最大长度由业务层控制
   */
  @IsString()
  @IsOptional()
  content?: string;

  /**
   * 仅带小白鼠时的带入天数
   * 仅当 status 为 REVIEW_WITH_MOUSE_ONLY 时有意义
   * 可选值：1、3、5、7
   */
  @IsInt()
  @IsOptional()
  @IsIn([1, 3, 5, 7])
  mouseDays?: number;
}
