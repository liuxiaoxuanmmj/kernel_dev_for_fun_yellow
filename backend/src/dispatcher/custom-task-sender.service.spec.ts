import { Test, TestingModule } from '@nestjs/testing';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { ForwarderService } from './forwarder.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';
import { ExternalServiceClient } from './external-service.client';

describe('CustomTaskSenderService', () => {
  let service: CustomTaskSenderService;
  let forwarderService: jest.Mocked<ForwarderService>;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceStatusService: jest.Mocked<DeviceStatusService>;
  let externalServiceClient: jest.Mocked<ExternalServiceClient>;

  beforeEach(async () => {
    const mockForwarderService = {
      selectForwarder: jest.fn(),
      submitTask: jest.fn(),
      stopTask: jest.fn(),
      pauseTask: jest.fn(),
      resumeTask: jest.fn(),
      readCidaConfig: jest.fn(),
      changeCidaConfig: jest.fn(),
      sendRequestToSupertest: jest.fn(),
    };

    const mockTaskStatusService = {
      create: jest.fn(),
      update: jest.fn(),
      findOne: jest.fn(),
    };

    const mockDeviceStatusService = {
      markDeviceBusy: jest.fn(),
      markDeviceFree: jest.fn(),
    };

    const mockExternalServiceClient = {
      forwardToDeviceService: jest.fn().mockResolvedValue({ data: {} }),
      getDevicePoolFromMaster: jest.fn().mockResolvedValue({ total_devices: 0, total_available: 0, devices: [] }),
      submitTaskToMaster: jest.fn().mockResolvedValue({ task_id: 'master_task_1', device_id: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomTaskSenderService,
        {
          provide: ForwarderService,
          useValue: mockForwarderService,
        },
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
      ],
    }).compile();

    service = module.get<CustomTaskSenderService>(CustomTaskSenderService);
    forwarderService = module.get<ForwarderService>(ForwarderService) as jest.Mocked<ForwarderService>;
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
    deviceStatusService = module.get<DeviceStatusService>(DeviceStatusService) as jest.Mocked<DeviceStatusService>;
    externalServiceClient = module.get<ExternalServiceClient>(ExternalServiceClient) as jest.Mocked<ExternalServiceClient>;
  });

  describe('submitCustomTask', () => {
    it('should submit task successfully', async () => {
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

      externalServiceClient.submitTaskToMaster.mockResolvedValue({ task_id: 'master_task_1', device_id: 1 });
      taskStatusService.create.mockResolvedValue({ id: 1, taskId: 'task_1' });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(result.task_id).toBeDefined();
      expect(taskStatusService.create).toHaveBeenCalled();
    });

    it('should return error when submit task fails', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'CIDA',
        isRemote: true,
      };

      externalServiceClient.submitTaskToMaster.mockRejectedValue(new Error('Service unavailable'));

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(false);
      expect(result.message).toContain('提交任务失败');
    });
  });

  describe('stopTask', () => {
    it('should stop task successfully', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        deviceIp: '192.168.1.1',
        deviceSn: 'SN123',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      forwarderService.stopTask.mockResolvedValue({ success: true });
      taskStatusService.update.mockResolvedValue({ taskId, status: 'CANCELLED' });

      const result = await service.stopTask(taskId);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Task stopped');
      expect(taskStatusService.update).toHaveBeenCalledWith(taskId, {
        status: 'CANCELLED',
        completedAt: expect.any(Date),
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.stopTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });
  });

  describe('pauseTask', () => {
    it('should pause task successfully', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'RUNNING',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      forwarderService.pauseTask.mockResolvedValue({ success: true });
      taskStatusService.update.mockResolvedValue({ taskId, status: 'PAUSED' });

      const result = await service.pauseTask(taskId);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Task paused');
      expect(taskStatusService.update).toHaveBeenCalledWith(taskId, {
        status: 'PAUSED',
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.pauseTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });

    it('should return error when task is not running', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'PAUSED',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.pauseTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task is not running');
    });
  });

  describe('resumeTask', () => {
    it('should resume task successfully', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'PAUSED',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      forwarderService.resumeTask.mockResolvedValue({ success: true });
      taskStatusService.update.mockResolvedValue({ taskId, status: 'RUNNING' });

      const result = await service.resumeTask(taskId);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Task resumed');
      expect(taskStatusService.update).toHaveBeenCalledWith(taskId, {
        status: 'RUNNING',
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.resumeTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });

    it('should return error when task is not paused', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'RUNNING',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.resumeTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task is not paused');
    });
  });

  describe('getStressStatus', () => {
    it('should return task status', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'RUNNING',
        progress: 50,
        currentTest: 'test_1',
        message: 'Running test 1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.getStressStatus(taskId);

      expect(result.success).toBe(true);
      expect(result.taskId).toBe(taskId);
      expect(result.status).toBe('RUNNING');
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.getStressStatus(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });
  });

  describe('getStressLog', () => {
    it('should return stress log for a task', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'RUNNING',
        logLink: 'http://log.example.com/task_1.log',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);

      const result = await service.getStressLog(taskId);

      expect(result.success).toBe(true);
      expect(result.logLink).toBe('http://log.example.com/task_1.log');
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.getStressLog(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });
  });

  describe('stopStressTask', () => {
    it('should stop stress task successfully', async () => {
      const taskId = 'task_1';
      const taskStatus = {
        taskId,
        status: 'RUNNING',
        deviceIp: '192.168.1.1',
        deviceSn: 'SN123',
        forwarder: 'forwarder_1',
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      forwarderService.stopTask.mockResolvedValue({ success: true });
      taskStatusService.update.mockResolvedValue({ taskId, status: 'CANCELLED' });

      const result = await service.stopStressTask(taskId);

      expect(result.success).toBe(true);
      expect(taskStatusService.update).toHaveBeenCalledWith(taskId, {
        status: 'CANCELLED',
        completedAt: expect.any(Date),
      });
    });

    it('should return error when task not found', async () => {
      const taskId = 'non_existent_task';
      taskStatusService.findOne.mockResolvedValue(null);

      const result = await service.stopStressTask(taskId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Task not found');
    });
  });

  describe('submitCustomTask with flash options', () => {
    it('should submit task with flash options', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1'],
        testType: 'CIDA',
        isRemote: true,
        enableFlash: true,
        imageUrl: 'http://example.com/image.bin',
        hmTestBranch: 'main',
      };

      taskStatusService.create.mockResolvedValue({ taskId: 'task_1' });
      taskStatusService.update.mockResolvedValue({ taskId: 'task_1', status: 'RUNNING' });
      forwarderService.selectForwarder.mockResolvedValue({
        forwarder_id: 'forwarder_1',
        host: 'localhost',
        port: 8080,
      } as any);
      forwarderService.submitTask.mockResolvedValue({ success: true, taskId: 'task_1' });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
    });
  });

  describe('submitCustomTask with run duration', () => {
    it('should submit task with run duration', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1'],
        testType: 'HULK',
        isRemote: false,
        runDuration: 3600,
      };

      taskStatusService.create.mockResolvedValue({ taskId: 'task_1' });
      taskStatusService.update.mockResolvedValue({ taskId: 'task_1', status: 'RUNNING' });
      forwarderService.readCidaConfig.mockResolvedValue({});
      forwarderService.changeCidaConfig.mockReturnValue({});
      forwarderService.sendRequestToSupertest.mockResolvedValue({
        data: { msg: 'supertest_task_1' },
      });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
    });
  });
});
