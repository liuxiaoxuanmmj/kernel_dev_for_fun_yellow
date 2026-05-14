import { Test, TestingModule } from '@nestjs/testing';
import { TestcasePrefixController } from './testcase-prefix.controller';
import { TestcaseService } from './testcase.service';

describe('TestcasePrefixController', () => {
  let controller: TestcasePrefixController;
  let testcaseService: jest.Mocked<TestcaseService>;

  beforeEach(async () => {
    const mockTestcaseService = {
      getPrefixes: jest.fn().mockResolvedValue({ prefixes: [] }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TestcasePrefixController],
      providers: [
        {
          provide: TestcaseService,
          useValue: mockTestcaseService,
        },
      ],
    }).compile();

    controller = module.get<TestcasePrefixController>(TestcasePrefixController);
    testcaseService = module.get<TestcaseService>(TestcaseService) as jest.Mocked<TestcaseService>;
  });

  describe('getTestcasePrefixes', () => {
    it('should get testcase prefixes without filter', async () => {
      const mockPrefixes = { prefixes: ['kernel', 'device', 'network'] };
      testcaseService.getPrefixes.mockResolvedValue(mockPrefixes);

      const result = await controller.getTestcasePrefixes();

      expect(testcaseService.getPrefixes).toHaveBeenCalledWith(undefined);
      expect(result).toEqual(mockPrefixes);
    });

    it('should get testcase prefixes with filter', async () => {
      const mockPrefixes = { prefixes: ['kernel-func', 'kernel-stability'] };
      testcaseService.getPrefixes.mockResolvedValue(mockPrefixes);

      const result = await controller.getTestcasePrefixes('kernel');

      expect(testcaseService.getPrefixes).toHaveBeenCalledWith('kernel');
      expect(result).toEqual(mockPrefixes);
    });

    it('should return empty prefixes when none found', async () => {
      const mockPrefixes = { prefixes: [] };
      testcaseService.getPrefixes.mockResolvedValue(mockPrefixes);

      const result = await controller.getTestcasePrefixes('nonexistent');

      expect(testcaseService.getPrefixes).toHaveBeenCalledWith('nonexistent');
      expect(result).toEqual(mockPrefixes);
    });
  });
});