import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { BranchesService } from './branches.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('branches')
@UseGuards(JwtAuthGuard)
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Post()
  create(
    @Body()
    createBranchDto: {
      name: string;
      type: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    return this.branchesService.create(createBranchDto);
  }

  @Get()
  findAll() {
    return this.branchesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.branchesService.findOne(BigInt(id));
  }

  @Get('name/:name')
  findByName(@Param('name') name: string) {
    return this.branchesService.findByName(name);
  }

  @Get('type/:type')
  findByType(@Param('type') type: string) {
    return this.branchesService.findByType(type);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateBranchDto: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    return this.branchesService.update(BigInt(id), updateBranchDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.branchesService.remove(BigInt(id));
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.branchesService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/pm-owner')
  assignPMOwner(@Param('id') id: string, @Body() body: { pmOwnerId: string }) {
    return this.branchesService.assignPMOwner(BigInt(id), body.pmOwnerId);
  }

  @Delete(':id/pm-owner')
  removePMOwner(@Param('id') id: string) {
    return this.branchesService.removePMOwner(BigInt(id));
  }
}
