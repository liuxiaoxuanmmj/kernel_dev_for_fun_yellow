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
import { ProblemTagsService } from './problem-tags.service.js';
import { CreateProblemTagDto } from './dto/create-problem-tag.dto.js';
import { UpdateProblemTagDto } from './dto/update-problem-tag.dto.js';
import { QueryProblemTagDto } from './dto/query-problem-tag.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('problem-tags')
@UseGuards(JwtAuthGuard)
export class ProblemTagsController {
  constructor(private readonly problemTagsService: ProblemTagsService) {}

  @Post()
  create(@Body() createDto: CreateProblemTagDto, @Req() req: any) {
    return this.problemTagsService.create(createDto, req.user);
  }

  @Get()
  findAll(@Query() query: QueryProblemTagDto) {
    return this.problemTagsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.problemTagsService.findOne(BigInt(id));
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateProblemTagDto,
    @Req() req: any,
  ) {
    return this.problemTagsService.update(BigInt(id), updateDto, req.user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.problemTagsService.remove(BigInt(id), req.user);
  }
}
