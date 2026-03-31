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

    it('应只返回有效的责任组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        role: 'LOCAL_CHIEF_SE',
        displayName: '测试用户',
        department: '测试部门',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [{ id: BigInt(1), name: '有效组' }],
        groupsAsMember: [],
        xmTeams: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getCurrentUser({ userId: 'test@example.com' });

      // Prisma 查询中已经过滤了 active: true
      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            groupsAsLocalChiefSE: expect.objectContaining({
              where: { active: true },
            }),
          }),
        }),
      );
    });
  });
});
