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
    @Query('handlerName') handlerName?: string,
    @Query('status') status?: string,
    @Query('relatedUrl') relatedUrl?: string,
    @Query('issueAbstract') issueAbstract?: string,
    @Query('remark') remark?: string,
    @Query('expectedTimeStart') expectedTimeStart?: string,
    @Query('expectedTimeEnd') expectedTimeEnd?: string,
    // BaseTestResult 扩展字段搜索
    @Query('btr_startTime') btr_startTime?: string,
    @Query('btr_testTime') btr_testTime?: string,
    @Query('btr_poweroffTimes') btr_poweroffTimes?: string,
    @Query('btr_result') btr_result?: string,
    @Query('btr_conclusion') btr_conclusion?: string,
    @Query('btr_issueType') btr_issueType?: string,
    @Query('btr_dts') btr_dts?: string,
    @Query('btr_module') btr_module?: string,
    // TestCase 关联字段搜索
    @Query('tc_name') tc_name?: string,
    @Query('tc_suiteName') tc_suiteName?: string,
    @Query('tc_prefix') tc_prefix?: string,
    @Query('tc_description') tc_description?: string,
    @Query('tc_cidaId') tc_cidaId?: string,
    @Query('tc_level') tc_level?: string,
    @Query('tc_location') tc_location?: string,
    @Query('tc_timeout') tc_timeout?: string,
    @Query('tc_owner') tc_owner?: string,
    @Query('tc_auto') tc_auto?: string,
    @Query('tc_syncAt') tc_syncAt?: string,
    @Query('tc_testType') tc_testType?: string,
    @Query('tc_command') tc_command?: string,
    @Query('tc_commandArgs') tc_commandArgs?: string,
    // Device 关联字段搜索
    @Query('dv_executor') dv_executor?: string,
    @Query('dv_status') dv_status?: string,
    @Query('dv_assetCode') dv_assetCode?: string,
    @Query('dv_deviceName') dv_deviceName?: string,
    @Query('dv_deviceModel') dv_deviceModel?: string,
    @Query('dv_cpu') dv_cpu?: string,
    @Query('dv_ram') dv_ram?: string,
    @Query('dv_rom') dv_rom?: string,
    @Query('dv_storageDevice') dv_storageDevice?: string,
    @Query('dv_ohosVersion') dv_ohosVersion?: string,
    @Query('dv_internalVersion') dv_internalVersion?: string,
    @Query('dv_batteryLevel') dv_batteryLevel?: string,
    @Query('dv_remark') dv_remark?: string,
    // TaskStatus 关联字段搜索
    @Query('ts_taskId') ts_taskId?: string,
    @Query('ts_taskName') ts_taskName?: string,
    @Query('ts_versionAlias') ts_versionAlias?: string,
    @Query('ts_versionType') ts_versionType?: string,
    @Query('ts_creatorId') ts_creatorId?: string,
    @Query('ts_creatorName') ts_creatorName?: string,
    @Query('ts_createdBy') ts_createdBy?: string,
    @Query('ts_taskSource') ts_taskSource?: string,
    @Query('ts_scheduleDate') ts_scheduleDate?: string,
    @Query('ts_status') ts_status?: string,
    @Query('ts_message') ts_message?: string,
    @Query('ts_isLocal') ts_isLocal?: string,
    @Query('ts_testType') ts_testType?: string,
    @Query('ts_startedAt') ts_startedAt?: string,
    @Query('ts_constructionId') ts_constructionId?: string,
    @Query('ts_flashVersion') ts_flashVersion?: string,
    @Query('ts_logLink') ts_logLink?: string,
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
      handlerName,
      status,
      relatedUrl,
      issueAbstract,
      remark,
      expectedTimeStart,
      expectedTimeEnd,
      // BaseTestResult 扩展字段搜索
      btr_startTime,
      btr_testTime,
      btr_poweroffTimes,
      btr_result,
      btr_conclusion,
      btr_issueType,
      btr_dts,
      btr_module,
      // TestCase 关联字段搜索
      tc_name,
      tc_suiteName,
      tc_prefix,
      tc_description,
      tc_cidaId,
      tc_level,
      tc_location,
      tc_timeout,
      tc_owner,
      tc_auto,
      tc_syncAt,
      tc_testType,
      tc_command,
      tc_commandArgs,
      // Device 关联字段搜索
      dv_executor,
      dv_status,
      dv_assetCode,
      dv_deviceName,
      dv_deviceModel,
      dv_cpu,
      dv_ram,
      dv_rom,
      dv_storageDevice,
      dv_ohosVersion,
      dv_internalVersion,
      dv_batteryLevel,
      dv_remark,
      // TaskStatus 关联字段搜索
      ts_taskId,
      ts_taskName,
      ts_versionAlias,
      ts_versionType,
      ts_creatorId,
      ts_creatorName,
      ts_createdBy,
      ts_taskSource,
      ts_scheduleDate,
      ts_status,
      ts_message,
      ts_isLocal,
      ts_testType,
      ts_startedAt,
      ts_constructionId,
      ts_flashVersion,
      ts_logLink,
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

  @Post('batch-update')
  async batchUpdate(@Body() body: any) {
    return await this.innerIssueService.batchUpdate(body);
  }
}
