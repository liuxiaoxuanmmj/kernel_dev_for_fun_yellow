import { reviewsService } from './reviews.service'

const mockGet = jest.fn()

jest.mock('./api', () => ({
  __esModule: true,
  default: {
    get: (...args: any[]) => mockGet(...args),
  },
}))

describe('reviewsService', () => {
  beforeEach(() => {
    mockGet.mockClear()
  })

  describe('exportMainBranchReviews', () => {
    it('应将数组参数用逗号拼接后再发起请求', async () => {
      mockGet.mockResolvedValue({ data: [{ id: '1' }] })

      await reviewsService.exportMainBranchReviews({
        mrRecordIds: ['1', '2', '3'],
        mrTypes: ['BUGFIX', 'FEATURE'],
        reviewStatuses: ['PENDING'],
        createdByIds: ['user1@example.com', 'user2@example.com'],
        branchIds: ['10', '20'],
        reviewerIds: ['rev1@example.com'],
      })

      expect(mockGet).toHaveBeenCalledWith(
        '/reviews/main-branch/export',
        {
          params: {
            mrRecordIds: '1,2,3',
            mrTypes: 'BUGFIX,FEATURE',
            reviewStatuses: 'PENDING',
            createdByIds: 'user1@example.com,user2@example.com',
            branchIds: '10,20',
            reviewerIds: 'rev1@example.com',
          },
        },
      )
    })

    it('非数组参数直接透传，空数组会被序列化为空字符串', async () => {
      mockGet.mockResolvedValue({ data: [] })

      await reviewsService.exportMainBranchReviews({
        mrRecordId: '100',
        status: 'APPROVED',
        sortField: 'reviewTime',
        sortOrder: 'desc',
        mrRecordIds: [],
        mrTypes: [],
      })

      expect(mockGet).toHaveBeenCalledWith(
        '/reviews/main-branch/export',
        {
          params: {
            mrRecordId: '100',
            status: 'APPROVED',
            sortField: 'reviewTime',
            sortOrder: 'desc',
            mrRecordIds: '',
            mrTypes: '',
          },
        },
      )
    })

    it('应透传返回的数组数据', async () => {
      const mockData = [
        { id: '1', content: 'review1' },
        { id: '2', content: 'review2' },
      ]
      mockGet.mockResolvedValue({ data: mockData })

      const result = await reviewsService.exportMainBranchReviews()

      expect(result).toEqual(mockData)
    })
  })
})
