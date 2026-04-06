import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DTSService } from './dts.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('dts')
@UseGuards(JwtAuthGuard)
export class DTSController {
  constructor(private readonly dtsService: DTSService) {}

  /**
   * 获取所有项目列表
   */
  @Get('projects')
  getAllProjects() {
    return this.dtsService.getAllProjects();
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
   * @param projectName 项目名称
   * @param startTime 开始时间(13位时间戳)
   * @param endTime 结束时间(13位时间戳)
   */
  @Get('issues')
  async queryIssues(
    @Query('projectName') projectName: string,
    @Query('startTime') startTime: string,
    @Query('endTime') endTime: string,
  ) {
    const start = parseInt(startTime, 10);
    const end = parseInt(endTime, 10);

    return await this.dtsService.queryIssues(projectName, start, end);
  }
}
