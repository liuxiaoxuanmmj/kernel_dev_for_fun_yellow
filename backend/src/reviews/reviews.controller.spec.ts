import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

describe('ReviewsController', () => {
  let controller: ReviewsController;
  let reviewsService: jest.Mocked<ReviewsService>;

  const mockReviewsService = {
    exportMainBranchReviews: jest.fn(),
    review: jest.fn(),
    modifyConclusion: jest.fn(),
    withdrawReview: jest.fn(),
    transferReview: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useValue: mockReviewsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ReviewsController>(ReviewsController);
    reviewsService = module.get(ReviewsService);

    jest.clearAllMocks();
  });

  describe('exportMainBranchReviews', () => {
    it('GET /reviews/main-branch/export 应正确解析参数并返回数组', async () => {
      const mockData = [{ id: BigInt(1), content: 'test' }] as any;
      mockReviewsService.exportMainBranchReviews.mockResolvedValue(mockData);

      const result = await controller.exportMainBranchReviews(
        '1',
        '1,2',
        'PENDING,APPROVED',
        'BUGFIX',
        'HIGH',
        '2024-01-01',
        '2024-12-31',
        'BUGFIX,FEATURE',
        'PENDING',
        'user1@example.com,user2@example.com',
        '1,2',
        'user1@example.com',
        '2024-06-01',
        '2024-06-30',
        'reviewTime',
        'desc',
      );

      expect(result).toEqual(mockData);
      expect(mockReviewsService.exportMainBranchReviews).toHaveBeenCalledWith({
        mrRecordId: BigInt(1),
        mrRecordIds: [BigInt(1), BigInt(2)],
        status: ['PENDING', 'APPROVED'],
        mrType: 'BUGFIX',
        impactFactors: ['HIGH'],
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        mrTypes: ['BUGFIX', 'FEATURE'],
        reviewStatuses: ['PENDING'],
        createdByIds: ['user1@example.com', 'user2@example.com'],
        branchIds: [1, 2],
        reviewerIds: ['user1@example.com'],
        reviewTimeStart: new Date('2024-06-01'),
        reviewTimeEnd: new Date('2024-06-30'),
        sortField: 'reviewTime',
        sortOrder: 'desc',
      });
    });

    it('无查询参数时应全部传 undefined', async () => {
      mockReviewsService.exportMainBranchReviews.mockResolvedValue([]);

      await controller.exportMainBranchReviews();

      expect(mockReviewsService.exportMainBranchReviews).toHaveBeenCalledWith({
        mrRecordId: undefined,
        mrRecordIds: undefined,
        status: undefined,
        mrType: undefined,
        impactFactors: undefined,
        startDate: undefined,
        endDate: undefined,
        mrTypes: undefined,
        reviewStatuses: undefined,
        createdByIds: undefined,
        branchIds: undefined,
        reviewerIds: undefined,
        reviewTimeStart: undefined,
        reviewTimeEnd: undefined,
        sortField: undefined,
        sortOrder: undefined,
      });
    });

    it('branchIds 应正确解析为 number 数组', async () => {
      mockReviewsService.exportMainBranchReviews.mockResolvedValue([]);

      await controller.exportMainBranchReviews(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, '10,20,30');

      expect(mockReviewsService.exportMainBranchReviews).toHaveBeenCalledWith(
        expect.objectContaining({
          branchIds: [10, 20, 30],
        }),
      );
    });
  });

  describe('review', () => {
    it('PUT /reviews/:id/review 应调用 service.review 并返回结果', async () => {
      const mockResult = { id: BigInt(1), status: 'MOUSE_REVIEW_APPROVED' };
      mockReviewsService.review.mockResolvedValue(mockResult);

      const req = { user: { userId: 'reviewer@example.com' } };
      const result = await controller.review('1', { status: 'MOUSE_REVIEW_APPROVED', content: '通过' }, req);

      expect(result).toEqual(mockResult);
      expect(mockReviewsService.review).toHaveBeenCalledWith(BigInt(1), { status: 'MOUSE_REVIEW_APPROVED', content: '通过' }, 'reviewer@example.com');
    });
  });

  describe('modifyConclusion', () => {
    it('PUT /reviews/:id/modify-conclusion 应调用 service.modifyConclusion 并返回结果', async () => {
      const mockResult = { id: BigInt(1), status: 'REVIEW_WITH_MOUSE_ONLY' };
      mockReviewsService.modifyConclusion.mockResolvedValue(mockResult);

      const req = { user: { userId: 'reviewer@example.com' } };
      const result = await controller.modifyConclusion('1', { status: 'REVIEW_WITH_MOUSE_ONLY', content: '仅带小鼠' }, req);

      expect(result).toEqual(mockResult);
      expect(mockReviewsService.modifyConclusion).toHaveBeenCalledWith(BigInt(1), { status: 'REVIEW_WITH_MOUSE_ONLY', content: '仅带小鼠' }, 'reviewer@example.com');
    });
  });

  describe('withdrawReview', () => {
    it('PUT /reviews/:id/withdraw 应调用 service.withdrawReview 并返回结果', async () => {
      const mockResult = { id: BigInt(99), status: 'PENDING' };
      mockReviewsService.withdrawReview.mockResolvedValue(mockResult);

      const req = { user: { userId: 'reviewer@example.com' } };
      const result = await controller.withdrawReview('1', req);

      expect(result).toEqual(mockResult);
      expect(mockReviewsService.withdrawReview).toHaveBeenCalledWith(BigInt(1), 'reviewer@example.com');
    });
  });

  describe('transferReview', () => {
    it('PUT /reviews/:id/transfer 应调用 service.transferReview 并返回结果', async () => {
      const mockResult = { id: BigInt(99), status: 'PENDING', reviewers: [{ reviewerId: 'new@example.com' }] };
      mockReviewsService.transferReview.mockResolvedValue(mockResult);

      const req = { user: { userId: 'reviewer@example.com' } };
      const result = await controller.transferReview('1', { newReviewerId: 'new@example.com' }, req);

      expect(result).toEqual(mockResult);
      expect(mockReviewsService.transferReview).toHaveBeenCalledWith(BigInt(1), 'new@example.com', 'reviewer@example.com');
    });
  });
});
