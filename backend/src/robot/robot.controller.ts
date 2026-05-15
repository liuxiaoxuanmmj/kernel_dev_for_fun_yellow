import { Controller, Post, Body, Req, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import type { RobotTaskDto, RobotTaskResponse, FuncTestDto, FuncTaskResponse } from './robot.service.js';
import { RobotService } from './robot.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('robot')
@UseGuards(JwtAuthGuard)
export class RobotController {
  constructor(private readonly robotService: RobotService) {}

  @Post('task/submit')
  @HttpCode(HttpStatus.OK)
  async submitTask(@Body() dto: RobotTaskDto, @Req() req: Request): Promise<RobotTaskResponse> {
    return this.robotService.submitTask(dto, req.user);
  }

  @Post('task/submit-func')
  @HttpCode(HttpStatus.OK)
  async submitFuncTask(@Body() dto: FuncTestDto, @Req() req: Request): Promise<FuncTaskResponse> {
    return this.robotService.submitFuncTask(dto, req.user);
  }
}
