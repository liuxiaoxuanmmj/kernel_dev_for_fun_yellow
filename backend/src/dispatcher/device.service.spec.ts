import { Test, TestingModule } from '@nestjs/testing';
import { DeviceService } from './device.service';
import { RedisService } from '../redis/redis.service';

describe('DeviceService', () => {
  let service: DeviceService;
  let redisService: jest.Mocked<RedisService>;

  beforeEach(async () => {
    const mockRedisService = {
      getClient: jest.fn().mockReturnValue({
        set: jest.fn(),
        get: jest.fn(),
        sadd: jest.fn(),
        srem: jest.fn(),
        del: jest.fn(),
        smembers: jest.fn(),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeviceService,
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<DeviceService>(DeviceService);
    redisService = module.get<RedisService>(RedisService) as jest.Mocked<RedisService>;
  });

  describe('registerDevice', () => {
    it('should register a device successfully', async () => {
      const deviceData = {
        device_id: 'test_device',
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
        isLocal: true,
      };

      const result = await service.registerDevice(deviceData);

      expect(result).toHaveProperty('device_id', 'test_device');
      expect(result).toHaveProperty('device_name', 'Test Device');
      expect(result).toHaveProperty('device_model', 'Model A');
      expect(result).toHaveProperty('device_sn', 'SN123');
      expect(result).toHaveProperty('ip_address', '192.168.1.1');
      expect(result).toHaveProperty('status', 'online');
    });

    it('should generate device_id if not provided', async () => {
      const deviceData = {
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
        isLocal: true,
      };

      const result = await service.registerDevice(deviceData);

      expect(result).toHaveProperty('device_id');
      expect(result.device_id).toMatch(/^device_/);
    });
  });

  describe('updateHeartbeat', () => {
    it('should update device heartbeat successfully', async () => {
      const deviceId = 'test_device';
      const deviceData = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'offline',
      });

      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.updateHeartbeat(deviceId);

      expect(result).toBeDefined();
      expect(result?.status).toBe('online');
    });

    it('should return null for non-existent device', async () => {
      const deviceId = 'non_existent_device';
      (redisService.getClient().get as jest.Mock).mockResolvedValue(null);

      const result = await service.updateHeartbeat(deviceId);

      expect(result).toBeNull();
    });
  });

  describe('updateStatus', () => {
    it('should update device status successfully', async () => {
      const deviceId = 'test_device';
      const deviceData = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
      });

      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.updateStatus(deviceId, 'busy');

      expect(result).toBeDefined();
      expect(result?.status).toBe('busy');
    });

    it('should return null for non-existent device', async () => {
      const deviceId = 'non_existent_device';
      (redisService.getClient().get as jest.Mock).mockResolvedValue(null);

      const result = await service.updateStatus(deviceId, 'busy');

      expect(result).toBeNull();
    });
  });

  describe('unregisterDevice', () => {
    it('should unregister device successfully', async () => {
      const deviceId = 'test_device';
      const deviceData = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
      });

      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.unregisterDevice(deviceId);

      expect(result).toBeDefined();
      expect(result?.device_id).toBe(deviceId);
    });

    it('should return null for non-existent device', async () => {
      const deviceId = 'non_existent_device';
      (redisService.getClient().get as jest.Mock).mockResolvedValue(null);

      const result = await service.unregisterDevice(deviceId);

      expect(result).toBeNull();
    });
  });

  describe('getDevices', () => {
    it('should return all devices', async () => {
      const deviceIds = ['device_1', 'device_2'];
      const device1 = JSON.stringify({
        device_id: 'device_1',
        device_name: 'Device 1',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
      });
      const device2 = JSON.stringify({
        device_id: 'device_2',
        device_name: 'Device 2',
        device_model: 'Model B',
        device_sn: 'SN456',
        ip_address: '192.168.1.2',
        status: 'offline',
      });

      (redisService.getClient().smembers as jest.Mock).mockResolvedValue(deviceIds);
      (redisService.getClient().get as jest.Mock)
        .mockResolvedValueOnce(device1)
        .mockResolvedValueOnce(device2);

      const result = await service.getDevices();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
    });
  });

  describe('getDeviceById', () => {
    it('should return device by id', async () => {
      const deviceId = 'test_device';
      const deviceData = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
      });

      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.getDeviceById(deviceId);

      expect(result).toBeDefined();
      expect(result?.device_id).toBe(deviceId);
    });

    it('should return null for non-existent device', async () => {
      const deviceId = 'non_existent_device';
      (redisService.getClient().get as jest.Mock).mockResolvedValue(null);

      const result = await service.getDeviceById(deviceId);

      expect(result).toBeNull();
    });
  });

  describe('getLocalDevices', () => {
    it('should return local devices', async () => {
      const deviceIds = ['local_device_1'];
      const deviceData = JSON.stringify({
        device_id: 'local_device_1',
        device_name: 'Local Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '127.0.0.1',
        status: 'online',
      });

      (redisService.getClient().smembers as jest.Mock).mockResolvedValue(deviceIds);
      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.getLocalDevices();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
    });
  });

  describe('getRemoteDevices', () => {
    it('should return remote devices', async () => {
      const deviceIds = ['remote_device_1'];
      const deviceData = JSON.stringify({
        device_id: 'remote_device_1',
        device_name: 'Remote Device',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.100',
        status: 'online',
      });

      (redisService.getClient().smembers as jest.Mock).mockResolvedValue(deviceIds);
      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.getRemoteDevices();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
    });
  });

  describe('getDevicesByStatus', () => {
    it('should return devices by status', async () => {
      const deviceIds = ['device_1'];
      const deviceData = JSON.stringify({
        device_id: 'device_1',
        device_name: 'Device 1',
        device_model: 'Model A',
        device_sn: 'SN123',
        ip_address: '192.168.1.1',
        status: 'online',
      });

      (redisService.getClient().smembers as jest.Mock).mockResolvedValue(deviceIds);
      (redisService.getClient().get as jest.Mock).mockResolvedValue(deviceData);

      const result = await service.getDevicesByStatus('online');

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
    });
  });

  describe('cleanupExpiredDevices', () => {
    it('should cleanup expired devices', async () => {
      const deviceIds = ['device_1', 'device_2'];

      (redisService.getClient().smembers as jest.Mock).mockResolvedValue(deviceIds);
      (redisService.getClient().get as jest.Mock)
        .mockResolvedValueOnce(null) // expired device
        .mockResolvedValueOnce(JSON.stringify({
          device_id: 'device_2',
          device_name: 'Device 2',
          device_model: 'Model B',
          device_sn: 'SN456',
          ip_address: '192.168.1.2',
          status: 'online',
        }));

      await service.cleanupExpiredDevices();

      expect(redisService.getClient().srem).toHaveBeenCalled();
    });
  });
});
