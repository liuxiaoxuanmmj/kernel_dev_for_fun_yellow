import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FeedbackModuleConfigService } from './feedback-module-config.service';
import { CreateModuleConfigDto } from './dto/create-module-config.dto';
import { UpdateModuleConfigDto } from './dto/update-module-config.dto';
import { AddOwnerDto } from './dto/add-owner.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { Request } from 'express';

@ApiTags('意见模块配置')
@ApiBearerAuth()
@Controller('feedback-module/config')
@UseGuards(JwtAuthGuard)
export class FeedbackModuleConfigController {
  constructor(
    private readonly moduleConfigService: FeedbackModuleConfigService,
  ) {}

  // ==================== 模块配置管理 ====================

  @Post()
  @ApiOperation({ summary: '创建意见模块配置' })
  async createModule(@Body() dto: CreateModuleConfigDto, @Req() req: Request) {
    // TODO: 验证用户是否为系统管理员
    const data = await this.moduleConfigService.createModule(dto);
    return { success: true, data };
  }

  @Get()
  @ApiOperation({ summary: '获取模块配置列表' })
  async getModuleList() {
    const data = await this.moduleConfigService.getModuleList();
    return { success: true, data };
  }

  @Get('statistics')
  @ApiOperation({ summary: '获取模块统计报表' })
  async getModuleStatistics(@Query('timeRange') timeRange?: string) {
    const data = await this.moduleConfigService.getModuleStatistics(timeRange);
    return { success: true, data };
  }

  @Get(':id')
  @ApiOperation({ summary: '根据ID获取模块配置' })
  async getModuleById(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.moduleConfigService.getModuleById(id);
    return { success: true, data };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新模块配置' })
  async updateModule(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: UpdateModuleConfigDto,
    @Req() req: Request,
  ) {
    // TODO: 验证用户是否为系统管理员
    const data = await this.moduleConfigService.updateModule(id, dto);
    return { success: true, data };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除模块配置' })
  async deleteModule(@Param('id', ParseIntPipe) id: bigint, @Req() req: Request) {
    // TODO: 验证用户是否为系统管理员
    await this.moduleConfigService.deleteModule(id);
    return { success: true };
  }

  // ==================== 责任人管理 ====================

  @Post(':id/owners')
  @ApiOperation({ summary: '添加模块责任人' })
  async addOwner(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: AddOwnerDto,
    @Req() req: Request,
  ) {
    // TODO: 验证用户是否为系统管理员
    const data = await this.moduleConfigService.addOwner(id, dto);
    return { success: true, data };
  }

  @Delete(':id/owners/:userEmail')
  @ApiOperation({ summary: '移除模块责任人' })
  async removeOwner(
    @Param('id', ParseIntPipe) id: bigint,
    @Param('userEmail') userEmail: string,
    @Req() req: Request,
  ) {
    // TODO: 验证用户是否为系统管理员
    await this.moduleConfigService.removeOwner(id, userEmail);
    return { success: true };
  }

  @Put(':id/owners/:userEmail/primary')
  @ApiOperation({ summary: '设置主责任人' })
  async setPrimaryOwner(
    @Param('id', ParseIntPipe) id: bigint,
    @Param('userEmail') userEmail: string,
    @Req() req: Request,
  ) {
    // TODO: 验证用户是否为系统管理员
    const data = await this.moduleConfigService.setPrimaryOwner(id, userEmail);
    return { success: true, data };
  }

  @Get(':id/owners')
  @ApiOperation({ summary: '获取模块责任人列表' })
  async getModuleOwners(@Param('id', ParseIntPipe) id: bigint) {
    return this.moduleConfigService.getModuleOwners(id);
  }
}
