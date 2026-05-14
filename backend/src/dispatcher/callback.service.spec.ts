import { Test, TestingModule } from '@nestjs/testing';
import { CallbackService } from './callback.service';
import { TaskStatusService } from './task-status.service';
import { DeviceSyncService } from './device-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { StatisticsService } from './statistics.service';

describe('CallbackService', () => {
  let service: CallbackService;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceSyncService: jest.Mocked<DeviceSyncService>;
  let statisticsService: jest.Mocked<StatisticsService>;

  beforeEach(async () => {
    const mockTaskStatusService = {
      findOne: jest.fn(),
      findByTaskId: jest.fn(),
      syncTaskStatus: jest.fn(),
    };

    const mockDeviceSyncService = {
      syncDeviceFromCallback: jest.fn(),
    };

    const mockPrismaService = {};

    const mockStatisticsService = {
      getConsistStatistics: jest.fn(),
      clearStatisticsCache: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CallbackService,
        {
          provide: TaskStatusService,
          useValue: mockTaskStatusService,
        },
        {
          provide: DeviceSyncService,
          useValue: mockDeviceSyncService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: StatisticsService,
          useValue: mockStatisticsService,
        },
      ],
    }).compile();

    service = module.get<CallbackService>(CallbackService);
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
    deviceSyncService = module.get<DeviceSyncService>(DeviceSyncService) as jest.Mocked<DeviceSyncService>;
    statisticsService = module.get<StatisticsService>(StatisticsService) as jest.Mocked<StatisticsService>;
  });

  describe('handleTaskCallback', () => {
    it('should handle task callback successfully', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'running',
        progress: 50,
        message: 'Task is running',
        currentTest: 'test_case_1',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'PENDING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'RUNNING' });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(result.message).toBe('回调处理成功');
      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'running',
          progress: callbackData.progress,
          message: callbackData.message,
          currentTest: callbackData.currentTest,
        })
      );
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      const callbackData = {
        taskId: 'non_existent_task',
        status: 'running',
      };

      taskStatusService.findByTaskId.mockResolvedValue(null);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });

    it('should pass result and logLink when task is completed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'completed',
        progress: 100,
        message: 'Task completed',
        result: { passed: 5, failed: 0, total: 5 },
        logLink: 'http://log.example.com/task_1',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'COMPLETED' });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'completed',
          result: callbackData.result,
          logLink: callbackData.logLink,
        })
      );
    });

    it('should pass result when task is failed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'failed',
        progress: 60,
        message: 'Task failed',
        result: { passed: 3, failed: 2, total: 5 },
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'FAILED' });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'failed',
          result: callbackData.result,
        })
      );
    });

    it('should handle callback without optional fields', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'running',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'PENDING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'RUNNING' });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'running',
        })
      );
    });

    it('should sync device info when deviceInfo is provided', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'running',
        deviceInfo: {
          deviceSn: 'SN001',
          deviceModel: 'Model-X',
          status: 'online',
        },
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'PENDING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'RUNNING' });
      deviceSyncService.syncDeviceFromCallback.mockResolvedValue(true);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(deviceSyncService.syncDeviceFromCallback).toHaveBeenCalledWith(callbackData.deviceInfo);
    });

    it('should call statistics service when task is completed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'completed',
        progress: 100,
        message: 'Task completed',
        result: { passed: 5, failed: 0, total: 5 },
        logLink: 'http://log.example.com/task_1',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'COMPLETED' });
      statisticsService.clearStatisticsCache.mockResolvedValue();
      statisticsService.getConsistStatistics.mockResolvedValue(null);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(statisticsService.clearStatisticsCache).toHaveBeenCalledWith(mockTask.id);
      expect(statisticsService.getConsistStatistics).toHaveBeenCalledWith(mockTask.id);
    });

    it('should call statistics service when task is failed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        taskId: 'task_1',
        status: 'failed',
        progress: 60,
        message: 'Task failed',
        result: { passed: 3, failed: 2, total: 5 },
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.syncTaskStatus.mockResolvedValue({ ...mockTask, status: 'FAILED' });
      statisticsService.clearStatisticsCache.mockResolvedValue();
      statisticsService.getConsistStatistics.mockResolvedValue(null);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(statisticsService.clearStatisticsCache).toHaveBeenCalledWith(mockTask.id);
      expect(statisticsService.getConsistStatistics).toHaveBeenCalledWith(mockTask.id);
    });
  });

  describe('handleDeviceCallback', () => {
    it('should handle device callback successfully', async () => {
      const callbackData = {
        deviceSn: 'device_1',
        status: 'online',
        lastHeartbeat: new Date().toISOString(),
      };

      deviceSyncService.syncDeviceFromCallback.mockResolvedValue(true);

      const result = await service.handleDeviceCallback(callbackData);

      expect(result.success).toBe(true);
      expect(result.message).toBe('设备状态更新成功');
    });

    it('should handle device callback with error status', async () => {
      const callbackData = {
        deviceSn: 'device_1',
        status: 'error',
        errorMessage: 'Device connection lost',
      };

      deviceSyncService.syncDeviceFromCallback.mockResolvedValue(true);
      const result = await service.handleDeviceCallback(callbackData);

      expect(result.success).toBe(true);
    });
  });

  describe('handleForwarderCallback', () => {
    it('should handle forwarder callback successfully', () => {
      const forwarderId = 'forwarder_1';
      const callbackData = {
        status: 'online',
        lastHeartbeat: new Date().toISOString(),
        devices: [
          { device_id: 'device_1', status: 'online' },
          { device_id: 'device_2', status: 'busy' },
        ],
      };

      const result = service.handleForwarderCallback(forwarderId, callbackData);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Forwarder callback handled successfully');
    });

    it('should handle forwarder offline callback', () => {
      const forwarderId = 'forwarder_1';
      const callbackData = {
        status: 'offline',
        reason: 'Maintenance',
      };

      const result = service.handleForwarderCallback(forwarderId, callbackData);

      expect(result.success).toBe(true);
    });
  });
});
