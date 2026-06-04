/**
 * DevicesController 单元测试
 * 重点验证 UPSERT 操作：根据SN新增或更新设备
 */

import { Test, TestingModule } from '@nestjs/testing';
import { DevicesController } from './devices.controller.js';
import { DevicesService } from './devices.service.js';
import { BadRequestException } from '@nestjs/common';

describe('DevicesController', () => {
  let controller: DevicesController;
  let service: DevicesService;

  const mockDevicesService = {
    upsertBySn: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DevicesController],
      providers: [
        {
          provide: DevicesService,
          useValue: mockDevicesService,
        },
      ],
    }).compile();

    controller = module.get<DevicesController>(DevicesController);
    service = module.get<DevicesService>(DevicesService);
    jest.clearAllMocks();
  });

  describe('upsertBySn', () => {
    const mockDeviceData = {
      sn: 'SN1234567890123456',
      executor: '192.168.1.100/root',
      status: 'NORMAL',
      assetCode: 'A1234567890',
      deviceName: '华为Pura 70 Pro',
      deviceModel: 'Pura-70-Pro',
      cpu: 'Kirin9210',
      ram: '12G',
      rom: '256G',
      batteryLevel: 100,
    };

    it('应正确调用 upsertBySn 方法', async () => {
      const mockResult = { ...mockDeviceData, id: BigInt(1), createdAt: new Date(), updatedAt: new Date() };
      mockDevicesService.upsertBySn.mockResolvedValue(mockResult);

      const result = await controller.upsertBySn(mockDeviceData as any);

      expect(service.upsertBySn).toHaveBeenCalledWith(
        mockDeviceData.sn,
        mockDeviceData,
      );
      expect(result).toEqual(mockResult);
    });

    it('当SN不存在时应创建设备', async () => {
      const newDevice = { ...mockDeviceData };
      const mockCreated = { ...newDevice, id: BigInt(1), createdAt: new Date(), updatedAt: new Date() };
      mockDevicesService.upsertBySn.mockResolvedValue(mockCreated);

      const result = await controller.upsertBySn(newDevice as any);

      expect(service.upsertBySn).toHaveBeenCalledWith(newDevice.sn, newDevice);
      expect(result).toEqual(mockCreated);
    });

    it('当SN已存在时应更新设备', async () => {
      const updateData = {
        sn: 'SN1234567890123456',
        batteryLevel: 85,
        status: 'NORMAL',
        remark: '已更新',
      };
      const mockUpdated = { ...mockDeviceData, ...updateData, id: BigInt(1), createdAt: new Date(), updatedAt: new Date() };
      mockDevicesService.upsertBySn.mockResolvedValue(mockUpdated);

      const result = await controller.upsertBySn(updateData as any);

      expect(service.upsertBySn).toHaveBeenCalledWith(updateData.sn, updateData);
      expect(result).toEqual(mockUpdated);
    });

    it('当仅提供必填字段(sn)时应创建设备', async () => {
      const minimalData = {
        sn: 'SN1234567890123457',
      };
      const mockCreated = {
        id: BigInt(2),
        sn: 'SN1234567890123457',
        executor: null,
        status: 'NORMAL',
        assetCode: null,
        deviceName: null,
        deviceModel: null,
        cpu: null,
        ram: null,
        rom: null,
        storageDevice: null,
        ohosVersion: null,
        internalVersion: null,
        batteryLevel: 100,
        remark: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockDevicesService.upsertBySn.mockResolvedValue(mockCreated);

      const result = await controller.upsertBySn(minimalData as any);

      expect(service.upsertBySn).toHaveBeenCalledWith(minimalData.sn, minimalData);
      expect(result).toEqual(mockCreated);
    });

    it('当SN为空时应抛出 BadRequestException', async () => {
      const invalidData = {
        executor: '192.168.1.100/root',
        deviceName: '华为Pura 70 Pro',
      };

      await expect(controller.upsertBySn(invalidData as any)).rejects.toThrow(
        new BadRequestException('SN字段不能为空'),
      );
      expect(service.upsertBySn).not.toHaveBeenCalled();
    });

    it('当SN为undefined时应抛出 BadRequestException', async () => {
      const invalidData = {
        sn: undefined,
        executor: '192.168.1.100/root',
      };

      await expect(controller.upsertBySn(invalidData as any)).rejects.toThrow(
        new BadRequestException('SN字段不能为空'),
      );
      expect(service.upsertBySn).not.toHaveBeenCalled();
    });

    it('当SN为空字符串时应抛出 BadRequestException', async () => {
      const invalidData = {
        sn: '',
        executor: '192.168.1.100/root',
      };

      await expect(controller.upsertBySn(invalidData as any)).rejects.toThrow(
        new BadRequestException('SN字段不能为空'),
      );
      expect(service.upsertBySn).not.toHaveBeenCalled();
    });
  });
});