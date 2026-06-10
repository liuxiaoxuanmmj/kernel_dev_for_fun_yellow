import { Test, TestingModule } from '@nestjs/testing';
import { DispatcherController } from './dispatcher.controller';
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { ForwarderService } from './forwarder.service';
import { CallbackService } from './callback.service';
import { DeviceService } from './device.service';
import { DeviceStatusService } from './device-status.service';
import { StatisticsService } from './statistics.service';
import { DevicePoolService } from './device-pool.service';
import { ExternalServiceClient } from './external-service.client';
import { DeviceSyncService } from './device-sync.service';
import { DataSyncService } from './data-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { DevicesService } from '../devices/devices.service';
import { CreateTestcaseDto } from './dto/create-testcase.dto';
import { UpdateTestcaseDto } from './dto/update-testcase.dto';
import { TaskCallbackDto } from './dto/callback.dto';
import type { Request } from 'express';

const mockExecRef = {
  implementation: (_cmd: string, _opts: any, callback: any) => {
    if (typeof _opts === 'function') {
      callback = _opts;
    }
    callback(null, { stdout: '', stderr: '' });
  },
};

jest.mock('child_process', () => ({
  exec: jest.fn((...args: any[]) => {
    mockExecRef.implementation(...args);
  }),
}));

jest.mock('util', () => ({
  ...jest.requireActual('util'),
  promisify: (fn: any) => (...args: any[]) => {
    return new Promise((resolve, reject) => {
      fn(...args, (err: any, result: any) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  },
}));

class MockDispatcherService {}

class MockTestcaseService {
  getPrefixes = jest.fn().mockResolvedValue({ prefixes: [] });
  findAll = jest.fn().mockResolvedValue({ testcases: [] });
  create = jest.fn().mockResolvedValue({ id: 1, ...new CreateTestcaseDto() });
  getSuitesByPrefix = jest.fn().mockResolvedValue({ suites: [] });
  getCasesBySuite = jest.fn().mockResolvedValue({ cases: [] });
  getCasesByScopes = jest.fn().mockResolvedValue({ cases: [] });
  updateAllPrefixes = jest.fn().mockResolvedValue({ success: true });
  update = jest.fn().mockResolvedValue({ id: 1, ...new UpdateTestcaseDto() });
  delete = jest.fn().mockResolvedValue({ success: true });
  syncFromCIDA = jest.fn().mockResolvedValue({ success: true, count: 0 });
}

class MockTaskStatusService {
  getTasks = jest.fn().mockResolvedValue({ tasks: [], total: 0 });
  create = jest.fn().mockResolvedValue({ id: 1 });
  findOne = jest.fn().mockResolvedValue({ id: 1, status: 'PENDING' });
  delete = jest.fn().mockResolvedValue({ success: true });
  updateTaskStatusFromMaster = jest.fn().mockResolvedValue({ status: 'RUNNING' });
}

class MockCustomTaskSenderService {
  submitCustomTask = jest.fn().mockResolvedValue({ success: true, taskId: 'test-task-1' });
  stopTask = jest.fn().mockResolvedValue({ success: true, message: 'Task stopped' });
  pauseTask = jest.fn().mockResolvedValue({ success: true, message: 'Task paused' });
  resumeTask = jest.fn().mockResolvedValue({ success: true, message: 'Task resumed' });
  stopStressTask = jest.fn().mockResolvedValue({ success: true, message: 'Stress task stopped' });
  getStressLog = jest.fn().mockResolvedValue({ log: '' });
  getStressStatus = jest.fn().mockResolvedValue({ status: 'running' });
  getTaskLog = jest.fn().mockResolvedValue({ log: '' });
  pollTaskLog = jest.fn().mockResolvedValue({ log: '' });
  updateTaskProgress = jest.fn().mockResolvedValue({ success: true });
  processCidaLog = jest.fn().mockResolvedValue({ success: true });
}

class MockForwarderService {}

class MockCallbackService {
  handleTaskCallback = jest.fn().mockResolvedValue({ success: true });
}

class MockDeviceService {
  getDeviceById = jest.fn().mockResolvedValue({ device_id: 'test-device-1', ip_address: '127.0.0.1', device_sn: 'test-sn', device_name: 'Test Device' });
}

class MockDeviceStatusService {
  getDeviceStatus = jest.fn().mockResolvedValue({ status: 'online', taskId: null });
}

class MockStatisticsService {
  getStatistics = jest.fn().mockResolvedValue({ success: true, data: {} });
  getTaskStatistics = jest.fn().mockResolvedValue({});
  getConsistStatistics = jest.fn().mockResolvedValue({ total: 0, passed: 0, failed: 0 });
  cacheStatistics = jest.fn().mockResolvedValue(undefined);
  getCachedStatistics = jest.fn().mockResolvedValue(null);
  clearCache = jest.fn().mockResolvedValue({ success: true, message: 'Cache cleared' });
  clearStatisticsCache = jest.fn().mockResolvedValue(undefined);
  parseStatisticsLog = jest.fn().mockResolvedValue({});
}

class MockDevicePoolService {
  getDevicePool = jest.fn().mockResolvedValue({ total_devices: 0, total_available: 0 });
  getDevicePoolByModel = jest.fn().mockResolvedValue({ devices: [] });
}

class MockExternalServiceClient {
  forwardToDeviceService = jest.fn().mockResolvedValue({});
  getDevicePoolFromMaster = jest.fn().mockResolvedValue([{ total_devices: 0, total_available: 0, device_pools: [] }]);
  getAllDevicesFromDevicePool = jest.fn().mockResolvedValue([]);
  getTaskStatusFromMaster = jest.fn().mockResolvedValue({ status: 'RUNNING' });
  submitTaskToMaster = jest.fn().mockResolvedValue({ success: true, taskId: 'test-task-1' });
}

// Mock DeviceSyncService for dependency injection
class MockDeviceSyncService {
  syncDevices = jest.fn().mockResolvedValue({ success: true });
  syncDevicesFromPool = jest.fn().mockResolvedValue(undefined);
  syncDeviceFromMaster = jest.fn().mockResolvedValue(BigInt(1));
  findDeviceIdByMasterId = jest.fn().mockResolvedValue(BigInt(1));
}

// Mock DataSyncService for dependency injection
class MockDataSyncService {
  syncTaskData = jest.fn().mockResolvedValue({ success: true });
  syncDeviceStatus = jest.fn().mockResolvedValue({ success: true });
  formatTaskForResponse = jest.fn().mockImplementation((task) => task);
  syncTaskDataFromMaster = jest.fn().mockResolvedValue({ success: true });
}

class MockDevicesService {
  upsertBySn = jest.fn().mockResolvedValue({ id: BigInt(1) });
}

// Mock PrismaService for dependency injection
class MockPrismaService {
  taskStatus = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  device = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  user = {
    findUnique: jest.fn(),
  };
  baseTestResult = {
    findMany: jest.fn().mockResolvedValue([]),
  };
  testCase = {
    findFirst: jest.fn().mockResolvedValue(null),
  };
}

describe('DispatcherController', () => {
  let controller: DispatcherController;
  let testcaseService: TestcaseService;
  let taskStatusService: TaskStatusService;
  let customTaskSenderService: CustomTaskSenderService;
  let callbackService: CallbackService;
  let deviceService: DeviceService;
  let deviceStatusService: DeviceStatusService;
  let statisticsService: StatisticsService;
  let externalServiceClient: ExternalServiceClient;
  let deviceSyncService: DeviceSyncService;
  let dataSyncService: DataSyncService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DispatcherController],
      providers: [
        { provide: DispatcherService, useClass: MockDispatcherService },
        { provide: TestcaseService, useClass: MockTestcaseService },
        { provide: TaskStatusService, useClass: MockTaskStatusService },
        { provide: CustomTaskSenderService, useClass: MockCustomTaskSenderService },
        { provide: ForwarderService, useClass: MockForwarderService },
        { provide: CallbackService, useClass: MockCallbackService },
        { provide: DeviceService, useClass: MockDeviceService },
        { provide: DeviceStatusService, useClass: MockDeviceStatusService },
        { provide: StatisticsService, useClass: MockStatisticsService },
        { provide: DevicePoolService, useClass: MockDevicePoolService },
        { provide: ExternalServiceClient, useClass: MockExternalServiceClient },
        { provide: DeviceSyncService, useClass: MockDeviceSyncService },
        { provide: DataSyncService, useClass: MockDataSyncService },
        { provide: DevicesService, useClass: MockDevicesService },
        { provide: PrismaService, useClass: MockPrismaService },
      ],
    }).compile();

    controller = module.get<DispatcherController>(DispatcherController);
    testcaseService = module.get<TestcaseService>(TestcaseService);
    taskStatusService = module.get<TaskStatusService>(TaskStatusService);
    customTaskSenderService = module.get<CustomTaskSenderService>(CustomTaskSenderService);
    callbackService = module.get<CallbackService>(CallbackService);
    deviceService = module.get<DeviceService>(DeviceService);
    deviceStatusService = module.get<DeviceStatusService>(DeviceStatusService);
    statisticsService = module.get<StatisticsService>(StatisticsService);
    externalServiceClient = module.get<ExternalServiceClient>(ExternalServiceClient);
    deviceSyncService = module.get<DeviceSyncService>(DeviceSyncService);
    dataSyncService = module.get<DataSyncService>(DataSyncService);
  });

  describe('getTestcasePrefixes', () => {
    it('should return testcase prefixes', async () => {
      const filter = 'test';
      const result = await controller.getTestcasePrefixes(filter);
      expect(testcaseService.getPrefixes).toHaveBeenCalledWith(filter);
      expect(result).toEqual({ prefixes: [] });
    });
  });

  describe('getTestcases', () => {
    it('should return testcases', async () => {
      const skip = 0;
      const take = 10;
      const testType = 'kernel-func';
      const result = await controller.getTestcases(skip, take, undefined, undefined, testType);
      expect(testcaseService.findAll).toHaveBeenCalledWith({ skip, take, where: { testType } });
      expect(result).toEqual({ test_cases: [], total: undefined });
    });
  });

  describe('createTestcase', () => {
    it('should create a testcase', async () => {
      const data = new CreateTestcaseDto();
      const result = await controller.createTestcase(data);
      expect(testcaseService.create).toHaveBeenCalledWith(data);
      expect(result).toEqual({ id: 1, ...data });
    });
  });

  describe('getTestcaseSuites', () => {
    it('should return testcase suites', async () => {
      const prefix = 'test-prefix';
      const result = await controller.getTestcaseSuites(prefix);
      expect(testcaseService.getSuitesByPrefix).toHaveBeenCalledWith(prefix);
      expect(result).toEqual({ suites: [] });
    });
  });

  describe('getTestcaseCases', () => {
    it('should return testcase cases', async () => {
      const suite = 'test-suite';
      const result = await controller.getTestcaseCases(suite);
      expect(testcaseService.getCasesBySuite).toHaveBeenCalledWith(suite);
      expect(result).toEqual({ cases: [] });
    });
  });

  describe('getCasesByScopes', () => {
    it('should return cases by scopes', async () => {
      const body = { scopes: [{ type: 'prefix', prefix: 'test' }] };
      const result = await controller.getCasesByScopes(body);
      expect(testcaseService.getCasesByScopes).toHaveBeenCalledWith(body.scopes);
      expect(result).toEqual({ cases: [] });
    });
  });

  describe('updateAllPrefixes', () => {
    it('should update all prefixes', async () => {
      const result = await controller.updateAllPrefixes();
      expect(testcaseService.updateAllPrefixes).toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });
  });

  describe('updateTestcase', () => {
    it('should update a testcase', async () => {
      const id = 1;
      const data = new UpdateTestcaseDto();
      const result = await controller.updateTestcase(id, data);
      expect(testcaseService.update).toHaveBeenCalledWith(id, data);
      expect(result).toEqual({ id, ...data });
    });
  });

  describe('deleteTestcase', () => {
    it('should delete a testcase', async () => {
      const id = 1;
      const result = await controller.deleteTestcase(id);
      expect(testcaseService.delete).toHaveBeenCalledWith(id);
      expect(result).toEqual({ success: true });
    });
  });

  describe('syncFromCIDA', () => {
    it('should sync testcases from CIDA', async () => {
      const result = await controller.syncFromCIDA();
      expect(testcaseService.syncFromCIDA).toHaveBeenCalled();
      expect(result).toEqual({ success: true, count: 0 });
    });
  });

  describe('getTasks', () => {
    it('should return tasks', async () => {
      const skip = 0;
      const take = 10;
      const status = 'PENDING';
      const result = await controller.getTasks(skip, take, status);
      expect(taskStatusService.getTasks).toHaveBeenCalledWith({ skip, take, where: { status } });
      expect(result).toEqual({ tasks: [], total: 0 });
    });
  });

  describe('createTask', () => {
    it('should create a task', async () => {
      const data = { testType: 'kernel-func' };
      const result = await controller.createTask(data);
      expect(taskStatusService.create).toHaveBeenCalledWith(data);
      expect(result).toEqual({ id: 1 });
    });
  });

  describe('getTaskDetail', () => {
    it('should return task detail', async () => {
      const taskId = 1;
      const task = { id: taskId, status: 'COMPLETED' };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);
      
      const result = await controller.getTaskDetail(taskId);
      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual(task);
    });

    it('should return task detail with running status', async () => {
      const taskId = 1;
      const task = { id: taskId, status: 'RUNNING' };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);
      (externalServiceClient.getTaskStatusFromMaster as jest.Mock).mockResolvedValue({ status: 'COMPLETED' });
      
      const result = await controller.getTaskDetail(taskId);
      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(externalServiceClient.getTaskStatusFromMaster).toHaveBeenCalled();
      expect(dataSyncService.syncTaskDataFromMaster).toHaveBeenCalled();
    });
  });

  describe('deleteTask', () => {
    it('should delete a task', async () => {
      const taskId = 1;
      const result = await controller.deleteTask(taskId);
      expect(taskStatusService.delete).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true });
    });
  });

  describe('getTaskResult', () => {
    it('should return task result', async () => {
      const taskId = 1;
      const task = { 
        id: taskId, 
        test_cases: ['test-case-1', 'test-case-2'], 
        log_link: 'http://log.example.com', 
        result: { passed: 1, failed: 1 } 
      };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskResult(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({
        test_cases: task.test_cases,
        log_link: task.log_link,
        result: task.result,
      });
    });

    it('should return empty result if task not found', async () => {
      const taskId = 1;
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskResult(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ test_cases: [], log_link: null });
    });
  });

  describe('cancelTask', () => {
    it('should cancel a task', async () => {
      const taskId = 1;
      const result = await controller.cancelTask(taskId);
      expect(customTaskSenderService.stopTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task stopped' });
    });
  });

  describe('pauseTask', () => {
    it('should pause a task', async () => {
      const taskId = 1;
      const result = await controller.pauseTask(taskId);
      expect(customTaskSenderService.pauseTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task paused' });
    });
  });

  describe('resumeTask', () => {
    it('should resume a task', async () => {
      const taskId = 1;
      const result = await controller.resumeTask(taskId);
      expect(customTaskSenderService.resumeTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task resumed' });
    });
  });

  describe('getTaskTestCases', () => {
    it('should return task test cases with actual statuses from result', async () => {
      const taskId = 1;
      const task = { 
        id: taskId, 
        status: 'RUNNING', 
        test_cases: ['suite1/test-case-1', 'suite1/test-case-2'],
        result: {
          testCaseStatuses: [
            { name: 'suite1/test-case-1', status: 'passed' },
            { name: 'suite1/test-case-2', status: 'failed' },
          ]
        }
      };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskTestCases(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result.test_cases).toHaveLength(2);
      expect(result.test_cases[0].status).toBe('passed');
      expect(result.test_cases[1].status).toBe('failed');
    });

    it('should return task test cases with default statuses when no result', async () => {
      const taskId = 1;
      const task = { id: taskId, status: 'RUNNING', test_cases: ['test-case-1', 'test-case-2'] };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskTestCases(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result.test_cases).toHaveLength(2);
    });

    it('should return empty test cases if task not found', async () => {
      const taskId = 1;
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskTestCases(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ test_cases: [] });
    });
  });

  describe('getTaskStatus', () => {
    it('should return task status', async () => {
      const taskId = 1;
      const task = { id: taskId, status: 'RUNNING' };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: task.status });
    });

    it('should return not_found if task not found', async () => {
      const taskId = 1;
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: 'not_found' });
    });
  });

  describe('runTask', () => {
    it('should run a task with user info from request', async () => {
      const taskData = {
        testType: 'kernel-func',
        testCases: ['test-case-1'],
        deviceSn: 'test-sn',
        deviceIp: '127.0.0.1',
        deviceId: 'device-1',
        isRemote: false,
        runDuration: 60,
        flashOptions: {},
      };
      const mockReq = {
        user: {
          email: 'test@example.com',
          username: 'testuser',
        },
      } as unknown as Request;
      
      const result = await controller.runTask(taskData, mockReq);
      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalled();
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });

    it('should run a task with created_by from request body', async () => {
      const taskData = {
        testType: 'kernel-func',
        testCases: ['test-case-1'],
        deviceSn: 'test-sn',
        deviceIp: '127.0.0.1',
        deviceId: 'device-1',
        isRemote: false,
        runDuration: 60,
        flashOptions: {},
        created_by: 'custom@example.com',
      };
      const mockReq = {
        user: {
          email: 'test@example.com',
          username: 'testuser',
        },
      } as unknown as Request;
      
      const result = await controller.runTask(taskData, mockReq);
      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'custom@example.com',
        })
      );
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });

    it('should run a task with CONSIST test type and fetch commands', async () => {
      const taskData = {
        testType: 'KERNEL_STABILITY',
        testCases: ['suite1/test-case-1'],
        deviceSn: 'test-sn',
        deviceIp: '127.0.0.1',
        deviceId: 'device-1',
        isRemote: false,
        runDuration: 60,
      };
      const mockReq = {
        user: {
          email: 'test@example.com',
        },
      } as unknown as Request;
      
      (testcaseService.findAll as jest.Mock).mockResolvedValue({
        testcases: [{ name: 'test-case-1', suiteName: 'suite1', command: 'echo test' }],
      });
      
      const result = await controller.runTask(taskData, mockReq);
      expect(testcaseService.findAll).toHaveBeenCalledWith({
        where: {
          testType: 'KERNEL_STABILITY',
          OR: [{ name: 'test-case-1', suiteName: 'suite1' }],
        },
        take: 1000,
      });
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });

    it('should use default createdBy when no user info available', async () => {
      const taskData = {
        testType: 'kernel-func',
        testCases: ['test-case-1'],
        deviceSn: 'test-sn',
        deviceIp: '127.0.0.1',
        deviceId: 'device-1',
        isRemote: false,
      };
      const mockReq = {} as unknown as Request;
      
      const result = await controller.runTask(taskData, mockReq);
      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'system@example.com',
        })
      );
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });
  });

  describe('registerForwarder', () => {
    it('should register a forwarder', async () => {
      const body = { data: { name: 'Test Forwarder' } };
      await controller.registerForwarder(body);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/register', body.data);
    });

    it('should register a forwarder without data field', async () => {
      const body = { name: 'Test Forwarder' };
      await controller.registerForwarder(body);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/register', body);
    });
  });

  describe('unregisterForwarder', () => {
    it('should unregister a forwarder', async () => {
      const data = { forwarder_id: 'test-forwarder-1' };
      await controller.unregisterForwarder(data);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('DELETE', '/master/client/test-forwarder-1');
    });
  });

  describe('forwarderHeartbeat', () => {
    it('should update forwarder heartbeat', async () => {
      const body = { data: { forwarder_id: 'test-forwarder-1' } };
      await controller.forwarderHeartbeat(body);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/heartbeat', body.data);
    });

    it('should update forwarder heartbeat with forwarderId', async () => {
      const body = { data: { forwarderId: 'test-forwarder-1' } };
      await controller.forwarderHeartbeat(body);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/heartbeat', body.data);
    });
  });

  describe('refreshDevices', () => {
    it('should refresh devices', async () => {
      const forwarderId = 'test-forwarder-1';
      const data = { devices: [] };
      await controller.refreshDevices(forwarderId, data);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('PUT', '/master/client/test-forwarder-1/devices', data);
    });
  });

  describe('updateDeviceStatus', () => {
    it('should update device status', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'test-device-1';
      const data = { status: 'online', error_message: '' };
      await controller.updateDeviceStatus(forwarderId, deviceId, data);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('PUT', '/master/client/test-forwarder-1/devices/test-device-1/status', data);
    });
  });

  describe('getForwarders', () => {
    it('should get forwarders', async () => {
      await controller.getForwarders();
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('GET', '/master/clients');
    });
  });

  describe('getForwarder', () => {
    it('should get forwarder', async () => {
      const forwarderId = 'test-forwarder-1';
      await controller.getForwarder(forwarderId);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('GET', '/master/client/test-forwarder-1');
    });
  });

  describe('getDevicePool', () => {
    it('should get device pool', async () => {
      const result = await controller.getDevicePool();
      expect(externalServiceClient.getDevicePoolFromMaster).toHaveBeenCalled();
      expect(result).toEqual({ total_devices: 0, total_available: 0, device_pools: [], pools: [{ total_devices: 0, total_available: 0, device_pools: [] }] });
    });

    it('should sync devices to database when getting device pool', async () => {
      const mockDevicePool = [{
        total_devices: 2,
        total_available: 2,
        device_pools: [],
        devices: [
          {
            device_id: 'hdc:SN001',
            device_model: 'Model-A',
          },
          {
            device_id: 'hdc:SN002',
            device_model: 'Model-B',
          },
        ],
      }];

      const mockAllDevices = [
        { device_sn: 'SN001', device_model: 'Model-A', status: 'available' },
        { device_sn: 'SN002', device_model: 'Model-B', status: 'available' },
      ];

      externalServiceClient.getDevicePoolFromMaster.mockResolvedValueOnce(mockDevicePool);
      externalServiceClient.getAllDevicesFromDevicePool.mockResolvedValueOnce(mockAllDevices);
      deviceSyncService.syncDeviceFromMaster.mockResolvedValue(BigInt(1));

      const result = await controller.getDevicePool();

      expect(externalServiceClient.getDevicePoolFromMaster).toHaveBeenCalled();
      expect(externalServiceClient.getAllDevicesFromDevicePool).toHaveBeenCalled();
      expect(deviceSyncService.syncDeviceFromMaster).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        device_pools: [],
        total_devices: 2,
        total_available: 2,
        pools: mockDevicePool,
      });
    });

    it('should still return device pool even if sync fails', async () => {
      const mockDevicePool = [{
        total_devices: 1,
        total_available: 1,
        device_pools: [],
        devices: [
          {
            device_id: 'hdc:SN001',
            device_model: 'Model-A',
          },
        ],
      }];

      externalServiceClient.getDevicePoolFromMaster.mockResolvedValueOnce(mockDevicePool);
      externalServiceClient.getAllDevicesFromDevicePool.mockRejectedValueOnce(new Error('Sync failed'));

      const result = await controller.getDevicePool();

      expect(externalServiceClient.getDevicePoolFromMaster).toHaveBeenCalled();
      expect(externalServiceClient.getAllDevicesFromDevicePool).toHaveBeenCalled();
      expect(result).toEqual({
        device_pools: [],
        total_devices: 1,
        total_available: 1,
        pools: mockDevicePool,
      });
    });
  });

  describe('getDevicePoolByModel', () => {
    it('should get device pool by model', async () => {
      const model = 'test-model';
      await controller.getDevicePoolByModel(model);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalled();
    });
  });

  describe('getDevicesByModel', () => {
    it('should get devices by model', async () => {
      const model = 'test-model';
      await controller.getDevicesByModel(model);
      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalled();
    });
  });

  describe('receiveTaskResult', () => {
    it('should receive task result', async () => {
      const data = new TaskCallbackDto();
      data.taskId = 'test-task-1';
      const result = await controller.receiveTaskResult(data);
      expect(callbackService.handleTaskCallback).toHaveBeenCalledWith(data.taskId, data);
      expect(result).toEqual({ success: true });
    });
  });

  describe('callbackHealthCheck', () => {
    it('should check callback health', async () => {
      const result = await controller.callbackHealthCheck();
      expect(result).toEqual({ status: 'ok', message: 'Callback service is healthy' });
    });
  });

  describe('detectLocalHdcDevices', () => {
    it('should handle detect local HDC devices error', async () => {
      mockExecRef.implementation = (_cmd: string, _opts: any, callback: any) => {
        if (typeof _opts === 'function') {
          callback = _opts;
        }
        callback(new Error('HDC connection failed'), { stdout: '', stderr: '' });
      };

      const mockReq = {
        headers: {
          'x-forwarded-for': '127.0.0.1',
        },
        connection: {
          remoteAddress: '127.0.0.1',
        },
      } as unknown as Request;

      const result = await controller.detectLocalHdcDevices(mockReq);

      expect(result).toHaveProperty('success', false);
      expect((result as any).message).toContain('检测本地HDC设备失败');

      mockExecRef.implementation = (_cmd: string, _opts: any, callback: any) => {
        if (typeof _opts === 'function') {
          callback = _opts;
        }
        callback(null, { stdout: '', stderr: '' });
      };
    });
  });

  describe('getDeviceStatus', () => {
    it('should get device status', async () => {
      const deviceId = 'test-device-1';
      const device = { device_id: deviceId, ip_address: '127.0.0.1', device_sn: 'test-sn', device_name: 'Test Device' };
      const status = { status: 'online', taskId: null };

      (deviceService.getDeviceById as jest.Mock).mockResolvedValue(device);
      (deviceStatusService.getDeviceStatus as jest.Mock).mockResolvedValue(status);

      const result = await controller.getDeviceStatus(deviceId);

      expect(deviceService.getDeviceById).toHaveBeenCalledWith(deviceId);
      expect(deviceStatusService.getDeviceStatus).toHaveBeenCalledWith(device.ip_address, device.device_sn);
      expect(result).toEqual({
        success: true,
        device_id: deviceId,
        device_name: device.device_name,
        status: status.status,
        task_id: status.taskId,
      });
    });

    it('should return error if device not found', async () => {
      const deviceId = 'test-device-1';
      (deviceService.getDeviceById as jest.Mock).mockResolvedValue(null);

      const result = await controller.getDeviceStatus(deviceId);

      expect(deviceService.getDeviceById).toHaveBeenCalledWith(deviceId);
      expect(result).toEqual({
        success: false,
        message: '设备不存在',
      });
    });
  });

  describe('runStressTask', () => {
    it('should run a stress task', async () => {
      const taskData = { testType: 'kernel-stability' };
      const result = await controller.runStressTask(taskData);
      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalledWith({
        ...taskData,
        testType: 'KERNEL_STABILITY',
      });
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });
  });

  describe('stopStressTask', () => {
    it('should stop a stress task', async () => {
      const taskId = 1;
      const result = await controller.stopStressTask(taskId);
      expect(customTaskSenderService.stopStressTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Stress task stopped' });
    });
  });

  describe('getStressLog', () => {
    it('should get stress log', async () => {
      const taskId = 1;
      const result = await controller.getStressLog(taskId);
      expect(customTaskSenderService.getStressLog).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ log: '' });
    });
  });

  describe('getStressStatus', () => {
    it('should get stress status', async () => {
      const taskId = 1;
      const result = await controller.getStressStatus(taskId);
      expect(customTaskSenderService.getStressStatus).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: 'running' });
    });
  });

  describe('getTaskLog', () => {
    it('should get task log', async () => {
      const taskId = 1;
      await controller.getTaskLog(taskId);
      expect(customTaskSenderService.getTaskLog).toHaveBeenCalledWith(taskId);
    });
  });

  describe('pollTaskLog', () => {
    it('should poll task log', async () => {
      const taskId = 1;
      const timeout = 5000;
      await controller.pollTaskLog(taskId, timeout);
      expect(customTaskSenderService.pollTaskLog).toHaveBeenCalledWith(taskId, timeout);
    });
  });

  describe('updateTaskProgress', () => {
    it('should update task progress', async () => {
      const taskId = 1;
      const data = { progress: 50, currentTest: 'test-1' };
      await controller.updateTaskProgress(taskId, data);
      expect(customTaskSenderService.updateTaskProgress).toHaveBeenCalledWith(taskId, data.progress, data.currentTest);
    });
  });

  describe('processCidaLog', () => {
    it('should process cida log', async () => {
      const taskId = 1;
      await controller.processCidaLog(taskId);
      expect(customTaskSenderService.processCidaLog).toHaveBeenCalledWith(taskId);
    });
  });

  describe('getConsistStatistics', () => {
    it('should get consist statistics', async () => {
      const taskId = 1;
      const result = await controller.getConsistStatistics(taskId);
      expect(statisticsService.getConsistStatistics).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, data: { total: 0, passed: 0, failed: 0 } });
    });

    it('should return error if statistics not found', async () => {
      const taskId = 1;
      (statisticsService.getConsistStatistics as jest.Mock).mockResolvedValue(null);
      const result = await controller.getConsistStatistics(taskId);
      expect(result).toEqual({
        success: false,
        message: '无法获取统计信息，请检查任务是否存在或是否为内核压测测试类型',
      });
    });
  });

  describe('clearStatisticsCache', () => {
    it('should clear statistics cache', async () => {
      const taskId = 1;
      const result = await controller.clearStatisticsCache(taskId);
      expect(statisticsService.clearStatisticsCache).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: '缓存已清除' });
    });
  });
});
