import { Controller, Get, Post, Query, Body, Request } from '@nestjs/common';
import { InnerIssueService } from './inner-issue.service';

@Controller('base-test-results')
export class InnerIssueController {
  constructor(private readonly innerIssueService: InnerIssueService) {}

  @Get()
  async queryInnerIssues(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('task') task?: string,
    @Query('version') version?: string,
    @Query('deviceType') deviceType?: string,
    @Query('sn') sn?: string,
    @Query('result') result?: string,
    @Query('issueType') issueType?: string,
    @Query('testsuite') testsuite?: string,
    @Query('testcase') testcase?: string,
  ) {
    return await this.innerIssueService.queryInnerIssues({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      task,
      version,
      deviceType,
      sn,
      result,
      issueType,
      testsuite,
      testcase,
    });
  }

  @Get('versions')
  async getVersions() {
    return await this.innerIssueService.getVersions();
  }

  @Get('device-types')
  async getDeviceTypes() {
    return await this.innerIssueService.getDeviceTypes();
  }

  @Get('results')
  async getResults() {
    return await this.innerIssueService.getResults();
  }

  @Get('issue-types')
  async getIssueTypes() {
    return await this.innerIssueService.getIssueTypes();
  }

  @Get('testsuites')
  async getTestsuites() {
    return await this.innerIssueService.getTestsuites();
  }

  @Get('modules')
  async getModules() {
    return await this.innerIssueService.getModules();
  }

  @Post()
  async createInnerIssue(@Body() body: any) {
    return await this.innerIssueService.createInnerIssue(body, 'system');
  }
}
