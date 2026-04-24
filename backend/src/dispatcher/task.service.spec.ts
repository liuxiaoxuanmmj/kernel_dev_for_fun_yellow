import { Test, TestingModule } from '@nestjs/testing';
import { TaskService } from './task.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TaskService', () => {
  let service: TaskService;
  let prismaService: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const mockPrismaService = {
      taskStatus: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaskService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TaskService>(TaskService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
  });

  describe('create', () => {
    it('should create a task successfully', async () => {
      const taskData = {
        taskId: 'task_1',
        status: 'pending',
        testType: 'KERNEL_FUNC',
        isLocal: false,
        testCases: [],
      };

      const expectedResult = {
        ...taskData,
        id: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(taskData);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should return all tasks with pagination', async () => {
      const params = {
        skip: 0,
        take: 10,
        where: { status: 'pending' },
      };

      const expectedResult = [
        {
          id: 1,
          taskId: 'task_1',
          status: 'pending',
          testType: 'KERNEL_FUNC',
          isLocal: false,
          testCases: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prismaService.taskStatus.findMany as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.findAll(params);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a task by taskId', async () => {
      const taskId = 'task_1';

      const expectedResult = {
        id: 1,
        taskId: taskId,
        status: 'pending',
        testType: 'KERNEL_FUNC',
        isLocal: false,
        testCases: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.findOne(taskId);

      expect(result).toEqual(expectedResult);
    });

    it('should return null for non-existent task', async () => {
      const taskId = 'non_existent_task';

      (prismaService.taskStatus.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.findOne(taskId);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a task successfully', async () => {
      const taskId = 'task_1';
      const updateData = {
        status: 'running',
      };

      const expectedResult = {
        id: 1,
        taskId: taskId,
        status: 'running',
        testType: 'KERNEL_FUNC',
        isLocal: false,
        testCases: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.update(taskId, updateData);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('delete', () => {
    it('should delete a task successfully', async () => {
      const taskId = 'task_1';

      const expectedResult = {
        id: 1,
        taskId: taskId,
        status: 'pending',
        testType: 'KERNEL_FUNC',
        isLocal: false,
        testCases: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.delete as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.delete(taskId);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('updateStatus', () => {
    it('should update task status successfully', async () => {
      const taskId = 'task_1';
      const status = 'completed';

      const expectedResult = {
        id: 1,
        taskId: taskId,
        status: status,
        testType: 'KERNEL_FUNC',
        isLocal: false,
        testCases: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.taskStatus.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.updateStatus(taskId, status);

      expect(result).toEqual(expectedResult);
    });
  });
});
