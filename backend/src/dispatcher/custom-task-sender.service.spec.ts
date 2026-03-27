import { Test, TestingModule } from '@nestjs/testing';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { ForwarderService } from './forwarder.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';

describe('CustomTaskSenderService', () => {
  let service: CustomTaskSenderService;
  let forwarderService: jest.Mocked<ForwarderService>;
  let taskStatusService: jest.Mocked<TaskStatusService>;
  let deviceStatusService: jest.Mocked<DeviceStatusService>;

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
      ],
    }).compile();

    service = module.get<CustomTaskSenderService>(CustomTaskSenderService);
    forwarderService = module.get<ForwarderService>(ForwarderService) as jest.Mocked<ForwarderService>;
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
    deviceStatusService = module.get<DeviceStatusService>(DeviceStatusService) as jest.Mocked<DeviceStatusService>;
  });

  describe('submitCustomTask', () => {
    it('should submit local task successfully without checking forwarder', async () => {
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

      taskStatusService.create.mockResolvedValue({ taskId: 'task_1' });
      taskStatusService.update.mockResolvedValue({ taskId: 'task_1', status: 'RUNNING' });
      forwarderService.readCidaConfig.mockResolvedValue({});
      forwarderService.changeCidaConfig.mockReturnValue({});
      forwarderService.sendRequestToSupertest.mockResolvedValue({
        data: { msg: 'supertest_task_1' }
      });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(result.task_id).toBeDefined();
      expect(forwarderService.selectForwarder).not.toHaveBeenCalled();
      expect(taskStatusService.create).toHaveBeenCalled();
      expect(taskStatusService.update).toHaveBeenCalled();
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

      const mockForwarder = {
        forwarder_id: 'forwarder_1',
        host: 'localhost',
        port: 8080,
      };

      forwarderService.selectForwarder.mockResolvedValue(mockForwarder as any);
      forwarderService.submitTask.mockResolvedValue({ success: true, message: 'Task submitted' });
      taskStatusService.create.mockResolvedValue({ taskId: 'task_1' });
      taskStatusService.update.mockResolvedValue({ taskId: 'task_1', status: 'RUNNING' });

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(true);
      expect(result.task_id).toBeDefined();
      expect(forwarderService.selectForwarder).toHaveBeenCalledWith(taskData);
      expect(taskStatusService.create).toHaveBeenCalled();
      expect(taskStatusService.update).toHaveBeenCalled();
    });

    it('should return error when no forwarder found for remote task', async () => {
      const taskData = {
        id: 'task_1',
        deviceId: 'test_device',
        deviceSn: 'SN123',
        deviceIp: '192.168.1.1',
        testCases: ['test1', 'test2'],
        testType: 'CIDA',
        isRemote: true,
      };

      forwarderService.selectForwarder.mockResolvedValue(null);

      const result = await service.submitCustomTask(taskData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('No available forwarder found');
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
