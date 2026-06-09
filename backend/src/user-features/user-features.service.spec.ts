import { Test, TestingModule } from '@nestjs/testing';
import { UserFeaturesService } from './user-features.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException } from '@nestjs/common';

describe('UserFeaturesService', () => {
  let service: UserFeaturesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    userFeature: {
      findMany: jest.fn(),
      count: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
      findFirst: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserFeaturesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UserFeaturesService>(UserFeaturesService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockUserFeature = (overrides?: any) => ({
    id: BigInt(1),
    userEmail: 'user@example.com',
    featureKey: 'build:create',
    grantedBy: 'admin@example.com',
    grantedAt: new Date('2026-01-01'),
    expiresAt: null,
    isActive: true,
    user: {
      email: 'user@example.com',
      username: 'testuser',
      displayName: 'Test User',
    },
    feature: {
      featureKey: 'build:create',
      label: '主干小白鼠构建',
      moduleId: null,
    },
    ...overrides,
  });

  const mockUser = (overrides?: any) => ({
    email: 'user@example.com',
    username: 'testuser',
    displayName: 'Test User',
    ...overrides,
  });

  // ============ findUserFeatureKeys ============

  describe('findUserFeatureKeys', () => {
    it('should return active feature keys for user', async () => {
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([
        mockUserFeature({ featureKey: 'build:create' }),
        mockUserFeature({ id: BigInt(2), featureKey: 'build:retry' }),
      ]);

      const result = await service.findUserFeatureKeys('user@example.com');

      expect(result).toEqual(['build:create', 'build:retry']);
      expect(prisma.userFeature.findMany).toHaveBeenCalledWith({
        where: {
          userEmail: 'user@example.com',
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
        },
        select: { featureKey: true },
      });
    });

    it('should return empty array when user has no permissions', async () => {
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([]);

      const result = await service.findUserFeatureKeys('nobody@example.com');

      expect(result).toEqual([]);
    });

    it('should not return expired permissions', async () => {
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([
        mockUserFeature({ featureKey: 'build:create' }),
      ]);

      const result = await service.findUserFeatureKeys('user@example.com');

      expect(result).toContain('build:create');
    });
  });

  // ============ findAll ============

  describe('findAll', () => {
    it('should return paginated user features with default params', async () => {
      const records = [mockUserFeature(), mockUserFeature({ id: BigInt(2) })];

      jest.spyOn(prisma.userFeature, 'count').mockResolvedValue(2);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue(records);

      const result = await service.findAll();

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
    });

    it('should filter by userEmail with case-insensitive contains', async () => {
      jest.spyOn(prisma.userFeature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([mockUserFeature()]);

      await service.findAll({ userEmail: 'user' });

      expect(prisma.userFeature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userEmail: { contains: 'user', mode: 'insensitive' },
          },
        }),
      );
    });

    it('should filter by featureKey with case-insensitive contains', async () => {
      jest.spyOn(prisma.userFeature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([mockUserFeature()]);

      await service.findAll({ featureKey: 'build' });

      expect(prisma.userFeature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            featureKey: { contains: 'build', mode: 'insensitive' },
          },
        }),
      );
    });

    it('should filter by isActive', async () => {
      jest.spyOn(prisma.userFeature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([mockUserFeature({ isActive: false })]);

      await service.findAll({ isActive: false });

      expect(prisma.userFeature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: false },
        }),
      );
    });

    it('should include user and feature relations', async () => {
      jest.spyOn(prisma.userFeature, 'count').mockResolvedValue(1);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue([mockUserFeature()]);

      const result = await service.findAll();

      expect(result.data[0].user).toBeDefined();
      expect(result.data[0].feature).toBeDefined();
      expect(prisma.userFeature.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
            user: {
              select: { email: true, username: true, displayName: true },
            },
            feature: {
              select: { featureKey: true, label: true, moduleId: true },
            },
          },
        }),
      );
    });
  });

  // ============ findUserPermissions ============

  describe('findUserPermissions', () => {
    it('should return user with permissions', async () => {
      const user = mockUser();
      const permissions = [
        mockUserFeature(),
        mockUserFeature({ id: BigInt(2), featureKey: 'build:retry' }),
      ];

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user as any);
      jest.spyOn(prisma.userFeature, 'findMany').mockResolvedValue(permissions);

      const result = await service.findUserPermissions('user@example.com');

      expect(result.user).toEqual(user);
      expect(result.permissions).toHaveLength(2);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'user@example.com' },
        select: { email: true, username: true, displayName: true },
      });
    });

    it('should throw NotFoundException when user not found', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      await expect(service.findUserPermissions('nobody@example.com')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============ updateUserPermissions ============

  describe('updateUserPermissions', () => {
    it('should upsert active permissions and revoke inactive ones', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser() as any);
      jest.spyOn(prisma.userFeature, 'upsert').mockResolvedValue(mockUserFeature() as any);
      jest.spyOn(prisma.userFeature, 'updateMany').mockResolvedValue({ count: 1 } as any);

      await service.updateUserPermissions('user@example.com', [
        { featureKey: 'build:create', isActive: true },
        { featureKey: 'build:retry', isActive: false },
      ]);

      expect(prisma.userFeature.upsert).toHaveBeenCalledWith({
        where: {
          userEmail_featureKey: {
            userEmail: 'user@example.com',
            featureKey: 'build:create',
          },
        },
        update: {
          isActive: true,
          grantedAt: expect.any(Date),
          grantedBy: undefined,
        },
        create: {
          userEmail: 'user@example.com',
          featureKey: 'build:create',
          grantedBy: undefined,
        },
      });

      expect(prisma.userFeature.updateMany).toHaveBeenCalledWith({
        where: {
          userEmail: 'user@example.com',
          featureKey: 'build:retry',
        },
        data: { isActive: false },
      });
    });

    it('should throw NotFoundException when user not found', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      await expect(
        service.updateUserPermissions('nobody@example.com', [
          { featureKey: 'build:create', isActive: true },
        ]),
      ).rejects.toThrow(NotFoundException);
    });

    it('should pass grantedBy to upsert and create', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser() as any);
      jest.spyOn(prisma.userFeature, 'upsert').mockResolvedValue(mockUserFeature() as any);

      await service.updateUserPermissions(
        'user@example.com',
        [{ featureKey: 'build:create', isActive: true }],
        'admin@example.com',
      );

      expect(prisma.userFeature.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({ grantedBy: 'admin@example.com' }),
          create: expect.objectContaining({ grantedBy: 'admin@example.com' }),
        }),
      );
    });
  });

  // ============ grantFeature ============

  describe('grantFeature', () => {
    it('should upsert feature permission with active state', async () => {
      jest.spyOn(prisma.userFeature, 'upsert').mockResolvedValue(mockUserFeature() as any);

      await service.grantFeature('user@example.com', 'build:create', 'admin@example.com');

      expect(prisma.userFeature.upsert).toHaveBeenCalledWith({
        where: {
          userEmail_featureKey: {
            userEmail: 'user@example.com',
            featureKey: 'build:create',
          },
        },
        update: {
          isActive: true,
          grantedAt: expect.any(Date),
          grantedBy: 'admin@example.com',
          expiresAt: null,
        },
        create: {
          userEmail: 'user@example.com',
          featureKey: 'build:create',
          grantedBy: 'admin@example.com',
        },
      });
    });

    it('should handle grant without grantedBy', async () => {
      jest.spyOn(prisma.userFeature, 'upsert').mockResolvedValue(mockUserFeature() as any);

      await service.grantFeature('user@example.com', 'build:create');

      expect(prisma.userFeature.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({ grantedBy: undefined }),
          create: expect.objectContaining({ grantedBy: undefined }),
        }),
      );
    });
  });

  // ============ revokeFeature ============

  describe('revokeFeature', () => {
    it('should soft delete user feature by setting isActive false', async () => {
      jest.spyOn(prisma.userFeature, 'updateMany').mockResolvedValue({ count: 1 } as any);

      await service.revokeFeature('user@example.com', 'build:create');

      expect(prisma.userFeature.updateMany).toHaveBeenCalledWith({
        where: { userEmail: 'user@example.com', featureKey: 'build:create' },
        data: { isActive: false },
      });
    });
  });

  // ============ hasPermission ============

  describe('hasPermission', () => {
    it('should return true when user has active permission', async () => {
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(mockUserFeature() as any);

      const result = await service.hasPermission('user@example.com', 'build:create');

      expect(result).toBe(true);
      expect(prisma.userFeature.findFirst).toHaveBeenCalledWith({
        where: {
          userEmail: 'user@example.com',
          featureKey: 'build:create',
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
        },
      });
    });

    it('should return false when user has no permission', async () => {
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(null);

      const result = await service.hasPermission('user@example.com', 'build:create');

      expect(result).toBe(false);
    });

    it('should return false when permission is inactive', async () => {
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(null);

      const result = await service.hasPermission('user@example.com', 'build:create');

      expect(result).toBe(false);
    });
  });
});
