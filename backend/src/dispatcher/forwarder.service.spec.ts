import { Test, TestingModule } from '@nestjs/testing';
import { ForwarderService } from './forwarder.service';
import { RedisService } from '../redis/redis.service';
import { PrismaService } from '../prisma/prisma.service';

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
  let redisClient: {
    set: jest.Mock;
    get: jest.Mock;
    sadd: jest.Mock;
    srem: jest.Mock;
    del: jest.Mock;
    smembers: jest.Mock;
    lpush: jest.Mock;
    ltrim: jest.Mock;
    lrange: jest.Mock;
  };

  beforeEach(async () => {
    // Initialize redisClient with mock functions
    redisClient = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn().mockResolvedValue(null),
      sadd: jest.fn().mockResolvedValue(1),
      srem: jest.fn().mockResolvedValue(1),
      del: jest.fn().mockResolvedValue(1),
      smembers: jest.fn().mockResolvedValue([]),
      lpush: jest.fn().mockResolvedValue(1),
      ltrim: jest.fn().mockResolvedValue('OK'),
      lrange: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForwarderService,
        {
          provide: RedisService,
          useValue: {
            getClient: () => redisClient,
          },
        },
        {
          provide: PrismaService,
          useValue: {
            forwarder: {
              create: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            device: {
              create: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            forwarderLog: {
              create: jest.fn(),
              findMany: jest.fn(),
              deleteMany: jest.fn(),
              count: jest.fn(),
            },
          },
        },
        {
          provide: PrismaService,
          useClass: MockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ForwarderService>(ForwarderService);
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

      redisClient.get.mockResolvedValue(mockForwarder);

      const result = await service.updateForwarderStatus(forwarderId, 'offline');

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.status).toBe('offline');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      redisClient.get.mockResolvedValue(null);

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

      redisClient.get.mockResolvedValue(mockForwarder);

      const result = await service.updateHeartbeat(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.status).toBe('online');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      redisClient.get.mockResolvedValue(null);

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

      redisClient.get.mockResolvedValue(mockForwarder);

      const result = await service.unregisterForwarder(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      redisClient.get.mockResolvedValue(null);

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

      redisClient.smembers
        .mockResolvedValueOnce([forwarderId])
        .mockResolvedValueOnce([]);
      redisClient.get.mockResolvedValue(mockForwarder);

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

      redisClient.get.mockResolvedValue(mockForwarder);
      redisClient.smembers.mockResolvedValue([]);

      const result = await service.getForwarderById(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      redisClient.get.mockResolvedValue(null);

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
        last_heartbeat: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
      });

      redisClient.smembers.mockResolvedValue([forwarderId]);
      redisClient.get.mockResolvedValue(mockForwarder);

      await service.cleanupExpiredForwarders();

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

      redisClient.smembers.mockResolvedValue([mockDevices]);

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

      redisClient.smembers.mockResolvedValue([mockDevices]);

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

      redisClient.smembers.mockResolvedValue([mockDevices]);

      const result = await service.checkDeviceHealth(forwarderId, deviceId);

      expect(result).toHaveProperty('device_id', deviceId);
      expect(result.status).toBe('online');
    });

    it('should return null if device not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'non-existent-device';

      redisClient.smembers.mockResolvedValue([]);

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

      redisClient.get.mockResolvedValue(mockForwarder);
      redisClient.smembers.mockResolvedValue([]);

      const result = await service.checkForwarderHealth(forwarderId);

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result.health_status).toBe('healthy');
    });

    it('should return null if forwarder not found', async () => {
      const forwarderId = 'non-existent-forwarder';
      redisClient.get.mockResolvedValue(null);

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

      redisClient.lrange.mockResolvedValue([mockMetrics]);

      const result = await service.getPerformanceStats(forwarderId, 'hour');

      expect(result).toHaveProperty('forwarder_id', forwarderId);
      expect(result).toHaveProperty('stats');
    });
  });

  describe('checkPerformanceAlerts', () => {
    it('should check performance alerts', async () => {
      const forwarderId = 'test-forwarder-1';

      jest.spyOn(service, 'getPerformanceStats').mockResolvedValue({
        forwarder_id: forwarderId,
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

      redisClient.get.mockResolvedValue(null);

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

      redisClient.lrange.mockResolvedValue([mockLog]);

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

      redisClient.lrange.mockResolvedValue([mockLog]);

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

      redisClient.lrange.mockResolvedValue([mockLog]);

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

      jest.spyOn(service, 'getForwarders').mockResolvedValue([mockForwarder]);

      const criteria = {
        capabilities: ['test-capability'],
      };

      const result = await service.selectForwarder(criteria);

      expect(result).toEqual(mockForwarder);
    });

    it('should return null if no eligible forwarders', async () => {
      jest.spyOn(service, 'getForwarders').mockResolvedValue([]);

      const criteria = {
        capabilities: ['test-capability'],
      };

      const result = await service.selectForwarder(criteria);

      expect(result).toBeNull();
    });
  });

  describe('submitTask', () => {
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
    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      jest.spyOn(service, 'getForwarderById').mockResolvedValue(null);

      const result = await service.stopTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', false);
      expect(result).toHaveProperty('message', 'Forwarder not found');
    });
  });

  describe('pauseTask', () => {
    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

      jest.spyOn(service, 'getForwarderById').mockResolvedValue(null);

      const result = await service.pauseTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', false);
      expect(result).toHaveProperty('message', 'Forwarder not found');
    });
  });

  describe('resumeTask', () => {
    it('should handle forwarder not found', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'test-task-1';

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

      jest.spyOn(service, 'getForwarders').mockResolvedValue([mockForwarder]);

      const result = await service.getDeviceStats();

      expect(result).toHaveProperty('total', 3);
      expect(result).toHaveProperty('online', 1);
      expect(result).toHaveProperty('busy', 1);
      expect(result).toHaveProperty('free', 1);
      expect(result).toHaveProperty('forwarders', 1);
    });
  });

  describe('readCidaConfig', () => {
    it('should read local config file successfully', async () => {
      const result = await service.readCidaConfig(false);
      expect(result).toBeDefined();
    });

    it('should read remote config file successfully', async () => {
      const result = await service.readCidaConfig(true);
      expect(result).toBeDefined();
    });
  });

  describe('changeCidaConfig', () => {
    it('should transform config with device info', () => {
      const cidaConfig = {
        deploy: [
          {
            localdevice: {},
          },
        ],
        test: {
          testlist: {
            selector: {},
          },
        },
      };
      const deviceSn = 'SN123';
      const deviceIp = '192.168.1.1';
      const testCases = ['test1', 'test2'];

      const result = service.changeCidaConfig(
        cidaConfig,
        false,
        deviceSn,
        deviceIp,
        testCases,
        false,
        '',
        ''
      );

      expect(result.deploy[0].localdevice.sn).toBe(deviceSn);
      expect(result.deploy[0].localdevice.ip).toBe(deviceIp);
      expect(result.test.testlist.selector.ulist).toEqual(testCases);
    });

    it('should handle remote config with flash options', () => {
      const cidaConfig = {
        deploy: [{}],
        build: [{}],
        test: {},
      };
      const deviceSn = 'SN123';
      const deviceIp = '192.168.1.1';
      const testCases = ['test1'];
      const enableFlash = true;
      const imageUrl = 'http://example.com/image.bin';
      const hmTestBranch = 'main';

      const result = service.changeCidaConfig(
        cidaConfig,
        true,
        deviceSn,
        deviceIp,
        testCases,
        enableFlash,
        imageUrl,
        hmTestBranch
      );

      expect(result.deploy[0].update_image).toBe('y');
      expect(result.build[0].channel.shared_url).toBe(imageUrl);
      expect(result.test.coderepo.branch).toBe(hmTestBranch);
    });

    it('should handle config without deploy array', () => {
      const cidaConfig = {};
      const result = service.changeCidaConfig(
        cidaConfig,
        false,
        'SN123',
        '192.168.1.1',
        ['test1'],
        false,
        '',
        ''
      );

      expect(result).toBeDefined();
    });
  });

  describe('submitTask with CIDA type', () => {
    it('should process CIDA task successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const task = {
        taskId: 'task_1',
        test_type: 'KERNEL_FUNC',
        device_sn: 'SN123',
        device_ip: '192.168.1.1',
        test_cases: ['test1'],
        is_remote: false,
      };

      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });
      jest.spyOn(service, 'readCidaConfig').mockResolvedValue({});
      jest.spyOn(service, 'sendRequestToSupertest').mockResolvedValue({
        data: { msg: 'super_task_1' },
      });

      const result = await service.submitTask(forwarderId, task);

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('submitTask with CONSIST type', () => {
    it('should process CONSIST task successfully', async () => {
      const forwarderId = 'test-forwarder-1';
      const task = {
        taskId: 'task_1',
        test_type: 'KERNEL_STABILITY',
        device_sn: 'SN123',
        device_ip: '192.168.1.1',
        test_cases: ['test1'],
        commands: ['suite1/test1'],
        run_duration: 60,
      };

      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      const mockAxios = require('axios');
      mockAxios.default.post = jest.fn().mockResolvedValue({
        status: 200,
        data: { success: true },
      });

      const result = await service.submitTask(forwarderId, task);

      expect(result).toBeDefined();
    }, 10000);
  });

  describe('stopTask with forwarder', () => {
    it('should stop task successfully with forwarder', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'task_1';

      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      const mockAxios = require('axios');
      mockAxios.default.post = jest.fn().mockResolvedValue({
        status: 200,
        data: { success: true },
      });

      const result = await service.stopTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('pauseTask with forwarder', () => {
    it('should pause task successfully with forwarder', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'task_1';

      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      const mockAxios = require('axios');
      mockAxios.default.post = jest.fn().mockResolvedValue({
        status: 200,
        data: { success: true },
      });

      const result = await service.pauseTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('resumeTask with forwarder', () => {
    it('should resume task successfully with forwarder', async () => {
      const forwarderId = 'test-forwarder-1';
      const taskId = 'task_1';

      jest.spyOn(service, 'getForwarderById').mockResolvedValue({
        forwarder_id: forwarderId,
        supertest_port: 48515,
        host: 'localhost',
      });

      const mockAxios = require('axios');
      mockAxios.default.post = jest.fn().mockResolvedValue({
        status: 200,
        data: { success: true },
      });

      const result = await service.resumeTask(forwarderId, taskId);

      expect(result).toHaveProperty('success', true);
    });
  });
});
