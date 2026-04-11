import { Test, TestingModule } from '@nestjs/testing';
import { DataSyncService } from './data-sync.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DataSyncService', () => {
  let service: DataSyncService;
  let prismaService: jest.Mocked<PrismaService>;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataSyncService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DataSyncService>(DataSyncService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
  });

  describe('syncTaskDataFromMaster', () => {
    const mockExistingTask = {
      id: 1,
      taskId: 'task_1',
      status: 'PENDING',
      forwarder: {},
      testResults: {},
    };

    it('should return null when masterData is null', async () => {
      const result = await service.syncTaskDataFromMaster(1, null as any);
      expect(result).toBeNull();
    });

    it('should return null when masterData is undefined', async () => {
      const result = await service.syncTaskDataFromMaster(1, undefined as any);
      expect(result).toBeNull();
    });

    it('should return null when task not found', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await service.syncTaskDataFromMaster(999, { status: 'running' });
      expect(result).toBeNull();
    });

    it('should map master status to db status', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({ ...mockExistingTask, status: 'RUNNING' });

      const result = await service.syncTaskDataFromMaster(1, { status: 'running' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'RUNNING' }),
        })
      );
    });

    it('should sync progress from master', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({ ...mockExistingTask, progress: 50 });

      await service.syncTaskDataFromMaster(1, { status: 'running', progress: 50 });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ progress: 50 }),
        })
      );
    });

    it('should sync message from master', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({ ...mockExistingTask, message: 'Test message' });

      await service.syncTaskDataFromMaster(1, { status: 'running', message: 'Test message' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ message: 'Test message' }),
        })
      );
    });

    it('should sync device info from args field', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        forwarder: { deviceSn: 'hdc:ABC123', deviceIp: '10.0.0.1' },
      });

      const masterData = {
        status: 'running',
        args: {
          device_sn: 'hdc:ABC123',
          device_ip: '10.0.0.1',
        },
      };

      await service.syncTaskDataFromMaster(1, masterData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            forwarder: expect.objectContaining({
              deviceSn: 'hdc:ABC123',
              deviceIp: '10.0.0.1',
            }),
          }),
        })
      );
    });

    it('should sync test cases from args field', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        testResults: { testCases: ['test1', 'test2'] },
      });

      const masterData = {
        status: 'running',
        args: {
          test_cases: ['test1', 'test2'],
        },
      };

      await service.syncTaskDataFromMaster(1, masterData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            testResults: expect.objectContaining({
              testCases: ['test1', 'test2'],
            }),
          }),
        })
      );
    });

    it('should sync log links in real-time', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        tasklogLinks: { main: 'file:///path/to/log' },
      });

      const masterData = {
        status: 'running',
        log_links: { main: 'file:///path/to/log' },
      };

      await service.syncTaskDataFromMaster(1, masterData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tasklogLinks: { main: 'file:///path/to/log' },
          }),
        })
      );
    });

    it('should sync single log link in real-time', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        logLink: 'file:///path/to/log',
      });

      const masterData = {
        status: 'running',
        log_link: 'file:///path/to/log',
      };

      await service.syncTaskDataFromMaster(1, masterData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            logLink: 'file:///path/to/log',
          }),
        })
      );
    });

    it('should sync report links only when task is completed', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'COMPLETED',
        taskreportLinks: { html: 'http://report.url' },
        completedAt: new Date(),
      });

      const masterData = {
        status: 'completed',
        report_links: { html: 'http://report.url' },
      };

      await service.syncTaskDataFromMaster(1, masterData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taskreportLinks: { html: 'http://report.url' },
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should not sync report links when task is running', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'RUNNING',
      });

      const masterData = {
        status: 'running',
        report_links: { html: 'http://report.url' },
      };

      await service.syncTaskDataFromMaster(1, masterData);

      const updateCall = (prismaService.taskStatus.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.taskreportLinks).toBeUndefined();
    });

    it('should set completedAt when task status is COMPLETED', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'COMPLETED',
        completedAt: new Date(),
      });

      await service.syncTaskDataFromMaster(1, { status: 'completed' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should set completedAt when task status is FAILED', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'FAILED',
        completedAt: new Date(),
      });

      await service.syncTaskDataFromMaster(1, { status: 'failed' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should set completedAt when task status is CANCELLED', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'CANCELLED',
        completedAt: new Date(),
      });

      await service.syncTaskDataFromMaster(1, { status: 'cancelled' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should set completedAt when task status is ERROR', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockExistingTask,
        status: 'ERROR',
        completedAt: new Date(),
      });

      await service.syncTaskDataFromMaster(1, { status: 'expired' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should return existing task when no update needed', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);

      const result = await service.syncTaskDataFromMaster(1, {});

      expect(result).toEqual(mockExistingTask);
      expect(prismaService.taskStatus.update).not.toHaveBeenCalled();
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

    it('should update existing device', async () => {
      const existingDevice = {
        sn: 'ABC123',
        deviceModel: 'OldModel',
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
    it('should format task with forwarder data', () => {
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

      const result = service.formatTaskForResponse(task);

      expect(result.deviceSn).toBe('ABC123');
      expect(result.device_sn).toBe('ABC123');
      expect(result.deviceIp).toBe('10.0.0.1');
      expect(result.device_ip).toBe('10.0.0.1');
      expect(result.deviceModel).toBe('Model1');
    });

    it('should format task with testResults data', () => {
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

      const result = service.formatTaskForResponse(task);

      expect(result.testCaseCount).toBe(10);
      expect(result.testCases).toEqual(['test1', 'test2']);
      expect(result.test_cases).toEqual(['test1', 'test2']);
    });

    it('should format task with logLinks', () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        tasklogLinks: { main: 'file:///path/to/log' },
        createdAt: new Date(),
      };

      const result = service.formatTaskForResponse(task);

      expect(result.logLinks).toEqual({ main: 'file:///path/to/log' });
      expect(result.log_links).toEqual({ main: 'file:///path/to/log' });
    });

    it('should convert single logLink to object format', () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        logLink: 'file:///path/to/log',
        createdAt: new Date(),
      };

      const result = service.formatTaskForResponse(task);

      expect(result.logLinks).toEqual({ main: 'file:///path/to/log' });
      expect(result.log_links).toEqual({ main: 'file:///path/to/log' });
    });

    it('should return null logLinks when no log links available', () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        createdAt: new Date(),
      };

      const result = service.formatTaskForResponse(task);

      expect(result.logLinks).toBeNull();
      expect(result.log_links).toBeNull();
    });

    it('should include both camelCase and snake_case fields', () => {
      const task = {
        id: 1,
        taskId: 'task_1',
        forwarder: {},
        testResults: {},
        createdAt: new Date('2024-01-01'),
        completedAt: new Date('2024-01-02'),
      };

      const result = service.formatTaskForResponse(task);

      expect(result.task_id).toBe(1);
      expect(result.taskId).toBe('task_1');
      expect(result.created_at).toEqual(task.createdAt);
      expect(result.createdAt).toEqual(task.createdAt);
      expect(result.completed_at).toEqual(task.completedAt);
      expect(result.completedAt).toEqual(task.completedAt);
    });
  });
});
