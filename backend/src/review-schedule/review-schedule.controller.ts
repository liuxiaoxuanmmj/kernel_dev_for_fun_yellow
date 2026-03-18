import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseInterceptors,
  UploadedFile,
  Res,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ReviewScheduleService } from './review-schedule.service.js';
import { CreateReviewScheduleDto } from './dto/create-review-schedule.dto.js';
import { UpdateReviewScheduleDto } from './dto/update-review-schedule.dto.js';
import { QueryReviewScheduleDto } from './dto/query-review-schedule.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('review-schedules')
@UseGuards(JwtAuthGuard)
export class ReviewScheduleController {
  constructor(private readonly reviewScheduleService: ReviewScheduleService) {}

  @Post()
  create(@Body() createDto: CreateReviewScheduleDto, @Req() req: any) {
    return this.reviewScheduleService.create(createDto, req.user);
  }

  @Get()
  findAll(@Query() query: QueryReviewScheduleDto) {
    return this.reviewScheduleService.findAll(query);
  }

  @Get('export')
  async exportExcel(@Query() query: QueryReviewScheduleDto, @Res() res: Response) {
    const buffer = await this.reviewScheduleService.exportExcel(query);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=review-schedule-${Date.now()}.xlsx`,
    );
    res.send(buffer);
  }

  @Get('template')
  async downloadTemplate(@Res() res: Response) {
    const buffer = await this.reviewScheduleService.downloadTemplate();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=review-schedule-template.xlsx',
    );
    res.send(buffer);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reviewScheduleService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateReviewScheduleDto,
    @Req() req: any,
  ) {
    return this.reviewScheduleService.update(id, updateDto, req.user);
  }

  @Delete('batch')
  batchDelete(@Body('ids') ids: string[], @Req() req: any) {
    return this.reviewScheduleService.batchRemove(ids, req.user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.reviewScheduleService.remove(id, req.user);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    return this.reviewScheduleService.importExcel(file, req.user);
  }
}
