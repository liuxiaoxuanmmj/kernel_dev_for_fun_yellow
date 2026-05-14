import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { IssueGroupService } from './issue-group.service.js';
import { CreateIssueGroupDto } from './dto/create-issue-group.dto';
import { UpdateIssueGroupDto } from './dto/update-issue-group.dto';
import { QueryIssueGroupDto } from './dto/query-issue-group.dto';
import { GenerateMockDto } from './dto/generate-mock.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { Request } from 'express';

@Controller('issue-group')
@UseGuards(JwtAuthGuard)
export class IssueGroupController {
  constructor(private readonly issueGroupService: IssueGroupService) {}

  @Post()
  async create(@Body() dto: CreateIssueGroupDto, @Req() req: Request) {
    const user = req.user as any;
    return await this.issueGroupService.create(dto, user);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateIssueGroupDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return await this.issueGroupService.updateField(BigInt(id), dto, user);
  }

  @Get()
  async query(@Query() dto: QueryIssueGroupDto) {
    return await this.issueGroupService.findByFamily(Number(dto.family));
  }

  @Post('mock')
  async generateMock(@Body() dto: GenerateMockDto) {
    return await this.issueGroupService.generateMock(dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return await this.issueGroupService.delete(BigInt(id));
  }
}
