import { Test, TestingModule } from '@nestjs/testing';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';
import { ExternalServiceClient } from './external-service.client';
import { ExternalServiceClient } from './external-service.client';

describe('CustomTaskSenderService', () => {
  let service: CustomTaskSenderService;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceStatusService: jest.Mocked<DeviceStatusService>;
  let externalServiceClient: jest.Mocked<ExternalServiceClient>;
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
          provide: ExternalServiceClient,
          useValue: mockExternalServiceClient,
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

  describe('buildCommand', () => {
    it('should build command for CIDA test type', () => {
      const testType = 'CIDE';
      const testCase = 'test_case';
      const result = service.buildCommand(testType, testCase);
      expect(result).toBe('cide run test_case');
    });

    it('should build command for HULK test type', () => {
      const testType = 'HULK';
      const testCase = 'test_case';
      const result = service.buildCommand(testType, testCase);
      expect(result).toBe('hulk --test test_case');
    });

    it('should build default command for unknown test type', () => {
      const testType = 'UNKNOWN';
      const testCase = 'test_case';
      const result = service.buildCommand(testType, testCase);
      expect(result).toBe('test test_case');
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

  describe('analyzeLogContent', () => {
    it('should analyze log content and return test case statuses', async () => {
      const logContent = `
[2024-01-01 10:00:00] RUNNING: suite1/test-case-1
[2024-01-01 10:00:01] Testcase test-case-1 run Pass
[2024-01-01 10:00:02] RUNNING: suite1/test-case-2
[2024-01-01 10:00:03] Testcase test-case-2 run Failed
[2024-01-01 10:00:04] Execute finished, pass: 1, fail: 1
`;
      const testCases = ['suite1/test-case-1', 'suite1/test-case-2'];

      const result = await service.analyzeLogContent(logContent, testCases);

      expect(result.status).toBe('COMPLETED');
      expect(result.passed).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.progress).toBe(100);
      expect(result.testCaseStatuses).toHaveLength(2);
      expect(result.testCaseStatuses[0].status).toBe('passed');
      expect(result.testCaseStatuses[1].status).toBe('failed');
    });

    it('should handle log with extra content before and after', async () => {
      const logContent = `
[INFO] 2024-01-01 10:00:00 - Starting test execution
[DEBUG] RUNNING: suite1/test-case-1
[INFO] Testcase test-case-1 run Pass
[WARN] Test completed
`;
      const testCases = ['suite1/test-case-1'];

      const result = await service.analyzeLogContent(logContent, testCases);

      expect(result.testCaseStatuses).toHaveLength(1);
      expect(result.testCaseStatuses[0].status).toBe('passed');
    });

    it('should detect test failure', async () => {
      const logContent = `
[2024-01-01 10:00:00] RUNNING: suite1/test-case-1
[2024-01-01 10:00:01] TEST FAILED
`;
      const testCases = ['suite1/test-case-1'];

      const result = await service.analyzeLogContent(logContent, testCases);

      expect(result.status).toBe('FAILED');
    });

    it('should return pending status for test cases not in log', async () => {
      const logContent = `
[2024-01-01 10:00:00] Starting test execution
`;
      const testCases = ['suite1/test-case-1', 'suite1/test-case-2'];

      const result = await service.analyzeLogContent(logContent, testCases);

      expect(result.status).toBe('RUNNING');
      expect(result.testCaseStatuses).toHaveLength(2);
      expect(result.testCaseStatuses[0].status).toBe('pending');
      expect(result.testCaseStatuses[1].status).toBe('pending');
    });

    it('should calculate progress correctly', async () => {
      const logContent = `
[2024-01-01 10:00:00] RUNNING: suite1/test-case-1
[2024-01-01 10:00:01] Testcase test-case-1 run Pass
`;
      const testCases = ['suite1/test-case-1', 'suite1/test-case-2', 'suite1/test-case-3', 'suite1/test-case-4'];

      const result = await service.analyzeLogContent(logContent, testCases);

      expect(result.progress).toBe(25);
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
      const taskStatus = {
        id: taskId,
        status: 'RUNNING',
        supertestTaskId: 'super_1',
        test_cases: ['test1'],
      };

      taskStatusService.findOne.mockResolvedValue(taskStatus as any);
      taskStatusService.update.mockResolvedValue({ id: taskId, status: 'COMPLETED' });

      const result = await service.processCidaLog(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
    });
  });
});
