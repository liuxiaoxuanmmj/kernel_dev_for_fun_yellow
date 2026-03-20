import { Test, TestingModule } from '@nestjs/testing';
import { DeviceStatusService } from './device-status.service';
import { RedisService } from '../redis/redis.service';

describe('DeviceStatusService', () => {
  let service: DeviceStatusService;
  let redisService: jest.Mocked<RedisService>;
  let redisClient: {
    set: jest.Mock;
    get: jest.Mock;
    del: jest.Mock;
  };

  beforeEach(async () => {
    redisClient = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn().mockResolvedValue(null),
      del: jest.fn().mockResolvedValue(1),
    };

    const mockRedisService = {
      getClient: jest.fn().mockReturnValue(redisClient),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeviceStatusService,
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<DeviceStatusService>(DeviceStatusService);
    redisService = module.get<RedisService>(RedisService) as jest.Mocked<RedisService>;
  });

  describe('markDeviceBusy', () => {
    it('should mark device as busy successfully', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';
      const taskId = 'task_1';

      const result = await service.markDeviceBusy(ip, sn, taskId);

      expect(result).toBe(true);
      expect(redisClient.set).toHaveBeenCalledWith(
        `device:busy:${ip}:${sn}`,
        taskId,
        'EX',
        86400
      );
    });

    it('should mark device as busy with custom expiration', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';
      const taskId = 'task_1';
      const expiration = 3600;

      const result = await service.markDeviceBusy(ip, sn, taskId, expiration);

      expect(result).toBe(true);
      expect(redisClient.set).toHaveBeenCalledWith(
        expect.any(String),
        taskId,
        'EX',
        expiration
      );
    });

    it('should return false on error', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';
      const taskId = 'task_1';

      redisClient.set.mockRejectedValue(new Error('Redis error'));

      const result = await service.markDeviceBusy(ip, sn, taskId);

      expect(result).toBe(false);
    });
  });

  describe('markDeviceFree', () => {
    it('should mark device as free successfully', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';

      const result = await service.markDeviceFree(ip, sn);

      expect(result).toBe(true);
      expect(redisClient.del).toHaveBeenCalledWith(`device:busy:${ip}:${sn}`);
    });

    it('should return false on error', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';

      redisClient.del.mockRejectedValue(new Error('Redis error'));

      const result = await service.markDeviceFree(ip, sn);

      expect(result).toBe(false);
    });
  });

  describe('getDeviceStatus', () => {
    it('should return busy status with taskId when device is busy', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';
      const taskId = 'task_1';

      redisClient.get.mockResolvedValue(taskId);

      const result = await service.getDeviceStatus(ip, sn);

      expect(result.status).toBe('busy');
      expect(result.taskId).toBe(taskId);
    });

    it('should return free status when device is not busy', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';

      redisClient.get.mockResolvedValue(null);

      const result = await service.getDeviceStatus(ip, sn);

      expect(result.status).toBe('free');
      expect(result.taskId).toBeUndefined();
    });

    it('should return free status on error', async () => {
      const ip = '192.168.1.1';
      const sn = 'SN123';

      redisClient.get.mockRejectedValue(new Error('Redis error'));

      const result = await service.getDeviceStatus(ip, sn);

      expect(result.status).toBe('free');
    });
  });

  describe('getDevicesStatus', () => {
    it('should return status for multiple devices', async () => {
      const devices = [
        { ip: '192.168.1.1', sn: 'SN123' },
        { ip: '192.168.1.2', sn: 'SN456' },
      ];

      redisClient.get
        .mockResolvedValueOnce('task_1')
        .mockResolvedValueOnce(null);

      const result = await service.getDevicesStatus(devices);

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('busy');
      expect(result[0].taskId).toBe('task_1');
      expect(result[1].status).toBe('free');
    });

    it('should handle empty device list', async () => {
      const devices: Array<{ ip: string; sn: string }> = [];

      const result = await service.getDevicesStatus(devices);

      expect(result).toHaveLength(0);
    });

    it('should handle partial errors gracefully', async () => {
      const devices = [
        { ip: '192.168.1.1', sn: 'SN123' },
        { ip: '192.168.1.2', sn: 'SN456' },
      ];

      redisClient.get
        .mockResolvedValueOnce('task_1')
        .mockRejectedValueOnce(new Error('Redis error'));

      const result = await service.getDevicesStatus(devices);

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('busy');
      expect(result[1].status).toBe('free');
    });
  });

  describe('Redis key generation', () => {
    it('should generate correct Redis key format', async () => {
      const ip = '192.168.1.100';
      const sn = 'DEVICE_SN_001';
      const expectedKey = `device:busy:${ip}:${sn}`;

      await service.markDeviceBusy(ip, sn, 'task_1');

      expect(redisClient.set).toHaveBeenCalledWith(
        expectedKey,
        expect.any(String),
        expect.any(String),
        expect.any(Number)
      );
    });
  });
});
