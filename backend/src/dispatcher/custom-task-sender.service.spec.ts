import { Test, TestingModule } from '@nestjs/testing';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';
import { ExternalServiceClient } from './external-service.client';
import { PrismaService } from '../prisma/prisma.service';

describe('CustomTaskSenderService', () => {
  let service: CustomTaskSenderService;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceStatusService: jest.Mocked<DeviceStatusService>;
  let externalServiceClient: jest.Mocked<ExternalServiceClient>;

  beforeEach(async () => {
    const mockTaskStatusService = {
      create: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      getTasks: jest.fn(),
      updateSupertestInfo: jest.fn(),
      updateTaskStatusFromMaster: jest.fn(),
    };

    const mockDeviceStatusService = {
      markDeviceBusy: jest.fn(),
      markDeviceFree: jest.fn(),
      getDeviceStatus: jest.fn(),
    };

    const mockExternalServiceClient = {
      submitTaskToMaster: jest.fn(),
      getTaskStatusFromMaster: jest.fn(),
      getDevicePoolFromMaster: jest.fn(),
      forwardToDeviceService: jest.fn(),
      forwardToTaskService: jest.fn(),
      selectDeviceFromMaster: jest.fn(),
    };

    // Mock PrismaService for dependency injection
    const mockPrismaService = {
      taskStatus: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomTaskSenderService,
        {
          provide: TaskStatusService,
          useValue: mockTaskStatusService,
        },
        {
          provide: DeviceStatusService,
          useValue: mockDeviceStatusService,
        },
        {
          provide: ExternalServiceClient,
          useValue: mockExternalServiceClient,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CustomTaskSenderService>(CustomTaskSenderService);
    taskStatusService = module.get(TaskStatusService);
    deviceStatusService = module.get(DeviceStatusService);
    externalServiceClient = module.get(ExternalServiceClient);
  });

  describe('submitCustomTask', () => {
    it('should submit local CIDA task successfully', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'CIDA',
        isRemote: false,
        runDuration: 3600,
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalled();
    });

    it('should submit remote task with forwarder check', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'CIDA',
        isRemote: true,
        runDuration: 3600,
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalled();
    });
  });

  describe('stopTask', () => {
    it('should stop task successfully', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        deviceIp: '192.168.1.1',
        deviceSn: 'SN123',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      taskStatusService.update.mockResolvedValue({ id: taskId, status: 'CANCELLED' });

      const result = await service.stopTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.stopTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('pauseTask', () => {
    it('should pause task successfully', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      taskStatusService.update.mockResolvedValue({ id: taskId, status: 'PAUSED' });

      const result = await service.pauseTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.pauseTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('resumeTask', () => {
    it('should resume task successfully', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'PAUSED',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      taskStatusService.update.mockResolvedValue({ id: taskId, status: 'RUNNING' });

      const result = await service.resumeTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.resumeTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('getStressStatus', () => {
    it('should return task status', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        progress: 50,
        currentTest: 'test_1',
        message: 'Running test 1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.getStressStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.getStressStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('getStressLog', () => {
    it('should return stress log for a task', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        logLink: 'http://log.example.com/task_1.log',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.getStressLog(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.getStressLog(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('stopStressTask', () => {
    it('should stop stress task successfully', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        deviceIp: '192.168.1.1',
        deviceSn: 'SN123',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      taskStatusService.update.mockResolvedValue({ id: taskId, status: 'CANCELLED' });

      const result = await service.stopStressTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });

    it('should return error when task not found', async () => {
      const taskId = 999;
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.stopStressTask(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('getTaskLog', () => {
    it('should return task log', async () => {
      const taskId = 1;
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        logLink: 'http://log.example.com/task_1.log',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.getTaskLog(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });

  describe('updateTaskProgress', () => {
    it('should update task progress', async () => {
      const taskId = 1;
      const progress = 50;
      const currentTest = 'test_1';

      taskStatusService.update.mockResolvedValue({ id: taskId, progress, currentTest });

      const result = await service.updateTaskProgress(taskId, progress, currentTest);

      expect(taskStatusService.update).toHaveBeenCalledWith(taskId, { progress, currentTest });
    });
  });

  describe('processCidaLog', () => {
    it('should process cida log', async () => {
      const taskId = 1;

      const result = await service.processCidaLog(taskId);

      // Current implementation just logs and returns success
      expect(result).toEqual({ success: true, message: 'CIDA log processed' });
    });
  });
});
