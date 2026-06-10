import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { CompatTestResultService } from '../services/compat-test-result.service';

@Controller('compat-test-result')
export class CompatTestResultController {
  constructor(private readonly compatTestResultService: CompatTestResultService) {}

  @Get()
  async queryCompatTestResults(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('syscallName') syscallName?: string,
    @Query('parameter') parameter?: string,
    @Query('parameterOption') parameterOption?: string,
    @Query('version') version?: string,
    @Query('architecture') architecture?: string,
    @Query('testCaseName') testCaseName?: string,
    @Query('deviceSn') deviceSn?: string,
    @Query('actualResult') actualResult?: string,
    @Query('expectResult') expectResult?: string,
    @Query('assigneeId') assigneeId?: string,
    @Query('conclusion') conclusion?: string,
  ) {
    return this.compatTestResultService.queryCompatTestResults({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      syscallName,
      parameter,
      parameterOption,
      version,
      architecture,
      testCaseName,
      deviceSn,
      actualResult,
      expectResult,
      assigneeId,
      conclusion,
    });
  }

  @Get('statistics')
  async getStatistics(
    @Query('version') version?: string,
    @Query('architecture') architecture?: string,
  ) {
    return this.compatTestResultService.getStatistics({ version, architecture });
  }

  @Get('versions')
  async getVersions() {
    return this.compatTestResultService.getVersions();
  }

  @Get('architectures')
  async getArchitectures() {
    return this.compatTestResultService.getArchitectures();
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.compatTestResultService.getById(id);
  }

  @Post()
  async create(@Body() body: any) {
    return this.compatTestResultService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.compatTestResultService.update(id, body);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.compatTestResultService.delete(id);
  }
}