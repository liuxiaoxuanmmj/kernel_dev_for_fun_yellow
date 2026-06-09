import { Test, TestingModule } from '@nestjs/testing';
import { DataSyncService } from './data-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { TaskStatusService } from './task-status.service';

describe('DataSyncService', () => {
  let service: DataSyncService;
  let prismaService: jest.Mocked<PrismaService>;
  let taskStatusService: jest.Mocked<TaskStatusService>;

  beforeEach(async () => {
    const mockPrismaService = {
      taskStatus: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      device: {
        findUnique: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
    };

    const mockTaskStatusService = {
      syncTaskStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataSyncService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: TaskStatusService,
          useValue: mockTaskStatusService,
        },
      ],
    }).compile();

    service = module.get<DataSyncService>(DataSyncService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
    taskStatusService = module.get<TaskStatusService>(TaskStatusService) as jest.Mocked<TaskStatusService>;
  });

  describe('syncTaskDataFromMaster', () => {
    it('should return null when masterData is null', async () => {
      const result = await service.syncTaskDataFromMaster(1, null as any);
      expect(result).toBeNull();
    });

    it('should return null when masterData is undefined', async () => {
      const result = await service.syncTaskDataFromMaster(1, undefined as any);
      expect(result).toBeNull();
    });

    it('should delegate to syncTaskStatus and return result', async () => {
      const mockResult = { id: 1, taskId: 'task_1', status: 'RUNNING' };
      taskStatusService.syncTaskStatus.mockResolvedValue(mockResult);

      const result = await service.syncTaskDataFromMaster(1, { status: 'running' });

      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          status: 'running',
        })
      );
      expect(result).toEqual(mockResult);
    });

    it('should extract and pass all fields to syncTaskStatus', async () => {
      const mockResult = { id: 1, taskId: 'task_1', status: 'RUNNING' };
      taskStatusService.syncTaskStatus.mockResolvedValue(mockResult);

      await service.syncTaskDataFromMaster(1, {
        status: 'running',
        progress: 50,
        message: 'Test message',
        currentTest: 'test_case_1',
        result: { passed: 5, failed: 2, total: 7 },
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        deviceInfo: {
          deviceSn: 'ABC123',
          deviceIp: '10.0.0.1',
        },
      } as any);

      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          status: 'running',
          progress: 50,
          message: 'Test message',
          currentTest: 'test_case_1',
          result: { passed: 5, failed: 2, total: 7 },
          creatorId: 'user@example.com',
          creatorName: 'TestUser',
        })
      );
    });

    it('should extract fields from args', async () => {
      const mockResult = { id: 1, taskId: 'task_1', status: 'RUNNING' };
      taskStatusService.syncTaskStatus.mockResolvedValue(mockResult);

      await service.syncTaskDataFromMaster(1, {
        status: 'running',
        args: {
          device_sn: 'hdc:ABC123',
          device_ip: '10.0.0.1',
          creator_id: 'user@example.com',
          test_services: { CIDA: { passed: 5, failed: 2 } },
        },
      } as any);

      expect(taskStatusService.syncTaskStatus).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          status: 'running',
          args: {
            device_sn: 'hdc:ABC123',
            device_ip: '10.0.0.1',
            creator_id: 'user@example.com',
            test_services: { CIDA: { passed: 5, failed: 2 } },
          },
        })
      );
    });

    it('should return null when syncTaskStatus returns null', async () => {
      taskStatusService.syncTaskStatus.mockResolvedValue(null);

      const result = await service.syncTaskDataFromMaster(1, { status: 'running' });

      expect(result).toBeNull();
    });

    it('should update testCases count after sync', async () => {
      const mockResult = { id: 1, taskId: 'task_1', status: 'RUNNING', testResults: {} };
      taskStatusService.syncTaskStatus.mockResolvedValue(mockResult);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockResult,
        testResults: { total: 10 },
      });

      await service.syncTaskDataFromMaster(1, {
        status: 'running',
        testCaseCount: 10,
      });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            testResults: expect.objectContaining({ total: 10 }),
          }),
        })
      );
    });
  });

  describe('syncDeviceData', () => {
    it('should return false when deviceInfo is null', async () => {
      const result = await service.syncDeviceData(null);
      expect(result).toBe(false);
    });

    it('should return false when deviceSn is missing', async () => {
      const result = await service.syncDeviceData({ deviceModel: 'Model1' });
      expect(result).toBe(false);
    });

    it('should update existing device when DB field is abnormal', async () => {
      const existingDevice = {
        sn: 'ABC123',
        deviceModel: 'unknown',
      };

      (prismaService.device.findUnique as jest.Mock).mockResolvedValue(existingDevice);
      (prismaService.device.update as jest.Mock).mockResolvedValue({
        ...existingDevice,
        deviceModel: 'NewModel',
      });

      const result = await service.syncDeviceData({
        deviceSn: 'ABC123',
        deviceModel: 'NewModel',
      });

      expect(result).toBe(true);
      expect(prismaService.device.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ deviceModel: 'NewModel' }),
        })
      );
    });

    it('should not update base field when DB value is normal', async () => {
      const existingDevice = {
        sn: 'ABC123',
        deviceModel: 'OldModel',
      };

      (prismaService.device.findUnique as jest.Mock).mockResolvedValue(existingDevice);
      (prismaService.device.update as jest.Mock).mockResolvedValue(existingDevice);

      const result = await service.syncDeviceData({
        deviceSn: 'ABC123',
        deviceModel: 'NewModel',
      });

      expect(result).toBe(true);
      expect(prismaService.device.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({ deviceModel: 'NewModel' }),
        })
      );
    });

    it('should create new device when not exists', async () => {
      (prismaService.device.findUnique as jest.Mock).mockResolvedValue(null);
      (prismaService.device.create as jest.Mock).mockResolvedValue({
        sn: 'NEW123',
        deviceModel: 'NewModel',
      });

      const result = await service.syncDeviceData({
        deviceSn: 'NEW123',
        deviceModel: 'NewModel',
      });

      expect(result).toBe(true);
      expect(prismaService.device.create).toHaveBeenCalled();
    });
  });

  describe('formatTaskForResponse', () => {
    it('should format task with forwarder data', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {
          deviceSn: 'ABC123',
          deviceIp: '10.0.0.1',
          deviceModel: 'Model1',
        },
        testResults: {},
        createdAt: new Date(),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.deviceSn).toBe('ABC123');
      expect(result.device_sn).toBe('ABC123');
      expect(result.deviceIp).toBe('10.0.0.1');
      expect(result.device_ip).toBe('10.0.0.1');
      expect(result.deviceModel).toBe('Model1');
    });

    it('should format task with testResults data', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {
          total: 10,
          testCases: ['test1', 'test2'],
        },
        createdAt: new Date(),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.testCaseCount).toBe(10);
      expect(result.testCases).toEqual(['test1', 'test2']);
      expect(result.test_cases).toEqual(['test1', 'test2']);
    });

    it('should format task with logLinks', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        tasklogLinks: { main: 'file:///path/to/log' },
        createdAt: new Date(),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.logLinks).toEqual({ main: 'file:///path/to/log' });
      expect(result.log_links).toEqual({ main: 'file:///path/to/log' });
    });

    it('should convert single logLink to object format', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        logLink: 'file:///path/to/log',
        createdAt: new Date(),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.logLinks).toEqual({ main: 'file:///path/to/log' });
      expect(result.log_links).toEqual({ main: 'file:///path/to/log' });
    });

    it('should return null logLinks when no log links available', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        createdAt: new Date(),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.logLinks).toBeNull();
      expect(result.log_links).toBeNull();
    });

    it('should include both camelCase and snake_case fields', async () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        createdAt: new Date('2024-01-01'),
        completedAt: new Date('2024-01-02'),
      };

      const result = await service.formatTaskForResponse(task);

      expect(result.task_id).toBe(1);
      expect(result.taskId).toBe('task_1');
      expect(result.created_at).toEqual(task.createdAt);
      expect(result.createdAt).toEqual(task.createdAt);
      expect(result.completed_at).toEqual(task.completedAt);
      expect(result.completedAt).toEqual(task.completedAt);
    });
  });
});
