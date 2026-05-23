import { Test, TestingModule } from '@nestjs/testing';
import { GroupService } from './group.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';
import { AddMembersDto } from './dto/add-members.dto.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { QueryGroupDto } from './dto/query-group.dto.js';

describe('GroupService', () => {
  let service: GroupService;
  let prisma: PrismaService;

  // 模拟 Prisma 服务
  const mockPrismaService = {
    group: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    xMTeam: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    // 重置所有 mock 实现和调用记录
    jest.resetAllMocks();
    
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<GroupService>(GroupService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('create', () => {
    const mockCurrentUser = {
      userId: 'admin@example.com',
      role: 'ADMINISTRATOR',
    };

    const mockCreateGroupDto: CreateGroupDto = {
      name: '测试责任组',
      plId: 'pl@example.com',
      seId: 'se@example.com',
      localChiefSeId: 'localchiefse@example.com',
      xmteamId: 1,
      description: '测试描述',
    };

    const mockCreatedGroup = {
      id: BigInt(1),
      name: '测试责任组',
      plId: 'pl@example.com',
      seId: 'se@example.com',
      localChiefSeId: 'localchiefse@example.com',
      xmteamId: BigInt(1),
      description: '测试描述',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      pl: { id: 'PL001', username: 'pluser', displayName: 'PL用户', email: 'pl@example.com' },
      se: { id: 'SE001', username: 'seuser', displayName: 'SE用户', email: 'se@example.com' },
      localChiefSe: { id: 'LCSE001', username: 'localchiefse', displayName: '属地SE用户', email: 'localchiefse@example.com' },
      xmteam: { id: BigInt(1), name: 'XM团队1', xmId: 'xm@example.com' },
      members: [],
    };

    it('应该成功创建带属地SE的责任组', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue({ email: 'test@example.com', role: 'DEVELOPER' });
      mockPrismaService.xMTeam.findUnique.mockResolvedValue({ id: BigInt(1), name: 'XM团队1' });
      mockPrismaService.group.create.mockResolvedValue(mockCreatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.create(mockCreateGroupDto, mockCurrentUser);

      expect(result).toBeDefined();
      expect(mockPrismaService.group.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            localChiefSeId: 'localchiefse@example.com',
            members: {
              connect: expect.arrayContaining([
                { email: 'pl@example.com' },
                { email: 'se@example.com' },
              ]),
            },
          }),
        }),
      );
    });

    it('创建时PL和SE自动加入成员列表', async () => {
      const dtoWithMembers = { ...mockCreateGroupDto, memberIds: ['member1@example.com', 'member2@example.com'] };
      mockPrismaService.group.findUnique.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue({ email: 'test@example.com', role: 'DEVELOPER' });
      mockPrismaService.xMTeam.findUnique.mockResolvedValue({ id: BigInt(1), name: 'XM团队1' });
      mockPrismaService.group.create.mockResolvedValue(mockCreatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      await service.create(dtoWithMembers, mockCurrentUser);

      expect(mockPrismaService.group.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            members: {
              connect: [
                { email: 'pl@example.com' },
                { email: 'se@example.com' },
                { email: 'member1@example.com' },
                { email: 'member2@example.com' },
              ],
            },
          }),
        }),
      );
    });

    it('创建时属地SE用户不存在应抛出 NotFoundException', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockImplementation((args: any) => {
        if (args.where.email === 'localchiefse@example.com') {
          return null;
        }
        return { email: args.where.email, role: 'DEVELOPER' };
      });

      await expect(service.create(mockCreateGroupDto, mockCurrentUser)).rejects.toThrow(NotFoundException);
      await expect(service.create(mockCreateGroupDto, mockCurrentUser)).rejects.toThrow('指定的属地SE用户不存在');
    });

    it('创建时可以不指定属地SE', async () => {
      const dtoWithoutLocalChiefSe = { ...mockCreateGroupDto, localChiefSeId: undefined };
      mockPrismaService.group.findUnique.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue({ email: 'test@example.com', role: 'DEVELOPER' });
      mockPrismaService.xMTeam.findUnique.mockResolvedValue({ id: BigInt(1), name: 'XM团队1' });
      mockPrismaService.group.create.mockResolvedValue({ ...mockCreatedGroup, localChiefSeId: null, localChiefSe: null });
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.create(dtoWithoutLocalChiefSe, mockCurrentUser);

      expect(result).toBeDefined();
      expect(mockPrismaService.group.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            localChiefSeId: null,
          }),
        }),
      );
    });

    it('创建时传入非LOCAL_CHIEF_SE角色用户作为属地SE应该成功', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockImplementation((args: any) => {
        return { email: args.where.email, role: 'DEVELOPER' };
      });
      mockPrismaService.xMTeam.findUnique.mockResolvedValue({ id: BigInt(1), name: 'XM团队1' });
      mockPrismaService.group.create.mockResolvedValue(mockCreatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.create(mockCreateGroupDto, mockCurrentUser);

      expect(result).toBeDefined();
    });

    it('非ADMINISTRATOR/XM/PL角色不能创建责任组', async () => {
      const developerUser = { userId: 'dev@example.com', role: 'DEVELOPER' };

      await expect(service.create(mockCreateGroupDto, developerUser)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findAll', () => {
    it('查询列表应包含属地SE关联数据', async () => {
      const mockGroups = [
        {
          id: BigInt(1),
          name: '测试组',
          pl: { id: 'PL001', username: 'pluser', displayName: 'PL用户', email: 'pl@example.com' },
          se: { id: 'SE001', username: 'seuser', displayName: 'SE用户', email: 'se@example.com' },
          localChiefSe: { id: 'LCSE001', username: 'localchiefse', displayName: '属地SE用户', email: 'localchiefse@example.com' },
          xmteam: { id: BigInt(1), name: 'XM团队1', xmId: 'xm@example.com' },
          _count: { members: 5 },
        },
      ];

      mockPrismaService.group.findMany.mockResolvedValue(mockGroups);
      mockPrismaService.group.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data[0]).toHaveProperty('localChiefSe');
      expect(result.data[0].localChiefSe).toEqual(mockGroups[0].localChiefSe);
    });

    // 注意: active字段已删除,改为硬删除,以下测试已废弃
    // it('支持按active数组筛选-只查有效', async () => {
    //   该测试已废弃,因为Group模型不再有active字段
    // });
    
    // it('支持按active数组筛选-只查无效', async () => {
    //   该测试已废弃,因为Group模型不再有active字段
    // });
    
    // it('支持按active数组筛选-查全部', async () => {
    //   该测试已废弃,因为Group模型不再有active字段
    // });
  });

  describe('findOne', () => {
    it('查询详情应包含属地SE关联数据', async () => {
      const mockGroup = {
        id: BigInt(1),
        name: '测试组',
        pl: { id: 'PL001', username: 'pluser', displayName: 'PL用户', email: 'pl@example.com' },
        se: { id: 'SE001', username: 'seuser', displayName: 'SE用户', email: 'se@example.com' },
        localChiefSe: { id: 'LCSE001', username: 'localchiefse', displayName: '属地SE用户', email: 'localchiefse@example.com' },
        xmteam: { id: BigInt(1), name: 'XM团队1', xmId: 'xm@example.com' },
        members: [],
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);

      const result = await service.findOne(BigInt(1));

      expect(result).toHaveProperty('localChiefSe');
      expect(result.localChiefSe).toEqual(mockGroup.localChiefSe);
    });

    it('责任组不存在应抛出 NotFoundException', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const mockCurrentUser = {
      userId: 'admin@example.com',
      role: 'ADMINISTRATOR',
    };

    const mockUpdateGroupDto: UpdateGroupDto = {
      name: '更新后的组名',
      localChiefSeId: 'newlocalchiefse@example.com',
    };

    const mockExistingGroup = {
      id: BigInt(1),
      name: '原组名',
      plId: 'pl@example.com',
      seId: 'se@example.com',
      localChiefSeId: 'oldlocalchiefse@example.com',
      xmteamId: BigInt(1),
      xmteam: { id: BigInt(1), name: 'XM团队1', xmId: 'xm@example.com' },
      members: [],
      active: true,
      description: '原描述',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockUpdatedGroup = {
      ...mockExistingGroup,
      name: '更新后的组名',
      localChiefSeId: 'newlocalchiefse@example.com',
      pl: { id: 'PL001', username: 'pluser', displayName: 'PL用户', email: 'pl@example.com' },
      se: { id: 'SE001', username: 'seuser', displayName: 'SE用户', email: 'se@example.com' },
      localChiefSe: { id: 'LCSE002', username: 'newlocalchiefse', displayName: '新属地SE用户', email: 'newlocalchiefse@example.com' },
      xmteam: { id: BigInt(1), name: 'XM团队1', xmId: 'xm@example.com' },
    };

    it('应该成功更新责任组的属地SE', async () => {
      // 第一次findUnique用于查找组，第二次用于检查名称是否重复
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockExistingGroup)
        .mockResolvedValueOnce(null); // 名称不重复
      mockPrismaService.user.findUnique.mockResolvedValue({ email: 'newlocalchiefse@example.com', role: 'LOCAL_CHIEF_SE' });
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.update(BigInt(1), mockUpdateGroupDto, mockCurrentUser);

      expect(result).toBeDefined();
      expect(mockPrismaService.group.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            localChiefSeId: 'newlocalchiefse@example.com',
          }),
        }),
      );
    });

    it('应该成功清空责任组的属地SE', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(mockExistingGroup);
      mockPrismaService.group.update.mockResolvedValue({ ...mockUpdatedGroup, localChiefSeId: null, localChiefSe: null });
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.update(BigInt(1), { localChiefSeId: null }, mockCurrentUser);

      expect(result).toBeDefined();
    });

    it('更新时传入memberIds应替换成员列表并保留PL和SE', async () => {
      const existingGroupWithMembers = {
        ...mockExistingGroup,
        members: [
          { email: 'oldmember@example.com' },
          { email: 'pl@example.com' },
          { email: 'se@example.com' },
        ],
      };
      mockPrismaService.group.findUnique.mockResolvedValue(existingGroupWithMembers);
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      await service.update(BigInt(1), { memberIds: ['newmember@example.com'] }, mockCurrentUser);

      expect(mockPrismaService.group.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            members: {
              set: [
                { email: 'newmember@example.com' },
                { email: 'pl@example.com' },
                { email: 'se@example.com' },
              ],
            },
          }),
        }),
      );
    });

    it('更新PL时旧PL不从成员列表移除', async () => {
      const existingGroupWithMembers = {
        ...mockExistingGroup,
        members: [
          { email: 'pl@example.com' },
          { email: 'se@example.com' },
          { email: 'oldmember@example.com' },
        ],
      };
      mockPrismaService.group.findUnique.mockResolvedValue(existingGroupWithMembers);
      mockPrismaService.user.findUnique.mockResolvedValue({ email: 'newpl@example.com', role: 'PL' });
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      await service.update(BigInt(1), { plId: 'newpl@example.com' }, mockCurrentUser);

      expect(mockPrismaService.group.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            members: {
              connect: [{ email: 'newpl@example.com' }],
            },
          }),
        }),
      );
    });

    it('更新时属地SE不存在应抛出 NotFoundException', async () => {
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockExistingGroup)
        .mockResolvedValueOnce(null); // 名称不重复
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.update(BigInt(1), mockUpdateGroupDto, mockCurrentUser)).rejects.toThrow(NotFoundException);
    });

    it('更新为相同的属地SE不应触发查询验证', async () => {
      const dtoWithSameLocalChiefSe = { localChiefSeId: 'oldlocalchiefse@example.com' };
      mockPrismaService.group.findUnique.mockResolvedValue(mockExistingGroup);
      mockPrismaService.group.update.mockResolvedValue(mockExistingGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      await service.update(BigInt(1), dtoWithSameLocalChiefSe, mockCurrentUser);

      // 不应该查询用户是否存在
      expect(mockPrismaService.user.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('searchCandidates', () => {
    it('应该按用户名搜索并返回用户及其组角色信息', async () => {
      const mockUsers = [
        {
          id: 'USER001',
          username: 'testuser',
          displayName: '测试用户',
          email: 'test@example.com',
          role: 'DEVELOPER',
          groupsAsPL: [{ id: BigInt(1), name: '组1', active: true }],
          groupsAsSE: [],
          groupsAsLocalChiefSE: [],
          groupsAsMember: [{ id: BigInt(2), name: '组2', active: true }],
        },
      ];

      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);
      mockPrismaService.user.count.mockResolvedValue(1);

      const result = await service.searchCandidates('test', 1, 20);

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toHaveProperty('groups');
      expect(result.data[0].groups).toContainEqual({ name: '组1', roleInGroup: 'PL' });
      expect(result.data[0].groups).toContainEqual({ name: '组2', roleInGroup: '成员' });
    });

    it('应该按工号搜索用户', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([]);
      mockPrismaService.user.count.mockResolvedValue(0);

      await service.searchCandidates('USER001', 1, 20);

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ id: expect.objectContaining({ contains: 'USER001' }) }),
            ]),
          }),
        }),
      );
    });

    it('应该按邮箱搜索用户', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([]);
      mockPrismaService.user.count.mockResolvedValue(0);

      await service.searchCandidates('test@example.com', 1, 20);

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ email: expect.objectContaining({ contains: 'test@example.com' }) }),
            ]),
          }),
        }),
      );
    });

    it('空关键词应返回所有用户', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([]);
      mockPrismaService.user.count.mockResolvedValue(0);

      await service.searchCandidates('', 1, 20);

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
    });

    it('分页参数应正常工作', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([]);
      mockPrismaService.user.count.mockResolvedValue(100);

      const result = await service.searchCandidates('', 2, 10);

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
        }),
      );
      expect(result.page).toBe(2);
      expect(result.pageSize).toBe(10);
      expect(result.totalPages).toBe(10);
    });

    it('应返回所有角色的用户不限于LOCAL_CHIEF_SE', async () => {
      const mockUsers = [
        { id: 'U1', username: 'user1', email: 'u1@example.com', role: 'DEVELOPER', groupsAsPL: [], groupsAsSE: [], groupsAsLocalChiefSE: [], groupsAsMember: [] },
        { id: 'U2', username: 'user2', email: 'u2@example.com', role: 'SE', groupsAsPL: [], groupsAsSE: [], groupsAsLocalChiefSE: [], groupsAsMember: [] },
        { id: 'U3', username: 'user3', email: 'u3@example.com', role: 'LOCAL_CHIEF_SE', groupsAsPL: [], groupsAsSE: [], groupsAsLocalChiefSE: [], groupsAsMember: [] },
      ];

      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);
      mockPrismaService.user.count.mockResolvedValue(3);

      const result = await service.searchCandidates('', 1, 20);

      expect(result.data).toHaveLength(3);
      expect(result.data.map(u => u.role)).toContain('DEVELOPER');
      expect(result.data.map(u => u.role)).toContain('SE');
      expect(result.data.map(u => u.role)).toContain('LOCAL_CHIEF_SE');
    });

    it('应正确标注用户在各组中的角色', async () => {
      const mockUsers = [
        {
          id: 'USER001',
          username: 'testuser',
          displayName: '测试用户',
          email: 'test@example.com',
          role: 'DEVELOPER',
          groupsAsPL: [{ id: BigInt(1), name: 'PL组', active: true }],
          groupsAsSE: [{ id: BigInt(2), name: 'SE组', active: true }],
          groupsAsLocalChiefSE: [{ id: BigInt(3), name: '属地SE组', active: true }],
          groupsAsMember: [{ id: BigInt(4), name: '成员组', active: true }],
        },
      ];

      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);
      mockPrismaService.user.count.mockResolvedValue(1);

      const result = await service.searchCandidates('', 1, 20);

      expect(result.data[0].groups).toContainEqual({ name: 'PL组', roleInGroup: 'PL' });
      expect(result.data[0].groups).toContainEqual({ name: 'SE组', roleInGroup: 'SE' });
      expect(result.data[0].groups).toContainEqual({ name: '属地SE组', roleInGroup: '属地SE' });
      expect(result.data[0].groups).toContainEqual({ name: '成员组', roleInGroup: '成员' });
    });
  });

  describe('getMembers', () => {
    // 【修改】属地SE不再自动加入成员列表，成员列表只包含PL、SE和普通成员
    it('成员列表应包含PL、SE和普通成员，不包含属地SE', async () => {
      const mockGroup = {
        id: BigInt(1),
        pl: { id: 'PL001', username: 'pluser', email: 'pl@example.com', role: 'PL' },
        se: { id: 'SE001', username: 'seuser', email: 'se@example.com', role: 'SE' },
        localChiefSe: { id: 'LCSE001', username: 'localchiefse', email: 'localchiefse@example.com', role: 'LOCAL_CHIEF_SE' },
        members: [
          { id: 'MEM001', username: 'member', email: 'member@example.com', role: 'DEVELOPER' },
        ],
      };

      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);

      const result = await service.getMembers(BigInt(1));

      // PL + SE + 1个普通成员 = 3人（属地SE不计入）
      expect(result).toHaveLength(3);
      expect(result).toContainEqual(expect.objectContaining({ id: 'PL001', isPL: true }));
      expect(result).toContainEqual(expect.objectContaining({ id: 'SE001', isSE: true }));
      expect(result).toContainEqual(expect.objectContaining({ id: 'MEM001', isMember: true }));
      // 成员列表中不应有属地SE标记
      expect(result.some(m => m.isLocalChiefSE)).toBe(false);
    });

    it('无属地SE时成员列表正常返回PL和SE', async () => {
      const mockGroup = {
        id: BigInt(1),
        pl: { id: 'PL001', username: 'pluser', email: 'pl@example.com', role: 'PL' },
        se: { id: 'SE001', username: 'seuser', email: 'se@example.com', role: 'SE' },
        localChiefSe: null,
        members: [],
      };

      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);

      const result = await service.getMembers(BigInt(1));

      expect(result).toHaveLength(2);
      expect(result.some(m => m.isLocalChiefSE)).toBe(false);
    });
  });

  describe('权限检查 (checkManagePermission)', () => {
    const mockGroup = {
      id: BigInt(1),
      plId: 'pl@example.com',
      seId: 'se@example.com',
      localChiefSeId: 'localchiefse@example.com',
      xmteamId: BigInt(1),
      xmteam: { id: BigInt(1), name: 'XM团队', xmId: 'xm@example.com' },
      members: [],
    };

    beforeEach(() => {
      // 默认mock：名称不重复
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockGroup)  // 第一次：查找组
        .mockResolvedValueOnce(null);       // 第二次：检查名称重复
      mockPrismaService.group.update.mockResolvedValue({ ...mockGroup, name: '更新' });
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });
    });

    it('ADMINISTRATOR可以管理任何组', async () => {
      const adminUser = { userId: 'admin@example.com', role: 'ADMINISTRATOR' };
      await expect(service.update(BigInt(1), { name: '更新' }, adminUser)).resolves.not.toThrow();
    });

    it('PL只能管理自己担任PL的组', async () => {
      const plUser = { userId: 'pl@example.com', role: 'PL' };
      await expect(service.update(BigInt(1), { name: '更新' }, plUser)).resolves.not.toThrow();

      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockGroup)
        .mockResolvedValueOnce(null);
      
      const otherPlUser = { userId: 'otherpl@example.com', role: 'PL' };
      await expect(service.update(BigInt(1), { name: '更新' }, otherPlUser)).rejects.toThrow(ForbiddenException);
    });

    it('SE只能管理自己担任SE的组', async () => {
      const seUser = { userId: 'se@example.com', role: 'SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, seUser)).resolves.not.toThrow();

      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockGroup)
        .mockResolvedValueOnce(null);
      
      const otherSeUser = { userId: 'otherse@example.com', role: 'SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, otherSeUser)).rejects.toThrow(ForbiddenException);
    });

    // 【修改】属地SE不能管理任何责任组
    it('属地SE不能管理任何组', async () => {
      // 直接修改service内部的prisma引用，确保mock生效
      const servicePrisma = (service as any).prisma;
      servicePrisma.group.findUnique = jest.fn().mockImplementation((args: any) => {
        if (args.where.id) return Promise.resolve(mockGroup);
        if (args.where.name) return Promise.resolve(null);
        return Promise.resolve(null);
      });
      servicePrisma.group.update = jest.fn().mockResolvedValue({ ...mockGroup, name: '更新' });
      servicePrisma.auditLog.create = jest.fn().mockResolvedValue({ id: 1 });

      const localChiefSeUser = { userId: 'localchiefse@example.com', role: 'LOCAL_CHIEF_SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, localChiefSeUser)).rejects.toThrow(ForbiddenException);

      const otherLocalChiefSeUser = { userId: 'otherlocalchiefse@example.com', role: 'LOCAL_CHIEF_SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, otherLocalChiefSeUser)).rejects.toThrow(ForbiddenException);
    });

    // 【修改】属地SE不能管理责任组，但SE身份仍然可以管理
    it('用户同时是SE和属地SE时，只能以SE身份管理组', async () => {
      // 组1: 用户是SE - 可以管理
      const group1 = { ...mockGroup, seId: 'multirole@example.com', localChiefSeId: 'other@example.com' };
      jest.resetAllMocks();
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(group1)
        .mockResolvedValueOnce(null);
      mockPrismaService.group.update.mockResolvedValue(group1);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const multiRoleUserAsSE = { userId: 'multirole@example.com', role: 'SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, multiRoleUserAsSE)).resolves.not.toThrow();

      // 组2: 用户是属地SE - 不能管理（即使同时有SE身份，但当前角色是LOCAL_CHIEF_SE）
      const group2 = { ...mockGroup, seId: 'other@example.com', localChiefSeId: 'multirole@example.com' };
      jest.resetAllMocks();
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(group2)
        .mockResolvedValueOnce(null);
      mockPrismaService.group.update.mockResolvedValue(group2);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const multiRoleUserAsLocalChiefSE = { userId: 'multirole@example.com', role: 'LOCAL_CHIEF_SE' };
      await expect(service.update(BigInt(1), { name: '更新' }, multiRoleUserAsLocalChiefSE)).rejects.toThrow(ForbiddenException);
    });

    it('无权限用户不能管理组', async () => {
      mockPrismaService.group.findUnique
        .mockResolvedValueOnce(mockGroup)
        .mockResolvedValueOnce(null);
      
      const developerUser = { userId: 'dev@example.com', role: 'DEVELOPER' };
      await expect(service.update(BigInt(1), { name: '更新' }, developerUser)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('addMembers', () => {
    const groupId = BigInt(30);
    const mockGroup = {
      id: groupId,
      name: '测试责任组',
      plId: 'user1@example.com',
      seId: 'user2@example.com',
      xmteamId: 1,
      description: '测试描述',
      createdAt: new Date(),
      updatedAt: new Date(),
      xmteam: { id: 1, name: '测试XM团队' },
    };

    const mockCurrentUser = {
      userId: 'admin@example.com',
      role: 'ADMINISTRATOR',
    };

    const mockUpdatedGroup = {
      ...mockGroup,
      members: [
        {
          id: 'user939@example.com',
          username: 'user939',
          displayName: '用户939',
          email: 'user939@example.com',
          role: 'DEVELOPER',
        },
      ],
    };

    it('应该成功添加成员到责任组', async () => {
      const addMembersDto: AddMembersDto = {
        memberIds: ['user939@example.com'],
      };

      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.addMembers(groupId, addMembersDto, mockCurrentUser);

      expect(result).toBeDefined();
      expect(mockPrismaService.group.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            members: {
              connect: [{ email: 'user939@example.com' }],
            },
          },
        }),
      );
    });

    it('应该抛出 BadRequestException 当请求体为空时', async () => {
      await expect(service.addMembers(groupId, null as any, mockCurrentUser)).rejects.toThrow(BadRequestException);
      await expect(service.addMembers(groupId, null as any, mockCurrentUser)).rejects.toThrow('请求体不能为空');
    });

    it('应该抛出 BadRequestException 当 memberIds 为 undefined 时', async () => {
      const addMembersDto = {} as AddMembersDto;

      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow(BadRequestException);
      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow('成员ID列表(memberIds)不能为空');
    });

    it('应该抛出 BadRequestException 当 memberIds 不是数组时', async () => {
      const addMembersDto = { memberIds: 'user939@example.com' } as any;

      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow(BadRequestException);
      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow('成员ID列表(memberIds)必须是数组格式');
    });

    it('应该抛出 BadRequestException 当 memberIds 为空数组时', async () => {
      const addMembersDto: AddMembersDto = { memberIds: [] };

      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow(BadRequestException);
      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow('成员ID列表(memberIds)不能为空数组');
    });

    it('应该抛出 NotFoundException 当责任组不存在时', async () => {
      mockPrismaService.group.findUnique.mockResolvedValue(null);

      const addMembersDto: AddMembersDto = { memberIds: ['user939@example.com'] };

      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow(NotFoundException);
      await expect(service.addMembers(groupId, addMembersDto, mockCurrentUser)).rejects.toThrow('责任组不存在');
    });

    it('应该成功添加多个成员到责任组', async () => {
      const addMembersDto: AddMembersDto = {
        memberIds: ['user939@example.com', 'user940@example.com', 'user941@example.com'],
      };

      const mockUpdatedGroupWithMultipleMembers = {
        ...mockGroup,
        members: [
          { id: 'user939@example.com', username: 'user939', displayName: '用户939', email: 'user939@example.com', role: 'DEVELOPER' },
          { id: 'user940@example.com', username: 'user940', displayName: '用户940', email: 'user940@example.com', role: 'DEVELOPER' },
          { id: 'user941@example.com', username: 'user941', displayName: '用户941', email: 'user941@example.com', role: 'TESTER' },
        ],
      };

      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroupWithMultipleMembers);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      const result = await service.addMembers(groupId, addMembersDto, mockCurrentUser);

      expect(result).toBeDefined();
      expect(mockPrismaService.group.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            members: {
              connect: [
                { email: 'user939@example.com' },
                { email: 'user940@example.com' },
                { email: 'user941@example.com' },
              ],
            },
          },
        }),
      );
    });
  });
});
