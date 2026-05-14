import { Test, TestingModule } from '@nestjs/testing';
import { ExternalServiceClient } from './external-service.client';

jest.mock('axios');

describe('ExternalServiceClient', () => {
  let service: ExternalServiceClient;

  beforeEach(async () => {
    const originalEnv = process.env;
    process.env = {
      ...originalEnv,
      DEVICE_SERVICE_URL: '',
      TASK_SERVICE_URL: '',
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ExternalServiceClient],
    }).compile();

    service = module.get<ExternalServiceClient>(ExternalServiceClient);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('isDeviceServiceAvailable', () => {
    it('should return false when DEVICE_SERVICE_URL is not set', () => {
      expect(service.isDeviceServiceAvailable()).toBe(false);
    });
  });

  describe('isTaskServiceAvailable', () => {
    it('should return false when TASK_SERVICE_URL is not set', () => {
      expect(service.isTaskServiceAvailable()).toBe(false);
    });
  });

  describe('healthCheck', () => {
    it('should return false for both services when not configured', async () => {
      const result = await service.healthCheck();

      expect(result).toEqual({ device: false, task: false });
    });
  });

  describe('forwardToDeviceService', () => {
    it('should throw error when device service is not configured', async () => {
      await expect(service.forwardToDeviceService('GET', '/test')).rejects.toThrow(
        'Device service is not configured'
      );
    });
  });

  describe('forwardToTaskService', () => {
    it('should throw error when task service is not configured', async () => {
      await expect(service.forwardToTaskService('GET', '/test')).rejects.toThrow(
        'Task service is not configured'
      );
    });
  });

  describe('submitTaskToMaster', () => {
    it('should throw error when task service is not configured', async () => {
      const taskData = {
        task_id: 'test-task',
        callback_url: 'http://localhost/callback',
        device_selection: { mode: 'specific' as const },
        test_type: 'kernel-func',
        test_cases: ['test1'],
        test_commands: ['echo test'],
      };

      await expect(service.submitTaskToMaster(taskData)).rejects.toThrow(
        'Task service is not configured'
      );
    });
  });

  describe('selectDeviceFromMaster', () => {
    it('should throw error when device service is not configured', async () => {
      await expect(service.selectDeviceFromMaster({})).rejects.toThrow(
        'Device service is not configured'
      );
    });
  });

  describe('getDevicePoolFromMaster', () => {
    it('should throw error when device service is not configured', async () => {
      await expect(service.getDevicePoolFromMaster()).rejects.toThrow(
        'Device service is not configured'
      );
    });
  });

  describe('getAllDevicesFromDevicePool', () => {
    it('should return empty array when device service is not configured', async () => {
      const result = await service.getAllDevicesFromDevicePool();

      expect(result).toEqual([]);
    });
  });

  describe('updateDeviceStatus', () => {
    it('should throw error when device service is not configured', async () => {
      await expect(service.updateDeviceStatus('SN123', 'online')).rejects.toThrow(
        'Device service is not configured'
      );
    });
  });

  describe('registerClientToMaster', () => {
    it('should throw error when device service is not configured', async () => {
      const clientData = {
        client_id: 'client-1',
        ip: '127.0.0.1',
        port: 3000,
        devices: [],
      };

      await expect(service.registerClientToMaster(clientData)).rejects.toThrow(
        'Device service is not configured'
      );
    });
  });

  describe('getTaskStatusFromMaster', () => {
    it('should return null when task service is not configured', async () => {
      const result = await service.getTaskStatusFromMaster(1);

      expect(result).toBeNull();
    });
  });

  describe('batchGetTaskStatusFromMaster', () => {
    it('should return empty map when task service is not configured', async () => {
      const result = await service.batchGetTaskStatusFromMaster([BigInt(1), BigInt(2), BigInt(3)]);

      expect(result.size).toBe(0);
    });
  });
});