import { Controller, Get, Post, Put, Delete, Query, Body, Param, UseGuards, ParseIntPipe } from '@nestjs/common';
import { IssueTrackingService } from './issue-tracking.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('test-issue-tracking')
@UseGuards(JwtAuthGuard)
export class IssueTrackingController {
  constructor(private readonly issueTrackingService: IssueTrackingService) {}

  @Get()
  async queryIssueTracking(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('baseTestResultId') baseTestResultId?: string,
    @Query('status') status?: string,
    @Query('handlerName') handlerName?: string,
  ) {
    return await this.issueTrackingService.queryIssueTracking({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      baseTestResultId,
      status,
      handlerName,
    });
  }

  @Get('base-test-results')
  async getAllBaseTestResults() {
    return await this.issueTrackingService.getAllBaseTestResults();
  }

  @Post()
  async createIssueTracking(
    @Body()
    body: {
      baseTestResultId: string;
      handlerName?: string;
      expectedTime?: string;
      relatedUrl?: string;
      issueAbstract?: string;
      status?: string;
      remark?: string;
    },
  ) {
    return await this.issueTrackingService.createIssueTracking({
      ...body,
      expectedTime: body.expectedTime ? new Date(body.expectedTime) : undefined,
    });
  }

  @Put(':id')
  async updateIssueTracking(
    @Param('id') id: string,
    @Body()
    body: {
      handlerName?: string;
      expectedTime?: string;
      relatedUrl?: string;
      issueAbstract?: string;
      status?: string;
      remark?: string;
    },
  ) {
    return await this.issueTrackingService.updateIssueTracking(id, {
      ...body,
      expectedTime: body.expectedTime ? new Date(body.expectedTime) : undefined,
    });
  }

  @Delete(':id')
  async deleteIssueTracking(@Param('id') id: string) {
    return await this.issueTrackingService.deleteIssueTracking(id);
  }
}