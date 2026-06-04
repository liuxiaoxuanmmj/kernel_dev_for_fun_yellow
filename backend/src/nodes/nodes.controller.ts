import { Controller, Get, Post, Put, Delete, Body, Param, Logger, Request, Query } from '@nestjs/common';
import { NodesService } from './nodes.service.js';
import type { CreateNodeDto, UpdateNodeDto, LoadReportDto } from './nodes.service.js';

@Controller('nodes')
export class NodesController {
  private readonly logger = new Logger(NodesController.name);

  constructor(private readonly nodesService: NodesService) {}

  @Post()
  async create(@Body() createNodeDto: CreateNodeDto, @Request() req: any) {
    const userEmail = req.user?.email || null;
    this.logger.log(`[POST /nodes] 创建节点: ${createNodeDto.hostname} by ${userEmail || 'anonymous'}`);
    return this.nodesService.create({ ...createNodeDto, createdBy: userEmail });
  }

  @Get()
  async findAll() {
    this.logger.log('[GET /nodes] 查询所有节点');
    return this.nodesService.findAll();
  }

  /**
   * Master选择最佳worker节点
   * GET /nodes/select-worker
   */
  @Get('select-worker')
  async selectBestWorker() {
    this.logger.log('[GET /nodes/select-worker] Master选择最佳worker节点');
    return this.nodesService.selectBestWorker();
  }

  /**
   * 获取所有节点的负载统计
   * GET /nodes/load-stats
   */
  @Get('load-stats')
  async getNodesLoadStats() {
    this.logger.log('[GET /nodes/load-stats] 获取所有节点的负载统计');
    return this.nodesService.getNodesLoadStats();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    this.logger.log(`[GET /nodes/${id}] 查询节点详情`);
    return this.nodesService.findOne(parseInt(id, 10));
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() updateNodeDto: UpdateNodeDto) {
    this.logger.log(`[PUT /nodes/${id}] 更新节点信息`);
    return this.nodesService.update(parseInt(id, 10), updateNodeDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    this.logger.log(`[DELETE /nodes/${id}] 删除节点`);
    return this.nodesService.remove(parseInt(id, 10));
  }

  @Post(':id/heartbeat')
  async heartbeat(@Param('id') id: string) {
    this.logger.log(`[POST /nodes/${id}/heartbeat] 节点心跳`);
    return this.nodesService.heartbeat(parseInt(id, 10));
  }

  @Get('status/online')
  async getOnlineNodes() {
    this.logger.log('[GET /nodes/status/online] 查询在线节点');
    return this.nodesService.getOnlineNodes();
  }

  @Get('status/idle')
  async getIdleNodes() {
    this.logger.log('[GET /nodes/status/idle] 查询空闲节点');
    return this.nodesService.getIdleNodes();
  }

  /**
   * Worker节点上报负载信息
   * POST /nodes/:id/load-report
   */
  @Post(':id/load-report')
  async reportLoad(@Param('id') id: string, @Body() loadData: LoadReportDto) {
    this.logger.log(`[POST /nodes/${id}/load-report] 节点上报负载信息`);
    return this.nodesService.reportLoad(parseInt(id, 10), loadData);
  }

  /**
   * 获取节点负载历史
   * GET /nodes/:id/load-history?minutes=30
   */
  @Get(':id/load-history')
  async getLoadHistory(
    @Param('id') id: string,
    @Query('minutes') minutes: string = '30'
  ) {
    this.logger.log(`[GET /nodes/${id}/load-history] 查询节点负载历史，时间范围: ${minutes}分钟`);
    return this.nodesService.getLoadHistory(parseInt(id, 10), parseInt(minutes, 10));
  }

  /**
   * 手动触发计算节点负载评分
   * PUT /nodes/:id/calculate-load-score?minutes=5
   */
  @Put(':id/calculate-load-score')
  async calculateLoadScore(
    @Param('id') id: string,
    @Query('minutes') minutes: string = '5'
  ) {
    this.logger.log(`[PUT /nodes/${id}/calculate-load-score] 手动计算节点负载评分`);
    await this.nodesService.calculateLoadScore(parseInt(id, 10), parseInt(minutes, 10));
    return { success: true, message: '负载评分计算完成' };
  }

  /**
   * 通过SSH主动获取单个节点的状态信息
   * POST /nodes/:id/ssh-status
   */
  @Post(':id/ssh-status')
  async getNodeStatusViaSsh(@Param('id') id: string) {
    this.logger.log(`[POST /nodes/${id}/ssh-status] 通过SSH获取节点状态`);
    const result = await this.nodesService.getNodeStatusViaSsh(parseInt(id, 10));
    if (result) {
      return { success: true, data: result };
    }
    return { success: false, message: '获取节点状态失败' };
  }

  /**
   * 通过SSH主动获取所有节点的状态信息
   * POST /nodes/ssh-status
   */
  @Post('ssh-status')
  async getAllNodesStatusViaSsh() {
    this.logger.log('[POST /nodes/ssh-status] 通过SSH获取所有节点状态');
    const results = await this.nodesService.getAllNodesStatusViaSsh();
    return { success: true, data: results };
  }

  /**
   * 通过SSH执行命令
   * POST /nodes/:id/ssh-exec
   */
  @Post(':id/ssh-exec')
  async executeSshCommand(
    @Param('id') id: string,
    @Body() body: { command: string }
  ) {
    this.logger.log(`[POST /nodes/${id}/ssh-exec] 通过SSH执行命令: ${body.command}`);
    const result = await this.nodesService.executeSshCommand(parseInt(id, 10), body.command);
    if (result.success) {
      return { success: true, output: result.output };
    }
    return { success: false, error: result.error };
  }

  /**
   * 创建SSH会话
   * POST /nodes/:id/ssh-connect
   */
  @Post(':id/ssh-connect')
  async createSshSession(@Param('id') id: string) {
    this.logger.log(`[POST /nodes/${id}/ssh-connect] 创建SSH会话`);
    const result = await this.nodesService.createSshSession(parseInt(id, 10));
    return { success: true, output: result };
  }

  /**
   * 在SSH会话中执行命令
   * POST /nodes/:id/ssh-session-exec
   */
  @Post(':id/ssh-session-exec')
  async executeInSshSession(
    @Param('id') id: string,
    @Body() body: { command: string }
  ) {
    this.logger.log(`[POST /nodes/${id}/ssh-session-exec] 在会话中执行命令: ${body.command}`);
    await this.nodesService.executeInSshSession(parseInt(id, 10), body.command);
    return { success: true };
  }

  /**
   * 获取SSH会话输出
   * GET /nodes/:id/ssh-session-output
   */
  @Get(':id/ssh-session-output')
  async getSshSessionOutput(@Param('id') id: string) {
    this.logger.log(`[GET /nodes/${id}/ssh-session-output] 获取SSH会话输出`);
    const result = await this.nodesService.getSshSessionOutput(parseInt(id, 10));
    return { success: true, output: result };
  }

  /**
   * 关闭SSH会话
   * DELETE /nodes/:id/ssh-session
   */
  @Delete(':id/ssh-session')
  async closeSshSession(@Param('id') id: string) {
    this.logger.log(`[DELETE /nodes/${id}/ssh-session] 关闭SSH会话`);
    await this.nodesService.closeSshSession(parseInt(id, 10));
    return { success: true };
  }
}
