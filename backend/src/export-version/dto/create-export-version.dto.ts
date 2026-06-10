/**
 * 创建准出版本请求DTO
 * 
 * 用于接收前端创建的准出版本请求参数
 * 支持主干准出和商分准出两种类型（通过branchType自动判断）
 */
import {
  IsEnum,
  IsString,
  IsArray,
  IsOptional,
  IsUrl,
  ValidateIf,
  ArrayNotEmpty,
  IsDateString,
} from 'class-validator';
import { BranchType, ExportStatus } from '../../../generated/prisma/index.js';

export class CreateExportVersionDto {
  /**
   * 分支类型
   * - HIONE_DEV / HIONE_MAIN / INTERNAL: 主干准出
   * - COMMERCIAL: 商分准出
   */
  @IsEnum(BranchType, { message: '分支类型无效' })
  branchType: BranchType;

  /**
   * 准出结果
   * - ALL_ALLOWED: 全部准出
   * - PARTIAL_ALLOWED: 部分准出
   * - ALL_REJECTED: 全部拒绝
   */
  @IsEnum(ExportStatus, { message: '准出结果无效' })
  exportStatus: ExportStatus;

  /**
   * 版本日期
   * 必填，真正的版本日期（仅日期，不带时分秒）
   */
  @IsDateString({}, { message: '版本日期格式无效' })
  versionTime: string;

  /**
   * 版本链接
   * 必填，必须是有效的URL格式
   */
  @IsString()
  @IsUrl({}, { message: '版本链接格式无效' })
  versionLink: string;

  /**
   * 备注
   * 选填
   */
  @IsString()
  @IsOptional()
  remark?: string;

  /**
   * 评审意见
   * 非全部允许时必填
   */
  @IsString()
  @IsOptional()
  @ValidateIf((o: CreateExportVersionDto) => o.exportStatus !== ExportStatus.ALL_ALLOWED)
  reviewComments?: string;

  /**
   * 准出的MR链接列表
   * 全部准出或部分准出时必填
   */
  @IsArray()
  @IsString({ each: true, message: 'MR链接必须为字符串数组' })
  @IsOptional()
  @ValidateIf(
    (o: CreateExportVersionDto) =>
      o.exportStatus === ExportStatus.ALL_ALLOWED ||
      o.exportStatus === ExportStatus.PARTIAL_ALLOWED,
  )
  allowedMrUrls?: string[];

  /**
   * 拒绝的MR链接列表
   * 部分准出或全部拒绝时必填
   */
  @IsArray()
  @IsString({ each: true, message: 'MR链接必须为字符串数组' })
  @IsOptional()
  @ValidateIf(
    (o: CreateExportVersionDto) =>
      o.exportStatus === ExportStatus.PARTIAL_ALLOWED ||
      o.exportStatus === ExportStatus.ALL_REJECTED,
  )
  rejectedMrUrls?: string[];

  /**
   * 关联的构建任务ID
   * 从构建任务页面准出时传入，用于建立准出版本与构建任务的关联
   */
  @IsString()
  @IsOptional()
  buildTaskId?: string;
}
