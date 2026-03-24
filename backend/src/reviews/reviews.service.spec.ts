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
});
