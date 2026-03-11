/**
 * 搜索用户DTO
 * 用于成员管理-添加成员功能的用户搜索
 */
export class SearchUsersDto {
  /**
   * 搜索关键词
   * 支持按工号(id)、用户名(username)、邮箱(email)搜索
   */
  keyword?: string;

  /**
   * 页码,默认为1
   */
  page?: number;

  /**
   * 每页数量,默认为10
   */
  pageSize?: number;

  /**
   * 排除已在某责任组的成员
   * 传入责任组ID,将排除该责任组的现有成员
   */
  excludeGroupId?: string;
}
