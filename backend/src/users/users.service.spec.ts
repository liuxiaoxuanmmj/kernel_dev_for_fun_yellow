import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('getMiniProfile', () => {
    it('应返回用户基本信息及在各组中的角色', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        displayName: '测试用户',
        email: 'test@example.com',
        role: 'DEVELOPER',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [{ id: BigInt(1), name: '成员组', active: true }],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('test@example.com');

      expect(result).toEqual({
        email: 'test@example.com',
        username: 'testuser',
        id: 'USER001',
        role: 'DEVELOPER',
        groups: [{ name: '成员组', roleInGroup: '成员' }],
      });
    });

    it('应正确返回用户作为PL的组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'pluser',
        displayName: 'PL用户',
        email: 'pl@example.com',
        role: 'PL',
        groupsAsPL: [{ id: BigInt(1), name: 'PL组1', active: true }, { id: BigInt(2), name: 'PL组2', active: true }],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('pl@example.com');

      expect(result.groups).toHaveLength(2);
      expect(result.groups).toContainEqual({ name: 'PL组1', roleInGroup: 'PL' });
      expect(result.groups).toContainEqual({ name: 'PL组2', roleInGroup: 'PL' });
    });

    it('应正确返回用户作为SE的组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'seuser',
        displayName: 'SE用户',
        email: 'se@example.com',
        role: 'SE',
        groupsAsPL: [],
        groupsAsSE: [{ id: BigInt(1), name: 'SE组', active: true }],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('se@example.com');

      expect(result.groups).toHaveLength(1);
      expect(result.groups[0]).toEqual({ name: 'SE组', roleInGroup: 'SE' });
    });

    it('应正确返回用户作为属地SE的组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'localchiefse',
        displayName: '属地SE用户',
        email: 'localchiefse@example.com',
        role: 'LOCAL_CHIEF_SE',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [{ id: BigInt(1), name: '属地SE组', active: true }],
        groupsAsMember: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('localchiefse@example.com');

      expect(result.groups).toHaveLength(1);
      expect(result.groups[0]).toEqual({ name: '属地SE组', roleInGroup: '属地SE' });
    });

    it('应正确返回用户作为普通成员的组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'memberuser',
        displayName: '成员用户',
        email: 'member@example.com',
        role: 'DEVELOPER',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [
          { id: BigInt(1), name: '组1', active: true },
          { id: BigInt(2), name: '组2', active: true },
        ],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('member@example.com');

      expect(result.groups).toHaveLength(2);
      expect(result.groups).toContainEqual({ name: '组1', roleInGroup: '成员' });
      expect(result.groups).toContainEqual({ name: '组2', roleInGroup: '成员' });
    });

    it('应正确返回用户的多角色组信息', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'multiroleuser',
        displayName: '多角色用户',
        email: 'multirole@example.com',
        role: 'SE',
        groupsAsPL: [{ id: BigInt(1), name: 'PL组', active: true }],
        groupsAsSE: [{ id: BigInt(2), name: 'SE组', active: true }],
        groupsAsLocalChiefSE: [{ id: BigInt(3), name: '属地SE组', active: true }],
        groupsAsMember: [{ id: BigInt(4), name: '成员组', active: true }],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('multirole@example.com');

      expect(result.groups).toHaveLength(4);
      expect(result.groups).toContainEqual({ name: 'PL组', roleInGroup: 'PL' });
      expect(result.groups).toContainEqual({ name: 'SE组', roleInGroup: 'SE' });
      expect(result.groups).toContainEqual({ name: '属地SE组', roleInGroup: '属地SE' });
      expect(result.groups).toContainEqual({ name: '成员组', roleInGroup: '成员' });
    });

    it('应过滤掉无效的组', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        displayName: '测试用户',
        email: 'test@example.com',
        role: 'PL',
        groupsAsPL: [
          { id: BigInt(1), name: '有效组', active: true },
          { id: BigInt(2), name: '无效组', active: false },
        ],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMiniProfile('test@example.com');

      expect(result.groups).toHaveLength(1);
      expect(result.groups[0]).toEqual({ name: '有效组', roleInGroup: 'PL' });
    });

    it('用户不存在时应抛出 NotFoundException', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getMiniProfile('notexist@example.com')).rejects.toThrow(NotFoundException);
      await expect(service.getMiniProfile('notexist@example.com')).rejects.toThrow('用户不存在');
    });

    it('应使用邮箱作为查询条件', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'testuser',
        displayName: '测试用户',
        email: 'test@example.com',
        role: 'DEVELOPER',
        groupsAsPL: [],
        groupsAsSE: [],
        groupsAsLocalChiefSE: [],
        groupsAsMember: [],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await service.getMiniProfile('test@example.com');

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        select: expect.objectContaining({
          id: true,
          username: true,
          displayName: true,
          email: true,
          role: true,
          groupsAsPL: expect.any(Object),
          groupsAsSE: expect.any(Object),
          groupsAsLocalChiefSE: expect.any(Object),
          groupsAsMember: expect.any(Object),
        }),
      });
    });
  });
});
