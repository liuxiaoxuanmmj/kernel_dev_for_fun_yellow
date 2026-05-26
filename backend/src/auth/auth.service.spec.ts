import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { EncryptionUtil } from '../utils/encryption.util.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    menuConfig: {
      findMany: jest.fn().mockResolvedValue([
        { menuKey: 'dashboard' },
        { menuKey: 'review-management' },
        { menuKey: 'tests' },
        { menuKey: 'issues' },
        { menuKey: 'users' },
      ]),
    },
    userDeniedMenu: {
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
  };

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'JWT_SECRET') return 'test-secret';
      return null;
    }),
  };

  const mockEncryptionUtil = {
    encrypt: jest.fn().mockImplementation((data) => data),
    decrypt: jest.fn().mockImplementation((data) => data),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: EncryptionUtil,
          useValue: mockEncryptionUtil,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('getCurrentUser', () => {
    it('应返回包含属地SE组的用户信息', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        role: 'LOCAL_CHIEF_SE',
        displayName: '测试用户',
        department: '测试部门',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [
          { id: BigInt(1), name: '属地SE组1' },
          { id: BigInt(2), name: '属地SE组2' },
        ],
        groupsAsMember: [],
        xmTeams: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getCurrentUser({ userId: 'test@example.com' });

      expect(result).toHaveProperty('groups');
      expect(result.groups).toHaveLength(2);
      expect(result.groups[0]).toHaveProperty('role', 'LOCAL_CHIEF_SE');
    });

    it('应正确合并多角色用户的所有组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        role: 'SE',
        displayName: '测试用户',
        department: '测试部门',
        groupsAsPL: [{ id: BigInt(1), name: 'PL组' }],
        groupsAsSE: [{ id: BigInt(2), name: 'SE组' }],
        groupsAsLocalChiefSE: [{ id: BigInt(3), name: '属地SE组' }],
        groupsAsMember: [{ id: BigInt(4), name: '成员组' }],
        xmTeams: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getCurrentUser({ userId: 'test@example.com' });

      expect(result.groups).toHaveLength(4);
      expect(result.groups).toContainEqual(expect.objectContaining({ name: 'PL组', role: 'PL' }));
      expect(result.groups).toContainEqual(expect.objectContaining({ name: 'SE组', role: 'SE' }));
      expect(result.groups).toContainEqual(expect.objectContaining({ name: '属地SE组', role: 'LOCAL_CHIEF_SE' }));
      expect(result.groups).toContainEqual(expect.objectContaining({ name: '成员组', role: 'MEMBER' }));
    });

    it('应对用户在同一组的多角色进行去重', async () => {
      // 模拟用户既是某组的SE又是该组的属地SE（虽然业务上不合理，但测试去重逻辑）
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        role: 'SE',
        displayName: '测试用户',
        department: '测试部门',
        groupsAsPL: [],
        groupsAsSE: [{ id: BigInt(1), name: '组1' }],
        groupsAsLocalChiefSE: [{ id: BigInt(1), name: '组1' }],
        groupsAsMember: [],
        xmTeams: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getCurrentUser({ userId: 'test@example.com' });

      // 去重后应该只有一条记录
      expect(result.groups).toHaveLength(1);
    });

    it('无属地SE组时应返回空数组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        role: 'DEVELOPER',
        displayName: '测试用户',
        department: '测试部门',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [{ id: BigInt(1), name: '成员组' }],
        xmTeams: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getCurrentUser({ userId: 'test@example.com' });

      expect(result.groups).toHaveLength(1);
      expect(result.groups[0].role).toBe('MEMBER');
    });

    it('用户不存在时应抛出 UnauthorizedException', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getCurrentUser({ userId: 'notexist@example.com' })).rejects.toThrow(UnauthorizedException);
    });

    // 注意: active字段已删除,改为硬删除,无需过滤active状态
    // it('应只返回有效的责任组', async () => {
    //   该测试已废弃,因为Group模型不再有active字段
    // });
  });

  /**
   * findOrCreateOAuthUser 测试套件
   * 职责：验证 OAuth 登录时 domainAccount（uid）的正确处理
   * 遵循 SRP：与 getCurrentUser 的职责分离，独立测试 OAuth 用户创建/更新逻辑
   */
  describe('findOrCreateOAuthUser', () => {
    /**
     * 测试场景：OAuth 首次登录，用户不存在
     * 验证：创建新用户时 userInfo.uid 被写入 domainAccount
     */
    it('应创建新OAuth用户并将uid写入domainAccount', async () => {
      const userInfo = {
        employeeNumber: 'EMP001',
        email: 'oauth@example.com',
        displayNameCn: 'OAuth用户',
        uid: 'oauth_uid_123',
      };

      // 模拟用户不存在
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({
        email: userInfo.email,
        id: userInfo.employeeNumber,
        username: userInfo.displayNameCn,
        domainAccount: userInfo.uid,
        role: 'DEVELOPER',
        password: null,
      });

      const result = await service.findOrCreateOAuthUser(userInfo, 'mock-access-token');

      // 验证创建调用包含 domainAccount
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: userInfo.uid,
          }),
        }),
      );
      // 验证返回结果包含 domainAccount
      expect(result).toHaveProperty('domainAccount', userInfo.uid);
    });

    /**
     * 测试场景：OAuth 重复登录，用户已存在
     * 验证：更新用户信息时 domainAccount 被同步更新为最新的 uid
     */
    it('应更新已有OAuth用户并同步domainAccount', async () => {
      const userInfo = {
        employeeNumber: 'EMP001',
        email: 'oauth@example.com',
        displayNameCn: 'OAuth用户新名字',
        uid: 'oauth_uid_new_456',
      };

      const existingUser = {
        email: userInfo.email,
        id: userInfo.employeeNumber,
        username: 'OAuth用户旧名字',
        domainAccount: 'oauth_uid_old_123',
        role: 'DEVELOPER',
        password: null,
      };

      // 模拟用户已存在
      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...existingUser,
        username: userInfo.displayNameCn,
        domainAccount: userInfo.uid,
      });

      const result = await service.findOrCreateOAuthUser(userInfo, 'mock-access-token');

      // 验证更新调用包含新的 domainAccount
      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: userInfo.uid,
          }),
        }),
      );
      // 验证返回结果 domainAccount 已更新
      expect(result).toHaveProperty('domainAccount', userInfo.uid);
    });

    /**
     * 测试场景：OAuth userInfo 中缺少 uid 字段
     * 验证：创建新用户时 domainAccount 应设为 null（避免 undefined 入库）
     */
    it('userInfo缺少uid时domainAccount应为null', async () => {
      const userInfo = {
        employeeNumber: 'EMP001',
        email: 'oauth@example.com',
        displayNameCn: 'OAuth用户',
        // 注意：没有 uid 字段
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({
        email: userInfo.email,
        id: userInfo.employeeNumber,
        username: userInfo.displayNameCn,
        domainAccount: null,
        role: 'DEVELOPER',
        password: null,
      });

      const result = await service.findOrCreateOAuthUser(userInfo, 'mock-access-token');

      // 验证创建时 domainAccount 为 null
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: null,
          }),
        }),
      );
      expect(result).toHaveProperty('domainAccount', null);
    });
  });
});
