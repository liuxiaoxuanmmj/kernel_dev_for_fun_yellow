import { Test, TestingModule } from '@nestjs/testing';
import { GroupService } from './group.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { AddMembersDto } from './dto/add-members.dto.js';

describe('GroupService', () => {
  let service: GroupService;
  let prisma: PrismaService;

  // 模拟 Prisma 服务
  const mockPrismaService = {
    group: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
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

    // 清空 mock 调用记录
    jest.clearAllMocks();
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
      // 准备测试数据
      const addMembersDto: AddMembersDto = {
        memberIds: ['user939@example.com'],
      };

      // 设置 mock 返回值
      mockPrismaService.group.findUnique.mockResolvedValue(mockGroup);
      mockPrismaService.group.update.mockResolvedValue(mockUpdatedGroup);
      mockPrismaService.auditLog.create.mockResolvedValue({ id: 1 });

      // 执行测试
      const result = await service.addMembers(groupId, addMembersDto, mockCurrentUser);

      // 验证结果
      expect(result).toBeDefined();
      expect(mockPrismaService.group.findUnique).toHaveBeenCalledWith({
        where: { id: groupId },
        include: { xmteam: true },
      });
      expect(mockPrismaService.group.update).toHaveBeenCalledWith({
        where: { id: groupId },
        data: {
          members: {
            connect: [{ email: 'user939@example.com' }],
          },
        },
        include: {
          members: {
            select: {
              id: true,
              username: true,
              displayName: true,
              email: true,
              role: true,
            },
          },
        },
      });
      expect(mockPrismaService.auditLog.create).toHaveBeenCalledWith({
        data: {
          userId: mockCurrentUser.userId,
          action: 'ADD_GROUP_MEMBERS',
          details: `为责任组 ${mockGroup.name} 添加成员`,
        },
      });
    });

    it('应该抛出 BadRequestException 当请求体为空时', async () => {
      // 测试空请求体
      await expect(
        service.addMembers(groupId, null as any, mockCurrentUser),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.addMembers(groupId, null as any, mockCurrentUser),
      ).rejects.toThrow('请求体不能为空');
    });

    it('应该抛出 BadRequestException 当 memberIds 为 undefined 时', async () => {
      // 测试 memberIds 为 undefined
      const addMembersDto = {} as AddMembersDto;

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow('成员ID列表(memberIds)不能为空');
    });

    it('应该抛出 BadRequestException 当 memberIds 不是数组时', async () => {
      // 测试 memberIds 不是数组（模拟原始 bug 的情况）
      const addMembersDto = {
        memberIds: 'user939@example.com',
      } as any;

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow('成员ID列表(memberIds)必须是数组格式');
    });

    it('应该抛出 BadRequestException 当 memberIds 为空数组时', async () => {
      // 测试空数组
      const addMembersDto: AddMembersDto = {
        memberIds: [],
      };

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow('成员ID列表(memberIds)不能为空数组');
    });

    it('应该抛出 NotFoundException 当责任组不存在时', async () => {
      // 设置 group.findUnique 返回 null
      mockPrismaService.group.findUnique.mockResolvedValue(null);

      const addMembersDto: AddMembersDto = {
        memberIds: ['user939@example.com'],
      };

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.addMembers(groupId, addMembersDto, mockCurrentUser),
      ).rejects.toThrow('责任组不存在');
    });

    it('应该成功添加多个成员到责任组', async () => {
      // 准备测试数据：添加多个成员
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
      // 验证 connect 数组包含所有成员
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
