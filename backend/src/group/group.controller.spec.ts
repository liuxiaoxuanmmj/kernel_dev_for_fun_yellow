import { Test, TestingModule } from '@nestjs/testing';
import { GroupController } from './group.controller.js';
import { GroupService } from './group.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

describe('GroupController', () => {
  let controller: GroupController;
  let groupService: jest.Mocked<GroupService>;

  const mockGroupService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getPlUsers: jest.fn(),
    getSeUsers: jest.fn(),
    searchCandidates: jest.fn(),
    searchAvailableUsers: jest.fn(),
    getMembers: jest.fn(),
    addMembers: jest.fn(),
    removeMember: jest.fn(),
    exportExcel: jest.fn(),
    downloadTemplate: jest.fn(),
    importExcel: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GroupController],
      providers: [
        {
          provide: GroupService,
          useValue: mockGroupService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<GroupController>(GroupController);
    groupService = module.get(GroupService);

    jest.clearAllMocks();
  });

  describe('searchCandidates', () => {
    it('GET /groups/search-candidates 应返回候选用户列表', async () => {
      const mockResponse = {
        data: [
          { email: 'test@example.com', username: 'test', id: 'USER001', role: 'DEVELOPER', groups: [] },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      };

      mockGroupService.searchCandidates.mockResolvedValue(mockResponse);

      const result = await controller.searchCandidates('test', '1', '20');

      expect(result).toEqual(mockResponse);
      expect(mockGroupService.searchCandidates).toHaveBeenCalledWith('test', 1, 20);
    });

    it('GET /groups/search-candidates 默认分页参数', async () => {
      const mockResponse = { data: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
      mockGroupService.searchCandidates.mockResolvedValue(mockResponse);

      await controller.searchCandidates(undefined, undefined, undefined);

      expect(mockGroupService.searchCandidates).toHaveBeenCalledWith('', 1, 20);
    });

    it('GET /groups/search-candidates 自定义分页参数', async () => {
      const mockResponse = { data: [], total: 0, page: 2, pageSize: 10, totalPages: 0 };
      mockGroupService.searchCandidates.mockResolvedValue(mockResponse);

      await controller.searchCandidates('keyword', '2', '10');

      expect(mockGroupService.searchCandidates).toHaveBeenCalledWith('keyword', 2, 10);
    });
  });

  describe('create', () => {
    it('POST /groups 应创建责任组', async () => {
      const mockGroupDto = {
        name: '测试组',
        plId: 'pl@example.com',
        seId: 'se@example.com',
        localChiefSeId: 'localchiefse@example.com',
      };
      const mockUser = { userId: 'admin@example.com', role: 'ADMINISTRATOR' };
      const mockResponse = { id: '1', ...mockGroupDto };

      mockGroupService.create.mockResolvedValue(mockResponse);

      const result = await controller.create(mockGroupDto as any, { user: mockUser });

      expect(result).toEqual(mockResponse);
      expect(mockGroupService.create).toHaveBeenCalledWith(mockGroupDto, mockUser);
    });
  });

  describe('findAll', () => {
    it('GET /groups 应返回责任组列表', async () => {
      const mockResponse = {
        data: [{ id: '1', name: '测试组', localChiefSe: { email: 'lcse@example.com' } }],
        total: 1,
        page: 1,
        pageSize: 10,
      };

      mockGroupService.findAll.mockResolvedValue(mockResponse);

      const result = await controller.findAll({ page: 1, pageSize: 10 } as any);

      expect(result).toEqual(mockResponse);
    });
  });

  describe('findOne', () => {
    it('GET /groups/:id 应返回责任组详情包含属地SE', async () => {
      const mockResponse = {
        id: '1',
        name: '测试组',
        localChiefSe: { email: 'lcse@example.com', username: '属地SE' },
      };

      mockGroupService.findOne.mockResolvedValue(mockResponse);

      const result = await controller.findOne('1');

      expect(result).toEqual(mockResponse);
      expect(mockGroupService.findOne).toHaveBeenCalledWith(BigInt(1));
    });
  });

  // [2026-04-28] 修正：属地SE是组的属性(localChiefSeId)，不通过成员列表返回，
  // 成员列表只包含PL(isPL)、SE(isSE)和普通成员(isMember)。
  describe('getMembers', () => {
    it('GET /groups/:id/members 应返回成员列表（不包含属地SE标记）', async () => {
      const mockMembers = [
        { id: 'PL001', email: 'pl@example.com', isPL: true },
        { id: 'SE001', email: 'se@example.com', isSE: true },
        { id: 'MEM001', email: 'member@example.com', isMember: true },
      ];

      mockGroupService.getMembers.mockResolvedValue(mockMembers);

      const result = await controller.getMembers('1');

      expect(result).toEqual(mockMembers);
      // [2026-04-28] 属地SE不在成员列表中展示，应无isLocalChiefSE标记
      expect(result.some(m => m.isLocalChiefSE)).toBe(false);
      expect(mockGroupService.getMembers).toHaveBeenCalledWith(BigInt(1));
    });
  });

  describe('update', () => {
    it('PATCH /groups/:id 应更新责任组包括属地SE', async () => {
      const mockUpdateDto = { localChiefSeId: 'newlcse@example.com' };
      const mockUser = { userId: 'admin@example.com', role: 'ADMINISTRATOR' };
      const mockResponse = { id: '1', localChiefSeId: 'newlcse@example.com' };

      mockGroupService.update.mockResolvedValue(mockResponse);

      const result = await controller.update('1', mockUpdateDto as any, { user: mockUser });

      expect(result).toEqual(mockResponse);
      expect(mockGroupService.update).toHaveBeenCalledWith(BigInt(1), mockUpdateDto, mockUser);
    });
  });

  describe('addMembers', () => {
    it('POST /groups/:id/members 应添加成员', async () => {
      const mockAddMembersDto = { memberIds: ['user1@example.com', 'user2@example.com'] };
      const mockUser = { userId: 'admin@example.com', role: 'ADMINISTRATOR' };
      const mockResponse = { id: '1', members: [] };

      mockGroupService.addMembers.mockResolvedValue(mockResponse);

      const result = await controller.addMembers('1', mockAddMembersDto as any, { user: mockUser });

      expect(result).toEqual(mockResponse);
      expect(mockGroupService.addMembers).toHaveBeenCalledWith(BigInt(1), mockAddMembersDto, mockUser);
    });
  });
});
