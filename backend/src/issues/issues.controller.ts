import { Controller, Get, Query, Param, UseGuards, Put, Body } from '@nestjs/common';
import { IssuesService } from './issues.service.js';
import { QueryIssuesDto } from './dto/query-issues.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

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
   * 获取所有标签列表
   * @returns 标签列表
   */
  @Get('tags')
  async getTags() {
    return await this.issuesService.getTags();
  }

  /**
   * 获取所有用户列表
   * @returns 用户列表
   */
  @Get('users')
  async getUsers() {
    return await this.issuesService.getUsers();
  }

  /**
   * 获取XM用户列表
   * @returns XM用户列表
   */
  @Get('xm-users')
  async getXMUsers() {
    return await this.issuesService.getXMUsers();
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
}
