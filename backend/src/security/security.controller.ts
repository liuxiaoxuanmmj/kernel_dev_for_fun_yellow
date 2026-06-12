import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Req,
  Logger,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { SecurityService } from './security.service.js';
import { SubmitSecurityTestDto } from './dto/submit-security-test.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('security-test')
@UseGuards(JwtAuthGuard)
export class SecurityController {
  private readonly logger = new Logger(SecurityController.name);

  constructor(private readonly securityService: SecurityService) {}

  /**
   * 提交安全测试任务
   */
  @Post('submit')
  async submitTask(
    @Body() dto: SubmitSecurityTestDto,
    @Req() req: Request,
  ) {
    const currentUser = req.user as any;
    this.logger.log(`提交安全测试任务: nodeId=${dto.nodeId}, scanModulePath=${dto.scanModulePath}`);
    return this.securityService.submitTask(dto, currentUser);
  }

  /**
   * 查询任务状态
   */
  @Get('tasks/:taskId')
  async getTaskStatus(@Param('taskId') taskId: string) {
    const id = parseInt(taskId, 10);
    if (!id || isNaN(id)) {
      return { success: false, message: '无效的 taskId' };
    }
    return this.securityService.getTaskStatus(id);
  }

  /**
   * 取消任务
   */
  @Post('tasks/:taskId/cancel')
  async cancelTask(@Param('taskId') taskId: string) {
    const id = parseInt(taskId, 10);
    if (!id || isNaN(id)) {
      return { success: false, message: '无效的 taskId' };
    }
    return this.securityService.cancelTask(id);
  }
}