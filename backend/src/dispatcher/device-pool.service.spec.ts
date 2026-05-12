import { Test, TestingModule } from '@nestjs/testing';
import { DevicePoolService } from './device-pool.service';
import { RedisService } from '../redis/redis.service';
import type { DeviceInfo } from './interface/dispatcher.interface';

describe('DevicePoolService', () => {
  let service: DevicePoolService;
  let redisClient: {
    get: jest.Mock;
    set: jest.Mock;
    smembers: jest.Mock;
    del: jest.Mock;
  };

  beforeEach(async () => {
    redisClient = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      smembers: jest.fn().mockResolvedValue([]),
      del: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevicePoolService,
        {
          provide: RedisService,
          useValue: {
            getClient: () => redisClient,
          },
        },
      ],
    }).compile();

    service = module.get<DevicePoolService>(DevicePoolService);
  });

  describe('getDevicePool', () => {
    it('should return cached device pool data when available', async () => {
      const cachedData = [
        { device_model: 'Model-A', total_count: 5, available_count: 3, busy_count: 2, offline_count: 0, error_count: 0 },
        { device_model: 'Model-B', total_count: 3, available_count: 1, busy_count: 1, offline_count: 1, error_count: 0 },
      ];

      redisClient.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.getDevicePool();

      expect(redisClient.get).toHaveBeenCalledWith('dispatcher:device-pool');
      expect(result).toEqual(cachedData);
    });

    it('should calculate device pool when cache is empty', async () => {
      redisClient.get.mockResolvedValue(null);
      redisClient.smembers.mockResolvedValue([]);

      const result = await service.getDevicePool();

      expect(redisClient.get).toHaveBeenCalledWith('dispatcher:device-pool');
      expect(redisClient.smembers).toHaveBeenCalledWith('dispatcher:forwarder:online');
      expect(result).toEqual([]);
    });
  });

  describe('calculateDevicePool', () => {
    it('should calculate device pool from forwarder devices', async () => {
      const forwarderIds = ['forwarder-1'];
      const devicesData: string[] = [
        JSON.stringify({ device_model: 'Model-A', status: 'online' } as DeviceInfo),
        JSON.stringify({ device_model: 'Model-A', status: 'busy' } as DeviceInfo),
        JSON.stringify({ device_model: 'Model-B', status: 'offline' } as DeviceInfo),
        JSON.stringify({ device_model: 'Model-A', status: 'free' } as DeviceInfo),
        JSON.stringify({ device_model: 'Model-C', status: 'error' } as DeviceInfo),
      ];

      redisClient.smembers
        .mockResolvedValueOnce(forwarderIds)
        .mockResolvedValueOnce(devicesData);

      const result = await service.calculateDevicePool();

      expect(result).toEqual([
        { device_model: 'Model-A', total_count: 3, available_count: 2, busy_count: 1, offline_count: 0, error_count: 0 },
        { device_model: 'Model-B', total_count: 1, available_count: 0, busy_count: 0, offline_count: 1, error_count: 0 },
        { device_model: 'Model-C', total_count: 1, available_count: 0, busy_count: 0, offline_count: 0, error_count: 1 },
      ]);
      expect(redisClient.set).toHaveBeenCalled();
    });

    it('should handle invalid device data gracefully', async () => {
      const forwarderIds = ['forwarder-1'];
      const devicesData = [
        JSON.stringify({ device_model: 'Model-A', status: 'online' }),
        'invalid-json-data',
        JSON.stringify({ device_model: 'Model-A', status: 'busy' }),
      ];

      redisClient.smembers
        .mockResolvedValueOnce(forwarderIds)
        .mockResolvedValueOnce(devicesData);

      const result = await service.calculateDevicePool();

      expect(result).toEqual([
        { device_model: 'Model-A', total_count: 2, available_count: 1, busy_count: 1, offline_count: 0, error_count: 0 },
      ]);
    });

    it('should handle device without model', async () => {
      const forwarderIds = ['forwarder-1'];
      const devicesData = [
        JSON.stringify({ status: 'online' } as DeviceInfo),
        JSON.stringify({ status: 'busy' } as DeviceInfo),
      ];

      redisClient.smembers
        .mockResolvedValueOnce(forwarderIds)
        .mockResolvedValueOnce(devicesData);

      const result = await service.calculateDevicePool();

      expect(result).toEqual([
        { device_model: 'Unknown', total_count: 2, available_count: 1, busy_count: 1, offline_count: 0, error_count: 0 },
      ]);
    });
  });

  describe('getDevicePoolByModel', () => {
    it('should return device pool detail for specific model', async () => {
      const forwarderIds = ['forwarder-1'];
      const devicesData = [
        JSON.stringify({ device_id: 'device-1', device_model: 'Model-A', status: 'online' } as DeviceInfo),
        JSON.stringify({ device_id: 'device-2', device_model: 'Model-A', status: 'busy' } as DeviceInfo),
        JSON.stringify({ device_id: 'device-3', device_model: 'Model-B', status: 'online' } as DeviceInfo),
      ];

      redisClient.smembers
        .mockResolvedValueOnce(forwarderIds)
        .mockResolvedValueOnce(devicesData);

      const result = await service.getDevicePoolByModel('Model-A');

      expect(result).not.toBeNull();
      expect(result?.device_model).toBe('Model-A');
      expect(result?.total_count).toBe(2);
      expect(result?.available_count).toBe(1);
      expect(result?.busy_count).toBe(1);
      expect(result?.devices).toHaveLength(2);
    });

    it('should return null when no devices found for model', async () => {
      const forwarderIds = ['forwarder-1'];
      const devicesData = [
        JSON.stringify({ device_model: 'Model-A', status: 'online' } as DeviceInfo),
      ];

      redisClient.smembers
        .mockResolvedValueOnce(forwarderIds)
        .mockResolvedValueOnce(devicesData);

      const result = await service.getDevicePoolByModel('Model-B');

      expect(result).toBeNull();
    });
  });

  describe('invalidateCache', () => {
    it('should invalidate device pool cache', async () => {
      await service.invalidateCache();

      expect(redisClient.del).toHaveBeenCalledWith('dispatcher:device-pool');
    });
  });
});