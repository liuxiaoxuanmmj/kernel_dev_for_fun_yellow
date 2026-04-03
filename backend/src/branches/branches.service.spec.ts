import { Test, TestingModule } from '@nestjs/testing';
import { BranchesService } from './branches.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

/**
 * BranchesService 单元测试套件
 * 测试分支管理服务的所有方法，包括：
 * - 分支CRUD操作
 * - 多PM Owner关联管理
 * - 分页、过滤、排序功能
 * - 统计功能
 */
describe('BranchesService', () => {
  let service: BranchesService;
  let prisma: PrismaService;

  /**
   * 模拟PM Owner用户数据
   * 用于构建多对多关联的中间表数据
   */
  const mockPMOwners = [
    {
      id: '1',
      pmOwnerId: 'user1@example.com',
      pmOwner: {
        id: 'USER001',
        email: 'user1@example.com',
        username: '张三',
        displayName: '张三(测试)',
      },
    },
    {
      id: '2',
      pmOwnerId: 'user2@example.com',
      pmOwner: {
        id: 'USER002',
        email: 'user2@example.com',
        username: '李四',
        displayName: '李四(测试)',
      },
    },
  ];

  /**
   * 模拟分支数据（Prisma返回格式）
   * 包含多对多关联的pmOwners数组
   */
  const mockBranchesFromDb = [
    {
      id: BigInt(1),
      name: 'hione_dev',
      type: 'HIONE_DEV',
      status: 'ACTIVE',
      description: '开发分支',
      wikiUrl: 'https://wiki.example.com/hione_dev',
      repoUrl: 'https://git.example.com/hione.git',
      branchName: 'dev',
      createdAt: new Date(),
      pmOwners: [mockPMOwners[0]], // 单个PM Owner
    },
    {
      id: BigInt(2),
      name: 'hione_main',
      type: 'HIONE_MAIN',
      status: 'ACTIVE',
      description: '主干分支',
      wikiUrl: null,
      repoUrl: null,
      branchName: null,
      createdAt: new Date(),
      pmOwners: [], // 无PM Owner
    },
    {
      id: BigInt(3),
      name: 'v1_commercial',
      type: 'COMMERCIAL',
      status: 'INACTIVE',
      description: '商用分支',
      wikiUrl: 'https://wiki.example.com/v1',
      repoUrl: 'https://git.example.com/v1.git',
      branchName: 'release/v1',
      createdAt: new Date(),
      pmOwners: mockPMOwners, // 多个PM Owner
    },
  ];

  /**
   * 每个测试前的初始化工作
   * 创建测试模块并注入模拟的PrismaService
   */
  /**
   * 每个测试前的初始化工作
   * 创建测试模块并注入模拟的PrismaService
   * 确保每个测试用例都是独立的，支持重复运行
   */
  beforeEach(async () => {
    // 创建模拟Prisma客户端对象
    const mockPrismaClient = {
      reviewBranch: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        groupBy: jest.fn(),
      },
      reviewBranchPMOwner: {
        deleteMany: jest.fn(),
      },
      reviewSchedule: {
        findMany: jest.fn(),
      },
      user: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BranchesService,
        {
          provide: PrismaService,
          useValue: {
            ...mockPrismaClient,
            // $transaction 接收一个回调函数，将 mockPrismaClient 作为参数传递给它
            $transaction: jest.fn((callback) => callback(mockPrismaClient)),
          },
        },
      ],
    }).compile();

    service = module.get<BranchesService>(BranchesService);
    prisma = module.get<PrismaService>(PrismaService);

    // 清除所有mock的调用记录，确保测试间相互独立
    jest.clearAllMocks();
  });

  /**
   * 每个测试后的清理工作
   * 确保测试用例可以重复运行
   */
  afterEach(() => {
    jest.clearAllMocks();
  });

  /**
   * ==================== create 方法测试 ====================
   */
  describe('create', () => {
    it('应该成功创建分支并关联多个PM Owner', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        description: '新分支',
        wikiUrl: 'https://wiki.example.com/new',
        repoUrl: 'https://git.example.com/new.git',
        branchName: 'feature/new',
        pmOwnerIds: ['user1@example.com', 'user2@example.com'],
      };

      const expectedResult = {
        id: BigInt(4),
        ...createData,
        status: 'ACTIVE',
        createdAt: new Date(),
        pmOwners: mockPMOwners,
      };

      // 模拟用户存在校验通过
      (prisma.user.findMany as jest.Mock).mockResolvedValue([
        { email: 'user1@example.com' },
        { email: 'user2@example.com' },
      ]);
      (prisma.reviewBranch.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(createData);

      // 验证批量用户校验调用
      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { email: { in: createData.pmOwnerIds } },
        select: { email: true },
      });

      // 验证创建分支时包含中间表关联
      expect(prisma.reviewBranch.create).toHaveBeenCalledWith({
        data: {
          name: createData.name,
          type: createData.type,
          description: createData.description,
          wikiUrl: createData.wikiUrl,
          repoUrl: createData.repoUrl,
          branchName: createData.branchName,
          pmOwners: {
            create: [
              { pmOwnerId: 'user1@example.com' },
              { pmOwnerId: 'user2@example.com' },
            ],
          },
        },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      // 验证返回结果包含pmOwners数组
      expect(result).toEqual(expectedResult);
      expect(result.pmOwners).toBeInstanceOf(Array);
      expect(result.pmOwners).toHaveLength(2);
    });

    it('部分PM Owner不存在时应抛出BadRequestException并列出不存在的用户', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        pmOwnerIds: ['user1@example.com', 'nonexistent@example.com', 'user2@example.com'],
      };

      // 模拟部分用户存在
      (prisma.user.findMany as jest.Mock).mockResolvedValue([
        { email: 'user1@example.com' },
        { email: 'user2@example.com' },
      ]);

      await expect(service.create(createData)).rejects.toThrow(BadRequestException);
      await expect(service.create(createData)).rejects.toThrow('指定的PM Owner不存在: nonexistent@example.com');
    });

    it('所有PM Owner都不存在时应抛出BadRequestException', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        pmOwnerIds: ['ghost1@example.com', 'ghost2@example.com'],
      };

      (prisma.user.findMany as jest.Mock).mockResolvedValue([]);

      await expect(service.create(createData)).rejects.toThrow(BadRequestException);
      await expect(service.create(createData)).rejects.toThrow('ghost1@example.com, ghost2@example.com');
    });

    it('不指定PM Owner时应该成功创建分支', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        description: '无PM Owner的分支',
      };

      const expectedResult = {
        id: BigInt(4),
        ...createData,
        repoUrl: null,
        branchName: null,
        status: 'ACTIVE',
        createdAt: new Date(),
        pmOwners: [],
      };

      (prisma.reviewBranch.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(createData);

      // 不指定PM Owner时不校验用户
      expect(prisma.user.findMany).not.toHaveBeenCalled();

      // 验证不创建pmOwners关联
      expect(prisma.reviewBranch.create).toHaveBeenCalledWith({
        data: {
          name: createData.name,
          type: createData.type,
          description: createData.description,
          wikiUrl: undefined,
          repoUrl: undefined,
          branchName: undefined,
          pmOwners: undefined,
        },
        include: expect.any(Object),
      });

      expect(result.pmOwners).toEqual([]);
    });

    it('指定空数组PM Owner时应成功创建分支（表示清空）', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        pmOwnerIds: [],
      };

      const expectedResult = {
        id: BigInt(4),
        name: 'new_branch',
        type: 'HIONE_DEV',
        status: 'ACTIVE',
        createdAt: new Date(),
        pmOwners: [],
      };

      (prisma.reviewBranch.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(createData);

      expect(prisma.user.findMany).not.toHaveBeenCalled();
      expect(result.pmOwners).toEqual([]);
    });
  });

  /**
   * ==================== findAll 方法测试 ====================
   */
  describe('findAll', () => {
    it('应该返回分页的分支列表（包含pmOwners数组）', async () => {
      const mockTotal = mockBranchesFromDb.length;

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockTotal);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll();

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({ where: {} });
      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith({
        where: {},
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });

      expect(result).toEqual({
        data: mockBranchesFromDb,
        total: mockTotal,
        page: 1,
        pageSize: 10,
      });

      // 验证返回的数据包含pmOwners字段
      expect(result.data[0]).toHaveProperty('pmOwners');
      expect(result.data[0].pmOwners).toBeInstanceOf(Array);
    });

    it('应该支持按单个状态过滤', async () => {
      const activeBranches = mockBranchesFromDb.filter((b) => b.status === 'ACTIVE');

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(activeBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(activeBranches);

      const result = await service.findAll({ status: 'ACTIVE' });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { status: 'ACTIVE' },
      });
      expect(result.data).toEqual(activeBranches);
      expect(result.total).toBe(2);
    });

    it('应该支持按多个状态过滤', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranchesFromDb.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll({ statuses: ['ACTIVE', 'INACTIVE'] });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { status: { in: ['ACTIVE', 'INACTIVE'] } },
      });
    });

    it('应该支持按单个类型过滤', async () => {
      const devBranches = mockBranchesFromDb.filter((b) => b.type === 'HIONE_DEV');

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(devBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(devBranches);

      const result = await service.findAll({ type: 'HIONE_DEV' });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { type: 'HIONE_DEV' },
      });
      expect(result.total).toBe(1);
    });

    it('应该支持按多个类型过滤', async () => {
      const filteredBranches = mockBranchesFromDb.filter((b) =>
        ['HIONE_DEV', 'HIONE_MAIN'].includes(b.type),
      );

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(filteredBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(filteredBranches);

      const result = await service.findAll({ types: ['HIONE_DEV', 'HIONE_MAIN'] });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { type: { in: ['HIONE_DEV', 'HIONE_MAIN'] } },
      });
      expect(result.total).toBe(2);
    });

    it('应该支持通过pmOwner.username进行关键词搜索', async () => {
      const keyword = '张三';
      const matchedBranches = [mockBranchesFromDb[0]];

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(matchedBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(matchedBranches);

      const result = await service.findAll({ keyword });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: keyword, mode: 'insensitive' } },
            { description: { contains: keyword, mode: 'insensitive' } },
            { branchName: { contains: keyword, mode: 'insensitive' } },
            {
              pmOwners: {
                some: {
                  pmOwner: {
                    username: { contains: keyword, mode: 'insensitive' },
                  },
                },
              },
            },
            {
              pmOwners: {
                some: {
                  pmOwner: {
                    email: { contains: keyword, mode: 'insensitive' },
                  },
                },
              },
            },
          ],
        },
      });
    });

    it('应该支持通过branchName进行关键词搜索', async () => {
      const keyword = 'release';

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(1);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue([mockBranchesFromDb[2]]);

      await service.findAll({ keyword });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { branchName: { contains: keyword, mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('应该支持分页参数', async () => {
      const page = 2;
      const pageSize = 5;

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(20);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.findAll({ page, pageSize });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 5, // (2-1) * 5
          take: 5,
        }),
      );
      expect(result.page).toBe(2);
      expect(result.pageSize).toBe(5);
    });

    it('应该支持组合过滤条件', async () => {
      const filteredBranches = mockBranchesFromDb.filter(
        (b) => b.status === 'ACTIVE' && b.type === 'HIONE_DEV',
      );

      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(filteredBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(filteredBranches);

      const result = await service.findAll({
        status: 'ACTIVE',
        type: 'HIONE_DEV',
      });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: {
          status: 'ACTIVE',
          type: 'HIONE_DEV',
        },
      });
      expect(result.total).toBe(1);
    });

    it('应该支持按创建时间升序排序', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranchesFromDb.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      await service.findAll({
        sortField: 'createdAt',
        sortOrder: 'asc',
      });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'asc' },
        }),
      );
    });

    it('应该支持按创建时间降序排序', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranchesFromDb.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      await service.findAll({
        sortField: 'createdAt',
        sortOrder: 'desc',
      });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('默认应该按createdAt desc排序', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranchesFromDb.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      await service.findAll({});

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        }),
      );
    });
  });

  /**
   * ==================== findOne 方法测试 ====================
   */
  describe('findOne', () => {
    it('应该根据ID返回分支详情（包含pmOwners数组）', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.findOne(BigInt(1));

      expect(prisma.reviewBranch.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      expect(result).toEqual(mockBranchesFromDb[0]);
      expect(result.pmOwners).toBeInstanceOf(Array);
    });

    it('分支不存在时应抛出NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(NotFoundException);
    });
  });

  /**
   * ==================== findByName 方法测试 ====================
   */
  describe('findByName', () => {
    it('应该根据名称返回分支详情（包含pmOwners数组）', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.findByName('hione_dev');

      expect(prisma.reviewBranch.findUnique).toHaveBeenCalledWith({
        where: { name: 'hione_dev' },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      expect(result).toEqual(mockBranchesFromDb[0]);
    });

    it('分支不存在时应抛出NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findByName('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  /**
   * ==================== findByType 方法测试 ====================
   */
  describe('findByType', () => {
    it('应该根据类型返回分支列表（包含pmOwners数组）', async () => {
      const devBranches = mockBranchesFromDb.filter((b) => b.type === 'HIONE_DEV');

      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(devBranches);

      const result = await service.findByType('HIONE_DEV');

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith({
        where: { type: 'HIONE_DEV' },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      expect(result).toEqual(devBranches);
      expect(result[0].pmOwners).toBeDefined();
    });
  });

  /**
   * ==================== update 方法测试 ====================
   */
  describe('update', () => {
    it('应该成功更新分支基本信息', async () => {
      const updateData = { name: 'updated_name', description: '更新后的描述' };
      const updatedBranch = { ...mockBranchesFromDb[0], ...updateData };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranch);

      const result = await service.update(BigInt(1), updateData);

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: {
          name: updateData.name,
          description: updateData.description,
        },
        include: expect.any(Object),
      });

      expect(result).toEqual(updatedBranch);
    });

    it('分支不存在时应抛出NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.update(BigInt(999), { name: 'test' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('更新PM Owner列表时应该先删除旧关联再创建新关联', async () => {
      const updateData = {
        pmOwnerIds: ['newuser@example.com'],
      };

      const updatedBranch = {
        ...mockBranchesFromDb[0],
        pmOwners: [
          {
            id: '3',
            pmOwnerId: 'newuser@example.com',
            pmOwner: {
              id: 'USER003',
              email: 'newuser@example.com',
              username: '王五',
              displayName: '王五(新)',
            },
          },
        ],
      };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.user.findMany as jest.Mock).mockResolvedValue([{ email: 'newuser@example.com' }]);
      (prisma.reviewBranchPMOwner.deleteMany as jest.Mock).mockResolvedValue({ count: 1 });
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranch);

      // 模拟事务
      jest.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback(prisma);
      });

      const result = await service.update(BigInt(1), updateData);

      // 验证先删除旧关联
      expect(prisma.reviewBranchPMOwner.deleteMany).toHaveBeenCalledWith({
        where: { branchId: BigInt(1) },
      });

      // 验证创建新关联
      expect(prisma.reviewBranch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            pmOwners: {
              create: [{ pmOwnerId: 'newuser@example.com' }],
            },
          }),
        }),
      );

      expect(result.pmOwners).toHaveLength(1);
      expect(result.pmOwners[0].pmOwnerId).toBe('newuser@example.com');
    });

    it('清空PM Owner时应该删除所有关联', async () => {
      const updateData = {
        pmOwnerIds: [],
      };

      const updatedBranch = {
        ...mockBranchesFromDb[0],
        pmOwners: [],
      };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranchPMOwner.deleteMany as jest.Mock).mockResolvedValue({ count: 1 });
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranch);

      jest.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback(prisma);
      });

      const result = await service.update(BigInt(1), updateData);

      expect(prisma.reviewBranchPMOwner.deleteMany).toHaveBeenCalled();
      expect(result.pmOwners).toEqual([]);
    });

    it('更新不存在的PM Owner时应抛出BadRequestException', async () => {
      const updateData = {
        pmOwnerIds: ['ghost@example.com'],
      };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.user.findMany as jest.Mock).mockResolvedValue([]);

      await expect(service.update(BigInt(1), updateData)).rejects.toThrow(BadRequestException);
    });

    it('更新repoUrl和branchName新字段', async () => {
      const updateData = {
        repoUrl: 'https://git.new.com/repo.git',
        branchName: 'new-branch-name',
      };

      const updatedBranch = {
        ...mockBranchesFromDb[0],
        ...updateData,
      };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranch);

      const result = await service.update(BigInt(1), updateData);

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            repoUrl: updateData.repoUrl,
            branchName: updateData.branchName,
          }),
        }),
      );

      expect(result.repoUrl).toBe(updateData.repoUrl);
      expect(result.branchName).toBe(updateData.branchName);
    });
  });

  /**
   * ==================== remove 方法测试 ====================
   */
  describe('remove', () => {
    it('应该成功删除分支', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewSchedule.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.reviewBranch.delete as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.remove(BigInt(1));

      expect(prisma.reviewBranch.delete).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      expect(result).toEqual(mockBranchesFromDb[0]);
    });

    it('分支不存在时应抛出NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.remove(BigInt(999))).rejects.toThrow(NotFoundException);
    });

    it('分支关联排班记录时应抛出BadRequestException并显示关联日期', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewSchedule.findMany as jest.Mock).mockResolvedValue([
        { scheduleDate: new Date('2026-03-15') },
        { scheduleDate: new Date('2026-03-20') },
      ]);

      await expect(service.remove(BigInt(1))).rejects.toThrow(BadRequestException);
      await expect(service.remove(BigInt(1))).rejects.toThrow('2026-03-15');
      await expect(service.remove(BigInt(1))).rejects.toThrow('2026-03-20');
    });

    it('删除分支时级联删除PM Owner关联（通过数据库onDelete: Cascade）', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewSchedule.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.reviewBranch.delete as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      await service.remove(BigInt(1));

      // 验证删除操作，中间表记录会通过数据库级联自动删除
      expect(prisma.reviewBranch.delete).toHaveBeenCalled();
    });
  });

  /**
   * ==================== updateStatus 方法测试 ====================
   */
  describe('updateStatus', () => {
    it('应该成功更新分支状态', async () => {
      const updatedBranch = { ...mockBranchesFromDb[0], status: 'INACTIVE' };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranch);

      const result = await service.updateStatus(BigInt(1), 'INACTIVE');

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: { status: 'INACTIVE' },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      expect(result.status).toBe('INACTIVE');
      expect(result.pmOwners).toBeDefined();
    });

    it('分支不存在时应抛出NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.updateStatus(BigInt(999), 'INACTIVE')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  /**
   * ==================== getStats 方法测试 ====================
   */
  describe('getStats', () => {
    it('应该返回正确的分支统计信息', async () => {
      (prisma.reviewBranch.groupBy as jest.Mock).mockResolvedValue([
        { status: 'ACTIVE', _count: { status: 10 } },
        { status: 'INACTIVE', _count: { status: 5 } },
      ]);
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(15);

      const result = await service.getStats();

      expect(prisma.reviewBranch.groupBy).toHaveBeenCalledWith({
        by: ['status'],
        _count: {
          status: true,
        },
      });

      expect(prisma.reviewBranch.count).toHaveBeenCalled();

      expect(result).toEqual({
        total: 15,
        active: 10,
        inactive: 5,
      });
    });

    it('应该处理没有分支的情况', async () => {
      (prisma.reviewBranch.groupBy as jest.Mock).mockResolvedValue([]);
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(0);

      const result = await service.getStats();

      expect(result).toEqual({
        total: 0,
        active: 0,
        inactive: 0,
      });
    });

    it('应该处理只有ACTIVE分支的情况', async () => {
      (prisma.reviewBranch.groupBy as jest.Mock).mockResolvedValue([
        { status: 'ACTIVE', _count: { status: 8 } },
      ]);
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(8);

      const result = await service.getStats();

      expect(result).toEqual({
        total: 8,
        active: 8,
        inactive: 0,
      });
    });
  });
});
