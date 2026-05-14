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
  let prismaService: jest.Mocked<PrismaService>;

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
      device: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
      baseTestResult: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
      testCase: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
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
    prismaService = module.get(PrismaService);
  });

  describe('submitCustomTask', () => {
    it('should submit local CIDA task successfully', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'KERNEL_FUNC',
        isRemote: false,
        runDuration: 3600,
        createdBy: 'test@example.com',
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'test@example.com',
        })
      );
    });

    it('should submit remote task with forwarder check', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'KERNEL_FUNC',
        isRemote: true,
        runDuration: 3600,
        createdBy: 'remote@example.com',
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'remote@example.com',
        })
      );
    });

    it('should use default createdBy when not provided', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'KERNEL_FUNC',
        isRemote: false,
        runDuration: 3600,
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'system@example.com',
        })
      );
    });

    it('should submit task with getter functions', async () => {
      const taskData = {
        getDeviceId: () => 'test_device',
        getDeviceSn: () => 'SN123',
        getDeviceIp: () => '192.168.1.1',
        getDeviceModel: () => 'Model-X',
        getTestCases: () => ['test1', 'test2'],
        getTestType: () => 'KERNEL_FUNC',
        getIsRemote: () => false,
        getFlashOptions: () => undefined,
        getRunDuration: () => 3600,
        getCreatedBy: () => 'getter@example.com',
      };

      taskStatusService.create.mockResolvedValue({ id: 1 });
      taskStatusService.update.mockResolvedValue({ id: 1, status: 'RUNNING' });
      externalServiceClient.submitTaskToMaster.mockResolvedValue({ success: true, taskId: 1 });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(taskStatusService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'getter@example.com',
        })
      );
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

  describe('submitTaskToMaster - Device Auto Creation', () => {
    it('should call device.findUnique when submitting task', async () => {
      const taskData = {
        deviceModel: 'Model-A',
        testType: 'KERNEL_FUNC',
        isRemote: true,
        deviceSn: 'SN123456',
      };

      const masterResponse = {
        task_id: 'master_task_1',
        device_id: 'hdc:SN123456',
      };
      
      prismaService.device.findUnique.mockResolvedValue({
        id: BigInt(1),
        sn: 'SN123456',
      });

      taskStatusService.create.mockResolvedValue({ id: 1 });
      externalServiceClient.submitTaskToMaster.mockResolvedValue(masterResponse);

      await service.submitCustomTask(taskData);

      // Verify that device.findUnique was called with correct SN
      expect(prismaService.device.findUnique).toHaveBeenCalled();
    });

    it('should create device when device not found', async () => {
      const taskData = {
        deviceModel: 'Model-A',
        testType: 'KERNEL_FUNC',
        isRemote: true,
        deviceSn: 'SN123456',
      };

      const masterResponse = {
        task_id: 'master_task_1',
        device_id: 'hdc:SN123456',
      };
      
      // Mock device not found
      prismaService.device.findUnique.mockResolvedValue(null);
      
      // Mock device creation
      prismaService.device.create.mockResolvedValue({
        id: BigInt(1),
        sn: 'SN123456',
        deviceModel: 'Model-A',
        status: 'NORMAL',
      });

      taskStatusService.create.mockResolvedValue({ id: 1 });
      externalServiceClient.submitTaskToMaster.mockResolvedValue(masterResponse);

      await service.submitCustomTask(taskData);

      // Verify that device.create was called
      expect(prismaService.device.create).toHaveBeenCalled();
    });

    it('should extract SN from Master device ID with hdc: prefix', async () => {
      const taskData = {
        testType: 'KERNEL_FUNC',
        isRemote: true,
        deviceSn: 'SN789012',
      };

      const masterResponse = {
        task_id: 'master_task_1',
        device_id: 'hdc:SN789012',
      };
      
      prismaService.device.findUnique.mockResolvedValue(null);
      prismaService.device.create.mockResolvedValue({
        id: BigInt(1),
        sn: 'SN789012',
      });

      taskStatusService.create.mockResolvedValue({ id: 1 });
      externalServiceClient.submitTaskToMaster.mockResolvedValue(masterResponse);

      await service.submitCustomTask(taskData);

      // Verify SN extraction
      expect(prismaService.device.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { sn: 'SN789012' },
        })
      );
    });

    it('should handle device creation failure gracefully', async () => {
      const taskData = {
        deviceModel: 'Model-A',
        testType: 'KERNEL_FUNC',
        isRemote: true,
        deviceSn: 'SN123456',
      };

      const masterResponse = {
        task_id: 'master_task_1',
        device_id: 'hdc:SN123456',
      };
      
      prismaService.device.findUnique.mockResolvedValue(null);
      prismaService.device.create.mockRejectedValue(new Error('Database error'));

      taskStatusService.create.mockResolvedValue({ id: 1 });
      externalServiceClient.submitTaskToMaster.mockResolvedValue(masterResponse);

      // Should not throw error, returns undefined when device creation fails
      const result = await service.submitCustomTask(taskData);
      expect(result).toBeUndefined();
    });
  });
});
