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
import { XmTeamService } from './xmteam.service.js';
import { CreateXmTeamDto } from './dto/create-xmteam.dto.js';
import { UpdateXmTeamDto } from './dto/update-xmteam.dto.js';
import { QueryXmTeamDto } from './dto/query-xmteam.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('xmteams')
@UseGuards(JwtAuthGuard)
export class XmTeamController {
  constructor(private readonly xmTeamService: XmTeamService) {}

  @Post()
  create(@Body() createXmTeamDto: CreateXmTeamDto, @Request() req) {
    return this.xmTeamService.create(createXmTeamDto, req.user);
  }

  @Get()
  findAll(@Query() query: QueryXmTeamDto) {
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
    };
    return this.xmTeamService.findAll(processedQuery);
  }

  @Get('export')
  async exportExcel(@Query() query: QueryXmTeamDto, @Res() res: Response) {
    const processedQuery = {
      ...query,
      active:
        query.active !== undefined
          ? typeof query.active === 'boolean'
            ? query.active
            : query.active === 'true'
          : undefined,
    };
    const buffer = await this.xmTeamService.exportExcel(processedQuery);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=xmteam-${Date.now()}.xlsx`,
    );
    res.send(buffer);
  }

  @Get('template')
  async downloadTemplate(@Res() res: Response) {
    const buffer = await this.xmTeamService.downloadTemplate();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=xmteam-import-template.xlsx',
    );
    res.send(buffer);
  }

  @Get('xm-users')
  getXmUsers() {
    return this.xmTeamService.getXmUsers();
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
  ) {
    return this.xmTeamService.importExcel(file, req.user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.xmTeamService.findOne(BigInt(id));
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateXmTeamDto: UpdateXmTeamDto,
    @Request() req,
  ) {
    return this.xmTeamService.update(BigInt(id), updateXmTeamDto, req.user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.xmTeamService.remove(BigInt(id), req.user);
  }
}
