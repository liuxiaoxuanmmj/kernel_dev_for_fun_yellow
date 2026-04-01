import { Test, TestingModule } from '@nestjs/testing';
import { BranchesService } from './branches.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('BranchesService', () => {
  let service: BranchesService;
  let prisma: PrismaService;

  // 模拟分支数据（Prisma 返回格式，包含 User 字段）
  const mockBranchesFromDb = [
    {
      id: BigInt(1),
      name: 'hione_dev',
      type: 'HIONE_DEV',
      status: 'ACTIVE',
      description: '开发分支',
      pmOwnerId: 'user1',
      wikiUrl: 'https://wiki.example.com/hione_dev',
      createdAt: new Date(),
      User: { id: 'user1', username: '张三', email: 'zhangsan@example.com' },
    },
    {
      id: BigInt(2),
      name: 'hione_main',
      type: 'HIONE_MAIN',
      status: 'ACTIVE',
      description: '主干分支',
      pmOwnerId: null,
      wikiUrl: null,
      createdAt: new Date(),
      User: null,
    },
    {
      id: BigInt(3),
      name: 'v1_commercial',
      type: 'COMMERCIAL',
      status: 'INACTIVE',
      description: '商用分支',
      pmOwnerId: null,
      wikiUrl: null,
      createdAt: new Date(),
      User: null,
    },
  ];

  // 转换后的分支数据（返回给前端的格式，User -> pmOwner）
  const mockBranches = mockBranchesFromDb.map(branch => {
    const { User, ...rest } = branch;
    return { ...rest, pmOwner: User };
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BranchesService,
        {
          provide: PrismaService,
          useValue: {
            reviewBranch: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              count: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            reviewSchedule: {
              findMany: jest.fn(),
            },
            user: {
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<BranchesService>(BranchesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('create', () => {
    it('应该成功创建分支', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        description: '新分支',
        pmOwnerId: 'user1@example.com',  // 使用邮箱作为 pmOwnerId
        wikiUrl: 'https://wiki.example.com/new_branch',
      };

      const expectedResult = {
        id: BigInt(4),
        ...createData,
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      // Mock PM Owner 用户存在（使用 email 查找）
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ email: createData.pmOwnerId, username: '张三' });
      (prisma.reviewBranch.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(createData);

      // 验证校验用户是否存在（使用 email 查找）
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: createData.pmOwnerId },
      });
      expect(prisma.reviewBranch.create).toHaveBeenCalledWith({
        data: {
          name: createData.name,
          type: createData.type,
          description: createData.description,
          pmOwnerId: createData.pmOwnerId,
          wikiUrl: createData.wikiUrl,
        },
        include: { User: true },
      });
      expect(result).toEqual(expectedResult);
    });

    it('PM Owner 不存在时应抛出 BadRequestException', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        description: '新分支',
        pmOwnerId: 'nonexistent@example.com',
        wikiUrl: 'https://wiki.example.com/new_branch',
      };

      // Mock PM Owner 用户不存在（使用 email 查找）
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.create(createData)).rejects.toThrow(BadRequestException);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'nonexistent@example.com' },
      });
    });

    it('不指定 PM Owner 时应该成功创建分支', async () => {
      const createData = {
        name: 'new_branch',
        type: 'HIONE_DEV',
        description: '新分支',
        wikiUrl: 'https://wiki.example.com/new_branch',
      };

      const expectedResult = {
        id: BigInt(4),
        ...createData,
        pmOwnerId: null,
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      (prisma.reviewBranch.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(createData);

      // 不指定 PM Owner 时不校验用户
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
      expect(prisma.reviewBranch.create).toHaveBeenCalledWith({
        data: {
          name: createData.name,
          type: createData.type,
          description: createData.description,
          pmOwnerId: undefined,
          wikiUrl: createData.wikiUrl,
        },
        include: { User: true },
      });
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('应该返回分页的分支列表（无过滤条件）', async () => {
      const mockTotal = mockBranches.length;
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockTotal);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll();

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({ where: {} });
      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith({
        where: {},
        include: { User: true },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
      expect(result).toEqual({
        data: mockBranches,
        total: mockTotal,
        page: 1,
        pageSize: 10,
      });
    });

    it('应该支持按单个状态过滤', async () => {
      const activeBranchesFromDb = mockBranchesFromDb.filter(b => b.status === 'ACTIVE');
      const activeBranches = mockBranches.filter(b => b.status === 'ACTIVE');
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(activeBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(activeBranchesFromDb);

      const result = await service.findAll({ status: 'ACTIVE' });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { status: 'ACTIVE' },
      });
      expect(result.data).toEqual(activeBranches);
      expect(result.total).toBe(2);
    });

    it('应该支持按多个状态过滤', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll({ statuses: ['ACTIVE', 'INACTIVE'] });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { status: { in: ['ACTIVE', 'INACTIVE'] } },
      });
    });

    it('应该支持按单个类型过滤', async () => {
      const devBranchesFromDb = mockBranchesFromDb.filter(b => b.type === 'HIONE_DEV');
      const devBranches = mockBranches.filter(b => b.type === 'HIONE_DEV');
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(devBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(devBranchesFromDb);

      const result = await service.findAll({ type: 'HIONE_DEV' });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { type: 'HIONE_DEV' },
      });
      expect(result.total).toBe(1);
    });

    it('应该支持按多个类型过滤', async () => {
      const filteredBranchesFromDb = mockBranchesFromDb.filter(b => 
        ['HIONE_DEV', 'HIONE_MAIN'].includes(b.type)
      );
      const filteredBranches = mockBranches.filter(b => 
        ['HIONE_DEV', 'HIONE_MAIN'].includes(b.type)
      );
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(filteredBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(filteredBranchesFromDb);

      const result = await service.findAll({ types: ['HIONE_DEV', 'HIONE_MAIN'] });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: { type: { in: ['HIONE_DEV', 'HIONE_MAIN'] } },
      });
      expect(result.total).toBe(2);
    });

    it('应该支持关键词搜索', async () => {
      const keyword = '开发';
      const matchedBranchesFromDb = [mockBranchesFromDb[0]]; // hione_dev 有描述"开发分支"
      const matchedBranches = [mockBranches[0]];
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(matchedBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(matchedBranchesFromDb);

      const result = await service.findAll({ keyword });

      expect(prisma.reviewBranch.count).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: keyword, mode: 'insensitive' } },
            { description: { contains: keyword, mode: 'insensitive' } },
            {
              User: {
                username: { contains: keyword, mode: 'insensitive' },
              },
            },
          ],
        },
      });
    });

    it('应该支持分页参数', async () => {
      const page = 2;
      const pageSize = 5;
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(20);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.findAll({ page, pageSize });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith({
        where: {},
        include: { User: true },
        orderBy: { createdAt: 'desc' },
        skip: 5, // (2-1) * 5
        take: 5,
      });
      expect(result.page).toBe(2);
      expect(result.pageSize).toBe(5);
    });

    it('应该支持组合过滤条件', async () => {
      const filteredBranchesFromDb = mockBranchesFromDb.filter(
        b => b.status === 'ACTIVE' && b.type === 'HIONE_DEV'
      );
      const filteredBranches = mockBranches.filter(
        b => b.status === 'ACTIVE' && b.type === 'HIONE_DEV'
      );
      
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(filteredBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(filteredBranchesFromDb);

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
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll({
        sortField: 'createdAt',
        sortOrder: 'asc',
      });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'asc' },
        })
      );
    });

    it('应该支持按创建时间降序排序', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll({
        sortField: 'createdAt',
        sortOrder: 'desc',
      });

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        })
      );
    });

    it('默认应该按 createdAt desc 排序', async () => {
      (prisma.reviewBranch.count as jest.Mock).mockResolvedValue(mockBranches.length);
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(mockBranchesFromDb);

      const result = await service.findAll({});

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        })
      );
    });
  });

  describe('findOne', () => {
    it('应该根据ID返回分支', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.findOne(BigInt(1));

      expect(prisma.reviewBranch.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        include: { User: true },
      });
      expect(result).toEqual(mockBranches[0]);
    });

    it('分支不存在时应抛出 NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByName', () => {
    it('应该根据名称返回分支', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.findByName('hione_dev');

      expect(prisma.reviewBranch.findUnique).toHaveBeenCalledWith({
        where: { name: 'hione_dev' },
        include: { User: true },
      });
      expect(result).toEqual(mockBranches[0]);
    });

    it('分支不存在时应抛出 NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findByName('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByType', () => {
    it('应该根据类型返回分支列表', async () => {
      const devBranchesFromDb = mockBranchesFromDb.filter(b => b.type === 'HIONE_DEV');
      const devBranches = mockBranches.filter(b => b.type === 'HIONE_DEV');
      (prisma.reviewBranch.findMany as jest.Mock).mockResolvedValue(devBranchesFromDb);

      const result = await service.findByType('HIONE_DEV');

      expect(prisma.reviewBranch.findMany).toHaveBeenCalledWith({
        where: { type: 'HIONE_DEV' },
        include: { User: true },
      });
      expect(result).toEqual(devBranches);
    });
  });

  describe('update', () => {
    it('应该成功更新分支', async () => {
      const updateData = { name: 'updated_name', status: 'INACTIVE' };
      const updatedBranchFromDb = { ...mockBranchesFromDb[0], ...updateData };
      const updatedBranch = { ...mockBranches[0], ...updateData };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranchFromDb);

      const result = await service.update(BigInt(1), updateData);

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: {
          ...updateData,
          type: undefined,
          status: 'INACTIVE',
        },
        include: { User: true },
      });
      expect(result).toEqual(updatedBranch);
    });

    it('分支不存在时应抛出 NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.update(BigInt(999), { name: 'test' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('应该成功删除分支', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewSchedule.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.reviewBranch.delete as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);

      const result = await service.remove(BigInt(1));

      expect(prisma.reviewBranch.delete).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        include: { User: true },
      });
      expect(result).toEqual(mockBranches[0]);
    });

    it('分支不存在时应抛出 NotFoundException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.remove(BigInt(999))).rejects.toThrow(NotFoundException);
    });

    it('分支关联排班记录时应抛出 BadRequestException', async () => {
      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewSchedule.findMany as jest.Mock).mockResolvedValue([
        { scheduleDate: new Date('2024-03-15') },
      ]);

      await expect(service.remove(BigInt(1))).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateStatus', () => {
    it('应该成功更新分支状态', async () => {
      const updatedBranchFromDb = { ...mockBranchesFromDb[0], status: 'INACTIVE' };
      const updatedBranch = { ...mockBranches[0], status: 'INACTIVE' };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranchFromDb);

      const result = await service.updateStatus(BigInt(1), 'INACTIVE');

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: { status: 'INACTIVE' },
        include: { User: true },
      });
      expect(result).toEqual(updatedBranch);
    });
  });

  describe('assignPMOwner', () => {
    it('应该成功分配PM Owner', async () => {
      const updatedBranchFromDb = { ...mockBranchesFromDb[1], pmOwnerId: 'user2' };
      const updatedBranch = { ...mockBranches[1], pmOwnerId: 'user2' };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[1]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranchFromDb);

      const result = await service.assignPMOwner(BigInt(2), 'user2');

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(2) },
        data: { pmOwnerId: 'user2' },
        include: { User: true },
      });
      expect(result).toEqual(updatedBranch);
    });
  });

  describe('removePMOwner', () => {
    it('应该成功移除PM Owner', async () => {
      const updatedBranchFromDb = { ...mockBranchesFromDb[0], pmOwnerId: null };
      const updatedBranch = { ...mockBranches[0], pmOwnerId: null };

      (prisma.reviewBranch.findUnique as jest.Mock).mockResolvedValue(mockBranchesFromDb[0]);
      (prisma.reviewBranch.update as jest.Mock).mockResolvedValue(updatedBranchFromDb);

      const result = await service.removePMOwner(BigInt(1));

      expect(prisma.reviewBranch.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: { pmOwnerId: null },
        include: { User: true },
      });
      expect(result).toEqual(updatedBranch);
    });
  });
});
