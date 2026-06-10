import { Test, TestingModule } from '@nestjs/testing';
import { ExportVersionService } from './export-version.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BranchType, ExportStatus, ReviewStatus } from '../../generated/prisma/index.js';
// [2026-04-28] 补充 NotificationService 导入，修复单元测试依赖注入失败
import { NotificationService } from '../notification/notification.service.js';

describe('ExportVersionService', () => {
  let service: ExportVersionService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    exportVersion: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    exportVersionMRRecord: {
      createMany: jest.fn(),
      findMany: jest.fn(),
    },
    mRRecord: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    reviewRecord: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    approvalRecord: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
    },
    reviewBranch: {
      findMany: jest.fn(),
    },
    reviewSchedule: {
      findFirst: jest.fn(),
    },
    reviewRecordReviewer: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportVersionService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        // [2026-04-28] ExportVersionService 新增了对 NotificationService 的依赖，
        // 测试中需提供 mock，否则 NestJS 测试模块无法解析依赖导致全部测试初始化失败
        {
          provide: NotificationService,
          useValue: { sendNotification: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<ExportVersionService>(ExportVersionService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  // ============================================================
  // 前置校验测试（validateMRReviewStatus）
  // 对应Commit: 847047e3 - 修复商分准出MR状态校验逻辑
  // ============================================================
  describe('validateMRReviewStatus', () => {
    const mockMR = (id: bigint, reviewStatus: string, mrUrl: string) => ({
      id,
      reviewStatus,
      mrUrl,
    });

    it('主干准出：MR有MOUSE_REVIEW_APPROVED主干评审时应通过', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { mrRecordId: BigInt(1), status: ReviewStatus.MOUSE_REVIEW_APPROVED, createdAt: new Date() },
      ]);

      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), ReviewStatus.MOUSE_REVIEW_APPROVED, 'http://example.com/mr/1')],
          BranchType.HIONE_MAIN,
        ),
      ).resolves.toBeUndefined();
    });

    it('主干准出：MR有REVIEW_WITH_MOUSE_ONLY主干评审时应通过', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { mrRecordId: BigInt(1), status: ReviewStatus.REVIEW_WITH_MOUSE_ONLY, createdAt: new Date() },
      ]);

      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), ReviewStatus.REVIEW_WITH_MOUSE_ONLY, 'http://example.com/mr/1')],
          BranchType.HIONE_MAIN,
        ),
      ).resolves.toBeUndefined();
    });

    it('主干准出：MR没有主干评审记录时应抛异常', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([]);

      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), 'PENDING', 'http://example.com/mr/1')],
          BranchType.HIONE_MAIN,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('主干准出：主干评审状态为PENDING时应抛异常', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { mrRecordId: BigInt(1), status: ReviewStatus.PENDING, createdAt: new Date() },
      ]);

      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), 'PENDING', 'http://example.com/mr/1')],
          BranchType.HIONE_MAIN,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('商分准出：MR状态为COMMERCIAL_REVIEW_APPROVED时应通过', async () => {
      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), ReviewStatus.COMMERCIAL_REVIEW_APPROVED, 'http://example.com/mr/1')],
          BranchType.COMMERCIAL,
        ),
      ).resolves.toBeUndefined();
    });

    it('商分准出：MR状态为COMMERCIAL_REVIEW_PARTIAL_APPROVED时应通过', async () => {
      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED, 'http://example.com/mr/1')],
          BranchType.COMMERCIAL,
        ),
      ).resolves.toBeUndefined();
    });

    it('商分准出：MR状态为COMMERCIAL_PENDING时应抛异常', async () => {
      await expect(
        (service as any).validateMRReviewStatus(
          [mockMR(BigInt(1), ReviewStatus.COMMERCIAL_PENDING, 'http://example.com/mr/1')],
          BranchType.COMMERCIAL,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ============================================================
  // 商分准出状态计算测试（calculateMRCommercialExportStatus）
  // 对应Commit: 847047e3 - 修复商分准出状态流转
  // ============================================================
  describe('calculateMRCommercialExportStatus', () => {
    it('首次准出（无历史）+ 当前准出 → COMMERCIAL_MOUSE_RELEASE_APPROVED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        true,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED);
    });

    it('首次准出（无历史）+ 当前拒绝 → COMMERCIAL_MOUSE_RELEASE_REJECTED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        false,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_REJECTED);
    });

    it('历史全部准出 + 当前拒绝 → COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([
        { allowExport: true },
        { allowExport: true },
      ]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        false,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
    });

    it('历史全部拒绝 + 当前准出 → COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([
        { allowExport: false },
        { allowExport: false },
      ]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        true,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
    });

    it('历史部分准出 + 当前准出 → COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([
        { allowExport: true },
        { allowExport: false },
      ]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        true,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
    });

    it('历史部分准出 + 当前拒绝 → COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', async () => {
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([
        { allowExport: true },
        { allowExport: false },
      ]);

      const result = await (service as any).calculateMRCommercialExportStatus(
        BigInt(1),
        false,
      );
      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
    });
  });

  // ============================================================
  // 审批记录创建测试（createApprovalRecords）
  // 对应Commit: 847047e3 - 修复审批记录创建逻辑
  // ============================================================
  describe('createApprovalRecords', () => {
    const makeApprovedReview = (id: bigint, pmOwners: string[]) => ({
      id,
      ReviewBranch: {
        pmOwners: pmOwners.map((email) => ({ pmOwnerId: email })),
      },
    });

    it('为2条通过的商分评审各创建1条PENDING审批记录', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeApprovedReview(BigInt(10), ['pm1@example.com']),
        makeApprovedReview(BigInt(11), ['pm2@example.com']),
      ]);
      mockPrismaService.approvalRecord.findFirst.mockResolvedValue(null);
      mockPrismaService.approvalRecord.findMany.mockResolvedValue([]);
      mockPrismaService.approvalRecord.create.mockResolvedValue({});

      await (service as any).createApprovalRecords({ id: BigInt(1) });

      expect(mockPrismaService.approvalRecord.create).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.approvalRecord.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          data: expect.objectContaining({
            mrRecordId: BigInt(1),
            reviewRecordId: BigInt(10),
            status: 'PENDING',
            branchOwnerIds: ['pm1@example.com'],
          }),
        }),
      );
    });

    it('已有PENDING审批记录时跳过该分支，只为另一条创建', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeApprovedReview(BigInt(10), ['pm1@example.com']),
        makeApprovedReview(BigInt(11), ['pm2@example.com']),
      ]);
      mockPrismaService.approvalRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(100), status: 'PENDING' })
        .mockResolvedValueOnce(null);

      await (service as any).createApprovalRecords({ id: BigInt(1) });

      expect(mockPrismaService.approvalRecord.create).toHaveBeenCalledTimes(1);
      expect(mockPrismaService.approvalRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reviewRecordId: BigInt(11),
          }),
        }),
      );
    });

    it('已有APPROVED审批记录时跳过该分支', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeApprovedReview(BigInt(10), ['pm1@example.com']),
      ]);
      mockPrismaService.approvalRecord.findFirst.mockResolvedValue({
        id: BigInt(100),
        status: 'APPROVED',
      });

      await (service as any).createApprovalRecords({ id: BigInt(1) });

      expect(mockPrismaService.approvalRecord.create).not.toHaveBeenCalled();
    });

    it('没有通过的商分评审时不创建任何记录', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([]);

      await (service as any).createApprovalRecords({ id: BigInt(1) });

      expect(mockPrismaService.approvalRecord.findFirst).not.toHaveBeenCalled();
      expect(mockPrismaService.approvalRecord.create).not.toHaveBeenCalled();
    });
  });

  // ============================================================
  // buildTaskId 关联测试
  // ============================================================
  describe('create - buildTaskId association', () => {
    const mockMR = {
      id: BigInt(1),
      mrUrl: 'http://example.com/mr/1',
      reviewStatus: ReviewStatus.MOUSE_REVIEW_APPROVED,
    };

    beforeEach(() => {
      mockPrismaService.mRRecord.findMany.mockResolvedValue([mockMR]);
      mockPrismaService.exportVersion.create.mockResolvedValue({
        id: BigInt(100),
        branchType: BranchType.HIONE_MAIN,
        exportStatus: ExportStatus.ALL_ALLOWED,
        buildTaskId: BigInt(50),
      });
      mockPrismaService.exportVersionMRRecord.createMany.mockResolvedValue({ count: 1 });
      mockPrismaService.exportVersion.findUnique.mockResolvedValue({
        id: BigInt(100),
        branchType: BranchType.HIONE_MAIN,
        exportStatus: ExportStatus.ALL_ALLOWED,
        buildTaskId: BigInt(50),
        mrRecords: [{ mrRecord: mockMR, allowExport: true }],
      });
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);
      mockPrismaService.mRRecord.update.mockResolvedValue({});
      // 提供主干评审记录，使 validateMRReviewStatus 通过
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { mrRecordId: BigInt(1), status: ReviewStatus.MOUSE_REVIEW_APPROVED, createdAt: new Date() },
      ]);
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);
    });

    it('传入 buildTaskId 时应将其转为 BigInt 并写入数据库', async () => {
      await service.create(
        {
          branchType: BranchType.HIONE_MAIN,
          exportStatus: ExportStatus.ALL_ALLOWED,
          versionLink: 'http://version.link',
          remark: 'remark',
          allowedMrUrls: ['http://example.com/mr/1'],
          buildTaskId: '50',
        } as any,
        'reviewer@example.com',
      );

      expect(mockPrismaService.exportVersion.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            buildTaskId: BigInt(50),
          }),
        }),
      );
    });

    it('未传入 buildTaskId 时不应写入该字段', async () => {
      await service.create(
        {
          branchType: BranchType.HIONE_MAIN,
          exportStatus: ExportStatus.ALL_ALLOWED,
          versionLink: 'http://version.link',
          remark: 'remark',
          allowedMrUrls: ['http://example.com/mr/1'],
        } as any,
        'reviewer@example.com',
      );

      expect(mockPrismaService.exportVersion.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({
            buildTaskId: expect.anything(),
          }),
        }),
      );
    });
  });

  // ============================================================
  // 商分准出端到端测试（create 方法）
  // ============================================================
  describe('create - 商分准出', () => {
    const mockMR1 = {
      id: BigInt(1),
      mrUrl: 'http://example.com/mr/1',
      reviewStatus: ReviewStatus.COMMERCIAL_REVIEW_APPROVED,
    };

    beforeEach(() => {
      mockPrismaService.mRRecord.findMany.mockResolvedValue([mockMR1]);
      mockPrismaService.exportVersion.create.mockResolvedValue({
        id: BigInt(100),
        branchType: BranchType.COMMERCIAL,
        exportStatus: ExportStatus.ALL_ALLOWED,
      });
      mockPrismaService.exportVersionMRRecord.createMany.mockResolvedValue({ count: 1 });
      mockPrismaService.exportVersion.findUnique.mockResolvedValue({
        id: BigInt(100),
        branchType: BranchType.COMMERCIAL,
        exportStatus: ExportStatus.ALL_ALLOWED,
        mrRecords: [{ mrRecord: mockMR1, allowExport: true }],
      });
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);
      mockPrismaService.mRRecord.update.mockResolvedValue({});
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        {
          id: BigInt(10),
          ReviewBranch: {
            pmOwners: [{ pmOwnerId: 'pm@example.com' }],
          },
        },
      ]);
      mockPrismaService.approvalRecord.findFirst.mockResolvedValue(null);
      mockPrismaService.approvalRecord.create.mockResolvedValue({});
    });

    it('ALL_ALLOWED商分准出应成功创建并更新MR状态', async () => {
      const result = await service.create(
        {
          branchType: BranchType.COMMERCIAL,
          exportStatus: ExportStatus.ALL_ALLOWED,
          versionLink: 'http://version.link',
          remark: 'http://remark.link',
          allowedMrUrls: ['http://example.com/mr/1'],
        } as any,
        'reviewer@example.com',
      );

      expect(mockPrismaService.exportVersion.create).toHaveBeenCalled();
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(1) },
          data: { reviewStatus: ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED },
        }),
      );
      expect(mockPrismaService.approvalRecord.createMany).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('商分准出时MR状态不符合应抛BadRequestException', async () => {
      mockPrismaService.mRRecord.findMany.mockResolvedValue([
        { ...mockMR1, reviewStatus: ReviewStatus.COMMERCIAL_PENDING },
      ]);

      await expect(
        service.create(
          {
            branchType: BranchType.COMMERCIAL,
            exportStatus: ExportStatus.ALL_ALLOWED,
            versionLink: 'http://version.link',
            remark: 'http://remark.link',
            allowedMrUrls: ['http://example.com/mr/1'],
          } as any,
          'reviewer@example.com',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ============================================================
  // [commit 1f5a79be] reviewTime 自动赋值修复测试
  // ============================================================
  describe('createCommercialReviewRecordsWithCheck - reviewTime fix', () => {
    const mockMR = {
      id: BigInt(1),
      branchIds: [BigInt(100)],
      plannedCommercialReviewDate: new Date('2026-04-20'),
    };

    beforeEach(() => {
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([
        { id: BigInt(100), type: BranchType.COMMERCIAL },
      ]);
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        id: BigInt(1),
        participants: [
          { userEmail: 'reviewer1@example.com' },
          { userEmail: 'reviewer2@example.com' },
        ],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(500) });
      mockPrismaService.reviewRecordReviewer.create.mockResolvedValue({});
    });

    it('创建商分评审记录时不应自动赋值 reviewTime', async () => {
      await (service as any).createCommercialReviewRecordsWithCheck(mockMR);

      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            mrRecordId: BigInt(1),
            branchId: BigInt(100),
            branchType: BranchType.COMMERCIAL,
            status: ReviewStatus.COMMERCIAL_PENDING,
          }),
        }),
      );
      // [2026-04-15] 修复：创建时不再自动赋值 reviewTime
      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
        expect.not.objectContaining({
          data: expect.objectContaining({
            reviewTime: expect.anything(),
          }),
        }),
      );
    });

    it('应为排班参与者创建评审人关联', async () => {
      await (service as any).createCommercialReviewRecordsWithCheck(mockMR);

      expect(mockPrismaService.reviewRecordReviewer.create).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.reviewRecordReviewer.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          data: expect.objectContaining({
            reviewRecordId: BigInt(500),
            reviewerId: 'reviewer1@example.com',
          }),
        }),
      );
    });
  });

  // ============================================================
  // calculateMRMainExportStatus 测试
  // [2026-04-22] 修复：MR已进入商分阶段时，主干准出不再覆盖状态
  // ============================================================
  describe('calculateMRMainExportStatus', () => {
    it('MR处于COMMERCIAL_PENDING时应保持该状态', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'COMMERCIAL_PENDING',
      });

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), true);

      expect(result).toBe(ReviewStatus.COMMERCIAL_PENDING);
    });

    it('MR处于COMMERCIAL_REVIEW_APPROVED时应保持该状态', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
      });

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), true);

      expect(result).toBe(ReviewStatus.COMMERCIAL_REVIEW_APPROVED);
    });

    it('MR处于COMMERCIAL_REVIEW_REJECTED时应保持该状态', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
      });

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), true);

      expect(result).toBe(ReviewStatus.COMMERCIAL_REVIEW_REJECTED);
    });

    it('MR处于COMMERCIAL_MOUSE_RELEASE_APPROVED时应保持该状态', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      });

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), true);

      expect(result).toBe(ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED);
    });

    it('MR未进入商分阶段且当前准出时应按主干准出逻辑计算', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
      });
      // 无PENDING商分评审
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);
      // 无历史准出记录
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), true);

      expect(result).toBe(ReviewStatus.MOUSE_RELEASE_APPROVED);
    });

    it('MR未进入商分阶段且当前拒绝时应按主干准出逻辑计算', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewStatus: 'PENDING',
      });
      // 无PENDING商分评审
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);
      // 无历史准出记录
      mockPrismaService.exportVersionMRRecord.findMany.mockResolvedValue([]);

      const result = await (service as any).calculateMRMainExportStatus(BigInt(1), false);

      expect(result).toBe(ReviewStatus.MOUSE_RELEASE_REJECTED);
    });
  });
});
