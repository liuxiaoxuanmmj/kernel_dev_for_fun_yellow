import { Test, TestingModule } from '@nestjs/testing';
import { AdminRoleGuard } from './admin-role.guard.js';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '../../../generated/prisma/index.js';

describe('AdminRoleGuard', () => {
  let guard: AdminRoleGuard;

  const createMockExecutionContext = (user?: { userId: string; username: string; role: Role }): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          user,
        }),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminRoleGuard],
    }).compile();

    guard = module.get<AdminRoleGuard>(AdminRoleGuard);
  });

  // ============ canActivate ============

  describe('canActivate', () => {
    it('should allow access for ADMINISTRATOR', () => {
      const context = createMockExecutionContext({
        userId: 'admin@example.com',
        username: 'admin',
        role: Role.ADMINISTRATOR,
      });

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException for non-administrator roles', () => {
      const nonAdminRoles = [
        Role.DEVELOPER,
        Role.SE,
        Role.PL,
        Role.XM,
        Role.TESTER,
        Role.LOCAL_CHIEF_SE,
        Role.CHIEF_ARCHITECT,
        Role.PRODUCT_PM,
      ];

      for (const role of nonAdminRoles) {
        const context = createMockExecutionContext({
          userId: 'user@example.com',
          username: 'user',
          role,
        });

        expect(() => guard.canActivate(context)).toThrow(
          new ForbiddenException('仅系统管理员可操作'),
        );
      }
    });

    it('should throw ForbiddenException when user is not logged in', () => {
      const context = createMockExecutionContext(undefined);

      expect(() => guard.canActivate(context)).toThrow(
        new ForbiddenException('未登录'),
      );
    });
  });
});
