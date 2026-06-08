import { Test, TestingModule } from '@nestjs/testing';
import { FeatureGuard } from './feature.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '../../../generated/prisma/index.js';
import { REQUIRE_FEATURE_KEY } from '../constants/feature-registry.js';

describe('FeatureGuard', () => {
  let guard: FeatureGuard;
  let reflector: Reflector;
  let prisma: PrismaService;

  const mockPrismaService = {
    userFeature: {
      findFirst: jest.fn(),
    },
  };

  const createMockExecutionContext = (options: {
    user?: { userId: string; username: string; role: Role };
    featureKey?: string;
  }): ExecutionContext => {
    const handler = jest.fn();
    const classRef = jest.fn();

    return {
      getHandler: () => handler,
      getClass: () => classRef,
      switchToHttp: () => ({
        getRequest: () => ({
          user: options.user,
        }),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeatureGuard,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    guard = module.get<FeatureGuard>(FeatureGuard);
    reflector = module.get<Reflector>(Reflector);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockUser = (overrides?: any) => ({
    userId: 'user@example.com',
    username: 'testuser',
    role: Role.DEVELOPER,
    ...overrides,
  });

  const mockUserFeature = (overrides?: any) => ({
    id: BigInt(1),
    userEmail: 'user@example.com',
    featureKey: 'build:create',
    grantedBy: 'admin@example.com',
    grantedAt: new Date(),
    expiresAt: null,
    isActive: true,
    ...overrides,
  });

  // ============ canActivate ============

  describe('canActivate', () => {
    it('should allow access when no feature key is required', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

      const context = createMockExecutionContext({ user: mockUser() });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(prisma.userFeature.findFirst).not.toHaveBeenCalled();
    });

    it('should allow ADMINISTRATOR without checking UserFeature', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');

      const context = createMockExecutionContext({
        user: mockUser({ role: Role.ADMINISTRATOR }),
      });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(prisma.userFeature.findFirst).not.toHaveBeenCalled();
    });

    it('should allow access when user has active permission', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(mockUserFeature() as any);

      const context = createMockExecutionContext({ user: mockUser() });
      const result = await guard.canActivate(context);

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

    it('should throw ForbiddenException when user has no permission', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(null);

      const context = createMockExecutionContext({ user: mockUser() });

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when user is not logged in', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');

      const context = createMockExecutionContext({ user: undefined });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new ForbiddenException('未登录，无法校验功能权限'),
      );
    });

    it('should allow access when permission has null expiresAt', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(
        mockUserFeature({ expiresAt: null }) as any,
      );

      const context = createMockExecutionContext({ user: mockUser() });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should allow access when permission has future expiresAt', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(
        mockUserFeature({ expiresAt: new Date('2099-12-31') }) as any,
      );

      const context = createMockExecutionContext({ user: mockUser() });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException when permission is expired', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('build:create');
      // Prisma 的 OR 条件会在数据库层面过滤过期记录，mock 返回 null 模拟此行为
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(null);

      const context = createMockExecutionContext({ user: mockUser() });

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('should use featureKey from reflector metadata', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('mr:force-delete');
      jest.spyOn(prisma.userFeature, 'findFirst').mockResolvedValue(null);

      const context = createMockExecutionContext({ user: mockUser() });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new ForbiddenException('无权限执行此操作，需要功能点: mr:force-delete'),
      );
    });
  });
});
