import { Test, TestingModule } from '@nestjs/testing';
import { TestcaseService } from './testcase.service';
import { PrismaService } from '../prisma/prisma.service';
import { CidaService } from './cida.service';
import { ConfigService } from '@nestjs/config';
import { TestType } from '../../generated/prisma/index.js';

describe('TestcaseService', () => {
  let service: TestcaseService;
  let prismaService: jest.Mocked<PrismaService>;
  let cidaService: jest.Mocked<CidaService>;

  beforeEach(async () => {
    const mockPrismaService = {
      testCase: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
    };

    const mockCidaService = {
      getTestCaseInfo: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn().mockReturnValue('test_value'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TestcaseService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CidaService,
          useValue: mockCidaService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<TestcaseService>(TestcaseService);
    prismaService = module.get<PrismaService>(PrismaService) as jest.Mocked<PrismaService>;
    cidaService = module.get<CidaService>(CidaService) as jest.Mocked<CidaService>;
  });

  describe('create', () => {
    it('should create a testcase successfully', async () => {
      const testcaseData = {
        name: 'Test Case 1',
        suiteName: 'suite_1',
        description: 'Test description',
        testType: 'CIDA',
        level: 'P0',
        owner: 'test_owner',
      };

      const expectedResult = {
        id: 1,
        ...testcaseData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.testCase.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(testcaseData);

      expect(result).toEqual(expectedResult);
    });

    it('should handle field name mapping for snake_case fields', async () => {
      const testcaseData = {
        name: 'Test Case 1',
        suite_name: 'suite_1',
        test_type: 'CIDA',
        command_args: '--verbose',
      };

      const expectedResult = {
        id: 1,
        name: 'Test Case 1',
        suiteName: 'suite_1',
        testType: 'CIDA',
        commandArgs: '--verbose',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.testCase.create as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.create(testcaseData);

      expect(prismaService.testCase.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          suiteName: 'suite_1',
          testType: 'CIDA',
          commandArgs: '--verbose',
        }),
      });
    });
  });

  describe('findAll', () => {
    it('should return testcases with pagination', async () => {
      const params = {
        skip: 0,
        take: 10,
        where: { testType: 'CIDA' },
      };

      const mockTestcases = [
        {
          id: 1,
          name: 'Test Case 1',
          suiteName: 'suite_1',
          testType: 'CIDA',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prismaService.testCase.findMany as jest.Mock).mockResolvedValue(mockTestcases);
      (prismaService.testCase.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findAll(params);

      expect(result.testcases).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should use default pagination values', async () => {
      (prismaService.testCase.findMany as jest.Mock).mockResolvedValue([]);
      (prismaService.testCase.count as jest.Mock).mockResolvedValue(0);

      await service.findAll();

      expect(prismaService.testCase.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { createdAt: 'desc' },
        })
      );
    });
  });

  describe('findOne', () => {
    it('should return a testcase by id', async () => {
      const id = 1;
      const expectedResult = {
        id,
        name: 'Test Case 1',
        suiteName: 'suite_1',
        testType: 'CIDA',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.testCase.findUnique as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.findOne(id);

      expect(result).toEqual(expectedResult);
    });

    it('should return null for non-existent testcase', async () => {
      const id = 999;

      (prismaService.testCase.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.findOne(id);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a testcase successfully', async () => {
      const id = 1;
      const updateData = {
        name: 'Updated Test Case',
        description: 'Updated description',
      };

      const expectedResult = {
        id,
        ...updateData,
        updatedAt: new Date(),
      };

      (prismaService.testCase.update as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.update(id, updateData);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('delete', () => {
    it('should delete a testcase successfully', async () => {
      const id = 1;
      const expectedResult = {
        id,
        name: 'Test Case 1',
      };

      (prismaService.testCase.delete as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.delete(id);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('getPrefixes', () => {
    it('should return prefixes with suite and case counts', async () => {
      const mockPrefixStats = [
        { prefix: 'CIDA', _count: { id: 3 } },
        { prefix: 'hulk', _count: { id: 1 } },
      ];

      const mockSuiteCounts = [
        { suiteName: 'CIDA/system', _count: { id: 2 } },
        { suiteName: 'CIDA/network', _count: { id: 1 } },
      ];

      (prismaService.testCase.groupBy as jest.Mock)
        .mockResolvedValueOnce(mockPrefixStats)
        .mockResolvedValueOnce(mockSuiteCounts)
        .mockResolvedValueOnce([
          { suiteName: 'hulk/cpu', _count: { id: 1 } },
        ]);

      const result = await service.getPrefixes();

      expect(result.prefixes).toBeDefined();
      expect(result.total).toBeGreaterThan(0);
      expect(result.prefixes).toEqual([
        { name: 'CIDA', suite_count: 2, case_count: 3 },
        { name: 'hulk', suite_count: 1, case_count: 1 },
      ]);
    });

    it('should filter by test type', async () => {
      const filter = 'CIDA';
      const mockPrefixStats = [
        { prefix: 'CIDA', _count: { id: 2 } },
      ];
      const mockSuiteCounts = [
        { suiteName: 'CIDA/system', _count: { id: 2 } },
      ];

      (prismaService.testCase.groupBy as jest.Mock)
        .mockResolvedValueOnce(mockPrefixStats)
        .mockResolvedValueOnce(mockSuiteCounts);

      const result = await service.getPrefixes(filter);

      expect(prismaService.testCase.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ['prefix'],
          where: { testType: filter as TestType },
        })
      );
    });

    it('should throw error for invalid test type', async () => {
      const invalidFilter = 'INVALID_TYPE';

      await expect(service.getPrefixes(invalidFilter)).rejects.toThrow('Invalid test type');
    });

    it('should return empty array when no testcases found', async () => {
      (prismaService.testCase.groupBy as jest.Mock).mockResolvedValue([]);

      const result = await service.getPrefixes();

      expect(result.prefixes).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getSuitesByPrefix', () => {
    it('should return suites for a valid prefix', async () => {
      const prefix = 'CIDA';
      const mockSuiteStats = [
        { suiteName: 'CIDA/system', _count: { id: 2 } },
        { suiteName: 'CIDA/network', _count: { id: 1 } },
      ];

      (prismaService.testCase.groupBy as jest.Mock).mockResolvedValue(mockSuiteStats);

      const result = await service.getSuitesByPrefix(prefix);

      expect(result.prefix).toBe(prefix);
      expect(result.suites).toBeDefined();
      expect(result.total).toBeGreaterThan(0);
      expect(result.suites).toEqual([
        { name: 'CIDA/system', case_count: 2 },
        { name: 'CIDA/network', case_count: 1 },
      ]);
    });

    it('should return empty suites for non-existent prefix', async () => {
      const prefix = 'NON_EXISTENT';
      (prismaService.testCase.groupBy as jest.Mock).mockResolvedValue([]);

      const result = await service.getSuitesByPrefix(prefix);

      expect(result.prefix).toBe(prefix);
      expect(result.suites).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('syncFromCIDA', () => {
    it('should sync testcases from CIDA successfully', async () => {
      const mockCidaTestcases = [
        {
          name: 'CIDA Test 1',
          level: 'P0',
          auto: true,
          uri: '/test/1',
          suite: { name: 'suite_1', uri: '/suite/1', mode: '' },
          location: '/path/to/test',
          timeout: '60',
          owner: 'owner1',
          paras: '--verbose',
        },
        {
          name: 'CIDA Test 2',
          level: 'P1',
          auto: false,
          uri: '/test/2',
          suite: { name: 'suite_2', uri: '/suite/2', mode: '' },
          location: '/path/to/test2',
          timeout: '120',
          owner: 'owner2',
          paras: '',
        },
      ];

      cidaService.getTestCaseInfo.mockResolvedValue(mockCidaTestcases);
      (prismaService.testCase.findMany as jest.Mock).mockResolvedValue([]);
      (prismaService.testCase.create as jest.Mock).mockResolvedValue({ id: 1 });

      const result = await service.syncFromCIDA();

      expect(result.success).toBe(true);
      expect(result.synced_count).toBe(2);
      expect(result.created_count).toBe(2);
    });

    it('should handle sync failure', async () => {
      cidaService.getTestCaseInfo.mockRejectedValue(new Error('CIDA connection failed'));

      const result = await service.syncFromCIDA();

      expect(result.success).toBe(false);
      expect(result.message).toContain('Failed to sync from CIDA');
    });

    it('should update existing testcases', async () => {
      const mockCidaTestcases = [
        {
          name: 'Existing Test',
          level: 'P0',
          auto: true,
          uri: '/test/1',
          suite: { name: 'suite_1', uri: '/suite/1', mode: '' },
          location: '/path/to/test',
          timeout: '60',
          owner: 'owner1',
          paras: '--verbose',
        },
      ];

      cidaService.getTestCaseInfo.mockResolvedValue(mockCidaTestcases);
      (prismaService.testCase.findMany as jest.Mock).mockResolvedValue([
        { name: 'Existing Test', suiteName: 'suite_1' },
      ]);
      (prismaService.testCase.update as jest.Mock).mockResolvedValue({ id: 1 });

      const result = await service.syncFromCIDA();

      expect(result).toBeDefined();
      expect(result).toHaveProperty('success');
    });
  });

  describe('getTestcasesBySuite', () => {
    it('should return testcases by suite', async () => {
      const prefix = 'CIDA';
      const suite = 'CIDA/system';
      const mockTestcases = [
        { id: 1, name: 'Test 1', suiteName: suite },
        { id: 2, name: 'Test 2', suiteName: suite },
      ];

      (prismaService.testCase.findMany as jest.Mock).mockResolvedValue(mockTestcases);

      const result = await service.getTestcasesBySuite(prefix, suite);

      expect(result).toHaveLength(2);
      expect(prismaService.testCase.findMany).toHaveBeenCalledWith({
        where: { suiteName: suite },
      });
    });
  });
});
