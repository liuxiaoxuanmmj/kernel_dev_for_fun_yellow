import { Test, TestingModule } from '@nestjs/testing';
import { TaskStatusService } from './task-status.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExternalServiceClient } from './external-service.client';
import { DataSyncService } from './data-sync.service';

describe('TaskStatusService', () => {
  let service: TaskStatusService;
  let prismaService: jest.Mocked<PrismaService>;
  let externalServiceClient: jest.Mocked<ExternalServiceClient>;
  let dataSyncService: jest.Mocked<DataSyncService>;

  beforeEach(async () => {
    const mockPrismaService = {
      taskStatus: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
      },
      device: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    const mockExternalServiceClient = {
      forwardToDeviceService: jest.fn(),
    };

    const mockDataSyncService = {
      formatTaskForResponse: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaskStatusService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ExternalServiceClient,
          useValue: mockExternalServiceClient,
        },
        {
          provide: DataSyncService,
          useValue: mockDataSyncService,
        },
      ],
    }).compile();

    service = module.get<TaskStatusService>(TaskStatusService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
    externalServiceClient = module.get<ExternalServiceClient>(ExternalServiceClient) as jest.Mocked<ExternalServiceClient>;
    dataSyncService = module.get<DataSyncService>(DataSyncService) as jest.Mocked<DataSyncService>;
  });

  describe('create', () => {
    it('should create a task status successfully', async () => {
      const taskData = {
        task_id: 'task_1',
        status: 'PENDING',
        test_type: 'KERNEL_FUNC',
        is_local: true,
        test_cases: ['test1', 'test2'],
        device_sn: 'SN123',
        device_ip: '192.168.1.1',
      };

      const expectedResult = {
        id: 1,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);
      (prismaService.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          taskId: 'task_1',
          status: 'PENDING',
          testType: 'KERNEL_FUNC',
          isLocal: true,
          createdBy: 'system@example.com',
          creatorId: 'system@example.com',
          creatorName: null,
          taskSource: 'PERSONAL',
        }),
      });
    });

    it('should create a task with custom createdBy', async () => {
      const taskData = {
        task_id: 'task_custom',
        status: 'PENDING',
        test_type: 'KERNEL_STABILITY',
        is_local: false,
        created_by: 'custom@example.com',
      };

      const expectedResult = {
        id: 2,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);
      (prismaService.user.findUnique as jest.Mock).mockResolvedValue({
        username: 'CustomUser',
        displayName: 'Custom Display',
      });

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          createdBy: 'custom@example.com',
          creatorId: 'custom@example.com',
          creatorName: 'Custom Display',
        }),
      });
    });

    it('should create a task with createdBy from camelCase', async () => {
      const taskData = {
        task_id: 'task_camel',
        status: 'PENDING',
        test_type: 'KERNEL_FUNC',
        createdBy: 'camelcase@example.com',
      };

      const expectedResult = {
        id: 3,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);
      (prismaService.user.findUnique as jest.Mock).mockResolvedValue({
        username: 'CamelCaseUser',
        displayName: null,
      });

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          createdBy: 'camelcase@example.com',
          creatorId: 'camelcase@example.com',
          creatorName: 'CamelCaseUser',
        }),
      });
    });

    it('should create a task with explicit creatorId and creatorName', async () => {
      const taskData = {
        task_id: 'task_explicit',
        status: 'PENDING',
        test_type: 'CIDA',
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
      };

      const expectedResult = {
        id: 4,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          createdBy: 'user@example.com',
          creatorId: 'user@example.com',
          creatorName: 'TestUser',
        }),
      });
    });

    it('should create a task with testServices', async () => {
      const taskData = {
        task_id: 'task_ts',
        status: 'PENDING',
        test_type: 'CIDA',
        createdBy: 'user@example.com',
        testServices: { CIDA: { passed: 0, failed: 0, status: 'PENDING' } },
      };

      const expectedResult = {
        id: 5,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);
      (prismaService.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          testServices: { CIDA: { passed: 0, failed: 0, status: 'PENDING' } },
        }),
      });
    });
  });

  describe('findOne', () => {
    it('should return a task by id with transformed fields', async () => {
      const taskId = 1;
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        testType: 'KERNEL_FUNC',
        isLocal: true,
        testCases: ['test1'],
        forwarder: {
          deviceSn: 'SN123',
          deviceIp: '192.168.1.1',
          deviceId: 'device_1',
        },
        testResults: {
          total: 10,
        },
        tasklogLinks: { main: 'http://log.example.com' },
        logLink: 'http://log.example.com',
        supertestTaskId: 'super_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        submittedAt: new Date(),
        completedAt: null,
        progress: 50,
        currentTest: 'test1',
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);

      const result = await service.findOne(taskId);

      expect(result).toBeDefined();
      expect(result?.task_id).toBe(1);
      expect(result?.deviceSn).toBe('SN123');
      expect(result?.deviceIp).toBe('192.168.1.1');
      expect(result?.test_type).toBe('KERNEL_FUNC');
      expect(result?.log_link).toBe('http://log.example.com');
      expect(result?.supertest_task_id).toBe('super_1');
      expect(result?.testCaseCount).toBe(10);
    });

    it('should return null for non-existent task', async () => {
      const taskId = 999;

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.findOne(taskId);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a task successfully', async () => {
      const taskId = 1;
      const updateData = {
        progress: 100,
      };

      const mockExistingTask = {
        id: 1,
        taskSource: 'VERSION',
        testType: 'CIDA',
        testServices: null,
      };

      const expectedResult = {
        id: 1,
        taskId: 'task_1',
        progress: 100,
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.update(taskId, updateData);

      expect(result).toEqual(expectedResult);
    });

    it('should update testServices when personal task status changes', async () => {
      const taskId = 1;
      const updateData = {
        status: 'COMPLETED',
      };

      const mockExistingTask = {
        id: 1,
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: { CIDA: { passed: 10, failed: 2, status: 'RUNNING' } },
      };

      const expectedResult = {
        id: 1,
        taskId: 'task_1',
        status: 'COMPLETED',
        testServices: { CIDA: { passed: 10, failed: 2, status: 'COMPLETED' } },
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockExistingTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.update(taskId, updateData);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith({
        where: { id: taskId },
        data: expect.objectContaining({
          status: 'COMPLETED',
          testServices: expect.objectContaining({
            CIDA: expect.objectContaining({
              status: 'COMPLETED',
            }),
          }),
        }),
      });
    });
  });

  describe('syncTaskStatus', () => {
    it('should return null when task not found', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.syncTaskStatus(999, { status: 'running' });

      expect(result).toBeNull();
    });

    it('should map master status to db status', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'PENDING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        status: 'RUNNING',
      });

      const result = await service.syncTaskStatus(1, { status: 'running' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'RUNNING' }),
        })
      );
    });

    it('should sync progress and message', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        progress: 50,
        message: 'Test message',
      });

      await service.syncTaskStatus(1, {
        status: 'running',
        progress: 50,
        message: 'Test message',
      });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            progress: 50,
            message: 'Test message',
          }),
        })
      );
    });

    it('should update testServices for personal task on status change', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: { CIDA: { passed: 5, failed: 1, status: 'RUNNING' } },
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        status: 'COMPLETED',
        testServices: { CIDA: { passed: 5, failed: 1, status: 'COMPLETED' } },
      });

      await service.syncTaskStatus(1, { status: 'completed' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            testServices: expect.objectContaining({
              CIDA: expect.objectContaining({
                status: 'COMPLETED',
              }),
            }),
          }),
        })
      );
    });

    it('should build testServices from result data for personal task', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        status: 'COMPLETED',
        testServices: { CIDA: { passed: 10, failed: 2, total: 12, status: 'COMPLETED' } },
      });

      await service.syncTaskStatus(1, {
        status: 'completed',
        result: { passed: 10, failed: 2, total: 12 },
      });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            testServices: expect.objectContaining({
              CIDA: expect.objectContaining({
                passed: 10,
                failed: 2,
                total: 12,
                status: 'COMPLETED',
              }),
            }),
          }),
        })
      );
    });

    it('should query creatorName from database when not set', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: null,
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.user.findUnique as jest.Mock).mockResolvedValue({
        username: 'DBUser',
        displayName: 'DB Display Name',
      });
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        creatorName: 'DB Display Name',
      });

      await service.syncTaskStatus(1, { status: 'running' });

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'user@example.com' },
        select: { username: true, displayName: true },
      });
    });

    it('should set completedAt for terminal states', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        status: 'COMPLETED',
        completedAt: new Date(),
      });

      await service.syncTaskStatus(1, { status: 'completed' });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            completedAt: expect.any(Date),
          }),
        })
      );
    });

    it('should sync device info to forwarder', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'PERSONAL',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: 'user@example.com',
        creatorName: 'TestUser',
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        forwarder: { deviceSn: 'ABC123', deviceIp: '10.0.0.1' },
      });

      await service.syncTaskStatus(1, {
        status: 'running',
        deviceInfo: {
          deviceSn: 'ABC123',
          deviceIp: '10.0.0.1',
        },
      });

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            forwarder: expect.objectContaining({
              deviceSn: 'ABC123',
              deviceIp: '10.0.0.1',
            }),
          }),
        })
      );
    });

    it('should not update testServices for non-personal task', async () => {
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        taskSource: 'VERSION',
        testType: 'CIDA',
        testServices: null,
        createdBy: 'user@example.com',
        creatorId: null,
        creatorName: null,
        forwarder: {},
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        status: 'COMPLETED',
      });

      await service.syncTaskStatus(1, { status: 'completed' });

      const updateCall = (prismaService.taskStatus.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.testServices).toBeUndefined();
    });
  });

  describe('delete', () => {
    it('should delete a task successfully', async () => {
      const taskId = 1;

      const expectedResult = {
        id: 1,
        taskId: 'task_1',
        status: 'COMPLETED',
      };

      (prismaService.taskStatus.delete as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.delete(taskId);

      expect(result).toEqual(expectedResult);
      expect(prismaService.taskStatus.delete).toHaveBeenCalledWith({
        where: { id: taskId },
      });
    });
  });

  describe('getTasks', () => {
    it('should return tasks with pagination', async () => {
      const params = {
        skip: 0,
        take: 10,
        where: { status: 'PENDING' },
      };

      const mockTasks = [
        {
          id: 1,
          taskId: 'task_1',
          status: 'PENDING',
          testType: 'KERNEL_FUNC',
          isLocal: true,
          testCases: ['test1'],
          deviceSn: 'SN123',
          deviceIp: '192.168.1.1',
          deviceId: 'device_1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prismaService.taskStatus.findMany as jest.Mock).mockResolvedValue(mockTasks);
      (prismaService.taskStatus.count as jest.Mock).mockResolvedValue(1);

      const result = await service.getTasks(params);

      expect(result.tasks).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.tasks[0].task_id).toBe(1);
    });

    it('should return empty array when no tasks found', async () => {
      const params = {
        skip: 0,
        take: 10,
        where: { status: 'NON_EXISTENT' },
      };

      (prismaService.taskStatus.findMany as jest.Mock).mockResolvedValue([]);
      (prismaService.taskStatus.count as jest.Mock).mockResolvedValue(0);

      const result = await service.getTasks(params);

      expect(result.tasks).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should use default pagination values', async () => {
      (prismaService.taskStatus.findMany as jest.Mock).mockResolvedValue([]);
      (prismaService.taskStatus.count as jest.Mock).mockResolvedValue(0);

      await service.getTasks();

      expect(prismaService.taskStatus.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { createdAt: 'desc' },
        })
      );
    });
  });

  describe('updateSupertestInfo', () => {
    it('should update supertest info for CIDA task', async () => {
      const taskId = 1;
      const supertestTaskId = 'super_1';

      const mockTask = {
        id: 1,
        taskId: 'task_1',
        testType: 'KERNEL_FUNC',
        isLocal: true,
        deviceIp: null,
        deviceIdArray: [],
      };

      const expectedResult = {
        ...mockTask,
        supertestTaskId,
        logLink: expect.stringContaining('/robot/'),
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.device.findUnique as jest.Mock).mockResolvedValue(null);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.updateSupertestInfo(taskId, supertestTaskId);

      expect(result.supertestTaskId).toBe(supertestTaskId);
      expect(result.logLink).toBeDefined();
    });

    it('should use device IP for remote task log link', async () => {
      const taskId = 1;
      const supertestTaskId = 'super_1';

      const mockTask = {
        id: 1,
        taskId: 'task_1',
        testType: 'KERNEL_FUNC_MEMORY',
        isLocal: false,
        deviceIp: '192.168.1.100',
        deviceIdArray: ['device_1'],
      };

      const mockDevice = {
        id: 'device_1',
        executor: '192.168.1.100/executor',
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);
      (prismaService.device.findMany as jest.Mock).mockResolvedValue([mockDevice]);
      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue({
        ...mockTask,
        supertestTaskId,
      });

      await service.updateSupertestInfo(taskId, supertestTaskId);

      expect(prismaService.taskStatus.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            supertestTaskId,
            logLink: expect.stringContaining('192.168.1.100'),
          }),
        })
      );
    });

    it('should throw error if task not found', async () => {
      const taskId = 999;
      const supertestTaskId = 'super_1';

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.updateSupertestInfo(taskId, supertestTaskId)).rejects.toThrow(
        'Task not found'
      );
    });
  });

  describe('cleanupExpiredStatuses', () => {
    it('should delete tasks older than 7 days', async () => {
      (prismaService.taskStatus.deleteMany as jest.Mock).mockResolvedValue({ count: 5 });

      const result = await service.cleanupExpiredStatuses();

      expect(result).toBe(5);
      expect(prismaService.taskStatus.deleteMany).toHaveBeenCalledWith({
        where: {
          createdAt: {
            lt: expect.any(Date),
          },
        },
      });
    });

    it('should return 0 when no expired tasks', async () => {
      (prismaService.taskStatus.deleteMany as jest.Mock).mockResolvedValue({ count: 0 });

      const result = await service.cleanupExpiredStatuses();

      expect(result).toBe(0);
    });
  });

  describe('getTasksByStatus', () => {
    it('should return tasks by status with transformed fields', async () => {
      const status = 'RUNNING';
      const mockTasks = [
        {
          id: 1,
          taskId: 'task_1',
          status: 'RUNNING',
          testType: 'KERNEL_FUNC',
          isLocal: true,
          testCases: ['test1'],
          deviceSn: 'SN123',
          deviceIp: '192.168.1.1',
          deviceId: 'device_1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prismaService.taskStatus.findMany as jest.Mock).mockResolvedValue(mockTasks);

      const result = await service.getTasksByStatus(status);

      expect(result).toHaveLength(1);
      expect(result[0].task_id).toBe(1);
      expect(result[0].status).toBe('RUNNING');
    });
  });

  describe('findByTaskId', () => {
    it('should return a task by taskId with transformed fields', async () => {
      const taskId = 'task_1';
      const mockTask = {
        id: 1,
        taskId: 'task_1',
        status: 'RUNNING',
        testType: 'KERNEL_FUNC',
        forwarder: { deviceSn: 'SN123' },
        testResults: { total: 10 },
        createdAt: new Date(),
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(mockTask);

      const result = await service.findByTaskId(taskId);

      expect(result).toBeDefined();
      expect(result?.task_id).toBe(1);
      expect(result?.deviceSn).toBe('SN123');
      expect(result?.testCaseCount).toBe(10);
    });

    it('should return null for non-existent taskId', async () => {
      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.findByTaskId('non_existent');

      expect(result).toBeNull();
    });
  });

});
