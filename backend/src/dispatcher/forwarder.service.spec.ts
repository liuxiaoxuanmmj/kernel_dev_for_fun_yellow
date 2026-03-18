import { Test, TestingModule } from '@nestjs/testing';
import { ForwarderService } from './forwarder.service';
import { RedisService } from '../redis/redis.service';
import { PrismaService } from '../prisma/prisma.service';

// Mock RedisService
class MockRedisService {
  getClient() {
    return {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      sadd: jest.fn().mockResolvedValue(1),
      srem: jest.fn().mockResolvedValue(1),
      del: jest.fn().mockResolvedValue(1),
      smembers: jest.fn().mockResolvedValue([]),
      lpush: jest.fn().mockResolvedValue(1),
      ltrim: jest.fn().mockResolvedValue('OK'),
      lrange: jest.fn().mockResolvedValue([]),
    };
  }
}

// Mock PrismaService
class MockPrismaService {
  taskStatus = {
    findUnique: jest.fn(),
    update: jest.fn(),
  };
}

describe('ForwarderService', () => {
  let service: ForwarderService;
  let redisService: RedisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForwarderService,
        {
          provide: RedisService,
          useClass: MockRedisService,
        },
        {
          provide: PrismaService,
          useClass: MockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ForwarderService>(ForwarderService);
    redisService = module.get<RedisService>(RedisService);
  });

  describe('registerForwarder', () => {
    it('should register a forwarder successfully', async () => {
      const forwarderData = {
        name: 'Test Forwarder',
        host: 'localhost',
        port: 3000,
        supertest_port: 48515,
      };

      const result = await service.registerForwarder(forwarderData);

      expect(result).toHaveProperty('forwarder_id');
      expect(result.name).toBe(forwarderData.name);
      expect(result.host).toBe(forwarderData.host);
      expect(result.port).toBe(forwarderData.port);
      expect(result.supertest_port).toBe(forwarderData.supertest_port);
      expect(result.status).toBe('online');
    });
  });

  describe('updateForwarderStatus', () => {
    it('should update forwarder status successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
        status: 'online',
        last_heartbeat: new Date().toISOString(),
      });

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);

      const result = await service.updateForwarderStatus(forwarderId, 'offline');

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.status).toBe('offline');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.updateForwarderStatus(forwarderId, 'offline');

      expect(result).toBeNull();
    });
  });

  describe('updateHeartbeat', () => {
    it('should update forwarder heartbeat successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
        status: 'online',
        last_heartbeat: new Date().toISOString(),
        maintenance: false,
      });

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);

      const result = await service.updateHeartbeat(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.status).toBe('online');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.updateHeartbeat(forwarderId);

      expect(result).toBeNull();
    });
  });

  describe('unregisterForwarder', () => {
    it('should unregister a forwarder successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
      });

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);

      const result = await service.unregisterForwarder(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.unregisterForwarder(forwarderId);

      expect(result).toBeNull();
    });
  });

  describe('getForwarders', () => {
    it('should return list of forwarders', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
        status: 'online',
      });

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([forwarderId]);
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);
      (redisClient.smembers as jest.Mock).mockResolvedValue([]);

      const result = await service.getForwarders();

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getForwarderById', () => {
    it('should return forwarder by id', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
      });

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);
      (redisClient.smembers as jest.Mock).mockResolvedValue([]);

      const result = await service.getForwarderById(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.getForwarderById(forwarderId);

      expect(result).toBeNull();
    });
  });

  describe('cleanupExpiredForwarders', () => {
    it('should cleanup expired forwarders', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
        status: 'online',
        last_heartbeat: new Date(Date.now() - 6 * 60 * 1000).toISOString(), // 6 minutes ago
      });

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([forwarderId]);
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);

      await service.cleanupExpiredForwarders();

      // Verify that the forwarder was marked as offline
      expect(redisClient.set).toHaveBeenCalled();
    });
  });

  describe('refreshDevices', () => {
    it('should refresh devices list', async () => {
      const forwarderId = 'test-forwarder-1';
      const devices = [
        {
          device_id: 'device-1',
          device_name: 'Test Device',
          status: 'online',
        },
      ];

      const result = await service.refreshDevices(forwarderId, devices);

      expect(result).toEqual(devices);
    });
  });

  describe('updateDeviceStatus', () => {
    it('should update device status', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'device-1';
      const mockDevices = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        status: 'online',
      });

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([mockDevices]);

      const result = await service.updateDeviceStatus(forwarderId, deviceId, 'busy');

      expect(result).toBe(true);
    });

    it('should return false if device not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'non-existent-device';
      const mockDevices = JSON.stringify({
        device_id: 'device-1',
        device_name: 'Test Device',
        status: 'online',
      });

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([mockDevices]);

      const result = await service.updateDeviceStatus(forwarderId, deviceId, 'busy');

      expect(result).toBe(false);
    });
  });

  describe('checkDeviceHealth', () => {
    it('should check device health', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'device-1';
      const mockDevices = JSON.stringify({
        device_id: deviceId,
        device_name: 'Test Device',
        status: 'online',
      });

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([mockDevices]);

      const result = await service.checkDeviceHealth(forwarderId, deviceId);

      expect(result).toHaveProperty('device_id', deviceId);
      expect(result.status).toBe('online');
    });

    it('should return null if device not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'non-existent-device';

      const redisClient = redisService.getClient();
      (redisClient.smembers as jest.Mock).mockResolvedValue([]);

      const result = await service.checkDeviceHealth(forwarderId, deviceId);

      expect(result).toBeNull();
    });
  });

  describe('checkForwarderHealth', () => {
    it('should check forwarder health', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockForwarder = JSON.stringify({
        forwarder_id: forwarderId,
        name: 'Test Forwarder',
        status: 'online',
        last_heartbeat: new Date().toISOString(),
      });

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(mockForwarder);
      (redisClient.smembers as jest.Mock).mockResolvedValue([]);

      const result = await service.checkForwarderHealth(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.health_status).toBe('healthy');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.checkForwarderHealth(forwarderId);

      expect(result).toBeNull();
    });
  });

  describe('recordPerformanceMetrics', () => {
    it('should record performance metrics', async () => {
      const forwarderId = 'test-forwarder-1';
      const metrics = {
        cpu: 50,
        memory: 60,
        disk: 40,
        network: 20,
      };

      const result = await service.recordPerformanceMetrics(forwarderId, metrics);

      expect(result).toHaveProperty('timestamp');
      expect(result.cpu).toBe(metrics.cpu);
      expect(result.memory).toBe(metrics.memory);
      expect(result.disk).toBe(metrics.disk);
      expect(result.network).toBe(metrics.network);
    });
  });

  describe('getPerformanceStats', () => {
    it('should get performance stats', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockMetrics = JSON.stringify({
        timestamp: new Date().toISOString(),
        cpu: 50,
        memory: 60,
        disk: 40,
        network: 20,
      });

      const redisClient = redisService.getClient();
      (redisClient.lrange as jest.Mock).mockResolvedValue([mockMetrics]);

      const result = await service.getPerformanceStats(forwarderId, 'hour');

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result).toHaveProperty('stats');
    });
  });

  describe('checkPerformanceAlerts', () => {
    it('should check performance alerts', async () => {
      const forwarderId = 'test-forwarder-1';

      // Mock getPerformanceStats to return high CPU usage
      jest.spyOn(service, 'getPerformanceStats').mockResolvedValue({
        stats: {
          avg_cpu: 85,
          avg_memory: 70,
          avg_disk: 80,
        },
      });

      const result = await service.checkPerformanceAlerts(forwarderId);

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getForwarderConfig', () => {
    it('should get forwarder config', async () => {
      const forwarderId = 'test-forwarder-1';

      const redisClient = redisService.getClient();
      (redisClient.get as jest.Mock).mockResolvedValue(null);

      const result = await service.getForwarderConfig(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result).toHaveProperty('config');
    });
  });

  describe('updateForwarderConfig', () => {
    it('should update forwarder config', async () => {
      const forwarderId = 'test-forwarder-1';
      const config = {
        heartbeat_interval: 60,
        max_tasks: 20,
      };

      // Mock getForwarderConfig to return default config
      jest.spyOn(service, 'getForwarderConfig').mockResolvedValue({
        forwarder_id: forwarderId,
        version: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        config: {
          heartbeat_interval: 30,
          max_tasks: 10,
          timeout: 300,
          retry_count: 3,
          log_level: 'info',
          health_check_interval: 60,
        },
      });

      const result = await service.updateForwarderConfig(forwarderId, config);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.config.heartbeat_interval).toBe(config.heartbeat_interval);
      expect(result.config.max_tasks).toBe(config.max_tasks);
    });
  });

  describe('recordForwarderLog', () => {
    it('should record forwarder log', async () => {
      const forwarderId = 'test-forwarder-1';
      const log = {
        level: 'info',
        message: 'Test log message',
        data: { key: 'value' },
      };

      const result = await service.recordForwarderLog(forwarderId, log);

      expect(result).toHaveProperty('timestamp');
      expect(result.level).toBe(log.level);
      expect(result.message).toBe(log.message);
      expect(result.data).toEqual(log.data);
    });
  });

  describe('getForwarderLogs', () => {
    it('should get forwarder logs', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockLog = JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'Test log message',
      });

      const redisClient = redisService.getClient();
      (redisClient.lrange as jest.Mock).mockResolvedValue([mockLog]);

      const result = await service.getForwarderLogs(forwarderId);

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('cleanupForwarderLogs', () => {
    it('should cleanup forwarder logs', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockLog = JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'Test log message',
      });

      const redisClient = redisService.getClient();
      (redisClient.lrange as jest.Mock).mockResolvedValue([mockLog]);

      const result = await service.cleanupForwarderLogs(forwarderId, 7);

      expect(result).toHaveProperty('cleaned');
      expect(result).toHaveProperty('remaining');
    });
  });

  describe('getLogStats', () => {
    it('should get log stats', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockLog = JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'Test log message',
      });

      const redisClient = redisService.getClient();
      (redisClient.lrange as jest.Mock).mockResolvedValue([mockLog]);

      const result = await service.getLogStats(forwarderId, 'day');

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result).toHaveProperty('total_logs');
      expect(result).toHaveProperty('level_stats');
    });
  });

  describe('selectForwarder', () => {
    it('should select forwarder based on criteria', async () => {
      const mockForwarder = {
        forwarder_id: 'test-forwarder-1',
        name: 'Test Forwarder',
        status: 'online',
        maintenance: false,
        devices: [
          {
            device_id: 'device-1',
            status: 'online',
            capabilities: ['test-capability'],
          },
        ],
      };

      // Mock getForwarders to return a forwarder
      jest.spyOn(service, 'getForwarders').mockResolvedValue([mockForwarder]);

      const criteria = {
        capabilities: ['test-capability'],
      };

      const result = await service.selectForwarder(criteria);

      expect(result).toEqual(mockForwarder);
    });

    it('should return null if no eligible forwarders', async () => {
      // Mock getForwarders to return empty array
      jest.spyOn(service, 'getForwarders').mockResolvedValue([]);

      const criteria = {
        capabilities: ['test-capability'],
      };

      const result = await service.selectForwarder(criteria);

      expect(result).toBeNull();
    });
  });

  describe('submitTask', () => {
    it('should submit CIDA task', async () => {
      const forwarderId = 'test-forwarder-1';
      const task = {
        taskId: 'test-task-1',
        test_type: 'CIDA',
        device_sn: 'test-device-sn',
        device_ip: '127.0.0.1',
        test_cases: ['test-case-1'],
        is_remote: false,
      };

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
      });

      // Mock axios post
      const mockAxios = {
        post: jest.fn().mockResolvedValue({
          data: { success: true },
        }),
      };
      jest.mock('axios', () => mockAxios);

      // Mock fs.existsSync and fs.readFileSync
      const mockFs = {
        existsSync: jest.fn().mockReturnValue(false),
        readFileSync: jest.fn(),
      };
      jest.mock('fs', () => mockFs);

      const result = await service.submitTask(forwarderId, task);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', task.taskId);
    });

    it('should submit non-CIDA task', async () => {
      const forwarderId = 'test-forwarder-1';
      const task = {
        taskId: 'test-task-1',
        test_type: 'OTHER',
      };

      const result = await service.submitTask(forwarderId, task);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', task.taskId);
    });
  });

  describe('stopTask', () => {
    it('should stop task successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post
      const mockAxios = {
        post: jest.fn().mockResolvedValue({
          data: { success: true },
        }),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.stopTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle stop task failure', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post to throw error
      const mockAxios = {
        post: jest.fn().mockRejectedValue(new Error('Network error')),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.stopTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return null
      jest.spyOn(service, 'getForwarderById').mockResolvedValue(null);

      const result = await service.stopTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', false);
      expect(result).toHaveProperty('message', 'Forwarder not found');
    });
  });

  describe('pauseTask', () => {
    it('should pause task successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post
      const mockAxios = {
        post: jest.fn().mockResolvedValue({
          data: { success: true },
        }),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.pauseTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle pause task failure', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post to throw error
      const mockAxios = {
        post: jest.fn().mockRejectedValue(new Error('Network error')),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.pauseTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return null
      jest.spyOn(service, 'getForwarderById').mockResolvedValue(null);

      const result = await service.pauseTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', false);
      expect(result).toHaveProperty('message', 'Forwarder not found');
    });
  });

  describe('resumeTask', () => {
    it('should resume task successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post
      const mockAxios = {
        post: jest.fn().mockResolvedValue({
          data: { success: true },
        }),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.resumeTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle resume task failure', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return a forwarder
      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      // Mock axios post to throw error
      const mockAxios = {
        post: jest.fn().mockRejectedValue(new Error('Network error')),
      };
      jest.mock('axios', () => mockAxios);

      const result = await service.resumeTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('taskId', taskId);
    });

    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      // Mock getForwarderById to return null
      jest.spyOn(service, 'getForwarderById').mockResolvedValue(null);

      const result = await service.resumeTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', false);
      expect(result).toHaveProperty('message', 'Forwarder not found');
    });
  });

  describe('getDeviceStats', () => {
    it('should get device stats', async () => {
      const mockForwarder = {
        forwarder_id: 'test-forwarder-1',
        devices: [
          {
            device_id: 'device-1',
            status: 'online',
          },
          {
            device_id: 'device-2',
            status: 'busy',
          },
          {
            device_id: 'device-3',
            status: 'free',
          },
        ],
      };

      // Mock getForwarders to return a forwarder
      jest.spyOn(service, 'getForwarders').mockResolvedValue([mockForwarder]);

      const result = await service.getDeviceStats();

      expect(result).toHaveProperty('total', 3);
      expect(result).toHaveProperty('online', 1);
      expect(result).toHaveProperty('busy', 1);
      expect(result).toHaveProperty('free', 1);
      expect(result).toHaveProperty('forwarders', 1);
    });
  });
});
