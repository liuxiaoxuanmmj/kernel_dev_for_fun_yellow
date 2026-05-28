import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsService } from './reviews.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JenkinsService } from '../jenkins/jenkins.service.js';
import { NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prismaService: PrismaService;

  const mockJenkinsService = {
    triggerPatchsetCheck: jest.fn().mockResolvedValue(undefined),
  };

  const mockPrismaService = {
    reviewRecord: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    mRRecord: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    reviewBranch: {
      findUnique: jest.fn(),
      // [2026-04-22] 新增 findMany mock，支持主干修改结论时查询商分分支
      findMany: jest.fn(),
    },
    reviewSchedule: {
      findFirst: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    reviewRecordReviewer: {
      create: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
    // mock $queryRaw，支持按顺序返回不同结果
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JenkinsService,
          useValue: mockJenkinsService,
        },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
    // 防止 mockResolvedValueOnce 从上一个测试泄漏
    mockPrismaService.reviewRecord.findFirst.mockReset();
  });

  describe('createCommercialReview', () => {
    const mockMR = {
      id: BigInt(1),
      reviewStatus: 'COMMERCIAL_PENDING',
      otherMrUrls: {
        '100': 'http://example.com/mr/100',
        '101': 'http://example.com/mr/101',
        '200': 'http://example.com/mr/200',
      },
      plannedCommercialReviewDate: new Date('2024-03-25'),
    };

    const mockCommercialBranch1 = {
      id: BigInt(100),
      name: 'COMMERCIAL_0903',
      type: 'COMMERCIAL',
    };

    const mockCommercialBranch2 = {
      id: BigInt(101),
      name: 'COMMERCIAL_0904',
      type: 'COMMERCIAL',
    };

    const mockHioneMainBranch = {
      id: BigInt(200),
      name: 'hione_main',
      type: 'HIONE_MAIN',
    };

    const mockCreatedReview = {
      id: BigInt(1),
      mrRecordId: BigInt(1),
      branchId: BigInt(100),
      branchType: 'COMMERCIAL',
      status: 'COMMERCIAL_PENDING',
      reviewers: [
        { reviewerId: 'user1@example.com' },
        { reviewerId: 'user2@example.com' },
      ],
    };

    beforeEach(() => {
      // Setup default mock implementations
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(mockMR);
      mockPrismaService.reviewBranch.findUnique.mockImplementation((args: any) => {
        const id = args.where.id.toString();
        if (id === '100') return Promise.resolve(mockCommercialBranch1);
        if (id === '101') return Promise.resolve(mockCommercialBranch2);
        if (id === '200') return Promise.resolve(mockHioneMainBranch);
        return Promise.resolve(null);
      });
      mockPrismaService.reviewRecord.create.mockResolvedValue(mockCreatedReview);
    });

    describe('正常场景', () => {
      it('应为MR的所有COMMERCIAL分支创建ReviewRecord', async () => {
        const result = await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds: ['user1@example.com', 'user2@example.com'],
        });

        expect(result).toHaveLength(2);
        expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledTimes(2);
      });

      it('应使用指定的评审人', async () => {
        const reviewerIds = ['reviewer1@example.com', 'reviewer2@example.com'];
        
        await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds,
        });

        expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              reviewers: {
                create: reviewerIds.map((id) => ({ reviewerId: id })),
              },
            }),
          }),
        );
      });

      it('应正确设置分支类型为COMMERCIAL', async () => {
        await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds: ['user@example.com'],
        });

        expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              branchType: 'COMMERCIAL',
            }),
          }),
        );
      });
    });

    describe('边界场景', () => {
      it('应只处理COMMERCIAL类型的分支，跳过其他类型', async () => {
        await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds: ['user@example.com'],
        });

        // 应该只创建2个（100和101是COMMERCIAL，200是HIONE_MAIN）
        expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledTimes(2);
      });

      it('应处理只有一个COMMERCIAL分支的情况', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue({
          ...mockMR,
          otherMrUrls: { '100': 'http://example.com/mr/100' },
        });

        const result = await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds: ['user@example.com'],
        });

        expect(result).toHaveLength(1);
      });
    });

    describe('异常场景', () => {
      it('评审人为空时应抛出BadRequestException', async () => {
        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: [],
          }),
        ).rejects.toThrow(BadRequestException);

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: undefined as any,
          }),
        ).rejects.toThrow(BadRequestException);
      });

      it('MR不存在时应抛出NotFoundException', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue(null);

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(999),
            reviewerIds: ['user@example.com'],
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it('MR状态非COMMERCIAL_PENDING时应抛出BadRequestException', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue({
          ...mockMR,
          reviewStatus: 'PENDING',
        });

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: ['user@example.com'],
          }),
        ).rejects.toThrow(BadRequestException);
      });

      it('MR无COMMERCIAL分支时应抛出BadRequestException', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue({
          ...mockMR,
          otherMrUrls: { '200': 'http://example.com/mr/200' }, // 只有HIONE_MAIN
        });

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: ['user@example.com'],
          }),
        ).rejects.toThrow(BadRequestException);
      });

      it('MR的otherMrUrls为空时应抛出BadRequestException', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue({
          ...mockMR,
          otherMrUrls: {},
        });

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: ['user@example.com'],
          }),
        ).rejects.toThrow(BadRequestException);
      });

      it('MR的otherMrUrls为null时应抛出BadRequestException', async () => {
        mockPrismaService.mRRecord.findUnique.mockResolvedValue({
          ...mockMR,
          otherMrUrls: null,
        });

        await expect(
          service.createCommercialReview({
            mrRecordId: BigInt(1),
            reviewerIds: ['user@example.com'],
          }),
        ).rejects.toThrow(BadRequestException);
      });
    });

    describe('事务处理', () => {
      it('应使用事务确保所有分支创建成功或全部失败', async () => {
        await service.createCommercialReview({
          mrRecordId: BigInt(1),
          reviewerIds: ['user@example.com'],
        });

        expect(mockPrismaService.$transaction).toHaveBeenCalled();
      });
    });
  });

  // ============================================================
  // 主干评审列表查询测试（findMainBranchReviews）
  // ============================================================
  describe('findMainBranchReviews', () => {
    /**
     * 辅助函数：构造 ReviewRecord 假数据
     * @param id - 记录ID
     * @param mrRecordId - 关联MR ID
     * @param reviewTime - 评审时间
     * @param plannedMainReviewDate - 规划主干评审日期（放在 MRRecord 中）
     */
    const makeReview = (
      id: bigint,
      mrRecordId: bigint,
      reviewTime?: Date,
      plannedMainReviewDate?: Date,
    ) => ({
      id,
      mrRecordId,
      branchId: BigInt(1),
      branchType: 'HIONE_MAIN',
      status: 'PENDING',
      reviewTime: reviewTime || null,
      content: 'test',
      createdAt: new Date(),
      MRRecord: {
        id: mrRecordId,
        plannedMainReviewDate: plannedMainReviewDate || null,
        User: { id: 'user1', username: '测试用户' },
        Project: { id: 1, name: '测试项目' },
      },
      reviewers: [],
      ApprovalRecord: [],
      ReviewBranch: { id: BigInt(1), name: 'hione_main' },
    });

    beforeEach(() => {
      // 清除之前可能存在的 mock 设置
      mockPrismaService.$queryRaw.mockReset();
      mockPrismaService.reviewRecord.findMany.mockReset()
    });

    it('基础场景：应按 MR 聚合，仅返回 HIONE_MAIN 下最新的一条记录', async () => {
      // 模拟 DISTINCT ON 返回两个 MR 的最新记录 ID
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(10) },
          { id: BigInt(20) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([
          { mrRecordId: BigInt(1), historyCount: BigInt(2) },
          { mrRecordId: BigInt(2), historyCount: BigInt(0) },
        ] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(10), BigInt(1)),
        makeReview(BigInt(20), BigInt(2)),
      ]);

      const result = await service.findMainBranchReviews();

      // 验证返回了 2 条聚合记录
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      // $queryRaw 被调用两次：一次查 distinct on，一次查 historyCount
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it('historyCount：应正确附加每个 MR 的历史记录数量', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(10) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(1), historyCount: BigInt(3) }] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(10), BigInt(1)),
      ]);

      const result = await service.findMainBranchReviews();

      expect(result.data[0].historyCount).toBe(3);
    });

    it('分页：page=2, pageSize=2 时应正确切片', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
          { id: BigInt(3) },
          { id: BigInt(4) },
          { id: BigInt(5) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([
          { mrRecordId: BigInt(3), historyCount: BigInt(0) },
          { mrRecordId: BigInt(2), historyCount: BigInt(0) },
        ] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(3), BigInt(3)),
        makeReview(BigInt(2), BigInt(2)),
      ]);

      const result = await service.findMainBranchReviews({ page: 2, pageSize: 2 });

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
      // 验证 findMany 被传入的 ID：默认按 id DESC 排序后，第二页应为 [3, 2]
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: [BigInt(3), BigInt(2)] } },
        }),
      );
    });

    it('无数据场景：应返回空数组和零值 total', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; historyCount: bigint }[]);

      const result = await service.findMainBranchReviews();

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
    });

    it('排序 plannedMainReviewDate ASC：null 值应排到最后', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; historyCount: bigint }[]);

      // 排序时会先查一次 findMany 取日期
      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { id: BigInt(1), reviewTime: null, MRRecord: { plannedMainReviewDate: null } },
          { id: BigInt(2), reviewTime: null, MRRecord: { plannedMainReviewDate: new Date('2024-06-01') } },
        ])
        .mockResolvedValueOnce([
          makeReview(BigInt(2), BigInt(2), undefined, new Date('2024-06-01')),
          makeReview(BigInt(1), BigInt(1), undefined, null),
        ]);

      const result = await service.findMainBranchReviews({
        sortField: 'plannedMainReviewDate',
        sortOrder: 'asc',
      });

      // 有日期的排前面
      expect(result.data[0].id).toBe(BigInt(2));
      expect(result.data[1].id).toBe(BigInt(1));
    });

    it('排序 reviewTime DESC：应按时间倒序排列', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { id: BigInt(1), reviewTime: new Date('2024-06-01'), MRRecord: { plannedMainReviewDate: null } },
          { id: BigInt(2), reviewTime: new Date('2024-06-10'), MRRecord: { plannedMainReviewDate: null } },
        ])
        .mockResolvedValueOnce([
          makeReview(BigInt(2), BigInt(2), new Date('2024-06-10')),
          makeReview(BigInt(1), BigInt(1), new Date('2024-06-01')),
        ]);

      const result = await service.findMainBranchReviews({
        sortField: 'reviewTime',
        sortOrder: 'desc',
      });

      expect(result.data[0].id).toBe(BigInt(2));
      expect(result.data[1].id).toBe(BigInt(1));
    });

    it('mrRecordId 单选筛选：接口调用正常不抛异常', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(5) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(5), historyCount: BigInt(0) }] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(5), BigInt(5)),
      ]);

      // 验证接口调用不抛异常，正常返回数据
      const result = await service.findMainBranchReviews({ mrRecordId: BigInt(5) });
      
      expect(result.data).toHaveLength(1);
      expect(result.data[0].mrRecordId).toBe(BigInt(5));
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it('status 多选筛选：接口调用正常并返回数据', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(5) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(5), historyCount: BigInt(0) }] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(5), BigInt(5)),
      ]);

      // 验证传入多选 status 时接口正常返回
      const result = await service.findMainBranchReviews({ 
        status: ['PENDING', 'MOUSE_REVIEW_APPROVED'] 
      });

      expect(result.data).toHaveLength(1);
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it('组合筛选：projectIds + mrTypes + reviewStatuses + startDate 应同时生效', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(7) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(7), historyCount: BigInt(0) }] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(7), BigInt(7)),
      ]);

      const result = await service.findMainBranchReviews({
        projectIds: [1, 2],
        mrTypes: ['BUGFIX'],
        reviewStatuses: ['PENDING'],
        startDate: new Date('2024-01-01'),
      });

      // 验证组合条件传入后，接口调用正常，两次 $queryRaw（distinct on + historyCount）
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalled();
      expect(result.data).toHaveLength(1);
    });
  });

  // ============================================================
  // 主干评审历史记录查询测试（getMainBranchReviewHistory）
  // ============================================================
  describe('getMainBranchReviewHistory', () => {
    it('有历史记录：应返回除最新记录外的所有记录，并按 createdAt 倒序', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({
        id: BigInt(30),
      });

      const historyData = [
        { id: BigInt(29), createdAt: new Date('2024-06-10'), mrRecordId: BigInt(1) },
        { id: BigInt(28), createdAt: new Date('2024-06-05'), mrRecordId: BigInt(1) },
      ];
      mockPrismaService.reviewRecord.findMany.mockResolvedValue(historyData);

      const result = await service.getMainBranchReviewHistory(BigInt(1));

      expect(mockPrismaService.reviewRecord.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { mrRecordId: BigInt(1), branchType: 'HIONE_MAIN' },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            mrRecordId: BigInt(1),
            branchType: 'HIONE_MAIN',
            id: { not: BigInt(30) },
          },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(result).toEqual(historyData);
    });

    it('无历史记录：只有 1 条最新记录时应返回空数组', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({
        id: BigInt(30),
      });
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([]);

      const result = await service.getMainBranchReviewHistory(BigInt(1));

      expect(result).toEqual([]);
    });

    it('MR 不存在：应返回空数组', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);

      const result = await service.getMainBranchReviewHistory(BigInt(999));

      expect(result).toEqual([]);
      expect(mockPrismaService.reviewRecord.findMany).not.toHaveBeenCalled();
    });
  });

  // ============================================================
  // 商分评审列表查询测试（findCommercialReviews）
  // 对应Commit: 7e68e428 - 重构商分评审页面，支持(MR,分支)维度聚合展示
  // 对应Commit: 140c86eb - 商分评审表格增加主干评审关联信息展示
  // ============================================================
  describe('findCommercialReviews', () => {
    /**
     * 辅助函数：构造商分评审 ReviewRecord 假数据
     * @param id - 记录ID
     * @param mrRecordId - 关联MR ID
     * @param branchId - 分支ID
     * @param reviewTime - 评审时间
     * @param plannedCommercialReviewDate - 规划商分评审日期
     */
    const makeCommercialReview = (
      id: bigint,
      mrRecordId: bigint,
      branchId: bigint,
      reviewTime?: Date,
      plannedCommercialReviewDate?: Date,
    ) => ({
      id,
      mrRecordId,
      branchId,
      branchType: 'COMMERCIAL',
      status: 'COMMERCIAL_PENDING',
      reviewTime: reviewTime || null,
      content: 'test commercial review',
      createdAt: new Date(),
      MRRecord: {
        id: mrRecordId,
        plannedCommercialReviewDate: plannedCommercialReviewDate || null,
        User: { id: 'user1', username: '测试用户' },
        Project: { id: 1, name: '测试项目' },
      },
      reviewers: [],
      ReviewBranch: { id: branchId, name: 'COMMERCIAL_0903' },
    });

    beforeEach(() => {
      mockPrismaService.$queryRaw.mockReset();
      mockPrismaService.reviewRecord.findMany.mockReset();
    });

    it('基础场景：应按 (MR, 分支) 聚合，仅返回 COMMERCIAL 下最新记录', async () => {
      // 模拟 DISTINCT ON 返回多个 (MR, 分支) 组合的最新记录 ID
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(10) },
          { id: BigInt(20) },
          { id: BigInt(30) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([
          { mrRecordId: BigInt(1), branchId: BigInt(100), historyCount: BigInt(2) },
          { mrRecordId: BigInt(2), branchId: BigInt(200), historyCount: BigInt(0) },
          { mrRecordId: BigInt(3), branchId: BigInt(300), historyCount: BigInt(1) },
        ] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      // mainBranchReviews 查询 - 使用 findMany mock
      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(10), BigInt(1), BigInt(100)),
          makeCommercialReview(BigInt(20), BigInt(2), BigInt(200)),
          makeCommercialReview(BigInt(30), BigInt(3), BigInt(300)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews();

      // 验证返回了 3 条聚合记录
      expect(result.data).toHaveLength(3);
      expect(result.total).toBe(3);
      // $queryRaw 被调用 2 次：distinct on + historyCount
      // mainBranchReviews 使用 findMany，不使用 $queryRaw
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it('historyCount：应正确附加每个 (MR, 分支) 组合的历史记录数量', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(10) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(1), branchId: BigInt(100), historyCount: BigInt(5) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(10), BigInt(1), BigInt(100)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews();

      expect(result.data[0].historyCount).toBe(5);
    });

    it('mainBranchReview：应正确附加主干评审关联信息（Commit 140c86eb）', async () => {
      const mainBranchReview = {
        id: BigInt(100),
        mrRecordId: BigInt(1),
        branchType: 'HIONE_MAIN',
        reviewers: [{ reviewerId: 'architect@example.com', reviewer: { id: 'architect@example.com', username: '架构师' } }],
        content: '主干评审通过',
      };

      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(10) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(1), branchId: BigInt(100), historyCount: BigInt(0) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      // 第一次 findMany 返回商分评审数据，第二次返回主干评审数据
      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { ...makeCommercialReview(BigInt(10), BigInt(1), BigInt(100)), mrRecordId: BigInt(1) },
        ])
        .mockResolvedValueOnce([mainBranchReview]);

      const result = await service.findCommercialReviews();

      expect(result.data[0].mainBranchReview).toBeDefined();
      expect(result.data[0].mainBranchReview.reviewers).toEqual(mainBranchReview.reviewers);
      expect(result.data[0].mainBranchReview.content).toBe('主干评审通过');
    });

    it('无主干评审时：mainBranchReview 应为 undefined', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(10) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(1), branchId: BigInt(100), historyCount: BigInt(0) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { ...makeCommercialReview(BigInt(10), BigInt(1), BigInt(100)), mrRecordId: BigInt(1) },
        ])
        .mockResolvedValueOnce([]); // 无主干评审

      const result = await service.findCommercialReviews();

      expect(result.data[0].mainBranchReview).toBeUndefined();
    });

    it('分页：page=2, pageSize=2 时应正确切片', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
          { id: BigInt(3) },
          { id: BigInt(4) },
          { id: BigInt(5) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([
          { mrRecordId: BigInt(3), branchId: BigInt(300), historyCount: BigInt(0) },
          { mrRecordId: BigInt(2), branchId: BigInt(200), historyCount: BigInt(0) },
        ] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(3), BigInt(3), BigInt(300)),
          makeCommercialReview(BigInt(2), BigInt(2), BigInt(200)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews({ page: 2, pageSize: 2 });

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
      // 验证 findMany 被传入的 ID：默认按 id DESC 排序后，第二页应为 [3, 2]
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: [BigInt(3), BigInt(2)] } },
        }),
      );
    });

    it('无数据场景：应返回空数组和零值 total', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      const result = await service.findCommercialReviews();

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
    });

    it('排序 plannedCommercialReviewDate ASC：null 值应排到最后', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      // 排序时会先查一次 findMany 取日期
      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { id: BigInt(1), reviewTime: null, MRRecord: { plannedCommercialReviewDate: null } },
          { id: BigInt(2), reviewTime: null, MRRecord: { plannedCommercialReviewDate: new Date('2024-06-01') } },
        ])
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(2), BigInt(2), BigInt(200), undefined, new Date('2024-06-01')),
          makeCommercialReview(BigInt(1), BigInt(1), BigInt(100), undefined, null),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews({
        sortField: 'plannedCommercialReviewDate',
        sortOrder: 'asc',
      });

      // 有日期的排前面
      expect(result.data[0].id).toBe(BigInt(2));
      expect(result.data[1].id).toBe(BigInt(1));
    });

    it('排序 reviewTime DESC：应按时间倒序排列', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          { id: BigInt(1) },
          { id: BigInt(2) },
        ] as { id: bigint }[])
        .mockResolvedValueOnce([] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          { id: BigInt(1), reviewTime: new Date('2024-06-01'), MRRecord: { plannedCommercialReviewDate: null } },
          { id: BigInt(2), reviewTime: new Date('2024-06-10'), MRRecord: { plannedCommercialReviewDate: null } },
        ])
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(2), BigInt(2), BigInt(200), new Date('2024-06-10')),
          makeCommercialReview(BigInt(1), BigInt(1), BigInt(100), new Date('2024-06-01')),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews({
        sortField: 'reviewTime',
        sortOrder: 'desc',
      });

      expect(result.data[0].id).toBe(BigInt(2));
      expect(result.data[1].id).toBe(BigInt(1));
    });

    it('mrRecordIds 多选筛选：接口调用正常不抛异常', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(5) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(5), branchId: BigInt(100), historyCount: BigInt(0) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(5), BigInt(5), BigInt(100)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews({ mrRecordIds: [BigInt(5), BigInt(6)] });

      expect(result.data).toHaveLength(1);
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it('status 多选筛选：接口调用正常并返回数据', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(5) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(5), branchId: BigInt(100), historyCount: BigInt(0) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(5), BigInt(5), BigInt(100)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      // 测试新ReviewStatus（Commit b8ed3f55 新增的状态）
      const result = await service.findCommercialReviews({
        status: ['COMMERCIAL_PENDING', 'COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_PARTIAL_APPROVED'],
      });

      expect(result.data).toHaveLength(1);
    });

    it('组合筛选：projectIds + mrTypes + reviewStatuses + branchIds 应同时生效', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: BigInt(7) }] as { id: bigint }[])
        .mockResolvedValueOnce([{ mrRecordId: BigInt(7), branchId: BigInt(100), historyCount: BigInt(0) }] as { mrRecordId: bigint; branchId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany
        .mockResolvedValueOnce([
          makeCommercialReview(BigInt(7), BigInt(7), BigInt(100)),
        ])
        .mockResolvedValueOnce([]); // mainBranchReviews 返回空

      const result = await service.findCommercialReviews({
        projectIds: [1, 2],
        mrTypes: ['BUGFIX'],
        reviewStatuses: ['COMMERCIAL_PENDING'],
        branchIds: [BigInt(100)],
      });

      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
      expect(result.data).toHaveLength(1);
    });
  });

  // ============================================================
  // 商分评审状态计算测试（calculateMRStatusFromCommercialReviews）
  // 对应Commit: 847047e3 - 修复商分评审通过/拒绝的状态计算
  // ============================================================
  describe('calculateMRStatusFromCommercialReviews', () => {
    it('全部待评审时应返回 COMMERCIAL_PENDING', () => {
      const result = ReviewsService.calculateMRStatusFromCommercialReviews([
        { status: 'COMMERCIAL_PENDING' },
        { status: 'COMMERCIAL_PENDING' },
      ]);
      expect(result).toBe('COMMERCIAL_PENDING');
    });

    it('全部通过时应返回 COMMERCIAL_REVIEW_APPROVED', () => {
      const result = ReviewsService.calculateMRStatusFromCommercialReviews([
        { status: 'COMMERCIAL_REVIEW_APPROVED' },
        { status: 'COMMERCIAL_REVIEW_APPROVED' },
      ]);
      expect(result).toBe('COMMERCIAL_REVIEW_APPROVED');
    });

    it('全部拒绝时应返回 COMMERCIAL_REVIEW_REJECTED', () => {
      const result = ReviewsService.calculateMRStatusFromCommercialReviews([
        { status: 'COMMERCIAL_REVIEW_REJECTED' },
        { status: 'COMMERCIAL_REVIEW_REJECTED' },
      ]);
      expect(result).toBe('COMMERCIAL_REVIEW_REJECTED');
    });

    it('通过+拒绝混合时应返回 COMMERCIAL_REVIEW_PARTIAL_APPROVED', () => {
      const result = ReviewsService.calculateMRStatusFromCommercialReviews([
        { status: 'COMMERCIAL_REVIEW_APPROVED' },
        { status: 'COMMERCIAL_REVIEW_REJECTED' },
      ]);
      expect(result).toBe('COMMERCIAL_REVIEW_PARTIAL_APPROVED');
    });

    it('通过+拒绝+待评审混合时，待评审优先级最高', () => {
      const result = ReviewsService.calculateMRStatusFromCommercialReviews([
        { status: 'COMMERCIAL_REVIEW_APPROVED' },
        { status: 'COMMERCIAL_REVIEW_REJECTED' },
        { status: 'COMMERCIAL_PENDING' },
      ]);
      expect(result).toBe('COMMERCIAL_PENDING');
    });
  });

  // ============================================================
  // 商分评审通过处理测试（handleCommercialReviewApproved）
  // 对应Commit: 847047e3 - 修复商分评审通过/拒绝的状态计算
  // ============================================================
  describe('handleCommercialReviewApproved', () => {
    beforeEach(() => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_PENDING',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.update.mockResolvedValue({
        id: BigInt(1),
        status: 'COMMERCIAL_REVIEW_APPROVED',
      });
      mockPrismaService.mRRecord.update.mockResolvedValue({});
    });

    it('单分支通过时，MR状态应更新为 COMMERCIAL_REVIEW_APPROVED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewApproved(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_APPROVED', content: '通过' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
        }),
      );
    });

    it('多分支中仅一个通过，其余待评审时，MR应保持 COMMERCIAL_PENDING', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_PENDING', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewApproved(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_APPROVED', content: '通过' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('多分支全部通过时，MR状态应更新为 COMMERCIAL_REVIEW_APPROVED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewApproved(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_APPROVED', content: '通过' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
        }),
      );
    });

    it('多分支1通过1拒绝时，MR状态应更新为 COMMERCIAL_REVIEW_PARTIAL_APPROVED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewApproved(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_APPROVED', content: '通过' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reviewStatus: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
            // commit 619cb480: 不再重置规划商评日期为 1970-01-01
          }),
        }),
      );
    });
  });

  // ============================================================
  // 商分评审拒绝处理测试（handleCommercialReviewRejected）
  // 对应Commit: 847047e3 - 修复商分评审通过/拒绝的状态计算
  // ============================================================
  describe('handleCommercialReviewRejected', () => {
    beforeEach(() => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_PENDING',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.update.mockResolvedValue({
        id: BigInt(1),
        status: 'COMMERCIAL_REVIEW_REJECTED',
      });
      mockPrismaService.mRRecord.update.mockResolvedValue({});
    });

    it('单分支拒绝时，MR状态应更新为 COMMERCIAL_REVIEW_REJECTED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewRejected(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_REJECTED', content: '拒绝' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: expect.objectContaining({
            reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
            // commit 619cb480: 不再重置规划商评日期为 1970-01-01
          }),
        }),
      );
    });

    it('多分支中仅一个拒绝，其余待评审时，MR应保持 COMMERCIAL_PENDING', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_PENDING', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewRejected(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_REJECTED', content: '拒绝' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('多分支全部拒绝时，MR状态应更新为 COMMERCIAL_REVIEW_REJECTED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewRejected(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_REJECTED', content: '拒绝' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
            // commit 619cb480: 不再重置规划商评日期为 1970-01-01
          }),
        }),
      );
    });

    it('多分支1通过1拒绝时，MR状态应更新为 COMMERCIAL_REVIEW_PARTIAL_APPROVED', async () => {
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
      ]);

      await (service as any).handleCommercialReviewRejected(
        BigInt(1),
        BigInt(2),
        { status: 'COMMERCIAL_REVIEW_REJECTED', content: '拒绝' },
      );

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reviewStatus: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
            // commit 619cb480: 不再重置规划商评日期为 1970-01-01
          }),
        }),
      );
    });
  });

  // ============================================================
  // 商分评审历史记录查询测试（getCommercialReviewHistory）
  // 对应Commit: 7e68e428 - 重构商分评审页面，支持(MR,分支)维度聚合展示
  // ============================================================
  describe('getCommercialReviewHistory', () => {
    it('有历史记录：应返回除最新记录外的所有记录，并按 createdAt 倒序', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({
        id: BigInt(30),
      });

      const historyData = [
        { id: BigInt(29), createdAt: new Date('2024-06-10'), mrRecordId: BigInt(1), branchId: BigInt(100), branchType: 'COMMERCIAL' },
        { id: BigInt(28), createdAt: new Date('2024-06-05'), mrRecordId: BigInt(1), branchId: BigInt(100), branchType: 'COMMERCIAL' },
      ];
      mockPrismaService.reviewRecord.findMany.mockResolvedValue(historyData);

      const result = await service.getCommercialReviewHistory(BigInt(1), BigInt(100));

      expect(mockPrismaService.reviewRecord.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { mrRecordId: BigInt(1), branchId: BigInt(100), branchType: 'COMMERCIAL' },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            mrRecordId: BigInt(1),
            branchId: BigInt(100),
            branchType: 'COMMERCIAL',
            id: { not: BigInt(30) },
          },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(result).toEqual(historyData);
    });

    it('无历史记录：只有 1 条最新记录时应返回空数组', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({
        id: BigInt(30),
      });
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([]);

      const result = await service.getCommercialReviewHistory(BigInt(1), BigInt(100));

      expect(result).toEqual([]);
    });

    it('MR+分支组合不存在：应返回空数组', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);

      const result = await service.getCommercialReviewHistory(BigInt(999), BigInt(999));

      expect(result).toEqual([]);
      expect(mockPrismaService.reviewRecord.findMany).not.toHaveBeenCalled();
    });
  });

  /**
   * 按 branchId 取最新商分评审记录测试
   * 验证同一分支存在多条记录时是否只取最新的一条参与状态计算
   */
  describe('getLatestCommercialReviewPerBranch', () => {
    it('同一分支存在多条记录时，应取createdAt最新的一条', () => {
      const reviews = [
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-02-01') },
        { branchId: BigInt(101), status: 'COMMERCIAL_PENDING', createdAt: new Date('2024-01-15') },
      ];
      const result = ReviewsService.getLatestCommercialReviewPerBranch(reviews);
      expect(result).toHaveLength(2);
      expect(result.find((r: any) => r.status === 'COMMERCIAL_REVIEW_APPROVED')).toBeDefined();
      expect(result.find((r: any) => r.status === 'COMMERCIAL_PENDING')).toBeDefined();
    });
  });

  // ============================================================
  // 主干评审导出测试（exportMainBranchReviews）
  // 对应Commit: 436b0c32 - 增加主干评审导出功能
  // ============================================================
  describe('exportMainBranchReviews', () => {
    beforeEach(() => {
      jest.spyOn(service, 'findMainBranchReviews').mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        pageSize: 100000,
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('应返回纯数组而不是分页对象', async () => {
      const mockData = [
        { id: BigInt(1), mrRecordId: BigInt(1), content: 'test' },
      ] as any;
      (service.findMainBranchReviews as jest.Mock).mockResolvedValue({
        data: mockData,
        total: 1,
        page: 1,
        pageSize: 100000,
      });

      const result = await service.exportMainBranchReviews();

      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual(mockData);
      expect((result as any).total).toBeUndefined();
    });

    it('应使用 page=1, pageSize=100000 取消分页', async () => {
      await service.exportMainBranchReviews();

      expect(service.findMainBranchReviews).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 100000 }),
      );
    });

    it('应将过滤条件透传给 findMainBranchReviews', async () => {
      const filters = {
        mrRecordIds: [BigInt(1), BigInt(2)],
        status: ['PENDING', 'APPROVED'],
        sortField: 'reviewTime',
        sortOrder: 'desc',
      };

      await service.exportMainBranchReviews(filters);

      expect(service.findMainBranchReviews).toHaveBeenCalledWith(
        expect.objectContaining({
          ...filters,
          page: 1,
          pageSize: 100000,
        }),
      );
    });

    it('无数据时应返回空数组', async () => {
      (service.findMainBranchReviews as jest.Mock).mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        pageSize: 100000,
      });

      const result = await service.exportMainBranchReviews();

      expect(result).toEqual([]);
    });
  });

  // ============================================================
  // Commit 619cb480: 新增 review / modifyConclusion / withdrawReview / validateIsLatestReview
  // ============================================================

  describe('review', () => {
    it('主干首次评审：PENDING 记录应由评审人提交成功', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'PENDING',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.reviewRecord.update.mockResolvedValue({ id: BigInt(1), status: 'MOUSE_REVIEW_APPROVED' });
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.review(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '通过' }, 'reviewer@example.com');

      expect(mockPrismaService.reviewRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(1) },
          data: expect.objectContaining({ status: 'MOUSE_REVIEW_APPROVED', content: '通过' }),
        }),
      );
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'MOUSE_REVIEW_APPROVED' },
        }),
      );
      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
    });

    it('非评审人提交应抛出 ForbiddenException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewers: [{ reviewerId: 'other@example.com' }],
      });

      await expect(service.review(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED' }, 'reviewer@example.com')).rejects.toThrow(ForbiddenException);
    });

    it('非 PENDING 状态提交应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        status: 'MOUSE_REVIEW_APPROVED',
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });

      await expect(service.review(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED' }, 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('商分首次评审通过应调用 handleCommercialReviewApproved', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_PENDING',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
      ]);
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.review(BigInt(1), { status: 'COMMERCIAL_REVIEW_APPROVED', content: '通过' }, 'reviewer@example.com');

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
        }),
      );
    });

    it('商分首次评审拒绝应调用 handleCommercialReviewRejected', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_PENDING',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_REJECTED', createdAt: new Date('2024-01-01') },
      ]);
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      await service.review(BigInt(1), { status: 'COMMERCIAL_REVIEW_REJECTED', content: '拒绝' }, 'reviewer@example.com');

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ reviewStatus: 'COMMERCIAL_REVIEW_REJECTED' }),
        }),
      );
    });

    it('非最新记录首次评审应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'PENDING',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(2) });

      await expect(
        service.review(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '通过' }, 'reviewer@example.com'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('modifyConclusion', () => {
    it('主干修改结论为 REVIEW_WITH_MOUSE_ONLY（无商分分支）应成功', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // [2026-05-27] 第一次：validateIsLatestReview；第二次：查询商分历史（返回null表示无历史）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce(null);
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'REVIEW_WITH_MOUSE_ONLY' });
      mockPrismaService.mRRecord.update.mockResolvedValue({});
      // [2026-05-27] mock MR 未准出且无商分历史
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_REVIEW_APPROVED',
        branchIds: [],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([]);

      const result = await service.modifyConclusion(BigInt(1), { status: 'REVIEW_WITH_MOUSE_ONLY', content: '仅带小鼠' }, 'reviewer@example.com');

      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            mrRecordId: BigInt(2),
            branchId: BigInt(200),
            branchType: 'HIONE_MAIN',
            status: 'REVIEW_WITH_MOUSE_ONLY',
            content: '仅带小鼠',
          }),
        }),
      );
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'REVIEW_WITH_MOUSE_ONLY' },
        }),
      );
    });

    it('主干修改结论为 REVIEW_WITH_MOUSE_ONLY（MR已准出+有商分分支）应触发商分同步', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) }) // validateIsLatestReview
        .mockResolvedValueOnce(null); // 无商分历史
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'REVIEW_WITH_MOUSE_ONLY' });
      mockPrismaService.mRRecord.update.mockResolvedValue({});
      // MR已准出
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300), type: 'COMMERCIAL' }]);
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer@example.com' }],
      });

      const result = await service.modifyConclusion(BigInt(1), { status: 'REVIEW_WITH_MOUSE_ONLY', content: '仅带小鼠' }, 'reviewer@example.com');

      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledTimes(2); // 主干新记录 + 商分新记录
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('非评审人修改结论应抛出 ForbiddenException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewers: [{ reviewerId: 'other@example.com' }],
      });

      await expect(service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED' }, 'reviewer@example.com')).rejects.toThrow(ForbiddenException);
    });

    it('PENDING 状态修改结论应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'PENDING',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });

      await expect(service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED' }, 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('非最新记录修改结论应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(2) });

      await expect(service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED' }, 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    // [2026-05-13] 补充：主干评审修改结论的冻结状态拦截测试
    // 对应被删除的 E2E 场景 A1-A4，确保后端业务规则有单元测试兜底
    it('商分全部通过后，主干修改结论应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
      });

      await expect(
        service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_REJECTED', content: '尝试修改' }, 'reviewer@example.com'),
      ).rejects.toThrow(ConflictException);
    });

    it('商分全部拒绝后，主干修改结论应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
      });

      await expect(
        service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_REJECTED', content: '尝试修改' }, 'reviewer@example.com'),
      ).rejects.toThrow(ConflictException);
    });

    it('商分小白鼠准出通过后，主干修改结论应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      });

      await expect(
        service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_REJECTED', content: '尝试修改' }, 'reviewer@example.com'),
      ).rejects.toThrow(ConflictException);
    });

    it('商分修改结论通过应调用 handleCommercialReviewApproved', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_REVIEW_REJECTED',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        { branchId: BigInt(100), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2024-01-01') },
      ]);
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      await service.modifyConclusion(BigInt(1), { status: 'COMMERCIAL_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com');

      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
        }),
      );
    });

    // ============================================================
    // [2026-04-22] 主干从ONLY改为APPROVED时触发商分评审创建
    // ============================================================

    it('主干改为通过，MR已准出，有商分分支，无排班应抛异常', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      // MR已准出通过
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      // 有商分分支
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300) }]);
      // 无排班
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue(null);

      await expect(
        service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com'),
      ).rejects.toThrow(BadRequestException);
    });

    it('主干改为通过，MR已准出，有商分分支，有排班，无已有评审应创建商分PENDING', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第一次：validateIsLatestReview（主干最新记录）
      // findFirst 第二次：hasCommercialReviewHistory（无商分历史）
      // findFirst 第三次：syncCommercialReviewsOnMainApproved（商分最新评审）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      // create 第一次：主干评审记录（返回带status）
      // create 第二次：商分评审记录（返回id即可）
      mockPrismaService.reviewRecord.create
        .mockResolvedValueOnce({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' })
        .mockResolvedValueOnce({ id: BigInt(100) });
      // MR已准出通过
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      // 有商分分支
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300), type: 'COMMERCIAL' }]);
      // 有排班
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer1@example.com' }],
      });
      mockPrismaService.reviewRecordReviewer.create.mockResolvedValue({});
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证创建了商分评审
      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            mrRecordId: BigInt(2),
            branchId: BigInt(300),
            branchType: 'COMMERCIAL',
            status: 'COMMERCIAL_PENDING',
          }),
        }),
      );
      // 验证MR状态更新为COMMERCIAL_PENDING
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('主干改为通过，MR已准出，无商分分支应保持原准出状态', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第一次：validateIsLatestReview
      // findFirst 第二次：hasCommercialReviewHistory（无商分历史）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce(null);
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' });
      // MR已准出通过
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
        branchIds: [],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      // 无商分分支
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([]);

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 无商分分支且无商分历史，MR已准出：syncCommercialReviewsOnMainApproved 返回 null，
      // 且 hasCommercialReviewHistory 为 false，finalMrStatus 保持 undefined，不执行 update
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('主干改为通过，MR已准出，商分全为APPROVED应保持COMMERCIAL_REVIEW_APPROVED', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第一次：validateIsLatestReview（主干最新记录）
      // findFirst 第二次：hasCommercialReviewHistory（无商分历史）
      // findFirst 第三次：syncCommercialReviewsOnMainApproved（商分最新评审）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: BigInt(50),
          status: 'COMMERCIAL_REVIEW_APPROVED',
        });
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' });
      // MR已准出通过
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_RELEASE_APPROVED',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      // 有商分分支
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300), type: 'COMMERCIAL' }]);
      // 有排班
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer1@example.com' }],
      });
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证未创建新的商分评审
      const commercialCreateCalls = (mockPrismaService.reviewRecord.create as jest.Mock).mock.calls.filter(
        (call: any) => call[0]?.data?.branchType === 'COMMERCIAL',
      );
      expect(commercialCreateCalls.length).toBe(0);
      // 验证MR状态保持为COMMERCIAL_REVIEW_APPROVED
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
        }),
      );
    });

    it('主干改为通过，MR未准出应按原逻辑更新为MOUSE_REVIEW_APPROVED', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第一次：validateIsLatestReview
      // findFirst 第二次：hasCommercialReviewHistory（无商分历史）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce(null);
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' });
      // MR未准出（如PENDING）
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'PENDING',
      });
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证MR状态更新为MOUSE_REVIEW_APPROVED
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'MOUSE_REVIEW_APPROVED' },
        }),
      );
    });

    // [2026-04-23] 主干从拒绝/仅带小白鼠改回通过时，有商分历史的MR应重建商分评审
    // ============================================================

    it('主干改为通过，MR有商分历史但当前为REVIEW_WITH_MOUSE_ONLY，应创建商分PENDING', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第1次：validateIsLatestReview（主干最新记录）
      // findFirst 第2次：hasCommercialReviewHistory（查询商分评审历史）
      // findFirst 第3次：syncCommercialReviewsOnMainApproved（商分最新评审）
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce({ id: BigInt(10), status: 'COMMERCIAL_PENDING' })
        .mockResolvedValueOnce({ id: BigInt(20), status: 'COMMERCIAL_REVIEW_REJECTED' });
      // create 第1次：主干评审新记录
      // create 第2次：商分评审新记录
      mockPrismaService.reviewRecord.create
        .mockResolvedValueOnce({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' })
        .mockResolvedValueOnce({ id: BigInt(100) });
      // MR当前为REVIEW_WITH_MOUSE_ONLY（有商分历史，非准出状态）
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'REVIEW_WITH_MOUSE_ONLY',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300), type: 'COMMERCIAL' }]);
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer1@example.com' }],
      });
      mockPrismaService.reviewRecordReviewer.create.mockResolvedValue({});
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改回通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证创建了新的商分评审
      const commercialCreateCalls = (mockPrismaService.reviewRecord.create as jest.Mock).mock.calls.filter(
        (call: any) => call[0]?.data?.branchType === 'COMMERCIAL',
      );
      expect(commercialCreateCalls.length).toBe(1);
      expect(commercialCreateCalls[0][0]).toMatchObject({
        data: expect.objectContaining({
          status: 'COMMERCIAL_PENDING',
          branchType: 'COMMERCIAL',
        }),
      });
      // 验证MR状态更新为COMMERCIAL_PENDING
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('主干改为通过，MR有商分历史但当前为MOUSE_REVIEW_REJECTED，应创建商分PENDING', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_REJECTED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第1次：validateIsLatestReview
      // findFirst 第2次：hasCommercialReviewHistory
      // findFirst 第3次：syncCommercialReviewsOnMainApproved
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce({ id: BigInt(10), status: 'COMMERCIAL_PENDING' })
        .mockResolvedValueOnce({ id: BigInt(20), status: 'COMMERCIAL_REVIEW_REJECTED' });
      mockPrismaService.reviewRecord.create
        .mockResolvedValueOnce({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' })
        .mockResolvedValueOnce({ id: BigInt(100) });
      // MR当前为MOUSE_REVIEW_REJECTED（有商分历史，非准出状态）
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'MOUSE_REVIEW_REJECTED',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([{ id: BigInt(300), type: 'COMMERCIAL' }]);
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer1@example.com' }],
      });
      mockPrismaService.reviewRecordReviewer.create.mockResolvedValue({});
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改回通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证创建了新的商分评审
      const commercialCreateCalls = (mockPrismaService.reviewRecord.create as jest.Mock).mock.calls.filter(
        (call: any) => call[0]?.data?.branchType === 'COMMERCIAL',
      );
      expect(commercialCreateCalls.length).toBe(1);
      // 验证MR状态更新为COMMERCIAL_PENDING
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
    });

    it('主干改为通过，MR有商分历史但无活跃商分分支，应更新为MOUSE_REVIEW_APPROVED', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'REVIEW_WITH_MOUSE_ONLY',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      // findFirst 第1次：validateIsLatestReview
      // findFirst 第2次：hasCommercialReviewHistory
      // 注意：syncCommercialReviewsOnMainApproved 中因 commercialBranches.length === 0 直接返回 null，不会调用 findFirst
      mockPrismaService.reviewRecord.findFirst
        .mockResolvedValueOnce({ id: BigInt(1) })
        .mockResolvedValueOnce({ id: BigInt(10), status: 'COMMERCIAL_PENDING' });
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'MOUSE_REVIEW_APPROVED' });
      // MR有商分历史但无活跃商分分支
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'REVIEW_WITH_MOUSE_ONLY',
        branchIds: [BigInt(300)],
        plannedCommercialReviewDate: new Date('2024-06-01'),
      });
      // 无活跃商分分支
      mockPrismaService.reviewBranch.findMany.mockResolvedValue([]);
      mockPrismaService.reviewSchedule.findFirst.mockResolvedValue({
        scheduleDate: new Date('2024-06-01'),
        participants: [{ userEmail: 'reviewer1@example.com' }],
      });
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.modifyConclusion(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '改回通过' }, 'reviewer@example.com');

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 验证未创建商分评审
      const commercialCreateCalls = (mockPrismaService.reviewRecord.create as jest.Mock).mock.calls.filter(
        (call: any) => call[0]?.data?.branchType === 'COMMERCIAL',
      );
      expect(commercialCreateCalls.length).toBe(0);
      // 验证MR状态更新为MOUSE_REVIEW_APPROVED
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'MOUSE_REVIEW_APPROVED' },
        }),
      );
    });
  });

  describe('withdrawReview', () => {
    it('主干撤回：评审人在允许状态下应成功撤回', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({ id: BigInt(2), reviewStatus: 'MOUSE_REVIEW_APPROVED' });
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'PENDING' });
      mockPrismaService.mRRecord.update.mockResolvedValue({});

      const result = await service.withdrawReview(BigInt(1), 'reviewer@example.com');

      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'PENDING' },
        }),
      );
      expect(result.status).toBe('PENDING');
    });

    it('非评审人撤回应抛出 ForbiddenException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        reviewers: [{ reviewerId: 'other@example.com' }],
      });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(ForbiddenException);
    });

    it('非最新记录撤回应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(2) });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('主干评审在不允许的 MR 状态下撤回应抛出 BadRequestException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({ id: BigInt(2), reviewStatus: 'PENDING' });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(BadRequestException);
    });

    // [2026-05-13] 补充：主干评审撤回的冻结状态拦截测试
    // 对应被删除的 E2E 场景 B1-B2，确保后端业务规则有单元测试兜底
    it('商分全部通过后，主干撤回应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
      });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('商分全部拒绝后，主干撤回应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
      });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('商分小白鼠准出通过后，主干撤回应抛出 ConflictException（冻结状态拦截）', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'HIONE_MAIN',
        status: 'MOUSE_REVIEW_APPROVED',
        branchId: BigInt(200),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(ConflictException);
    });

    it('商分撤回：非终态记录应由评审人成功撤回', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'COMMERCIAL_REVIEW_REJECTED',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.reviewRecord.create.mockResolvedValue({ id: BigInt(99), status: 'COMMERCIAL_PENDING' });
      mockPrismaService.mRRecord.update.mockResolvedValue({});
      // [2026-04-22] 商分撤回需校验 MR 状态在商分评审阶段，mock 返回商分状态
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_REVIEW_REJECTED',
      });

      const result = await service.withdrawReview(BigInt(1), 'reviewer@example.com');

      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(2) },
          data: { reviewStatus: 'COMMERCIAL_PENDING' },
        }),
      );
      expect(result.status).toBe('COMMERCIAL_PENDING');
    });

    it('商分终态记录撤回应抛出 BadRequestException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue({
        id: BigInt(1),
        mrRecordId: BigInt(2),
        branchType: 'COMMERCIAL',
        status: 'ARCHIVED',
        branchId: BigInt(100),
        reviewers: [{ reviewerId: 'reviewer@example.com' }],
      });
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });

      await expect(service.withdrawReview(BigInt(1), 'reviewer@example.com')).rejects.toThrow(BadRequestException);
    });
  });

  // ============================================================
  // 转他人评审测试（transferReview）
  // 对应Commit: f9b02315 - 支持转他人评审
  // ============================================================
  describe('transferReview', () => {
    const makeReviewWithReviewers = (status: string, reviewers: Array<{ reviewerId: string; reviewer?: any }>) => ({
      id: BigInt(1),
      mrRecordId: BigInt(2),
      branchType: status === 'COMMERCIAL_PENDING' ? 'COMMERCIAL' : 'HIONE_MAIN',
      status,
      branchId: status === 'COMMERCIAL_PENDING' ? BigInt(100) : BigInt(200),
      reviewers,
      content: null,
      reviewTime: null,
    });

    it('主干评审转移成功：旧记录更新转移说明，新记录替换评审人', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [
          { reviewerId: 'old@example.com', reviewer: { id: 'old-id', username: 'OldUser', email: 'old@example.com' } },
          { reviewerId: 'other@example.com', reviewer: { id: 'other-id', username: 'OtherUser', email: 'other@example.com' } },
        ]),
      );
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'new-id', username: 'NewUser', email: 'new@example.com' });
      mockPrismaService.reviewRecord.update.mockResolvedValue({});
      mockPrismaService.reviewRecord.create.mockResolvedValue({
        id: BigInt(99),
        status: 'PENDING',
        reviewers: [{ reviewerId: 'new@example.com' }, { reviewerId: 'other@example.com' }],
      });

      const result = await service.transferReview(BigInt(1), 'new@example.com', 'old@example.com');

      expect(mockPrismaService.reviewRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BigInt(1) },
          data: expect.objectContaining({
            content: 'OldUser old-id 转移评审至 NewUser new-id',
            reviewTime: expect.any(Date),
          }),
        }),
      );
      expect(mockPrismaService.reviewRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            mrRecordId: BigInt(2),
            branchId: BigInt(200),
            branchType: 'HIONE_MAIN',
            status: 'PENDING',
            content: null,
            reviewTime: null,
            reviewers: {
              create: [{ reviewerId: 'new@example.com' }, { reviewerId: 'other@example.com' }],
            },
          }),
        }),
      );
      expect(result.status).toBe('PENDING');
    });

    it('商分评审转移成功', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('COMMERCIAL_PENDING', [
          { reviewerId: 'old@example.com', reviewer: { id: 'old-id', username: 'OldUser', email: 'old@example.com' } },
        ]),
      );
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'new-id', username: 'NewUser', email: 'new@example.com' });
      mockPrismaService.reviewRecord.update.mockResolvedValue({});
      mockPrismaService.reviewRecord.create.mockResolvedValue({
        id: BigInt(99),
        status: 'COMMERCIAL_PENDING',
        reviewers: [{ reviewerId: 'new@example.com' }],
      });
      // [2026-04-22] 商分评审转移需校验 MR 状态在商分评审阶段，mock 返回商分状态
      mockPrismaService.mRRecord.findUnique.mockResolvedValue({
        id: BigInt(2),
        reviewStatus: 'COMMERCIAL_PENDING',
      });

      const result = await service.transferReview(BigInt(1), 'new@example.com', 'old@example.com');

      expect(result.status).toBe('COMMERCIAL_PENDING');
    });

    it('非评审人转移应抛出 ForbiddenException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [{ reviewerId: 'other@example.com' }]),
      );

      await expect(service.transferReview(BigInt(1), 'new@example.com', 'old@example.com')).rejects.toThrow(ForbiddenException);
    });

    it('已评审状态转移应抛出 BadRequestException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('MOUSE_REVIEW_APPROVED', [{ reviewerId: 'old@example.com' }]),
      );

      await expect(service.transferReview(BigInt(1), 'new@example.com', 'old@example.com')).rejects.toThrow(BadRequestException);
    });

    it('新评审人已是评审人应抛出 BadRequestException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [
          { reviewerId: 'old@example.com' },
          { reviewerId: 'new@example.com' },
        ]),
      );

      await expect(service.transferReview(BigInt(1), 'new@example.com', 'old@example.com')).rejects.toThrow(BadRequestException);
    });

    it('非最新记录转移应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [{ reviewerId: 'old@example.com' }]),
      );
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(2) });

      await expect(service.transferReview(BigInt(1), 'new@example.com', 'old@example.com')).rejects.toThrow(ConflictException);
    });

    it('新评审人不存在应抛出 NotFoundException', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [{ reviewerId: 'old@example.com', reviewer: { id: 'old-id', username: 'OldUser', email: 'old@example.com' } }]),
      );
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.transferReview(BigInt(1), 'new@example.com', 'old@example.com')).rejects.toThrow(NotFoundException);
    });

    it('应使用事务确保 UPDATE 和 CREATE 原子性', async () => {
      mockPrismaService.reviewRecord.findUnique.mockResolvedValue(
        makeReviewWithReviewers('PENDING', [
          { reviewerId: 'old@example.com', reviewer: { id: 'old-id', username: 'OldUser', email: 'old@example.com' } },
        ]),
      );
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'new-id', username: 'NewUser', email: 'new@example.com' });

      await service.transferReview(BigInt(1), 'new@example.com', 'old@example.com');

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });
  });

  describe('validateIsLatestReview', () => {
    it('传入记录为最新时应不抛出异常', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });

      await expect((service as any).validateIsLatestReview(BigInt(1), BigInt(2), 'HIONE_MAIN', BigInt(200))).resolves.not.toThrow();
    });

    it('传入记录不是最新时应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(2) });

      await expect((service as any).validateIsLatestReview(BigInt(1), BigInt(2), 'HIONE_MAIN', BigInt(200))).rejects.toThrow(ConflictException);
    });

    it('该分支无记录时应抛出 ConflictException', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue(null);

      await expect((service as any).validateIsLatestReview(BigInt(1), BigInt(2), 'HIONE_MAIN', BigInt(200))).rejects.toThrow(ConflictException);
    });

    it('应按 mrRecordId + branchType + branchId 查询', async () => {
      mockPrismaService.reviewRecord.findFirst.mockResolvedValue({ id: BigInt(1) });

      await (service as any).validateIsLatestReview(BigInt(1), BigInt(2), 'COMMERCIAL', BigInt(100));

      expect(mockPrismaService.reviewRecord.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { mrRecordId: BigInt(2), branchType: 'COMMERCIAL', branchId: BigInt(100) },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });
  });
});
