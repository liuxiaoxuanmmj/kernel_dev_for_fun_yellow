import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceStatus, Prisma } from '../../generated/prisma';
import * as ExcelJS from 'exceljs';

export interface DeviceStatistics {
  totalDevices: number;
  totalModels: number;
  weekNotUpdated: number;
  monthNotUpdated: number;
  statusStats: { name: string; count: number }[];
  modelStats: { name: string; count: number }[];
  cpuStats: { name: string; count: number }[];
  ramStats: { name: string; count: number }[];
  romStats: { name: string; count: number }[];
  storageDeviceStats: { name: string; count: number }[];
  ohosVersionStats: { name: string; count: number }[];
  internalVersionStats: { name: string; count: number }[];
  remarkStats: { name: string; count: number }[];
}

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

  // 获取设备列表（支持多维度筛选）
  async findAll(filters: {
    sn?: string;
    executor?: string;
    status?: DeviceStatus;
    deviceModel?: string;
    cpu?: string;
    ram?: string;
    rom?: string;
    storageDevice?: string;
    internalVersion?: string;
    remark?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { page = 1, pageSize = 10, ...filterFields } = filters;
    const skip = (page - 1) * pageSize;

    // 构建查询条件
    const where: Prisma.DeviceWhereInput = {};

    if (filterFields.sn) {
      where.sn = { contains: filterFields.sn, mode: 'insensitive' };
    }
    if (filterFields.executor) {
      where.executor = { contains: filterFields.executor, mode: 'insensitive' };
    }
    if (filterFields.status) {
      where.status = filterFields.status;
    }
    if (filterFields.deviceModel) {
      where.deviceModel = { contains: filterFields.deviceModel, mode: 'insensitive' };
    }
    if (filterFields.cpu) {
      where.cpu = { contains: filterFields.cpu, mode: 'insensitive' };
    }
    if (filterFields.ram) {
      where.ram = { contains: filterFields.ram, mode: 'insensitive' };
    }
    if (filterFields.rom) {
      where.rom = { contains: filterFields.rom, mode: 'insensitive' };
    }
    if (filterFields.storageDevice) {
      where.storageDevice = { contains: filterFields.storageDevice, mode: 'insensitive' };
    }
    if (filterFields.internalVersion) {
      where.internalVersion = { contains: filterFields.internalVersion, mode: 'insensitive' };
    }
    if (filterFields.remark) {
      where.remark = { contains: filterFields.remark, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      this.prisma.device.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.device.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // 获取单个设备详情
  async findOne(id: bigint) {
    const device = await this.prisma.device.findUnique({
      where: { id },
    });

    if (!device) {
      throw new NotFoundException(`设备ID ${id} 不存在`);
    }

    return device;
  }

  // 创建设备
  async create(data: Prisma.DeviceCreateInput) {
    return this.prisma.device.create({
      data,
    });
  }

  // 更新设备
  async update(id: bigint, data: Prisma.DeviceUpdateInput) {
    await this.findOne(id);

    return this.prisma.device.update({
      where: { id },
      data,
    });
  }

  // 删除设备
  async remove(id: bigint) {
    await this.findOne(id);

    return this.prisma.device.delete({
      where: { id },
    });
  }

  // 批量创建设备（遇到重复SN则更新）
  async batchCreate(devices: Prisma.DeviceCreateInput[]) {
    const results = await Promise.all(
      devices.map(device => {
        // 移除传入的 createdAt 和 updatedAt，让 Prisma 自动管理
        const { createdAt, updatedAt, ...deviceData } = device as any;
        return this.prisma.device.upsert({
          where: { sn: deviceData.sn },
          update: {
            ...deviceData,
            updatedAt: new Date(), // 强制更新 updatedAt
          },
          create: deviceData,
        });
      })
    );
    return { count: results.length };
  }

  // 根据SN新增或更新设备（UPSERT操作）
  async upsertBySn(sn: string, data: Prisma.DeviceCreateInput) {
    return this.prisma.device.upsert({
      where: { sn },
      update: data,
      create: data,
    });
  }

  // 批量更新设备
  async batchUpdate(updates: Array<{ id: bigint; data: Prisma.DeviceUpdateInput }>) {
    const results = await Promise.all(
      updates.map(({ id, data }) => this.update(id, data))
    );
    return results;
  }

  // 导出设备数据为Excel
  async exportToExcel(filters?: {
    sn?: string;
    executor?: string;
    status?: DeviceStatus;
    deviceModel?: string;
    cpu?: string;
    ram?: string;
    rom?: string;
    storageDevice?: string;
    internalVersion?: string;
    remark?: string;
  }) {
    // 获取所有符合条件的设备
    const result = await this.findAll({
      ...filters,
      page: 1,
      pageSize: 100000, // 导出所有数据
    });

    const devices = result.data;

    // 创建Excel工作簿
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('设备列表');

    // 设置列头
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'SN', key: 'sn', width: 20 },
      { header: '执行机', key: 'executor', width: 30 },
      { header: '设备状态', key: 'status', width: 12 },
      { header: '资产编码', key: 'assetCode', width: 15 },
      { header: '设备名', key: 'deviceName', width: 25 },
      { header: '设备型号', key: 'deviceModel', width: 15 },
      { header: 'CPU', key: 'cpu', width: 15 },
      { header: 'RAM', key: 'ram', width: 8 },
      { header: 'ROM', key: 'rom', width: 8 },
      { header: '存储器件', key: 'storageDevice', width: 20 },
      { header: 'OHOS版本号', key: 'ohosVersion', width: 25 },
      { header: '内部版本号', key: 'internalVersion', width: 15 },
      { header: '电量', key: 'batteryLevel', width: 8 },
      { header: '备注', key: 'remark', width: 30 },
      { header: '创建时间', key: 'createdAt', width: 20 },
      { header: '更新时间', key: 'updatedAt', width: 20 },
    ];

    // 添加数据行
    devices.forEach((device) => {
      worksheet.addRow({
        id: device.id.toString(),
        sn: device.sn,
        executor: device.executor,
        status: device.status,
        assetCode: device.assetCode,
        deviceName: device.deviceName,
        deviceModel: device.deviceModel,
        cpu: device.cpu,
        ram: device.ram,
        rom: device.rom,
        storageDevice: device.storageDevice,
        ohosVersion: device.ohosVersion,
        internalVersion: device.internalVersion,
        batteryLevel: device.batteryLevel,
        remark: device.remark,
        createdAt: device.createdAt?.toISOString() || '',
        updatedAt: device.updatedAt?.toISOString() || '',
      });
    });

    // 设置表头样式
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    };

    return workbook;
  }

  // 获取设备统计数据（使用数据库聚合查询，性能优化）
  async getStatistics(): Promise<DeviceStatistics> {
    const [
      totalDevices,
      totalModels,
      weekNotUpdated,
      monthNotUpdated,
      statusStats,
      modelStats,
      cpuStats,
      ramStats,
      romStats,
      storageDeviceStats,
      ohosVersionStats,
      internalVersionStats,
    ] = await Promise.all([
      // 设备总数
      this.prisma.device.count(),
      
      // 设备型号总数
      this.prisma.device.findMany({ distinct: ['deviceModel'] }).then(devices => devices.length),
      
      // 一周未更新数量
      this.prisma.device.count({
        where: {
          updatedAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      
      // 一个月未更新数量
      this.prisma.device.count({
        where: {
          updatedAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      }),
      
      // 按状态统计
      this.prisma.device.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      
      // 按型号统计
      this.prisma.device.groupBy({
        by: ['deviceModel'],
        _count: { deviceModel: true },
        orderBy: { _count: { deviceModel: 'desc' } },
        take: 20,
      }),
      
      // 按CPU统计
      this.prisma.device.groupBy({
        by: ['cpu'],
        _count: { cpu: true },
        orderBy: { _count: { cpu: 'desc' } },
        take: 20,
      }),
      
      // 按RAM统计
      this.prisma.device.groupBy({
        by: ['ram'],
        _count: { ram: true },
        orderBy: { _count: { ram: 'desc' } },
        take: 20,
      }),
      
      // 按ROM统计
      this.prisma.device.groupBy({
        by: ['rom'],
        _count: { rom: true },
        orderBy: { _count: { rom: 'desc' } },
        take: 20,
      }),
      
      // 按存储器件统计
      this.prisma.device.groupBy({
        by: ['storageDevice'],
        _count: { storageDevice: true },
        orderBy: { _count: { storageDevice: 'desc' } },
        take: 20,
      }),
      
      // 按OHOS版本统计
      this.prisma.device.groupBy({
        by: ['ohosVersion'],
        _count: { ohosVersion: true },
        orderBy: { _count: { ohosVersion: 'desc' } },
        take: 20,
      }),
      
      // 按内部版本统计
      this.prisma.device.groupBy({
        by: ['internalVersion'],
        _count: { internalVersion: true },
        orderBy: { _count: { internalVersion: 'desc' } },
        take: 20,
      }),
    ]);

    // 处理有备注/无备注统计
    const remarkNotNull = await this.prisma.device.findMany({
      where: { remark: { not: null } },
      select: { remark: true },
    });
    const remarkWithCount = remarkNotNull.filter(d => d.remark && d.remark.trim()).length;

    return {
      totalDevices,
      totalModels,
      weekNotUpdated,
      monthNotUpdated,
      statusStats: statusStats.map(s => ({ name: s.status || '未知', count: s._count.status })),
      modelStats: modelStats.map(s => ({ name: s.deviceModel || '未设置', count: s._count.deviceModel })),
      cpuStats: cpuStats.map(s => ({ name: s.cpu || '未设置', count: s._count.cpu })),
      ramStats: ramStats.map(s => ({ name: s.ram || '未设置', count: s._count.ram })),
      romStats: romStats.map(s => ({ name: s.rom || '未设置', count: s._count.rom })),
      storageDeviceStats: storageDeviceStats.map(s => ({ name: s.storageDevice || '未设置', count: s._count.storageDevice })),
      ohosVersionStats: ohosVersionStats.map(s => ({ name: s.ohosVersion || '未设置', count: s._count.ohosVersion })),
      internalVersionStats: internalVersionStats.map(s => ({ name: s.internalVersion || '未设置', count: s._count.internalVersion })),
      remarkStats: [
        { name: '有备注', count: remarkWithCount },
        { name: '无备注', count: totalDevices - remarkWithCount },
      ],
    };
  }

  // 导入Excel数据
  async importFromExcel(file: Express.Multer.File) {
    const workbook = new ExcelJS.Workbook();
    const buffer = file.buffer as any;
    await workbook.xlsx.read(buffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('Excel文件中没有找到工作表');
    }

    const devices: Prisma.DeviceCreateInput[] = [];
    const errors: string[] = [];

    // 从第二行开始读取数据（第一行是表头）
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // 跳过表头

      try {
        const device: Prisma.DeviceCreateInput = {
          sn: row.getCell(2).toString(),
          executor: row.getCell(3).toString(),
          status: row.getCell(4).toString() as DeviceStatus || DeviceStatus.NORMAL,
          assetCode: row.getCell(5).toString(),
          deviceName: row.getCell(6).toString(),
          deviceModel: row.getCell(7).toString(),
          cpu: row.getCell(8).toString(),
          ram: row.getCell(9).toString(),
          rom: row.getCell(10).toString(),
          storageDevice: row.getCell(11).toString() || null,
          ohosVersion: row.getCell(12).toString() || null,
          internalVersion: row.getCell(13).toString() || null,
          batteryLevel: parseInt(row.getCell(14).toString()) || 100,
          remark: row.getCell(15).toString() || null,
        };

        devices.push(device);
      } catch (error) {
        errors.push(`第 ${rowNumber} 行数据解析失败: ${error.message}`);
      }
    });

    // 批量导入数据
    const result = await this.batchCreate(devices);

    return {
      success: result.count,
      errors,
      total: devices.length,
    };
  }
}
