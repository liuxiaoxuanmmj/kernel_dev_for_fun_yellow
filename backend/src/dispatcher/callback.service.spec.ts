import { Test, TestingModule } from '@nestjs/testing';
import { CallbackService } from './callback.service';
import { TaskStatusService } from './task-status.service';

describe('CallbackService', () => {
  let service: CallbackService;
  let taskStatusService: jest.Mocked<TaskStatusService>;

  beforeEach(async () => {
    const mockTaskStatusService = {
      findOne: jest.fn(),
      findByTaskId: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CallbackService,
        {
          provide: TaskStatusService,
          useValue: mockTaskStatusService,
        },
      ],
    }).compile();

    service = module.get<CallbackService>(CallbackService);
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
  });

  describe('handleTaskCallback', () => {
    it('should handle task callback successfully', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'RUNNING',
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
      expect(result.message).toBe('Callback handled successfully');
      expect(taskStatusService.update).toHaveBeenCalledWith(mockTask.id, {
        status: callbackData.status,
        progress: callbackData.progress,
        message: callbackData.message,
        currentTest: callbackData.currentTest,
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      const callbackData = {
        status: 'RUNNING',
      };

      taskStatusService.findByTaskId.mockResolvedValue(null);

      const result = await service.handleTaskCallback(taskId, callbackData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });

    it('should update result and completedAt when task is completed', async () => {
      const taskId = 'task_1';
      const callbackData = {
        status: 'COMPLETED',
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
        status: 'FAILED',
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
        status: 'CANCELLED',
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
        status: 'RUNNING',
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
    it('should handle device callback successfully', () => {
      const deviceId = 'device_1';
      const callbackData = {
        status: 'online',
        lastHeartbeat: new Date().toISOString(),
      };

      const result = service.handleDeviceCallback(deviceId, callbackData);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Device callback handled successfully');
    });

    it('should handle device callback with error status', () => {
      const deviceId = 'device_1';
      const callbackData = {
        status: 'error',
        errorMessage: 'Device connection lost',
      };

      const result = service.handleDeviceCallback(deviceId, callbackData);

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
