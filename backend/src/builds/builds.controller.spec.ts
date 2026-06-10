import { Test, TestingModule } from '@nestjs/testing';
import { BuildsController } from './builds.controller.js';
import { BuildsService } from './builds.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Reflector } from '@nestjs/core';
import { ExportVersionService } from '../export-version/export-version.service.js';

describe('BuildsController', () => {
  let controller: BuildsController;
  let service: BuildsService;

  const mockExportVersionService = {
    create: jest.fn(),
  };

  const mockBuildsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    updateRemark: jest.fn(),
    remove: jest.fn(),
    updateStatus: jest.fn(),
    startBuild: jest.fn(),
    completeBuild: jest.fn(),
    failBuild: jest.fn(),
    getBuildsByMR: jest.fn(),
    getBuildsByUser: jest.fn(),
    getBuildsByStatus: jest.fn(),
    addMRToBuild: jest.fn(),
    removeMRFromBuild: jest.fn(),
  };

  const mockPrismaService = {
    userFeature: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BuildsController],
      providers: [
        {
          provide: BuildsService,
          useValue: mockBuildsService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
        {
          provide: ExportVersionService,
          useValue: mockExportVersionService,
        },
      ],
    }).compile();

    controller = module.get<BuildsController>(BuildsController);
    service = module.get<BuildsService>(BuildsService);
    jest.clearAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockRequest = (overrides?: any) => ({
    user: {
      userId: 'test@example.com',
      username: 'testuser',
      ...overrides,
    },
  });

  const mockBuildTask = (overrides?: any) => ({
    id: BigInt(100),
    branchId: BigInt(1),
    status: 'PENDING',
    buildUrl: null,
    jenkinsTaskUrl: null,
    remark: null,
    createdBy: 'test@example.com',
    createdAt: new Date(),
    finishedAt: null,
    mrRecords: [],
    User: null,
    ReviewBranch: { id: BigInt(1), branchName: 'hione_dev', type: 'HIONE_DEV' },
    ...overrides,
  });

  // ============ create ============

  describe('create', () => {
    it('should create build with MR IDs and creator from request', async () => {
      const buildTask = mockBuildTask();
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.create({ mrRecordIds: ['10', '11'] }, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [BigInt(10), BigInt(11)],
        createdBy: 'test@example.com',
      });
    });

    it('should handle empty mrRecordIds array', async () => {
      const buildTask = mockBuildTask();
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.create({ mrRecordIds: [] }, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [],
        createdBy: 'test@example.com',
      });
    });

    it('should handle undefined mrRecordIds', async () => {
      const buildTask = mockBuildTask();
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.create({}, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [],
        createdBy: 'test@example.com',
      });
    });
  });

  // ============ retry ============

  describe('retry', () => {
    it('should retry build with MR IDs and creator from request', async () => {
      const buildTask = mockBuildTask({ id: BigInt(200) });
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.retry({ mrRecordIds: ['20', '21'] }, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [BigInt(20), BigInt(21)],
        createdBy: 'test@example.com',
      });
    });

    it('should handle empty mrRecordIds for retry', async () => {
      const buildTask = mockBuildTask({ id: BigInt(200) });
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.retry({ mrRecordIds: [] }, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [],
        createdBy: 'test@example.com',
      });
    });

    it('should handle undefined mrRecordIds for retry', async () => {
      const buildTask = mockBuildTask({ id: BigInt(200) });
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const result = await controller.retry({}, req);

      expect(result).toEqual(buildTask);
      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [],
        createdBy: 'test@example.com',
      });
    });

    it('should pass string mrRecordIds correctly converted to BigInt', async () => {
      const buildTask = mockBuildTask();
      jest.spyOn(service, 'create').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      await controller.retry({ mrRecordIds: ['999999999999999999'] }, req);

      expect(service.create).toHaveBeenCalledWith({
        mrRecordIds: [BigInt('999999999999999999')],
        createdBy: 'test@example.com',
      });
    });
  });

  // ============ findAll ============

  describe('findAll', () => {
    it('should call findAll with default pagination', async () => {
      const resultData = { data: [mockBuildTask()], total: 1, page: 1, pageSize: 10 };
      jest.spyOn(service, 'findAll').mockResolvedValue(resultData as any);

      const result = await controller.findAll();

      expect(result).toEqual(resultData);
      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        pageSize: 10,
      });
    });

    it('should parse query parameters correctly', async () => {
      const resultData = { data: [], total: 0, page: 2, pageSize: 20 };
      jest.spyOn(service, 'findAll').mockResolvedValue(resultData as any);

      const result = await controller.findAll(
        '10',
        '1',
        'SUCCESS',
        'test@example.com',
        'hotfix',
        'https://build',
        '2026-01-01',
        '2026-12-31',
        '2',
        '20',
      );

      expect(result).toEqual(resultData);
      expect(service.findAll).toHaveBeenCalledWith({
        mrRecordId: BigInt(10),
        branchId: BigInt(1),
        status: 'SUCCESS',
        createdBy: 'test@example.com',
        remark: 'hotfix',
        buildUrl: 'https://build',
        createdAtStart: new Date('2026-01-01'),
        createdAtEnd: new Date('2026-12-31'),
        page: 2,
        pageSize: 20,
      });
    });
  });

  // ============ findOne ============

  describe('findOne', () => {
    it('should convert string id to BigInt', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      jest.spyOn(service, 'findOne').mockResolvedValue(build as any);

      const result = await controller.findOne('100');

      expect(result).toEqual(build);
      expect(service.findOne).toHaveBeenCalledWith(BigInt(100));
    });
  });

  // ============ update ============

  describe('update', () => {
    it('should convert string ids to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'SUCCESS' });
      jest.spyOn(service, 'update').mockResolvedValue(updated as any);

      const result = await controller.update('100', {
        branchId: '1',
        status: 'SUCCESS',
      });

      expect(result).toEqual(updated);
      expect(service.update).toHaveBeenCalledWith(BigInt(100), {
        branchId: BigInt(1),
        status: 'SUCCESS',
      });
    });

    it('should handle undefined branchId', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'FAILED' });
      jest.spyOn(service, 'update').mockResolvedValue(updated as any);

      await controller.update('100', { status: 'FAILED' });

      expect(service.update).toHaveBeenCalledWith(BigInt(100), {
        status: 'FAILED',
        branchId: undefined,
      });
    });
  });

  // ============ status transitions ============

  describe('updateStatus', () => {
    it('should convert id to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'BUILDING' });
      jest.spyOn(service, 'updateStatus').mockResolvedValue(updated as any);

      await controller.updateStatus('100', { status: 'BUILDING' });

      expect(service.updateStatus).toHaveBeenCalledWith(BigInt(100), 'BUILDING');
    });
  });

  describe('startBuild', () => {
    it('should convert id to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'BUILDING' });
      jest.spyOn(service, 'startBuild').mockResolvedValue(updated as any);

      await controller.startBuild('100');

      expect(service.startBuild).toHaveBeenCalledWith(BigInt(100));
    });
  });

  describe('completeBuild', () => {
    it('should convert id to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'SUCCESS' });
      jest.spyOn(service, 'completeBuild').mockResolvedValue(updated as any);

      await controller.completeBuild('100', { buildUrl: 'https://build/100' });

      expect(service.completeBuild).toHaveBeenCalledWith(BigInt(100), 'https://build/100');
    });
  });

  describe('failBuild', () => {
    it('should convert id to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), status: 'FAILED' });
      jest.spyOn(service, 'failBuild').mockResolvedValue(updated as any);

      await controller.failBuild('100', { buildUrl: 'https://build/100/log' });

      expect(service.failBuild).toHaveBeenCalledWith(BigInt(100), 'https://build/100/log');
    });
  });

  // ============ MR association ============

  describe('addMRToBuild', () => {
    it('should convert both ids to BigInt', async () => {
      jest.spyOn(service, 'addMRToBuild').mockResolvedValue({ id: BigInt(1) } as any);

      await controller.addMRToBuild('100', '10');

      expect(service.addMRToBuild).toHaveBeenCalledWith(BigInt(100), BigInt(10));
    });
  });

  describe('removeMRFromBuild', () => {
    it('should convert both ids to BigInt', async () => {
      jest.spyOn(service, 'removeMRFromBuild').mockResolvedValue({ count: 1 } as any);

      await controller.removeMRFromBuild('100', '10');

      expect(service.removeMRFromBuild).toHaveBeenCalledWith(BigInt(100), BigInt(10));
    });
  });

  // ============ updateRemark ============

  describe('updateRemark', () => {
    it('should update remark with string id converted to BigInt', async () => {
      const updated = mockBuildTask({ id: BigInt(100), remark: 'updated remark' });
      jest.spyOn(service, 'updateRemark').mockResolvedValue(updated as any);

      const result = await controller.updateRemark('100', { remark: 'updated remark' });

      expect(result).toEqual(updated);
      expect(service.updateRemark).toHaveBeenCalledWith(BigInt(100), 'updated remark');
    });

    it('should handle undefined remark (clear remark)', async () => {
      const updated = mockBuildTask({ id: BigInt(100), remark: null });
      jest.spyOn(service, 'updateRemark').mockResolvedValue(updated as any);

      const result = await controller.updateRemark('100', {});

      expect(result).toEqual(updated);
      expect(service.updateRemark).toHaveBeenCalledWith(BigInt(100), undefined);
    });

    it('should handle empty string remark', async () => {
      const updated = mockBuildTask({ id: BigInt(100), remark: '' });
      jest.spyOn(service, 'updateRemark').mockResolvedValue(updated as any);

      const result = await controller.updateRemark('100', { remark: '' });

      expect(result).toEqual(updated);
      expect(service.updateRemark).toHaveBeenCalledWith(BigInt(100), '');
    });
  });

  // ============ remove ============

  describe('remove', () => {
    it('should convert id to BigInt', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      jest.spyOn(service, 'remove').mockResolvedValue(build as any);

      await controller.remove('100');

      expect(service.remove).toHaveBeenCalledWith(BigInt(100));
    });
  });

  // ============ exportBuild ============

  describe('exportBuild', () => {
    it('should export build with ALL_ALLOWED status', async () => {
      const buildTask = mockBuildTask({
        id: BigInt(100),
        mrRecords: [
          { MRRecord: { id: BigInt(1), mrUrl: 'http://example.com/mr/1' } },
          { MRRecord: { id: BigInt(2), mrUrl: 'http://example.com/mr/2' } },
        ],
      });
      jest.spyOn(service, 'findOne').mockResolvedValue(buildTask as any);
      mockExportVersionService.create.mockResolvedValue({ id: BigInt(200) } as any);

      const req = mockRequest();
      const dto = {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionTime: '2026-06-09',
        versionLink: 'http://version.link',
        allowedMrUrls: ['http://example.com/mr/1', 'http://example.com/mr/2'],
      };

      const result = await controller.exportBuild('100', dto as any, req);

      expect(service.findOne).toHaveBeenCalledWith(BigInt(100));
      expect(mockExportVersionService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          branchType: 'HIONE_MAIN',
          exportStatus: 'ALL_ALLOWED',
          allowedMrUrls: ['http://example.com/mr/1', 'http://example.com/mr/2'],
          buildTaskId: '100',
        }),
        'test@example.com',
      );
      expect(result).toEqual({ id: BigInt(200) });
    });

    it('should export build with PARTIAL_ALLOWED status', async () => {
      const buildTask = mockBuildTask({
        id: BigInt(100),
        mrRecords: [
          { MRRecord: { id: BigInt(1), mrUrl: 'http://example.com/mr/1' } },
          { MRRecord: { id: BigInt(2), mrUrl: 'http://example.com/mr/2' } },
        ],
      });
      jest.spyOn(service, 'findOne').mockResolvedValue(buildTask as any);
      mockExportVersionService.create.mockResolvedValue({ id: BigInt(200) } as any);

      const req = mockRequest();
      const dto = {
        branchType: 'HIONE_MAIN',
        exportStatus: 'PARTIAL_ALLOWED',
        versionTime: '2026-06-09',
        versionLink: 'http://version.link',
        reviewComments: '部分MR存在问题',
        allowedMrUrls: ['http://example.com/mr/1'],
        rejectedMrUrls: ['http://example.com/mr/2'],
      };

      const result = await controller.exportBuild('100', dto as any, req);

      expect(mockExportVersionService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          exportStatus: 'PARTIAL_ALLOWED',
          allowedMrUrls: ['http://example.com/mr/1'],
          rejectedMrUrls: ['http://example.com/mr/2'],
          reviewComments: '部分MR存在问题',
          buildTaskId: '100',
        }),
        'test@example.com',
      );
      expect(result).toEqual({ id: BigInt(200) });
    });

    it('should throw NotFoundException when build task does not exist', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue(null as any);

      const req = mockRequest();
      const dto = {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionTime: '2026-06-09',
        versionLink: 'http://version.link',
      };

      await expect(
        controller.exportBuild('999', dto as any, req),
      ).rejects.toThrow('构建任务不存在');
    });

    it('should throw BadRequestException when MR does not belong to build task', async () => {
      const buildTask = mockBuildTask({
        id: BigInt(100),
        mrRecords: [
          { MRRecord: { id: BigInt(1), mrUrl: 'http://example.com/mr/1' } },
        ],
      });
      jest.spyOn(service, 'findOne').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const dto = {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionTime: '2026-06-09',
        versionLink: 'http://version.link',
        allowedMrUrls: ['http://example.com/mr/foreign'],
      };

      await expect(
        controller.exportBuild('100', dto as any, req),
      ).rejects.toThrow('不属于该构建任务');
    });

    it('should throw BadRequestException when build task has no associated MRs', async () => {
      const buildTask = mockBuildTask({
        id: BigInt(100),
        mrRecords: [],
      });
      jest.spyOn(service, 'findOne').mockResolvedValue(buildTask as any);

      const req = mockRequest();
      const dto = {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionTime: '2026-06-09',
        versionLink: 'http://version.link',
      };

      await expect(
        controller.exportBuild('100', dto as any, req),
      ).rejects.toThrow('没有关联的 MR');
    });
  });
});
