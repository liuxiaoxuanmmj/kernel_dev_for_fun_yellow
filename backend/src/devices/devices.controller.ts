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
  BadRequestException,
  Headers,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DevicesService } from './devices.service';
import { DeviceStatus, Prisma } from '../../generated/prisma';
import type { Response } from 'express';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  // 获取设备列表（支持多维度筛选）
  @Get()
  async findAll(
    @Query('sn') sn?: string,
    @Query('executor') executor?: string,
    @Query('status') status?: DeviceStatus,
    @Query('deviceModel') deviceModel?: string,
    @Query('cpu') cpu?: string,
    @Query('ram') ram?: string,
    @Query('rom') rom?: string,
    @Query('storageDevice') storageDevice?: string,
    @Query('internalVersion') internalVersion?: string,
    @Query('remark') remark?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.devicesService.findAll({
      sn,
      executor,
      status,
      deviceModel,
      cpu,
      ram,
      rom,
      storageDevice,
      internalVersion,
      remark,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 10,
    });
  }

  // 获取设备统计数据
  @Get('statistics')
  async getStatistics() {
    return this.devicesService.getStatistics();
  }

  // 获取单个设备详情
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.devicesService.findOne(BigInt(id));
  }

  // 创建设备
  @Post()
  async create(@Body() createDeviceDto: Prisma.DeviceCreateInput) {
    return this.devicesService.create(createDeviceDto);
  }

  // 批量创建设备
  @Post('batch')
  async batchCreate(@Body() devices: Prisma.DeviceCreateInput[]) {
    return this.devicesService.batchCreate(devices);
  }

  // 根据SN新增或更新设备（UPSERT操作）
  @Post('upsert')
  async upsertBySn(@Body() deviceData: Prisma.DeviceCreateInput) {
    if (!deviceData.sn) {
      throw new BadRequestException('SN字段不能为空');
    }
    return this.devicesService.upsertBySn(deviceData.sn, deviceData);
  }

  // 批量更新设备
  @Patch('batch')
  async batchUpdate(
    @Body()
    updates: Array<{ id: string; data: Prisma.DeviceUpdateInput }>,
  ) {
    const updatesWithBigInt = updates.map((item) => ({
      id: BigInt(item.id),
      data: item.data,
    }));
    return this.devicesService.batchUpdate(updatesWithBigInt);
  }

  // 更新设备
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDeviceDto: Prisma.DeviceUpdateInput,
  ) {
    return this.devicesService.update(BigInt(id), updateDeviceDto);
  }

  // 删除设备
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.devicesService.remove(BigInt(id));
  }

  // 导出设备数据为Excel
  @Get('export/excel')
  async exportToExcel(
    @Res({ passthrough: true }) res: Response,
    @Query('sn') sn?: string,
    @Query('executor') executor?: string,
    @Query('status') status?: DeviceStatus,
    @Query('deviceModel') deviceModel?: string,
    @Query('cpu') cpu?: string,
    @Query('ram') ram?: string,
    @Query('rom') rom?: string,
    @Query('storageDevice') storageDevice?: string,
    @Query('internalVersion') internalVersion?: string,
    @Query('remark') remark?: string,
  ) {
    const workbook = await this.devicesService.exportToExcel({
      sn,
      executor,
      status,
      deviceModel,
      cpu,
      ram,
      rom,
      storageDevice,
      internalVersion,
      remark,
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=devices-${Date.now()}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  // 导入Excel数据
  @Post('import/excel')
  @UseInterceptors(FileInterceptor('file'))
  async importFromExcel(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('请上传Excel文件');
    }

    if (
      !file.originalname.endsWith('.xlsx') &&
      !file.originalname.endsWith('.xls')
    ) {
      throw new BadRequestException('请上传Excel文件（.xlsx或.xls格式）');
    }

    return this.devicesService.importFromExcel(file);
  }
}
