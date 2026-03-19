import { Controller, Get, Post, Body, Query, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { CompatTestReportService } from '../services/compat-test-report.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('compat-test-reports')
export class CompatTestReportController {
  constructor(private readonly reportService: CompatTestReportService) {}

  @Post('import')
  async importReports(@Body() body: any, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    return this.reportService.importReports(body, userEmail);
  }

  @Get('statistics/syscall')
  async getSyscallStatistics() {
    const data = await this.reportService.getSyscallStatistics();
    return { success: true, data };
  }

  @Get('statistics/proc-sys')
  async getProcSysStatistics() {
    const data = await this.reportService.getProcSysStatistics();
    return { success: true, data };
  }

  @Get('statistics/ldk')
  async getLdkStatistics() {
    const data = await this.reportService.getLdkStatistics();
    return { success: true, data };
  }

  @Get('statistics/all')
  async getAllStatistics() {
    const data = await this.reportService.getAllStatistics();
    return { success: true, data };
  }

  @Get('statistics/all/:batchId')
  async getStatisticsByBatch(@Param('batchId') batchId: string) {
    const data = await this.reportService.getStatisticsByBatch(batchId);
    return { success: true, data };
  }

  @Get('batches')
  async getImportBatches() {
    const data = await this.reportService.getImportBatches();
    return { success: true, data };
  }

  @Get('batch/:batchId')
  async getReportsByBatchId(@Param('batchId') batchId: string) {
    const data = await this.reportService.getReportsByBatchId(batchId);
    return { success: true, data };
  }

  @Delete('batch/:batchId')
  async deleteBatch(@Param('batchId') batchId: string) {
    const data = await this.reportService.deleteBatch(batchId);
    return { success: true, data };
  }
}

@Controller('compat-test')
@UseGuards(JwtAuthGuard)
export class CompatTestController {
  constructor(private readonly reportService: CompatTestReportService) {}

  @Post('syscall-coverage/import')
  async importSyscallCoverage(@Body() body: any, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    return this.reportService.importSyscallCoverage(body, userEmail);
  }

  @Get('syscall-coverage/latest')
  async getLatestSyscallCoverage() {
    const data = await this.reportService.getLatestSyscallCoverage();
    return { success: true, data };
  }

  @Get('syscall-coverage/history')
  async getSyscallCoverageHistory(@Query('days') days?: number) {
    const data = await this.reportService.getSyscallCoverageHistory(days || 30);
    return { success: true, data };
  }

  @Post('proc-sys-coverage/import')
  async importProcSysCoverage(@Body() body: any, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    return this.reportService.importProcSysCoverage(body, userEmail);
  }

  @Get('proc-sys-coverage/latest')
  async getLatestProcSysCoverage() {
    const data = await this.reportService.getLatestProcSysCoverage();
    return { success: true, data };
  }

  @Get('proc-sys-coverage/history')
  async getProcSysCoverageHistory(@Query('days') days?: number) {
    const data = await this.reportService.getProcSysCoverageHistory(days || 30);
    return { success: true, data };
  }

  @Post('ldk-coverage/import')
  async importLdkCoverage(@Body() body: any, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    return this.reportService.importLdkCoverage(body, userEmail);
  }

  @Get('ldk-coverage/latest')
  async getLatestLdkCoverage() {
    const data = await this.reportService.getLatestLdkCoverage();
    return { success: true, data };
  }

  @Get('ldk-coverage/history')
  async getLdkCoverageHistory(@Query('days') days?: number) {
    const data = await this.reportService.getLdkCoverageHistory(days || 30);
    return { success: true, data };
  }
}
