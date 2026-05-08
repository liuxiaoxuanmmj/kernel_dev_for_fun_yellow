import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { DTSService } from './dts.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

class QueryIssuesDto {
  productId: number;
  startTime: number;
  endTime: number;
}

@Controller('dts')
@UseGuards(JwtAuthGuard)
export class DTSController {
  constructor(private readonly dtsService: DTSService) {}

  /**
   * 获取所有项目列表
   */
  @Get('projects')
  async getAllProjects() {
    return await this.dtsService.getAllProjects();
  }

  /**
   * 获取列映射配置
   */
  @Get('column-map')
  getColumnMap() {
    return this.dtsService.getColumnMap();
  }

  /**
   * 查询问题单数据
   * @param body 请求体包含项目ID、开始时间、结束时间等参数
   */
  @Post('issues')
  async queryIssues(@Body() body: QueryIssuesDto) {
    const { productId, startTime, endTime } = body;

    return await this.dtsService.queryIssues(productId, startTime, endTime);
  }
}
