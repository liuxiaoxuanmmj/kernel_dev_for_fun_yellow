import { Test, TestingModule } from '@nestjs/testing';
import { FeatureSyncService } from './feature-sync.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { featureRegistry } from './constants/feature-registry.js';

describe('FeatureSyncService', () => {
  let service: FeatureSyncService;
  let prisma: PrismaService;

  const mockPrismaService = {
    feature: {
      upsert: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    featureRegistry.clear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeatureSyncService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<FeatureSyncService>(FeatureSyncService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  afterEach(() => {
    featureRegistry.clear();
    jest.restoreAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockDbFeature = (overrides?: any) => ({
    id: BigInt(1),
    featureKey: 'build:create',
    label: '旧标签',
    description: '旧描述',
    moduleId: BigInt(10),
    isActive: true,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  });

  // ============ onModuleInit ============

  describe('onModuleInit', () => {
    it('should skip sync when no features registered', async () => {
      // featureRegistry 已在 beforeEach 中清空
      await service.onModuleInit();

      expect(prisma.feature.upsert).not.toHaveBeenCalled();
    });

    it('should upsert all registered features to database', async () => {
      featureRegistry.register({
        key: 'build:create',
        label: '主干小白鼠构建',
        description: '创建主干小白鼠构建任务',
      });
      featureRegistry.register({
        key: 'build:retry',
        label: '重试构建',
        description: '对失败的构建任务进行重试',
      });

      jest.spyOn(prisma.feature, 'upsert').mockResolvedValue(mockDbFeature() as any);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([]);

      await service.onModuleInit();

      expect(prisma.feature.upsert).toHaveBeenCalledTimes(2);
      expect(prisma.feature.upsert).toHaveBeenCalledWith({
        where: { featureKey: 'build:create' },
        update: {
          label: '主干小白鼠构建',
          description: '创建主干小白鼠构建任务',
          isActive: true,
        },
        create: {
          featureKey: 'build:create',
          label: '主干小白鼠构建',
          description: '创建主干小白鼠构建任务',
        },
      });
      expect(prisma.feature.upsert).toHaveBeenCalledWith({
        where: { featureKey: 'build:retry' },
        update: {
          label: '重试构建',
          description: '对失败的构建任务进行重试',
          isActive: true,
        },
        create: {
          featureKey: 'build:retry',
          label: '重试构建',
          description: '对失败的构建任务进行重试',
        },
      });
    });

    it('should not update moduleId during sync', async () => {
      featureRegistry.register({
        key: 'build:create',
        label: '主干小白鼠构建',
        description: '创建主干小白鼠构建任务',
      });

      jest.spyOn(prisma.feature, 'upsert').mockResolvedValue(mockDbFeature() as any);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([]);

      await service.onModuleInit();

      expect(prisma.feature.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.not.objectContaining({ moduleId: expect.anything() }),
          create: expect.not.objectContaining({ moduleId: expect.anything() }),
        }),
      );
    });

    it('should mark inactive features that are no longer in code', async () => {
      featureRegistry.register({
        key: 'build:create',
        label: '主干小白鼠构建',
        description: '创建主干小白鼠构建任务',
      });

      const dbFeatures = [
        mockDbFeature({ id: BigInt(1), featureKey: 'build:create' }),
        mockDbFeature({ id: BigInt(2), featureKey: 'old:feature', label: '旧功能' }),
      ];

      jest.spyOn(prisma.feature, 'upsert').mockResolvedValue(mockDbFeature() as any);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue(dbFeatures as any);
      jest.spyOn(prisma.feature, 'update').mockResolvedValue({
        ...dbFeatures[1],
        isActive: false,
      } as any);

      await service.onModuleInit();

      expect(prisma.feature.update).toHaveBeenCalledTimes(1);
      expect(prisma.feature.update).toHaveBeenCalledWith({
        where: { id: BigInt(2) },
        data: { isActive: false },
      });
    });

    it('should not mark active features that still exist in code', async () => {
      featureRegistry.register({
        key: 'build:create',
        label: '主干小白鼠构建',
      });

      const dbFeatures = [mockDbFeature({ id: BigInt(1), featureKey: 'build:create' })];

      jest.spyOn(prisma.feature, 'upsert').mockResolvedValue(mockDbFeature() as any);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue(dbFeatures as any);
      jest.spyOn(prisma.feature, 'update').mockResolvedValue(mockDbFeature() as any);

      await service.onModuleInit();

      expect(prisma.feature.update).not.toHaveBeenCalled();
    });

    it('should handle features without description', async () => {
      featureRegistry.register({
        key: 'mr:force-delete',
        label: '强制删除MR',
      });

      jest.spyOn(prisma.feature, 'upsert').mockResolvedValue(mockDbFeature() as any);
      jest.spyOn(prisma.feature, 'findMany').mockResolvedValue([]);

      await service.onModuleInit();

      expect(prisma.feature.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({ description: null }),
          create: expect.objectContaining({ description: null }),
        }),
      );
    });
  });
});
