import { Test, TestingModule } from '@nestjs/testing';
import { BuildsService } from './builds.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JenkinsService } from '../jenkins/jenkins.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('BuildsService', () => {
  let service: BuildsService;
  let prisma: PrismaService;
  let jenkinsService: JenkinsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BuildsService,
        {
          provide: PrismaService,
          useValue: {
            reviewBranch: {
              findFirst: jest.fn(),
            },
            buildTask: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              count: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            buildTaskMRRecord: {
              create: jest.fn(),
              deleteMany: jest.fn(),
            },
          },
        },
        {
          provide: JenkinsService,
          useValue: {
            triggerXbsBuild: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<BuildsService>(BuildsService);
    prisma = module.get<PrismaService>(PrismaService);
    jenkinsService = module.get<JenkinsService>(JenkinsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ============ 测试数据工厂 ============

  const mockHioneDevBranch = {
    id: BigInt(1),
    branchName: 'hione_dev',
    type: 'HIONE_DEV',
    createdAt: new Date(),
  };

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
    ReviewBranch: mockHioneDevBranch,
    ...overrides,
  });

  const mockMRRecord = (overrides?: any) => ({
    id: BigInt(10),
    description: 'test MR',
    mrUrl: 'https://ci.example.com/#/report/report?change_id=abc123',
    projectId: BigInt(2),
    createdBy: 'dev@example.com',
    arOrDtsNumbers: [],
    branchIds: [BigInt(1)],
    selfTestResult: 'PASS',
    problemTagIds: [],
    otherMrUrls: null,
    impactFactors: [],
    createdAt: new Date(),
    reviewStatus: 'PENDING',
    User: { id: 'dev@example.com', username: 'developer' },
    Project: { id: BigInt(2), name: 'Test Project' },
    ...overrides,
  });

  // ============ create ============

  describe('create', () => {
    it('should create build task successfully with valid MRs and trigger Jenkins', async () => {
      const mrRecordIds = [BigInt(10), BigInt(11)];
      const createdBy = 'test@example.com';

      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(mockHioneDevBranch);

      const createdTask = mockBuildTask({
        mrRecords: mrRecordIds.map((id) => ({
          id,
          buildTaskId: BigInt(100),
          mrRecordId: id,
          MRRecord: mockMRRecord({ id }),
        })),
      });

      jest
        .spyOn(prisma.buildTask, 'create')
        .mockResolvedValue(createdTask);
      jest
        .spyOn(jenkinsService, 'triggerXbsBuild')
        .mockResolvedValue(undefined);

      const result = await service.create({ mrRecordIds, createdBy });

      expect(result).toEqual(createdTask);
      expect(prisma.reviewBranch.findFirst).toHaveBeenCalledWith({
        where: { type: 'HIONE_DEV' },
      });
      expect(prisma.buildTask.create).toHaveBeenCalledWith({
        data: {
          branchId: mockHioneDevBranch.id,
          status: 'PENDING',
          createdBy,
          mrRecords: {
            create: mrRecordIds.map((id) => ({ mrRecordId: id })),
          },
        },
        include: {
          mrRecords: {
            include: {
              MRRecord: {
                include: {
                  User: true,
                  Project: true,
                },
              },
            },
          },
          User: true,
          ReviewBranch: true,
        },
      });
      expect(jenkinsService.triggerXbsBuild).toHaveBeenCalledWith(createdTask);
    });

    it('should throw BadRequestException when HIONE_DEV branch not found', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(null);

      await expect(
        service.create({ mrRecordIds: [BigInt(10)] }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.buildTask.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when no MRs provided', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(mockHioneDevBranch);

      await expect(service.create({ mrRecordIds: [] })).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create({})).rejects.toThrow(
        BadRequestException,
      );

      expect(prisma.buildTask.create).not.toHaveBeenCalled();
    });

    it('should rollback BuildTask when Jenkins trigger fails', async () => {
      const mrRecordIds = [BigInt(10)];
      const createdTask = mockBuildTask({
        id: BigInt(100),
        mrRecords: [
          {
            id: BigInt(1),
            buildTaskId: BigInt(100),
            mrRecordId: BigInt(10),
            MRRecord: mockMRRecord(),
          },
        ],
      });

      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(mockHioneDevBranch);
      jest
        .spyOn(prisma.buildTask, 'create')
        .mockResolvedValue(createdTask);
      jest
        .spyOn(jenkinsService, 'triggerXbsBuild')
        .mockRejectedValue(new Error('Jenkins timeout'));
      jest
        .spyOn(prisma.buildTask, 'delete')
        .mockResolvedValue(createdTask);

      await expect(
        service.create({ mrRecordIds }),
      ).rejects.toThrow('Jenkins timeout');

      expect(prisma.buildTask.delete).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
      });
    });
  });

  // ============ findAll ============

  describe('findAll', () => {
    it('should return paginated builds with default page and pageSize', async () => {
      const builds = [
        mockBuildTask({ id: BigInt(100) }),
        mockBuildTask({ id: BigInt(99) }),
      ];

      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(2);
      jest.spyOn(prisma.buildTask, 'findMany').mockResolvedValue(builds);

      const result = await service.findAll();

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          skip: 0,
          take: 10,
          orderBy: { id: 'desc' },
        }),
      );
    });

    it('should filter by mrRecordId', async () => {
      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(1);
      jest
        .spyOn(prisma.buildTask, 'findMany')
        .mockResolvedValue([mockBuildTask()]);

      await service.findAll({ mrRecordId: BigInt(10) });

      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            mrRecords: {
              some: { mrRecordId: BigInt(10) },
            },
          },
        }),
      );
    });

    it('should filter by status', async () => {
      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(1);
      jest
        .spyOn(prisma.buildTask, 'findMany')
        .mockResolvedValue([mockBuildTask()]);

      await service.findAll({ status: 'SUCCESS' });

      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'SUCCESS' },
        }),
      );
    });

    it('should filter by remark with case-insensitive contains', async () => {
      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(1);
      jest
        .spyOn(prisma.buildTask, 'findMany')
        .mockResolvedValue([mockBuildTask()]);

      await service.findAll({ remark: 'hotfix' });

      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            remark: {
              contains: 'hotfix',
              mode: 'insensitive',
            },
          },
        }),
      );
    });

    it('should filter by createdAt range', async () => {
      const start = new Date('2026-01-01');
      const end = new Date('2026-12-31');

      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(1);
      jest
        .spyOn(prisma.buildTask, 'findMany')
        .mockResolvedValue([mockBuildTask()]);

      await service.findAll({ createdAtStart: start, createdAtEnd: end });

      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            createdAt: {
              gte: start,
              lte: end,
            },
          },
        }),
      );
    });

    it('should combine multiple filters', async () => {
      jest.spyOn(prisma.buildTask, 'count').mockResolvedValue(1);
      jest
        .spyOn(prisma.buildTask, 'findMany')
        .mockResolvedValue([mockBuildTask()]);

      await service.findAll({
        status: 'BUILDING',
        createdBy: 'test@example.com',
        page: 2,
        pageSize: 20,
      });

      expect(prisma.buildTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: 'BUILDING',
            createdBy: 'test@example.com',
          },
          skip: 20,
          take: 20,
        }),
      );
    });
  });

  // ============ findOne ============

  describe('findOne', () => {
    it('should return build task when found', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);

      const result = await service.findOne(BigInt(100));

      expect(result).toEqual(build);
      expect(prisma.buildTask.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        include: {
          mrRecords: {
            include: {
              MRRecord: {
                include: {
                  User: true,
                  Project: true,
                },
              },
            },
          },
          User: true,
          ReviewBranch: true,
        },
      });
    });

    it('should throw NotFoundException when build task not found', async () => {
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============ update ============

  describe('update', () => {
    it('should update build task successfully', async () => {
      const existing = mockBuildTask({ id: BigInt(100), status: 'PENDING' });
      const updated = mockBuildTask({
        id: BigInt(100),
        status: 'SUCCESS',
        buildUrl: 'https://build.example.com/100',
      });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(existing);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.update(BigInt(100), {
        status: 'SUCCESS',
        buildUrl: 'https://build.example.com/100',
      });

      expect(result).toEqual(updated);
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: {
          status: 'SUCCESS',
          buildUrl: 'https://build.example.com/100',
        },
      });
    });

    it('should throw NotFoundException when build task not found', async () => {
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(null);

      await expect(
        service.update(BigInt(999), { status: 'SUCCESS' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ============ updateRemark ============

  describe('updateRemark', () => {
    it('should update remark successfully', async () => {
      const existing = mockBuildTask({ id: BigInt(100), remark: 'old remark' });
      const updated = mockBuildTask({ id: BigInt(100), remark: 'new remark' });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(existing);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.updateRemark(BigInt(100), 'new remark');

      expect(result).toEqual(updated);
      expect(prisma.buildTask.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
      });
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { remark: 'new remark' },
      });
    });

    it('should update remark with multi-line content', async () => {
      const existing = mockBuildTask({ id: BigInt(100), remark: null });
      const multiLineRemark = 'line1\nline2\nline3';
      const updated = mockBuildTask({ id: BigInt(100), remark: multiLineRemark });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(existing);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.updateRemark(BigInt(100), multiLineRemark);

      expect(result.remark).toBe(multiLineRemark);
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { remark: multiLineRemark },
      });
    });

    it('should clear remark when undefined', async () => {
      const existing = mockBuildTask({ id: BigInt(100), remark: 'will be cleared' });
      const updated = mockBuildTask({ id: BigInt(100), remark: undefined });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(existing);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.updateRemark(BigInt(100), undefined);

      expect(result).toEqual(updated);
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { remark: undefined },
      });
    });

    it('should clear remark when empty string', async () => {
      const existing = mockBuildTask({ id: BigInt(100), remark: 'will be cleared' });
      const updated = mockBuildTask({ id: BigInt(100), remark: '' });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(existing);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.updateRemark(BigInt(100), '');

      expect(result).toEqual(updated);
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { remark: '' },
      });
    });

    it('should throw NotFoundException when build task not found', async () => {
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(null);

      await expect(
        service.updateRemark(BigInt(999), 'any remark'),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.buildTask.update).not.toHaveBeenCalled();
    });
  });

  // ============ remove ============

  describe('remove', () => {
    it('should delete build task when found', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest.spyOn(prisma.buildTask, 'delete').mockResolvedValue(build);

      const result = await service.remove(BigInt(100));

      expect(result).toEqual(build);
      expect(prisma.buildTask.delete).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
      });
    });

    it('should throw NotFoundException when build task not found', async () => {
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(null);

      await expect(service.remove(BigInt(999))).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============ status transitions ============

  describe('updateStatus', () => {
    it('should update build status', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      const updated = mockBuildTask({ id: BigInt(100), status: 'FAILED' });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.updateStatus(BigInt(100), 'FAILED');

      expect(result.status).toBe('FAILED');
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { status: 'FAILED' },
      });
    });
  });

  describe('startBuild', () => {
    it('should set status to BUILDING', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      const updated = mockBuildTask({ id: BigInt(100), status: 'BUILDING' });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.startBuild(BigInt(100));

      expect(result.status).toBe('BUILDING');
      expect(prisma.buildTask.update).toHaveBeenCalledWith({
        where: { id: BigInt(100) },
        data: { status: 'BUILDING' },
      });
    });
  });

  describe('completeBuild', () => {
    it('should set status to SUCCESS and store buildUrl', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      const updated = mockBuildTask({
        id: BigInt(100),
        status: 'SUCCESS',
        buildUrl: 'https://build.example.com/100',
      });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.completeBuild(
        BigInt(100),
        'https://build.example.com/100',
      );

      expect(result.status).toBe('SUCCESS');
      expect(result.buildUrl).toBe('https://build.example.com/100');
    });
  });

  describe('failBuild', () => {
    it('should set status to FAILED with optional buildUrl', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      const updated = mockBuildTask({
        id: BigInt(100),
        status: 'FAILED',
        buildUrl: 'https://build.example.com/100/log',
      });

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest.spyOn(prisma.buildTask, 'update').mockResolvedValue(updated);

      const result = await service.failBuild(
        BigInt(100),
        'https://build.example.com/100/log',
      );

      expect(result.status).toBe('FAILED');
      expect(result.buildUrl).toBe('https://build.example.com/100/log');
    });
  });

  // ============ MR association ============

  describe('addMRToBuild', () => {
    it('should add MR to build task', async () => {
      const build = mockBuildTask({ id: BigInt(100) });
      const link = {
        id: BigInt(1),
        buildTaskId: BigInt(100),
        mrRecordId: BigInt(10),
      };

      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(build);
      jest
        .spyOn(prisma.buildTaskMRRecord, 'create')
        .mockResolvedValue(link);

      const result = await service.addMRToBuild(BigInt(100), BigInt(10));

      expect(result).toEqual(link);
      expect(prisma.buildTaskMRRecord.create).toHaveBeenCalledWith({
        data: {
          buildTaskId: BigInt(100),
          mrRecordId: BigInt(10),
        },
      });
    });

    it('should throw NotFoundException when build task not found', async () => {
      jest.spyOn(prisma.buildTask, 'findUnique').mockResolvedValue(null);

      await expect(
        service.addMRToBuild(BigInt(999), BigInt(10)),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeMRFromBuild', () => {
    it('should remove MR from build task', async () => {
      jest
        .spyOn(prisma.buildTaskMRRecord, 'deleteMany')
        .mockResolvedValue({ count: 1 });

      const result = await service.removeMRFromBuild(BigInt(100), BigInt(10));

      expect(result).toEqual({ count: 1 });
      expect(prisma.buildTaskMRRecord.deleteMany).toHaveBeenCalledWith({
        where: {
          buildTaskId: BigInt(100),
          mrRecordId: BigInt(10),
        },
      });
    });
  });

  // ============ getBuildsByMR / getBuildsByUser / getBuildsByStatus ============

  describe('getBuildsByMR', () => {
    it('should return builds associated with given MR', async () => {
      const builds = [mockBuildTask({ id: BigInt(100) })];
      jest.spyOn(prisma.buildTask, 'findMany').mockResolvedValue(builds);

      const result = await service.getBuildsByMR(BigInt(10));

      expect(result).toEqual(builds);
      expect(prisma.buildTask.findMany).toHaveBeenCalledWith({
        where: {
          mrRecords: {
            some: { mrRecordId: BigInt(10) },
          },
        },
        include: {
          mrRecords: {
            include: { MRRecord: true },
          },
          User: true,
          ReviewBranch: true,
        },
      });
    });
  });

  describe('getBuildsByUser', () => {
    it('should return builds created by given user', async () => {
      const builds = [mockBuildTask({ id: BigInt(100) })];
      jest.spyOn(prisma.buildTask, 'findMany').mockResolvedValue(builds);

      const result = await service.getBuildsByUser('test@example.com');

      expect(result).toEqual(builds);
      expect(prisma.buildTask.findMany).toHaveBeenCalledWith({
        where: { createdBy: 'test@example.com' },
        include: {
          mrRecords: {
            include: { MRRecord: true },
          },
          User: true,
          ReviewBranch: true,
        },
      });
    });
  });

  describe('getBuildsByStatus', () => {
    it('should return builds with given status', async () => {
      const builds = [mockBuildTask({ id: BigInt(100), status: 'SUCCESS' })];
      jest.spyOn(prisma.buildTask, 'findMany').mockResolvedValue(builds);

      const result = await service.getBuildsByStatus('SUCCESS');

      expect(result).toEqual(builds);
      expect(prisma.buildTask.findMany).toHaveBeenCalledWith({
        where: { status: 'SUCCESS' },
        include: {
          mrRecords: {
            include: { MRRecord: true },
          },
          User: true,
          ReviewBranch: true,
        },
      });
    });
  });
});
