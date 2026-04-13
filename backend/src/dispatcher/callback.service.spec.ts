import { Test, TestingModule } from '@nestjs/testing';
import { CallbackService } from './callback.service';
import { TaskStatusService } from './task-status.service';
import { DeviceSyncService } from './device-sync.service';

describe('CallbackService', () => {
  let service: CallbackService;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceSyncService: jest.Mocked<DeviceSyncService>;

  beforeEach(async () => {
    const mockTaskStatusService = {
      findOne: jest.fn(),
      findByTaskId: jest.fn(),
      update: jest.fn(),
    };

    const mockDeviceSyncService = {
      syncDeviceFromCallback: jest.fn(),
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
      ],
    }).compile();

    service = module.get<CallbackService>(CallbackService);
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
    deviceSyncService = module.get<DeviceSyncService>(DeviceSyncService) as jest.Mocked<DeviceSyncService>;
  });

  describe('handleTaskCallback', () => {
    it('should handle task callback successfully', async () => {
      const taskId = 'task_1';
      const callbackData = {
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
      taskStatusService.update.mockResolvedValue({ ...mockTask, ...callbackData });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(result.message).toBe('回调处理成功');
      expect(taskStatusService.update).toHaveBeenCalledWith(mockTask.id, {
        status: 'RUNNING',
        progress: callbackData.progress,
        message: callbackData.message,
        currentTest: callbackData.currentTest,
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      const callbackData = {
        status: 'running',
      };

      taskStatusService.findByTaskId.mockResolvedValue(null);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });

    it('should update result and completedAt when task is completed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'completed',
        progress: 100,
        message: 'Task completed',
        result: { passed: 5, failed: 0 },
        logLink: 'http://log.example.com/task_1',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.update.mockResolvedValue({ ...mockTask, ...callbackData });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.update).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'COMPLETED',
          result: callbackData.result,
          completedAt: expect.any(String),
          logLink: callbackData.logLink,
        })
      );
    });

    it('should update result and completedAt when task is failed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'failed',
        progress: 60,
        message: 'Task failed',
        result: { passed: 3, failed: 2 },
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.update.mockResolvedValue({ ...mockTask, ...callbackData });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.update).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'FAILED',
          result: callbackData.result,
          completedAt: expect.any(String),
        })
      );
    });

    it('should update result and completedAt when task is cancelled', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'cancelled',
        progress: 30,
        message: 'Task cancelled by user',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.update.mockResolvedValue({ ...mockTask, ...callbackData });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.update).toHaveBeenCalledWith(
        mockTask.id,
        expect.objectContaining({
          status: 'CANCELLED',
          completedAt: expect.any(String),
        })
      );
    });

    it('should handle callback without optional fields', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'running',
      };

      const mockTask = {
        id: 1,
        taskId,
        status: 'PENDING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(mockTask);
      taskStatusService.update.mockResolvedValue({ ...mockTask, status: 'RUNNING' });

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(true);
      expect(taskStatusService.update).toHaveBeenCalledWith(mockTask.id, {
        status: 'RUNNING',
        progress: undefined,
        message: undefined,
        currentTest: undefined,
      });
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
