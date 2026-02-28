import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { MRTypeService } from './mr-type.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('mr-types')
@UseGuards(JwtAuthGuard)
export class MRTypeController {
  constructor(private readonly mrTypeService: MRTypeService) {}

  @Get()
  findAll() {
    return this.mrTypeService.findAll();
  }

  @Post()
  create(@Body() createMRTypeDto: { name: string }) {
    return this.mrTypeService.create(createMRTypeDto.name);
  }
}
