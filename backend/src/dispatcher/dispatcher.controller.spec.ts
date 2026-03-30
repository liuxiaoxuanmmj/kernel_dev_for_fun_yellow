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
import { CreateTestcaseDto } from './dto/create-testcase.dto';
import { UpdateTestcaseDto } from './dto/update-testcase.dto';
import { RunTaskDto } from './dto/run-task.dto';
import { TaskCallbackDto } from './dto/callback.dto';
import type { Request } from 'express';
import { execSync } from 'child_process';

// Mock services
class MockDispatcherService {
  // Add mock methods as needed
}

class MockTestcaseService {
  getPrefixes = jest.fn().mockResolvedValue({ prefixes: [] });
  findAll = jest.fn().mockResolvedValue({ testcases: [] });
  create = jest.fn().mockResolvedValue({ id: 1, ...new CreateTestcaseDto() });
  getSuitesByPrefix = jest.fn().mockResolvedValue({ suites: [] });
  update = jest.fn().mockResolvedValue({ id: 1, ...new UpdateTestcaseDto() });
  delete = jest.fn().mockResolvedValue({ success: true });
  syncFromCIDA = jest.fn().mockResolvedValue({ success: true, count: 0 });
}

class MockTaskStatusService {
  getTasks = jest.fn().mockResolvedValue({ tasks: [] });
  create = jest.fn().mockResolvedValue({ taskId: 'test-task-1' });
  findOne = jest.fn().mockResolvedValue({ taskId: 'test-task-1', status: 'PENDING' });
  delete = jest.fn().mockResolvedValue({ success: true });
}

class MockCustomTaskSenderService {
  submitCustomTask = jest.fn().mockResolvedValue({ success: true, taskId: 'test-task-1' });
  stopTask = jest.fn().mockResolvedValue({ success: true, message: 'Task stopped' });
  pauseTask = jest.fn().mockResolvedValue({ success: true, message: 'Task paused' });
  resumeTask = jest.fn().mockResolvedValue({ success: true, message: 'Task resumed' });
  stopStressTask = jest.fn().mockResolvedValue({ success: true, message: 'Stress task stopped' });
  getStressLog = jest.fn().mockResolvedValue({ log: '' });
  getStressStatus = jest.fn().mockResolvedValue({ status: 'running' });
}

class MockForwarderService {
  register = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1' });
  unregister = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1' });
  heartbeat = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1', status: 'online' });
  refreshDevices = jest.fn().mockResolvedValue({ devices: [] });
  updateDeviceStatus = jest.fn().mockResolvedValue(true);
  checkDeviceHealth = jest.fn().mockResolvedValue({ device_id: 'test-device-1', status: 'online' });
  checkForwarderHealth = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1', health_status: 'healthy' });
  getForwarderHealthReport = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1', health_status: 'healthy' });
  checkAllForwardersHealth = jest.fn().mockResolvedValue([]);
  updateStatus = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1', status: 'online' });
  recordPerformanceMetrics = jest.fn().mockResolvedValue({ timestamp: new Date().toISOString() });
  getPerformanceStats = jest.fn().mockResolvedValue({ stats: {} });
  checkPerformanceAlerts = jest.fn().mockResolvedValue([]);
  getAllPerformanceStats = jest.fn().mockResolvedValue([]);
  getForwarderConfig = jest.fn().mockResolvedValue({ config: {} });
  updateForwarderConfig = jest.fn().mockResolvedValue({ config: {} });
  getConfigHistory = jest.fn().mockResolvedValue([]);
  rollbackConfig = jest.fn().mockResolvedValue({ config: {} });
  recordForwarderLog = jest.fn().mockResolvedValue({ timestamp: new Date().toISOString() });
  getForwarderLogs = jest.fn().mockResolvedValue([]);
  cleanupForwarderLogs = jest.fn().mockResolvedValue({ cleaned: 0, remaining: 0 });
  getLogStats = jest.fn().mockResolvedValue({ stats: {} });
  getOnlineForwarders = jest.fn().mockResolvedValue([]);
  getForwarder = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1' });
  selectForwarder = jest.fn().mockResolvedValue({ forwarder_id: 'test-forwarder-1' });
  getDeviceStats = jest.fn().mockResolvedValue({ total: 0, online: 0, busy: 0, free: 0, forwarders: 0 });
}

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
  cacheStatistics = jest.fn().mockResolvedValue(undefined);
  getCachedStatistics = jest.fn().mockResolvedValue(null);
  clearCache = jest.fn().mockResolvedValue({ success: true, message: 'Cache cleared' });
  parseStatisticsLog = jest.fn().mockResolvedValue({});
}

class MockDevicePoolService {
  getDevices = jest.fn().mockResolvedValue({ devices: [] });
  getDeviceById = jest.fn().mockResolvedValue({ device_id: 'test-device-1' });
  addDevice = jest.fn().mockResolvedValue({ device_id: 'test-device-1' });
  removeDevice = jest.fn().mockResolvedValue({ success: true });
  updateDevice = jest.fn().mockResolvedValue({ device_id: 'test-device-1' });
  allocateDevice = jest.fn().mockResolvedValue({ device_id: 'test-device-1' });
  releaseDevice = jest.fn().mockResolvedValue({ success: true });
  getPoolStats = jest.fn().mockResolvedValue({ total: 0, available: 0 });
}

class MockExternalServiceClient {
  request = jest.fn().mockResolvedValue({ data: {} });
  get = jest.fn().mockResolvedValue({ data: {} });
  post = jest.fn().mockResolvedValue({ data: {} });
  forwardToDeviceService = jest.fn().mockResolvedValue({ data: {} });
  getDevicePoolFromMaster = jest.fn().mockResolvedValue({ total_devices: 0, total_available: 0, devices: [] });
}

describe('DispatcherController', () => {
  let controller: DispatcherController;
  let testcaseService: TestcaseService;
  let taskStatusService: TaskStatusService;
  let customTaskSenderService: CustomTaskSenderService;
  let forwarderService: ForwarderService;
  let callbackService: CallbackService;
  let deviceService: DeviceService;
  let deviceStatusService: DeviceStatusService;
  let statisticsService: StatisticsService;
  let devicePoolService: DevicePoolService;
  let externalServiceClient: ExternalServiceClient;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DispatcherController],
      providers: [
        {
          provide: DispatcherService,
          useClass: MockDispatcherService,
        },
        {
          provide: TestcaseService,
          useClass: MockTestcaseService,
        },
        {
          provide: TaskStatusService,
          useClass: MockTaskStatusService,
        },
        {
          provide: CustomTaskSenderService,
          useClass: MockCustomTaskSenderService,
        },
        {
          provide: ForwarderService,
          useClass: MockForwarderService,
        },
        {
          provide: CallbackService,
          useClass: MockCallbackService,
        },
        {
          provide: DeviceService,
          useClass: MockDeviceService,
        },
        {
          provide: DeviceStatusService,
          useClass: MockDeviceStatusService,
        },
        {
          provide: StatisticsService,
          useClass: MockStatisticsService,
        },
        {
          provide: DevicePoolService,
          useClass: MockDevicePoolService,
        },
        {
          provide: ExternalServiceClient,
          useClass: MockExternalServiceClient,
        },
      ],
    }).compile();

    controller = module.get<DispatcherController>(DispatcherController);
    testcaseService = module.get<TestcaseService>(TestcaseService);
    taskStatusService = module.get<TaskStatusService>(TaskStatusService);
    customTaskSenderService = module.get<CustomTaskSenderService>(CustomTaskSenderService);
    forwarderService = module.get<ForwarderService>(ForwarderService);
    callbackService = module.get<CallbackService>(CallbackService);
    deviceService = module.get<DeviceService>(DeviceService);
    deviceStatusService = module.get<DeviceStatusService>(DeviceStatusService);
    statisticsService = module.get<StatisticsService>(StatisticsService);
    devicePoolService = module.get<DevicePoolService>(DevicePoolService);
    externalServiceClient = module.get<ExternalServiceClient>(ExternalServiceClient);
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
      const testType = 'CIDA';

      const result = await controller.getTestcases(skip, take, testType);

      expect(testcaseService.findAll).toHaveBeenCalledWith({ skip, take, where: { testType } });
      expect(result).toEqual({ testcases: [] });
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
      expect(result).toEqual({ tasks: [] });
    });
  });

  describe('createTask', () => {
    it('should create a task', async () => {
      const data = { testType: 'CIDA' };
      const result = await controller.createTask(data);

      expect(taskStatusService.create).toHaveBeenCalledWith(data);
      expect(result).toEqual({ taskId: 'test-task-1' });
    });
  });

  describe('getTaskDetail', () => {
    it('should return task detail', async () => {
      const taskId = 'test-task-1';
      const result = await controller.getTaskDetail(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ taskId, status: 'PENDING' });
    });
  });

  describe('deleteTask', () => {
    it('should delete a task', async () => {
      const taskId = 'test-task-1';
      const result = await controller.deleteTask(taskId);

      expect(taskStatusService.delete).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true });
    });
  });

  describe('getTaskResult', () => {
    it('should return task result', async () => {
      const taskId = 'test-task-1';
      const task = { 
        taskId, 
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
      const taskId = 'test-task-1';
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskResult(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ test_cases: [], log_link: null });
    });
  });

  describe('cancelTask', () => {
    it('should cancel a task', async () => {
      const taskId = 'test-task-1';
      const result = await controller.cancelTask(taskId);

      expect(customTaskSenderService.stopTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task stopped' });
    });
  });

  describe('pauseTask', () => {
    it('should pause a task', async () => {
      const taskId = 'test-task-1';
      const result = await controller.pauseTask(taskId);

      expect(customTaskSenderService.pauseTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task paused' });
    });
  });

  describe('resumeTask', () => {
    it('should resume a task', async () => {
      const taskId = 'test-task-1';
      const result = await controller.resumeTask(taskId);

      expect(customTaskSenderService.resumeTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Task resumed' });
    });
  });

  describe('getTaskTestCases', () => {
    it('should return task test cases with actual statuses from result', async () => {
      const taskId = 'test-task-1';
      const task = { 
        taskId, 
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
      const taskId = 'test-task-1';
      const task = { taskId, status: 'RUNNING', test_cases: ['test-case-1', 'test-case-2'] };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskTestCases(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result.test_cases).toHaveLength(2);
    });

    it('should return empty test cases if task not found', async () => {
      const taskId = 'test-task-1';
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskTestCases(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ test_cases: [] });
    });
  });

  describe('getTaskStatus', () => {
    it('should return task status', async () => {
      const taskId = 'test-task-1';
      const task = { taskId, status: 'RUNNING' };
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(task);

      const result = await controller.getTaskStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: task.status });
    });

    it('should return not_found if task not found', async () => {
      const taskId = 'test-task-1';
      (taskStatusService.findOne as jest.Mock).mockResolvedValue(null);

      const result = await controller.getTaskStatus(taskId);

      expect(taskStatusService.findOne).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: 'not_found' });
    });
  });

  describe('runTask', () => {
    it('should run a task', async () => {
      const taskData = {
        testType: 'CIDA',
        testCases: ['test-case-1'],
        deviceSn: 'test-sn',
        deviceIp: '127.0.0.1',
        deviceId: 'device-1',
        isRemote: false,
        runDuration: 60,
        flashOptions: {},
      } as RunTaskDto;
      const result = await controller.runTask(taskData);

      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalled();
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });
  });

  describe('registerForwarder', () => {
    it('should register a forwarder', async () => {
      const body = { data: { name: 'Test Forwarder' } };
      const mockResult = { forwarder_id: 'test-forwarder-1' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.registerForwarder(body);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/register', body.data);
      expect(result).toEqual(mockResult);
    });

    it('should register a forwarder without data field', async () => {
      const body = { name: 'Test Forwarder' };
      const mockResult = { forwarder_id: 'test-forwarder-1' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.registerForwarder(body);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/register', body);
      expect(result).toEqual(mockResult);
    });
  });

  describe('unregisterForwarder', () => {
    it('should unregister a forwarder', async () => {
      const data = { forwarder_id: 'test-forwarder-1' };
      const mockResult = { forwarder_id: 'test-forwarder-1' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.unregisterForwarder(data);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('DELETE', `/master/client/${data.forwarder_id}`);
      expect(result).toEqual(mockResult);
    });
  });

  describe('forwarderHeartbeat', () => {
    it('should update forwarder heartbeat', async () => {
      const body = { data: { forwarder_id: 'test-forwarder-1' } };
      const mockResult = { forwarder_id: 'test-forwarder-1', status: 'online' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.forwarderHeartbeat(body);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/heartbeat', body.data);
      expect(result).toEqual(mockResult);
    });

    it('should update forwarder heartbeat with forwarderId', async () => {
      const body = { data: { forwarderId: 'test-forwarder-1' } };
      const mockResult = { forwarder_id: 'test-forwarder-1', status: 'online' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.forwarderHeartbeat(body);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('POST', '/master/client/heartbeat', body.data);
      expect(result).toEqual(mockResult);
    });
  });

  describe('refreshDevices', () => {
    it('should refresh devices', async () => {
      const forwarderId = 'test-forwarder-1';
      const data = { devices: [] };
      const mockResult = { devices: [] };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.refreshDevices(forwarderId, data);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('PUT', `/master/client/${forwarderId}/devices`, data);
      expect(result).toEqual(mockResult);
    });
  });

  describe('updateDeviceStatus', () => {
    it('should update device status', async () => {
      const forwarderId = 'test-forwarder-1';
      const deviceId = 'test-device-1';
      const data = { status: 'online', error_message: '' };
      const mockResult = true;
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.updateDeviceStatus(forwarderId, deviceId, data);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('PUT', `/master/client/${forwarderId}/devices/${deviceId}/status`, data);
      expect(result).toEqual(mockResult);
    });
  });

  describe('getForwarders', () => {
    it('should get forwarders', async () => {
      const mockResult = { clients: [] };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.getForwarders();

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('GET', '/master/clients');
      expect(result).toEqual(mockResult);
    });
  });

  describe('getForwarder', () => {
    it('should get forwarder', async () => {
      const forwarderId = 'test-forwarder-1';
      const mockResult = { forwarder_id: 'test-forwarder-1' };
      (externalServiceClient.forwardToDeviceService as jest.Mock).mockResolvedValue(mockResult);
      
      const result = await controller.getForwarder(forwarderId);

      expect(externalServiceClient.forwardToDeviceService).toHaveBeenCalledWith('GET', `/master/client/${forwarderId}`);
      expect(result).toEqual(mockResult);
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
      const mockReq = {
        headers: {
          'x-forwarded-for': '127.0.0.1',
        },
        connection: {
          remoteAddress: '127.0.0.1',
        },
      } as unknown as Request;

      jest.spyOn(require('child_process'), 'execSync').mockImplementation(() => {
        throw new Error('HDC connection failed');
      });

      const result = await controller.detectLocalHdcDevices(mockReq);

      expect(result).toHaveProperty('success', false);
      expect(result.message).toContain('检测本地HDC设备失败');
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
      const taskData = { testType: 'HULK' };
      const result = await controller.runStressTask(taskData);

      expect(customTaskSenderService.submitCustomTask).toHaveBeenCalledWith({
        ...taskData,
        testType: 'HULK',
      });
      expect(result).toEqual({ success: true, taskId: 'test-task-1' });
    });
  });

  describe('stopStressTask', () => {
    it('should stop a stress task', async () => {
      const taskId = 'test-task-1';
      const result = await controller.stopStressTask(taskId);

      expect(customTaskSenderService.stopStressTask).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ success: true, message: 'Stress task stopped' });
    });
  });

  describe('getStressLog', () => {
    it('should get stress log', async () => {
      const taskId = 'test-task-1';
      const result = await controller.getStressLog(taskId);

      expect(customTaskSenderService.getStressLog).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ log: '' });
    });
  });

  describe('getStressStatus', () => {
    it('should get stress status', async () => {
      const taskId = 'test-task-1';
      const result = await controller.getStressStatus(taskId);

      expect(customTaskSenderService.getStressStatus).toHaveBeenCalledWith(taskId);
      expect(result).toEqual({ status: 'running' });
    });
  });
});
