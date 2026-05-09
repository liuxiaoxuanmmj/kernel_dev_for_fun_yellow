import { Controller, Post, Body, Req, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import type { RobotTaskDto, RobotTaskResponse } from './robot.service.js';
import { RobotService } from './robot.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('robot')
@UseGuards(JwtAuthGuard)
export class RobotController {
  constructor(private readonly robotService: RobotService) {}

  /**
   * 提交 Robot 压测任务
   * 调试模式：只生成 YAML，不执行 Client send
   */
  @Post('task/submit')
  @HttpCode(HttpStatus.OK)
  async submitTask(@Body() dto: RobotTaskDto, @Req() req: Request): Promise<RobotTaskResponse> {
    return this.robotService.submitTask(dto, req.user);
  }
}
