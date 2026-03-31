import { IsArray, IsString, ArrayNotEmpty, IsNotEmpty } from 'class-validator';

/**
 * 添加成员请求DTO
 * 用于向责任组添加成员的请求参数验证
 */
export class AddMembersDto {
  /**
   * 成员邮箱列表
   * 必须使用数组格式，且不能为空数组
   */
  @IsArray({ message: '成员ID列表必须是数组格式' })
  @ArrayNotEmpty({ message: '成员ID列表不能为空' })
  @IsString({ each: true, message: '每个成员ID必须是字符串' })
  @IsNotEmpty({ each: true, message: '成员ID不能为空字符串' })
  memberIds: string[];
}
