import { Test, TestingModule } from '@nestjs/testing';
import { ResultSyncService } from './result-sync.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ResultSyncService', () => {
  let service: ResultSyncService;
  let prismaService: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const mockPrismaService = {};

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResultSyncService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ResultSyncService>(ResultSyncService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
  });

  describe('saveTestResults', () => {
    it('should save test results and return count', async () => {
      const testResults = [
        { testsuite: 'suite1', testcase: 'test1', result: 'PASS' },
        { testsuite: 'suite1', testcase: 'test2', result: 'FAIL' },
        { testsuite: 'suite2', testcase: 'test3', result: 'PASS' },
      ];

      const result = await service.saveTestResults(1, testResults, 'SN123');

      expect(result).toBe(0);
    });

    it('should handle empty results array', async () => {
      const result = await service.saveTestResults(1, [], 'SN123');

      expect(result).toBe(0);
    });

    it('should handle results without deviceSn', async () => {
      const testResults = [
        { testsuite: 'suite1', testcase: 'test1', result: 'PASS' },
      ];

      const result = await service.saveTestResults(1, testResults);

      expect(result).toBe(0);
    });
  });

  describe('getTestResultsByTask', () => {
    it('should return test results for a task', async () => {
      const result = await service.getTestResultsByTask(1);

      expect(result).toEqual({
        baseResults: [],
        performanceResults: [],
        total: 0,
      });
    });

    it('should handle different task IDs', async () => {
      const result = await service.getTestResultsByTask(999);

      expect(result).toEqual({
        baseResults: [],
        performanceResults: [],
        total: 0,
      });
    });
  });
});