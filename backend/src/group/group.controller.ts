import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { GroupService } from './group.service.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { QueryGroupDto } from './dto/query-group.dto.js';
import { AddMembersDto } from './dto/add-members.dto.js';
import { SearchUsersDto } from './dto/search-users.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('groups')
@UseGuards(JwtAuthGuard)
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  @Post()
  create(@Body() createGroupDto: CreateGroupDto, @Request() req) {
    return this.groupService.create(createGroupDto, req.user);
  }

  @Get()
  findAll(@Query() query: QueryGroupDto) {
    const processedQuery = {
      ...query,
      page: query.page ? Number(query.page) : 1,
      pageSize: query.pageSize ? Number(query.pageSize) : 10,
      active:
        query.active !== undefined
          ? typeof query.active === 'boolean'
            ? query.active
            : query.active === 'true'
          : undefined,
      xmteamId: query.xmteamId ? Number(query.xmteamId) : undefined,
    };
    return this.groupService.findAll(processedQuery);
  }

  @Get('pl-users')
  getPlUsers() {
    return this.groupService.getPlUsers();
  }

  @Get('se-users')
  getSeUsers() {
    return this.groupService.getSeUsers();
  }

  @Get('search-users')
  searchUsers(@Query() query: SearchUsersDto) {
    const processedQuery = {
      ...query,
      page: query.page ? Number(query.page) : 1,
      pageSize: query.pageSize ? Number(query.pageSize) : 10,
    };
    return this.groupService.searchAvailableUsers(processedQuery);
  }

  @Get('export')
  async exportExcel(@Query() query: QueryGroupDto, @Res() res: Response) {
    const processedQuery = {
      ...query,
      active:
        query.active !== undefined
          ? typeof query.active === 'boolean'
            ? query.active
            : query.active === 'true'
          : undefined,
    };
    const buffer = await this.groupService.exportExcel(processedQuery);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=groups-${Date.now()}.xlsx`,
    );
    res.send(buffer);
  }

  @Get('template')
  async downloadTemplate(@Res() res: Response) {
    const buffer = await this.groupService.downloadTemplate();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=group-import-template.xlsx',
    );
    res.send(buffer);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.groupService.findOne(BigInt(id));
  }

  @Get(':id/members')
  getMembers(@Param('id') id: string) {
    return this.groupService.getMembers(BigInt(id));
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateGroupDto: UpdateGroupDto,
    @Request() req,
  ) {
    return this.groupService.update(BigInt(id), updateGroupDto, req.user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.groupService.remove(BigInt(id), req.user);
  }

  @Post(':id/members')
  addMembers(
    @Param('id') id: string,
    @Body() addMembersDto: AddMembersDto,
    @Request() req,
  ) {
    return this.groupService.addMembers(BigInt(id), addMembersDto, req.user);
  }

  @Delete(':id/members/:userId')
  removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Request() req,
  ) {
    return this.groupService.removeMember(BigInt(id), userId, req.user);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
  ) {
    return this.groupService.importExcel(file, req.user);
  }
}
