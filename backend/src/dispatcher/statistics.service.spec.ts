import { Test, TestingModule } from '@nestjs/testing';
import { StatisticsService, ConsistStatistics } from './statistics.service';
import { RedisService } from '../redis/redis.service';
import { TaskStatusService } from './task-status.service';
import { LogReaderService } from '../tasks/log-reader.service';
import { DataSyncService } from './data-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';

jest.mock('fs');

describe('StatisticsService', () => {
  let service: StatisticsService;
  let redisService: jest.Mocked<RedisService>;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let logReaderService: jest.Mocked<LogReaderService>;
  let dataSyncService: jest.Mocked<DataSyncService>;
  let prismaService: jest.Mocked<PrismaService>;
  let redisClient: {
    get: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  const mockTask = {
    task_id: 123,
    test_type: 'KERNEL_STABILITY',
    deviceSn: 'SN123',
    deviceIp: '192.168.1.1',
    created_at: new Date('2024-03-19T10:00:00Z'),
    status: 'RUNNING',
  };

  const mockStatistics: ConsistStatistics = {
    panicCount: 2,
    anomalyCount: 5,
    fsckCount: 3,
    consistencyCount: 1,
    powerOffCount: 2,
    totalFailures: 6,
    dataConsistencyStatus: '正常',
    fsckMaxTime: 120,
    runningTime: 3600,
    lastUpdated: '2024-03-19T11:00:00Z',
  };

  beforeEach(async () => {
    redisClient = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };

    const mockRedisService = {
      getClient: jest.fn().mockReturnValue(redisClient),
    };

    const mockTaskStatusService = {
      findOne: jest.fn().mockResolvedValue(mockTask),
    };

    const mockLogReaderService = {
      readLogFile: jest.fn().mockResolvedValue({
        success: true,
        content: '',
      }),
    };

    const mockDataSyncService = {
      formatTaskForResponse: jest.fn().mockReturnValue({}),
    };

    const mockPrismaService = {
      testCase: {
        findFirst: jest.fn().mockResolvedValue({ id: 1 }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StatisticsService,
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
        {
          provide: TaskStatusService,
          useValue: mockTaskStatusService,
        },
        {
          provide: LogReaderService,
          useValue: mockLogReaderService,
        },
        {
          provide: DataSyncService,
          useValue: mockDataSyncService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<StatisticsService>(StatisticsService);
    redisService = module.get<RedisService>(RedisService) as jest.Mocked<RedisService>;
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
    logReaderService = module.get<LogReaderService>(LogReaderService) as jest.Mocked<LogReaderService>;
    dataSyncService = module.get<DataSyncService>(DataSyncService) as jest.Mocked<DataSyncService>;
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
  });

  describe('getConsistStatistics', () => {
    it('should return cached statistics if available', async () => {
      const cachedData = JSON.stringify(mockStatistics);
      redisClient.get.mockResolvedValue(cachedData);

      const result = await service.getConsistStatistics(123);

      expect(result).toEqual(mockStatistics);
      expect(taskStatusService.findOne).not.toHaveBeenCalled();
    });

    it('should return null if task not found', async () => {
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.getConsistStatistics(999);

      expect(result).toBeNull();
    });

    it('should return null if task is not CONSIST type', async () => {
      taskStatusService.findOne.mockResolvedValue({
        ...mockTask,
        test_type: 'kernel-func',
      });

      const result = await service.getConsistStatistics(123);

      expect(result).toBeNull();
    });

    it('should return null if device_sn is missing', async () => {
      taskStatusService.findOne.mockResolvedValue({
        ...mockTask,
        deviceSn: null,
      });

      const result = await service.getConsistStatistics(123);

      expect(result).toBeNull();
    });

    it('should return default statistics if log file not found', async () => {
      logReaderService.readLogFile.mockResolvedValue({
        success: false,
        error: 'File not found',
      });

      const result = await service.getConsistStatistics(123);

      expect(result).not.toBeNull();
      expect(result?.dataConsistencyStatus).toBe('未知');
      expect(result?.panicCount).toBe(0);
    });

    it('should parse statistics log correctly', async () => {
      const logContent = JSON.stringify({
        异常统计: {
          panic次数: 3,
          anomaly次数: 7,
          fsck次数: 2,
          内核压测状态: '正常',
          fsck最长时间: 150,
        },
        运行时长: 7200,
      });

      logReaderService.readLogFile.mockResolvedValue({
        success: true,
        content: logContent,
      });

      const result = await service.getConsistStatistics(123);

      expect(result).not.toBeNull();
      expect(result?.panicCount).toBe(3);
      expect(result?.anomalyCount).toBe(7);
      expect(result?.fsckCount).toBe(2);
      expect(result?.dataConsistencyStatus).toBe('正常');
      expect(result?.fsckMaxTime).toBe(150);
      expect(result?.runningTime).toBe(7200);
    });

    it('should cache statistics after fetching', async () => {
      logReaderService.readLogFile.mockResolvedValue({
        success: false,
        error: 'File not found',
      });

      await service.getConsistStatistics(123);

      expect(redisClient.set).toHaveBeenCalledWith(
        expect.stringContaining('consist:statistics:123'),
        expect.any(String),
        'EX',
        30
      );
    });
  });

  describe('clearStatisticsCache', () => {
    it('should clear cache successfully', async () => {
      await service.clearStatisticsCache(123);

      expect(redisClient.del).toHaveBeenCalledWith(
        'consist:statistics:123'
      );
    });

    it('should handle errors gracefully', async () => {
      redisClient.del.mockRejectedValue(new Error('Redis error'));

      await expect(service.clearStatisticsCache(123)).resolves.not.toThrow();
    });
  });

  describe('formatPullTime', () => {
    it('should format date correctly', async () => {
      const date = new Date('2024-03-19T17:09:49Z');
      taskStatusService.findOne.mockResolvedValue({
        ...mockTask,
        created_at: date,
      });
      logReaderService.readLogFile.mockResolvedValue({
        success: false,
        error: 'File not found',
      });

      await service.getConsistStatistics(123);

      expect(logReaderService.readLogFile).toHaveBeenCalledWith(
        expect.stringMatching(/\/shared2\/device_test_log\/log\/SN123\/\d{14}\/monitor\/statistics\.log/)
      );
    });
  });

  describe('parseLogContent', () => {
    it('should handle JSON content correctly', async () => {
      const logContent = JSON.stringify({
        异常统计: {
          panic次数: 1,
          anomaly次数: 2,
          fsck次数: 3,
          内核压测状态: '异常',
          fsck最长时间: 200,
        },
        运行时长: 1000,
      });

      logReaderService.readLogFile.mockResolvedValue({
        success: true,
        content: logContent,
      });

      const result = await service.getConsistStatistics(123);

      expect(result?.panicCount).toBe(1);
      expect(result?.anomalyCount).toBe(2);
      expect(result?.fsckCount).toBe(3);
      expect(result?.dataConsistencyStatus).toBe('异常');
      expect(result?.fsckMaxTime).toBe(200);
      expect(result?.runningTime).toBe(1000);
    });

    it('should handle invalid JSON gracefully', async () => {
      const logContent = 'Invalid JSON line';

      logReaderService.readLogFile.mockResolvedValue({
        success: true,
        content: logContent,
      });

      const result = await service.getConsistStatistics(123);

      expect(result?.panicCount).toBe(0);
    });

    it('should handle empty log content', async () => {
      logReaderService.readLogFile.mockResolvedValue({
        success: true,
        content: '',
      });

      const result = await service.getConsistStatistics(123);

      expect(result).not.toBeNull();
      expect(result?.panicCount).toBe(0);
      expect(result?.dataConsistencyStatus).toBe('未知');
    });
  });

  describe('getDefaultStatistics', () => {
    it('should calculate running time from createdAt', async () => {
      const pastDate = new Date(Date.now() - 3600000);
      taskStatusService.findOne.mockResolvedValue({
        ...mockTask,
        created_at: pastDate,
      });
      logReaderService.readLogFile.mockResolvedValue({
        success: false,
        error: 'File not found',
      });

      const result = await service.getConsistStatistics(123);

      expect(result?.runningTime).toBeGreaterThanOrEqual(3600);
      expect(result?.runningTime).toBeLessThan(3700);
    });
  });
});
