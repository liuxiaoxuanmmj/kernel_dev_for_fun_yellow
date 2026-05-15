import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserPermissionsService } from '../user-permissions/user-permissions.service.js';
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
    $queryRawUnsafe: jest.fn(),
  };

  const mockUserPermissionsService = {
    denyMenu: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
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

    // 注意: active字段已删除,改为硬删除,无需过滤无效组
    // it('应过滤掉无效的组', async () => {
    //   该测试已废弃,因为Group模型不再有active字段
    // });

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

  /**
   * create 测试套件
   * 职责：验证手动创建用户时 domainAccount 能正确保存
   * 遵循 SRP：与 getMiniProfile 的职责分离
   */
  describe('create', () => {
    /**
     * 测试场景：手动创建用户时传入 domainAccount
     * 验证：domainAccount 被正确保存到数据库
     */
    it('应保存domainAccount到数据库', async () => {
      const createData = {
        id: 'USER001',
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        role: 'DEVELOPER',
        domainAccount: 'domain_001',
      };

      mockPrismaService.user.create.mockResolvedValue({
        id: createData.id,
        username: createData.username,
        email: createData.email,
        role: createData.role,
        domainAccount: createData.domainAccount,
      });

      const result = await service.create(createData);

      // 验证 Prisma create 调用包含 domainAccount
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: createData.domainAccount,
          }),
        }),
      );
      // 验证返回结果包含 domainAccount
      expect(result).toHaveProperty('domainAccount', createData.domainAccount);
    });

    /**
     * 测试场景：创建用户时未传 domainAccount
     * 验证：domainAccount 默认为 null
     */
    it('未传domainAccount时应设为null', async () => {
      const createData = {
        id: 'USER002',
        username: 'testuser2',
        email: 'test2@example.com',
        password: 'password123',
        role: 'TESTER',
        // 注意：没有 domainAccount 字段
      };

      mockPrismaService.user.create.mockResolvedValue({
        id: createData.id,
        username: createData.username,
        email: createData.email,
        role: createData.role,
        domainAccount: null,
      });

      await service.create(createData);

      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: null,
          }),
        }),
      );
    });
  });

  /**
   * findAll 测试套件
   * 职责：验证用户列表查询和关键词搜索时 domainAccount 的正确处理
   */
  describe('findAll', () => {
    /**
     * 测试场景：查询用户列表
     * 验证：返回结果中包含 domainAccount 字段
     */
    it('应返回包含domainAccount的用户列表', async () => {
      const mockUsers = [
        {
          id: 'USER001',
          username: 'user1',
          email: 'user1@example.com',
          domainAccount: 'domain_001',
          role: 'DEVELOPER',
          createdAt: new Date(),
        },
        {
          id: 'USER002',
          username: 'user2',
          email: 'user2@example.com',
          domainAccount: null,
          role: 'TESTER',
          createdAt: new Date(),
        },
      ];

      mockPrismaService.user.count.mockResolvedValue(2);
      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      // 验证返回数据长度
      expect(result.data).toHaveLength(2);
      // 验证第一条记录 domainAccount 正确
      expect(result.data[0]).toHaveProperty('domainAccount', 'domain_001');
      // 验证第二条记录 domainAccount 为 null
      expect(result.data[1]).toHaveProperty('domainAccount', null);
    });

    /**
     * 测试场景：关键词搜索覆盖 domainAccount 字段
     * 验证：当传入 keyword 时，searchUsersWithEscapedLike 返回的结果包含 domainAccount
     *
     * 注意：当 keyword 存在时，findAll 会走 searchUsersWithEscapedLike 私有方法
     * （使用 $queryRawUnsafe 执行原始 SQL），需要 mock $queryRawUnsafe
     */
    it('关键词搜索应覆盖domainAccount字段', async () => {
      const mockUser = {
        id: 'USER001',
        username: 'user1',
        email: 'user1@example.com',
        domainAccount: 'test_domain_001',
        role: 'DEVELOPER',
        createdAt: new Date(),
      };

      // Mock $queryRawUnsafe：第一次调用返回 count，第二次返回数据
      mockPrismaService.$queryRawUnsafe
        .mockResolvedValueOnce([{ count: BigInt(1) }])
        .mockResolvedValueOnce([mockUser]);

      const result = await service.findAll({ keyword: 'test_domain', page: 1, pageSize: 10 });

      // 验证返回结果包含 domainAccount
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toHaveProperty('domainAccount', 'test_domain_001');

      // 验证 $queryRawUnsafe 的 SQL 查询中包含 domainAccount 字段
      const calls = mockPrismaService.$queryRawUnsafe.mock.calls;
      const dataQueryCall = calls.find(
        (call: any[]) => typeof call[0] === 'string' && call[0].includes('"domainAccount"'),
      );
      expect(dataQueryCall).toBeDefined();
    });
  });

  /**
   * update 测试套件
   * 职责：验证用户更新时 domainAccount 的正确处理
   */
  describe('update', () => {
    /**
     * 测试场景：更新用户的 domainAccount
     * 验证：更新后 domainAccount 值正确
     */
    it('应更新用户的domainAccount', async () => {
      const userId = 'USER001';
      const existingUser = {
        id: userId,
        username: 'oldname',
        email: 'old@example.com',
        role: 'DEVELOPER',
        domainAccount: 'old_domain',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...existingUser,
        domainAccount: 'new_domain',
      });

      const result = await service.update(userId, { domainAccount: 'new_domain' });

      // 验证 update 调用包含新的 domainAccount
      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: 'new_domain',
          }),
        }),
      );
      // 验证返回结果 domainAccount 已更新
      expect(result).toHaveProperty('domainAccount', 'new_domain');
    });

    /**
     * 测试场景：传入空字符串 domainAccount
     * 验证：应设为 null（遵循后端的 data.domainAccount || null 逻辑）
     */
    it('传入空domainAccount时应设为null', async () => {
      const userId = 'USER001';
      const existingUser = {
        id: userId,
        username: 'testuser',
        email: 'test@example.com',
        role: 'DEVELOPER',
        domainAccount: 'old_domain',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...existingUser,
        domainAccount: null,
      });

      await service.update(userId, { domainAccount: '' });

      // 验证 update 调用将 domainAccount 设为 null
      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            domainAccount: null,
          }),
        }),
      );
    });
  });
});
