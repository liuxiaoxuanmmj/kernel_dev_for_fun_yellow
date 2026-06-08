import { Test, TestingModule } from '@nestjs/testing';
import { DeviceSyncService } from './device-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceStatus } from '../../generated/prisma';

describe('DeviceSyncService', () => {
  let service: DeviceSyncService;
  let prismaService: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const mockPrismaService = {
      device: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeviceSyncService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DeviceSyncService>(DeviceSyncService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
  });

  describe('syncDeviceFromMaster', () => {
    it('应该同步新设备到数据库', async () => {
      const deviceData = {
        device_id: 'hdc:SN123456',
        device_model: 'Model-A',
        device_name: 'Device 1',
        status: 'available',
        forwarder_id: 'forwarder_1',
      };

      const mockCreatedDevice = {
        id: BigInt(1),
        sn: 'SN123456',
        deviceModel: 'Model-A',
        deviceName: 'Device 1',
        status: DeviceStatus.NORMAL,
      };

      prismaService.device.findFirst.mockResolvedValue(null);
      prismaService.device.create.mockResolvedValue(mockCreatedDevice);

      const result = await service.syncDeviceFromMaster(deviceData);

      expect(result).toBe(BigInt(1));
      expect(prismaService.device.findFirst).toHaveBeenCalledWith({
        where: { sn: 'SN123456' },
      });
      expect(prismaService.device.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sn: 'SN123456',
          deviceModel: 'Model-A',
          deviceName: 'Device 1',
          status: DeviceStatus.NORMAL,
        }),
      });
    });

    it('应该更新已存在的设备（动态字段直接更新，基础字段仅在DB异常时覆盖）', async () => {
      const deviceData = {
        device_id: 'hdc:SN123456',
        device_model: 'Model-B',
        device_name: 'Device 1 Updated',
        status: 'busy',
      };

      const existingDevice = {
        id: BigInt(1),
        sn: 'SN123456',
        deviceModel: 'Model-A',
        deviceName: 'Device 1',
        status: DeviceStatus.NORMAL,
      };

      prismaService.device.findFirst.mockResolvedValue(existingDevice);
      prismaService.device.update.mockResolvedValue({
        ...existingDevice,
        status: DeviceStatus.NORMAL,
      });

      const result = await service.syncDeviceFromMaster(deviceData);

      expect(result).toBe(BigInt(1));
      expect(prismaService.device.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: expect.objectContaining({
          status: DeviceStatus.NORMAL,
        }),
      });
    });

    it('应该在DB基础字段异常时用新值覆盖', async () => {
      const deviceData = {
        device_id: 'hdc:SN123456',
        device_model: 'Model-B',
        device_name: 'Device 1 Updated',
        status: 'busy',
      };

      const existingDevice = {
        id: BigInt(1),
        sn: 'SN123456',
        deviceModel: 'unknown',
        deviceName: 'Device 1',
        status: DeviceStatus.NORMAL,
      };

      prismaService.device.findFirst.mockResolvedValue(existingDevice);
      prismaService.device.update.mockResolvedValue({
        ...existingDevice,
        deviceModel: 'Model-B',
        deviceName: 'Device 1 Updated',
        status: DeviceStatus.NORMAL,
      });

      const result = await service.syncDeviceFromMaster(deviceData);

      expect(result).toBe(BigInt(1));
      expect(prismaService.device.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: expect.objectContaining({
          deviceModel: 'Model-B',
        }),
      });
    });

    it('应该正确处理没有冒号的device_id', async () => {
      const deviceData = {
        device_id: 'SN123456',
        device_model: 'Model-A',
      };

      prismaService.device.findFirst.mockResolvedValue(null);
      prismaService.device.create.mockResolvedValue({
        id: BigInt(1),
        sn: 'SN123456',
      });

      await service.syncDeviceFromMaster(deviceData);

      expect(prismaService.device.findFirst).toHaveBeenCalledWith({
        where: { sn: 'SN123456' },
      });
    });

    it('应该处理设备创建失败的情况', async () => {
      const deviceData = {
        device_id: 'hdc:SN123456',
        device_model: 'Model-A',
      };

      prismaService.device.findFirst.mockResolvedValue(null);
      prismaService.device.create.mockRejectedValue(new Error('Database error'));

      const result = await service.syncDeviceFromMaster(deviceData);

      expect(result).toBeNull();
    });
  });

  describe('syncDevicesFromPool', () => {
    it('应该同步devices数组格式的设备池', async () => {
      const poolData = {
        total_devices: 2,
        total_available: 2,
        devices: [
          {
            device_id: 'hdc:SN001',
            device_model: 'Model-A',
          },
          {
            device_id: 'hdc:SN002',
            device_model: 'Model-B',
          },
        ],
      };

      prismaService.device.findFirst.mockResolvedValue(null);
      prismaService.device.create.mockResolvedValue({ id: BigInt(1) });

      await service.syncDevicesFromPool(poolData);

      expect(prismaService.device.create).toHaveBeenCalledTimes(2);
    });

    it('应该同步device_pool对象格式的设备池', async () => {
      const poolData = {
        total_devices: 2,
        total_available: 2,
        device_pool: {
          'Model-A': [
            {
              device_id: 'hdc:SN001',
              device_model: 'Model-A',
            },
          ],
          'Model-B': [
            {
              device_id: 'hdc:SN002',
              device_model: 'Model-B',
            },
          ],
        },
      };

      prismaService.device.findFirst.mockResolvedValue(null);
      prismaService.device.create.mockResolvedValue({ id: BigInt(1) });

      await service.syncDevicesFromPool(poolData);

      expect(prismaService.device.create).toHaveBeenCalledTimes(2);
    });

    it('应该处理空的设备池数据', async () => {
      const poolData = {
        total_devices: 0,
        total_available: 0,
      };

      await service.syncDevicesFromPool(poolData);

      expect(prismaService.device.create).not.toHaveBeenCalled();
    });
  });

  describe('findDeviceIdByMasterId', () => {
    it('应该根据Master设备ID找到数据库设备ID', async () => {
      const masterDeviceId = 'hdc:SN123456';
      const mockDevice = {
        id: BigInt(1),
        sn: 'SN123456',
      };

      prismaService.device.findFirst.mockResolvedValue(mockDevice);

      const result = await service.findDeviceIdByMasterId(masterDeviceId);

      expect(result).toBe(BigInt(1));
      expect(prismaService.device.findFirst).toHaveBeenCalledWith({
        where: { sn: 'SN123456' },
        select: { id: true, sn: true },
      });
    });

    it('应该返回null当设备不存在时', async () => {
      const masterDeviceId = 'hdc:SN999999';

      prismaService.device.findFirst.mockResolvedValue(null);

      const result = await service.findDeviceIdByMasterId(masterDeviceId);

      expect(result).toBeNull();
    });

    it('应该正确处理没有冒号的设备ID', async () => {
      const masterDeviceId = 'SN123456';

      prismaService.device.findFirst.mockResolvedValue({
        id: BigInt(1),
        sn: 'SN123456',
      });

      const result = await service.findDeviceIdByMasterId(masterDeviceId);

      expect(result).toBe(BigInt(1));
      expect(prismaService.device.findFirst).toHaveBeenCalledWith({
        where: { sn: 'SN123456' },
        select: { id: true, sn: true },
      });
    });

    it('应该处理查询错误', async () => {
      const masterDeviceId = 'hdc:SN123456';

      prismaService.device.findFirst.mockRejectedValue(new Error('Database error'));

      const result = await service.findDeviceIdByMasterId(masterDeviceId);

      expect(result).toBeNull();
    });
  });

  describe('isAbnormalValue', () => {
    it('应该识别null/undefined/空字符串为异常', () => {
      expect(DeviceSyncService.isAbnormalValue(null)).toBe(true);
      expect(DeviceSyncService.isAbnormalValue(undefined)).toBe(true);
      expect(DeviceSyncService.isAbnormalValue('')).toBe(true);
    });

    it('应该识别unknown/device not found为异常', () => {
      expect(DeviceSyncService.isAbnormalValue('unknown')).toBe(true);
      expect(DeviceSyncService.isAbnormalValue('Unknown')).toBe(true);
      expect(DeviceSyncService.isAbnormalValue('device not found')).toBe(true);
    });

    it('应该识别shell错误输出为异常', () => {
      expect(DeviceSyncService.isAbnormalValue('/bin/sh: 1: param: not found')).toBe(true);
      expect(DeviceSyncService.isAbnormalValue('/bin/bash: param: command not found')).toBe(true);
    });

    it('应该识别Get parameter fail为异常', () => {
      expect(DeviceSyncService.isAbnormalValue('Get parameter fail! errNum is -3')).toBe(true);
      expect(DeviceSyncService.isAbnormalValue('get parameter fail! errNum is 401')).toBe(true);
    });

    it('正常值不应被识别为异常', () => {
      expect(DeviceSyncService.isAbnormalValue('Model-A')).toBe(false);
      expect(DeviceSyncService.isAbnormalValue('8GB')).toBe(false);
      expect(DeviceSyncService.isAbnormalValue('5.0.1')).toBe(false);
      expect(DeviceSyncService.isAbnormalValue('InternalVersion not set')).toBe(false);
    });
  });

  describe('buildSmartUpdate', () => {
    it('基础字段：DB异常时用新正常值覆盖', () => {
      const existing = { deviceModel: 'unknown', cpu: null };
      const newData = { deviceModel: 'Model-A', cpu: 'ARM' };
      const result = DeviceSyncService.buildSmartUpdate(existing, newData);
      expect(result.deviceModel).toBe('Model-A');
      expect(result.cpu).toBe('ARM');
    });

    it('基础字段：DB正常时不覆盖', () => {
      const existing = { deviceModel: 'Model-A', cpu: 'ARM' };
      const newData = { deviceModel: 'Model-B', cpu: 'RISC-V' };
      const result = DeviceSyncService.buildSmartUpdate(existing, newData);
      expect(result.deviceModel).toBeUndefined();
      expect(result.cpu).toBeUndefined();
    });

    it('基础字段：新值异常时不覆盖', () => {
      const existing = { deviceModel: 'unknown' };
      const newData = { deviceModel: 'Get parameter fail! errNum is -3' };
      const result = DeviceSyncService.buildSmartUpdate(existing, newData);
      expect(result.deviceModel).toBeUndefined();
    });

    it('动态字段：新正常值总是更新', () => {
      const existing = { ohosVersion: '5.0.0', status: 'NORMAL' };
      const newData = { ohosVersion: '5.0.1', status: 'BUSY' };
      const result = DeviceSyncService.buildSmartUpdate(existing, newData);
      expect(result.ohosVersion).toBe('5.0.1');
      expect(result.status).toBe('BUSY');
    });

    it('动态字段：新值异常时不更新', () => {
      const existing = { ohosVersion: '5.0.0' };
      const newData = { ohosVersion: 'Get parameter fail! errNum is -3' };
      const result = DeviceSyncService.buildSmartUpdate(existing, newData);
      expect(result.ohosVersion).toBeUndefined();
    });
  });
});
