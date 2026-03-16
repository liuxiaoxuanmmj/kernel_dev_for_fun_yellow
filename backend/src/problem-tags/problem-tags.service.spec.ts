import { Test, TestingModule } from '@nestjs/testing';
import { ProblemTagsService } from './problem-tags.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('ProblemTagsService', () => {
  let service: ProblemTagsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    problemTag: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    mRRecord: {
      findMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };

  const mockUser = {
    userId: 'testuser',
    username: 'testuser',
    role: 'DEVELOPER',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProblemTagsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ProblemTagsService>(ProblemTagsService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a problem tag successfully', async () => {
      const createDto = { name: '性能问题', description: '性能相关问题' };
      const createdTag = { id: BigInt(1), ...createDto };

      mockPrismaService.problemTag.findUnique.mockResolvedValue(null);
      mockPrismaService.problemTag.create.mockResolvedValue(createdTag);
      mockPrismaService.auditLog.create.mockResolvedValue({});

      const result = await service.create(createDto, mockUser);

      expect(result).toEqual({
        id: '1',
        name: '性能问题',
        description: '性能相关问题',
      });
      expect(mockPrismaService.problemTag.findUnique).toHaveBeenCalledWith({
        where: { name: '性能问题' },
      });
      expect(mockPrismaService.problemTag.create).toHaveBeenCalledWith({
        data: createDto,
      });
      expect(mockPrismaService.auditLog.create).toHaveBeenCalled();
    });

    it('should throw ConflictException when name already exists', async () => {
      const createDto = { name: '性能问题', description: '性能相关问题' };
      const existingTag = { id: BigInt(1), ...createDto };

      mockPrismaService.problemTag.findUnique.mockResolvedValue(existingTag);

      await expect(service.create(createDto, mockUser)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated problem tags', async () => {
      const tags = [
        { id: BigInt(1), name: '性能问题', description: '性能相关问题' },
        { id: BigInt(2), name: '稳定性问题', description: '稳定性相关问题' },
      ];

      mockPrismaService.problemTag.findMany.mockResolvedValue(tags);
      mockPrismaService.problemTag.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('should filter by keyword', async () => {
      const tags = [{ id: BigInt(1), name: '性能问题', description: null }];

      mockPrismaService.problemTag.findMany.mockResolvedValue(tags);
      mockPrismaService.problemTag.count.mockResolvedValue(1);

      const result = await service.findAll({
        keyword: '性能',
        page: 1,
        pageSize: 10,
      });

      expect(mockPrismaService.problemTag.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { name: { contains: '性能' } },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a problem tag by id', async () => {
      const tag = {
        id: BigInt(1),
        name: '性能问题',
        description: '性能相关问题',
      };

      mockPrismaService.problemTag.findUnique.mockResolvedValue(tag);

      const result = await service.findOne(BigInt(1));

      expect(result).toEqual({
        id: '1',
        name: '性能问题',
        description: '性能相关问题',
      });
    });

    it('should throw NotFoundException when tag not found', async () => {
      mockPrismaService.problemTag.findUnique.mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a problem tag successfully', async () => {
      const existingTag = {
        id: BigInt(1),
        name: '性能问题',
        description: '性能相关问题',
      };
      const updateDto = { name: '性能优化', description: '性能优化相关' };
      const updatedTag = { id: BigInt(1), ...updateDto };

      mockPrismaService.problemTag.findUnique
        .mockResolvedValueOnce(existingTag)
        .mockResolvedValueOnce(null);
      mockPrismaService.problemTag.update.mockResolvedValue(updatedTag);
      mockPrismaService.auditLog.create.mockResolvedValue({});

      const result = await service.update(BigInt(1), updateDto, mockUser);

      expect(result.name).toBe('性能优化');
      expect(mockPrismaService.auditLog.create).toHaveBeenCalled();
      const auditCall = mockPrismaService.auditLog.create.mock.calls[0][0];
      const details = JSON.parse(auditCall.data.details);
      expect(details.changes).toHaveLength(2);
      expect(details.changes[0].field).toBe('name');
      expect(details.changes[0].oldValue).toBe('性能问题');
      expect(details.changes[0].newValue).toBe('性能优化');
    });

    it('should throw NotFoundException when updating non-existent tag', async () => {
      mockPrismaService.problemTag.findUnique.mockResolvedValue(null);

      await expect(
        service.update(
          BigInt(999),
          { name: '新问题', description: null },
          mockUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when new name already exists', async () => {
      const existingTag = {
        id: BigInt(1),
        name: '性能问题',
        description: null,
      };
      const conflictingTag = {
        id: BigInt(2),
        name: '稳定性问题',
        description: null,
      };

      mockPrismaService.problemTag.findUnique
        .mockResolvedValueOnce(existingTag)
        .mockResolvedValueOnce(conflictingTag);

      await expect(
        service.update(
          BigInt(1),
          { name: '稳定性问题', description: null },
          mockUser,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should delete a problem tag successfully', async () => {
      const tag = {
        id: BigInt(1),
        name: '性能问题',
        description: '性能相关问题',
      };

      mockPrismaService.problemTag.findUnique.mockResolvedValue(tag);
      mockPrismaService.mRRecord.findMany.mockResolvedValue([]);
      mockPrismaService.problemTag.delete.mockResolvedValue(tag);
      mockPrismaService.auditLog.create.mockResolvedValue({});

      const result = await service.remove(BigInt(1), mockUser);

      expect(result).toEqual({ success: true });
      expect(mockPrismaService.problemTag.delete).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
      });
      expect(mockPrismaService.auditLog.create).toHaveBeenCalled();
      const auditCall = mockPrismaService.auditLog.create.mock.calls[0][0];
      const details = JSON.parse(auditCall.data.details);
      expect(details.changes).toHaveLength(2);
    });

    it('should throw NotFoundException when deleting non-existent tag', async () => {
      mockPrismaService.problemTag.findUnique.mockResolvedValue(null);

      await expect(service.remove(BigInt(999), mockUser)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
