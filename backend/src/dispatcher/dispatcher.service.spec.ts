import { Test, TestingModule } from '@nestjs/testing';
import { DispatcherService } from './dispatcher.service';

describe('DispatcherService', () => {
  let service: DispatcherService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DispatcherService],
    }).compile();

    service = module.get<DispatcherService>(DispatcherService);
  });

  describe('getForwarders', () => {
    it('should return forwarders with total and online count', () => {
      const result = service.getForwarders();
      expect(result).toHaveProperty('forwarders');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('online');
      expect(Array.isArray(result.forwarders)).toBe(true);
    });
  });

  describe('getLocalDevices', () => {
    it('should return local devices', () => {
      const result = service.getLocalDevices();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getTestcasePrefixes', () => {
    it('should return all testcase prefixes when no filter is provided', () => {
      const result = service.getTestcasePrefixes();
      expect(result).toHaveProperty('prefixes');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.prefixes)).toBe(true);
    });

    it('should return filtered testcase prefixes when filter is provided', () => {
      const filter = 'C';
      const result = service.getTestcasePrefixes(filter);
      expect(result).toHaveProperty('prefixes');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.prefixes)).toBe(true);
      result.prefixes.forEach(prefix => {
        expect(prefix.name.startsWith(filter)).toBe(true);
      });
    });
  });

  describe('getTestcaseSuites', () => {
    it('should return testcase suites for a valid prefix', () => {
      const prefix = 'KERNEL_FUNC';
      const result = service.getTestcaseSuites(prefix);
      expect(result).toHaveProperty('prefix');
      expect(result).toHaveProperty('suites');
      expect(result).toHaveProperty('total');
      expect(result.prefix).toBe(prefix);
      expect(Array.isArray(result.suites)).toBe(true);
    });

    it('should return empty suites for an invalid prefix', () => {
      const prefix = 'invalid';
      const result = service.getTestcaseSuites(prefix);
      expect(result).toHaveProperty('prefix');
      expect(result).toHaveProperty('suites');
      expect(result).toHaveProperty('total');
      expect(result.prefix).toBe(prefix);
      expect(result.suites).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('submitTask', () => {
    it('should create and return a new task', () => {
      const taskData = {
        device_id: 'device_1',
        device_sn: 'SN101',
        device_ip: '192.168.1.101',
        test_cases: ['suite_1+Test Case 1'],
        test_type: 'KERNEL_FUNC',
        is_remote: false,
      };

      const result = service.submitTask(taskData);
      expect(result).toHaveProperty('task_id');
      expect(result).toHaveProperty('device_id');
      expect(result).toHaveProperty('device_sn');
      expect(result).toHaveProperty('device_ip');
      expect(result).toHaveProperty('test_cases');
      expect(result).toHaveProperty('test_type');
      expect(result).toHaveProperty('is_remote');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('created_at');
      expect(result.status).toBe('pending');
    });

    it('should create a task with flash options when provided', () => {
      const taskData = {
        device_id: 'device_1',
        device_sn: 'SN101',
        device_ip: '192.168.1.101',
        test_cases: ['suite_1+Test Case 1'],
        test_type: 'KERNEL_FUNC',
        is_remote: false,
        flash_options: {
          enable_flash: true,
          image_url: 'http://example.com/image.bin',
        },
      };

      const result = service.submitTask(taskData);
      expect(result).toHaveProperty('flash_options');
      expect(result.flash_options).toEqual(taskData.flash_options);
    });
  });

  describe('getTasks', () => {
    it('should return tasks with pagination info', () => {
      const result = service.getTasks();
      expect(result).toHaveProperty('tasks');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('page');
      expect(result).toHaveProperty('page_size');
      expect(Array.isArray(result.tasks)).toBe(true);
    });
  });

  describe('getTaskDetail', () => {
    it('should return task detail for a valid taskId', () => {
      const taskId = 'task_1';
      const result = service.getTaskDetail(taskId);
      expect(result).toBeDefined();
      expect(result?.task_id).toBe(taskId);
    });

    it('should return undefined for an invalid taskId', () => {
      const taskId = 'invalid_task';
      const result = service.getTaskDetail(taskId);
      expect(result).toBeUndefined();
    });
  });

  describe('getTaskStatus', () => {
    it('should return status for a valid taskId', () => {
      const taskId = 'task_1';
      const result = service.getTaskStatus(taskId);
      expect(result).toHaveProperty('status');
      expect(result.status).not.toBe('not_found');
    });

    it('should return not_found for an invalid taskId', () => {
      const taskId = 'invalid_task';
      const result = service.getTaskStatus(taskId);
      expect(result).toHaveProperty('status');
      expect(result.status).toBe('not_found');
    });
  });

  describe('getTaskResult', () => {
    it('should return result for a valid taskId', () => {
      const taskId = 'task_1';
      const result = service.getTaskResult(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result).toHaveProperty('log_link');
      expect(result).toHaveProperty('result');
      expect(Array.isArray(result.test_cases)).toBe(true);
    });

    it('should return empty result for an invalid taskId', () => {
      const taskId = 'invalid_task';
      const result = service.getTaskResult(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result).toHaveProperty('log_link');
      expect(result.test_cases).toEqual([]);
      expect(result.log_link).toBeNull();
    });
  });

  describe('getTaskTestCases', () => {
    it('should return test cases for a valid taskId', () => {
      const taskId = 'task_1';
      const result = service.getTaskTestCases(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(Array.isArray(result.test_cases)).toBe(true);
    });

    it('should return empty test cases for an invalid taskId', () => {
      const taskId = 'invalid_task';
      const result = service.getTaskTestCases(taskId);
      expect(result).toHaveProperty('test_cases');
      expect(result.test_cases).toEqual([]);
    });
  });
});
