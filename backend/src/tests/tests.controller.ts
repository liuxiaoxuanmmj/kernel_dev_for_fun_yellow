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
} from '@nestjs/common';
import { TestsService } from './tests.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('tests')
@UseGuards(JwtAuthGuard)
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @Post()
  create(
    @Body()
    createTestDto: {
      mrRecordId: string;
      versionType: string;
      testType: string;
      deviceType?: string;
      createdBy: string;
    },
  ) {
    return this.testsService.create({
      ...createTestDto,
      mrRecordId: BigInt(createTestDto.mrRecordId),
    });
  }

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('versionType') versionType?: string,
    @Query('testType') testType?: string,
    @Query('status') status?: string,
    @Query('createdBy') createdBy?: string,
  ) {
    return this.testsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      versionType,
      testType,
      status,
      createdBy,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.testsService.findOne(BigInt(id));
  }

  @Get('mr/:mrRecordId')
  getTestsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.testsService.getTestsByMR(BigInt(mrRecordId));
  }

  @Get('user/:createdBy')
  getTestsByUser(@Param('createdBy') createdBy: string) {
    return this.testsService.getTestsByUser(createdBy);
  }

  @Get('status/:status')
  getTestsByStatus(@Param('status') status: string) {
    return this.testsService.getTestsByStatus(status);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateTestDto: {
      versionType?: string;
      testType?: string;
      deviceType?: string;
      status?: string;
      testUrl?: string;
      summary?: string;
    },
  ) {
    return this.testsService.update(BigInt(id), updateTestDto);
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.testsService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/start')
  startTest(@Param('id') id: string) {
    return this.testsService.startTest(BigInt(id));
  }

  @Put(':id/complete')
  completeTest(
    @Param('id') id: string,
    @Body() body: { testUrl: string; summary: string },
  ) {
    return this.testsService.completeTest(BigInt(id), body);
  }

  @Put(':id/fail')
  failTest(
    @Param('id') id: string,
    @Body() body: { testUrl?: string; summary: string },
  ) {
    return this.testsService.failTest(BigInt(id), body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.testsService.remove(BigInt(id));
  }
}
