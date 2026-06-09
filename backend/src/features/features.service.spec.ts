import { Test, TestingModule } from '@nestjs/testing';
import { FeaturesService } from './features.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException } from '@nestjs/common';

describe('FeaturesService', () => {
  let service: FeaturesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    feature: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    feedbackModuleConfig: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeaturesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<FeaturesService>(FeaturesService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockFeature = (overrides?: any) => ({
    id: BigInt(1),
    featureKey: 'build:create',
    label: '主干小白鼠构建',
    description: '创建主干小白鼠构建任务',
    moduleId: null,
    isActive: true,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    module: null,
    ...overrides,
  });

  const mockModule = (overrides?: any) => ({
    id: BigInt(10),
    name: '构建管理',
    ...overrides,
  });

  // ============ findAll ============

  describe('findAll', () => {
    it('should return paginated features with default params', async () => {
      const features = [mockFeature(), mockFeature({ id: BigInt(2), featureKey: 'build:retry' })];

      jest.spyOn(prisma.feature, 'count').mockResolvedValue(2);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue(features);

      const result = await service.findAll();

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          skip: 0,
          take: 10,
          orderBy: [{ moduleId: 'asc' }, { featureKey: 'asc' }],
        }),
      );
    });

    it('should filter by featureKey with case-insensitive contains', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([mockFeature()]);

      await service.findAll({ featureKey: 'build' });

      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            featureKey: { contains: 'build', mode: 'insensitive' },
          },
        }),
      );
    });

    it('should filter by label with case-insensitive contains', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([mockFeature()]);

      await service.findAll({ label: '构建' });

      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            label: { contains: '构建', mode: 'insensitive' },
          },
        }),
      );
    });

    it('should filter by moduleId', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([
        mockFeature({ moduleId: BigInt(10), module: mockModule() }),
      ]);

      await service.findAll({ moduleId: BigInt(10) });

      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { moduleId: BigInt(10) },
        }),
      );
    });

    it('should filter by isActive', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([mockFeature({ isActive: false })]);

      await service.findAll({ isActive: false });

      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: false },
        }),
      );
    });

    it('should combine multiple filters', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([mockFeature()]);

      await service.findAll({
        featureKey: 'build',
        isActive: true,
        page: 2,
        pageSize: 5,
      });

      expect(prisma.feature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            featureKey: { contains: 'build', mode: 'insensitive' },
            isActive: true,
          },
          skip: 5,
          take: 5,
        }),
      );
    });

    it('should include module relation in result', async () => {
      const featureWithModule = mockFeature({
        moduleId: BigInt(10),
        module: mockModule(),
      });

      jest.spyOn(prisma.feature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([featureWithModule]);

      const result = await service.findAll();

      expect(result.data[0].module).toEqual(mockModule());
    });
  });

  // ============ setModule ============

  describe('setModule', () => {
    it('should set module for a feature successfully', async () => {
      const updatedFeature = mockFeature({
        moduleId: BigInt(10),
        module: mockModule(),
      });

      jest.spyOn(prisma.feature, 'findUnique').mockResolvedValue(mockFeature());
      jest.spyOn(prisma.feedbackModuleConfig, 'findUnique').mockResolvedValue(mockModule());
      jest.spyOn(prisma.feature, 'update').mockResolvedValue(updatedFeature);

      const result = await service.setModule('build:create', BigInt(10));

      expect(result).toEqual(updatedFeature);
      expect(prisma.feature.findUnique).toHaveBeenCalledWith({
        where: { featureKey: 'build:create' },
      });
      expect(prisma.feedbackModuleConfig.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(10) },
      });
      expect(prisma.feature.update).toHaveBeenCalledWith({
        where: { featureKey: 'build:create' },
        data: { moduleId: BigInt(10) },
        include: {
          module: {
            select: { id: true, name: true },
          },
        },
      });
    });

    it('should remove module association when moduleId is null', async () => {
      const updatedFeature = mockFeature({ moduleId: null, module: null });

      jest.spyOn(prisma.feature, 'findUnique').mockResolvedValue(
        mockFeature({ moduleId: BigInt(10), module: mockModule() }),
      );
      jest.spyOn(prisma.feature, 'update').mockResolvedValue(updatedFeature);

      const result = await service.setModule('build:create', null);

      expect(result.moduleId).toBeNull();
      expect(prisma.feedbackModuleConfig.findUnique).not.toHaveBeenCalled();
      expect(prisma.feature.update).toHaveBeenCalledWith({
        where: { featureKey: 'build:create' },
        data: { moduleId: null },
        include: {
          module: {
            select: { id: true, name: true },
          },
        },
      });
    });

    it('should throw NotFoundException when feature not found', async () => {
      jest.spyOn(prisma.feature, 'findUnique').mockResolvedValue(null);

      await expect(service.setModule('nonexistent:key', BigInt(10))).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when module not found', async () => {
      jest.spyOn(prisma.feature, 'findUnique').mockResolvedValue(mockFeature());
      jest.spyOn(prisma.feedbackModuleConfig, 'findUnique').mockResolvedValue(null);

      await expect(service.setModule('build:create', BigInt(999))).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============ getStatistics ============

  describe('getStatistics', () => {
    it('should return total and unassigned counts', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValueOnce(10);
      jest.spyOn(prisma.feature, 'count').mockResolvedValueOnce(3);

      const result = await service.getStatistics();

      expect(result).toEqual({ total: 10, unassigned: 3 });
      expect(prisma.feature.count).toHaveBeenCalledTimes(2);
      expect(prisma.feature.count).toHaveBeenNthCalledWith(1, {
        where: { isActive: true },
      });
      expect(prisma.feature.count).toHaveBeenNthCalledWith(2, {
        where: { isActive: true, moduleId: null },
      });
    });

    it('should handle zero features', async () => {
      jest.spyOn(prisma.feature, 'count').mockResolvedValueOnce(0);
      jest.spyOn(prisma.feature, 'count').mockResolvedValueOnce(0);

      const result = await service.getStatistics();

      expect(result).toEqual({ total: 0, unassigned: 0 });
    });
  });
});
