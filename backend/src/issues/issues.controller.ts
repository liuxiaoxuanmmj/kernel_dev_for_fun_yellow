import { Controller, Get, Query, Param, UseGuards, Put, Body, Post, ParseIntPipe, Req, Delete } from '@nestjs/common';
import { IssuesService } from './issues.service.js';
import { QueryIssuesDto } from './dto/query-issues.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { CreateProgressDto } from './dto/create-progress.dto';
import { CreateIssueDto } from './dto/create-issue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { IssuePermissionGuard } from './guards/issue-permission.guard.js';
import { IssueDeleteGuard } from './guards/issue-delete.guard.js';
import type { Request } from 'express';

@Controller('issues')
@UseGuards(JwtAuthGuard)
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  /**
   * 查询问题单列表
   * @param query 查询参数
   * @returns 问题单列表和总数
   */
  @Get()
  async queryIssues(@Query() query: QueryIssuesDto) {
    return await this.issuesService.queryIssues(query);
  }

  /**
   * 获取所有版本列表
   * @returns 版本列表
   */
  @Get('versions')
  async getVersions() {
    return await this.issuesService.getVersions();
  }

  /**
   * 获取所有标签列表
   * @returns 标签列表
   */
  @Get('tags')
  async getTags() {
    return await this.issuesService.getTags();
  }

  /**
   * 获取所有领域列表
   * @returns 领域列表
   */
  @Get('domains')
  async getDomains() {
    return await this.issuesService.getDomains();
  }

  @Get('users')
  async getUsers(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getUsers(versionIdNum);
  }

  @Get('xm-users')
  async getXMUsers(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getXMUsers(versionIdNum);
  }

  @Get('pl-users')
  async getPLUsers(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getPLUsers(versionIdNum);
  }

  @Get('issue-numbers')
  async getIssueNumbers(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getIssueNumbers(versionIdNum);
  }

  @Get('statuses')
  async getStatuses(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getStatuses(versionIdNum);
  }

  @Get('b-versions')
  async getBVersions(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getBVersions(versionIdNum);
  }

  @Get('affected-versions')
  async getAffectedVersions(@Query('versionId') versionId?: string) {
    const versionIdNum = versionId ? parseInt(versionId, 10) : undefined;
    return await this.issuesService.getAffectedVersions(versionIdNum);
  }

  /**
   * 获取最新数据同步时间
   * @returns 同步时间信息
   */
  @Get('sync-time')
  async getLastSyncTime() {
    return await this.issuesService.getLastSyncTime();
  }

  /**
   * 新增问题单
   * @param createIssueDto 新增数据
   * @returns 创建的问题单
   */
  @Post()
  async createIssue(@Body() createIssueDto: CreateIssueDto) {
    return await this.issuesService.createIssue(createIssueDto);
  }

  /**
   * 创建问题进展记录
   * @param id 问题单ID
   * @param createProgressDto 进展内容
   * @param req 请求对象
   * @returns 创建的进展记录
   */
  @Post(':id/progress')
  async createProgress(
    @Param('id', ParseIntPipe) id: number,
    @Body() createProgressDto: CreateProgressDto,
    @Req() req: Request,
  ) {
    const userEmail = (req as any).user?.email; // 从JWT获取用户邮箱
    return await this.issuesService.createProgress(
      id,
      createProgressDto.content,
      userEmail,
    );
  }

  /**
   * 获取问题单的进展记录列表
   * @param id 问题单ID
   * @returns 进展记录列表
   */
  @Get(':id/progress')
  async getProgress(@Param('id', ParseIntPipe) id: number) {
    return await this.issuesService.getProgressByIssueId(id);
  }

  /**
   * 根据ID获取问题单详情
   * @param id 问题单ID
   * @returns 问题单详情
   */
  @Get(':id')
  async getIssueById(@Param('id') id: string) {
    return await this.issuesService.getIssueById(Number(id));
  }

  /**
   * 更新问题单
   * @param id 问题单ID
   * @param updateIssueDto 更新数据
   * @returns 更新后的问题单
   */
  @Put(':id')
  async updateIssue(@Param('id') id: string, @Body() updateIssueDto: UpdateIssueDto) {
    return await this.issuesService.updateIssue(Number(id), updateIssueDto);
  }

  /**
   * 删除问题单
   * @param id 问题单ID
   * @returns 删除结果
   */
  @Delete(':id')
  @UseGuards(IssueDeleteGuard)
  async deleteIssue(@Param('id') id: string) {
    return await this.issuesService.deleteIssue(Number(id));
  }

  /**
   * 从DTS刷新问题单数据
   * @param issueNumber 问题单号
   * @returns 更新后的问题单
   */
  @Post('refresh/:issueNumber')
  async refreshIssueFromDTS(@Param('issueNumber') issueNumber: string) {
    return await this.issuesService.refreshIssueFromDTS(issueNumber);
  }

  /**
   * 从DTS同步问题单数据（不存在则插入）
   * @param issueNumber 问题单号
   * @returns 同步结果
   */
  @Post('sync-from-dts/:issueNumber')
  async syncIssueFromDTS(@Param('issueNumber') issueNumber: string) {
    return await this.issuesService.syncIssueFromDTS(issueNumber);
  }
}
