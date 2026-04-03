import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsService } from './reviews.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prismaService: PrismaService;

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
    },
    reviewBranch: {
      findUnique: jest.fn(),
    },
    reviewSchedule: {
      findFirst: jest.fn(),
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
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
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
          { mrRecordId: BigInt(4), historyCount: BigInt(0) },
        ] as { mrRecordId: bigint; historyCount: bigint }[]);

      mockPrismaService.reviewRecord.findMany.mockResolvedValue([
        makeReview(BigInt(3), BigInt(3)),
        makeReview(BigInt(4), BigInt(4)),
      ]);

      const result = await service.findMainBranchReviews({ page: 2, pageSize: 2 });

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
      // 验证 findMany 被传入的 ID 是第 3、4 条
      expect(mockPrismaService.reviewRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: [BigInt(3), BigInt(4)] } },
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
});
