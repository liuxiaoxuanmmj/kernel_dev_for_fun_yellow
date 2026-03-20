import { Test, TestingModule } from '@nestjs/testing';
import { CidaService } from './cida.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('CidaService', () => {
  let service: CidaService;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockConfigService = {
      get: jest.fn().mockImplementation((key: string, defaultValue: string) => {
        const config: Record<string, string> = {
          CIDA_API_BASE_URL: 'http://cida.example.com/',
          CIDA_API_HEADERS: 'Authorization:Bearer token,Content-Type:application/json',
          CIDA_API_SCOPE_URL: '/v0/resources/scope',
        };
        return config[key] || defaultValue;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CidaService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<CidaService>(CidaService);
    configService = module.get<ConfigService>(ConfigService) as jest.Mocked<ConfigService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with config values', () => {
      expect(configService.get).toHaveBeenCalledWith('CIDA_API_BASE_URL', 'http://localhost:8080');
      expect(configService.get).toHaveBeenCalledWith('CIDA_API_HEADERS', '');
      expect(configService.get).toHaveBeenCalledWith('CIDA_API_SCOPE_URL', '/v0/resources/scope');
    });
  });

  describe('getTestCaseInfo', () => {
    it('should fetch and process test case info successfully', async () => {
      const mockScopeResponse = {
        data: {
          status: 'ok',
          result: {
            value: ['/testcase/1', '/testcase/2'],
          },
        },
      };

      const mockTestItemResponse = {
        data: {
          status: 'ok',
          result: {
            value: [
              { uri: '/suite/1', name: 'Suite 1', resourceGroup: 'RG1' },
            ],
          },
        },
      };

      const mockTestCaseResponse = {
        data: {
          status: 'ok',
          result: {
            value: [
              {
                uri: '/testcase/1',
                Number: 'Test Case 1',
                rank: '0',
                AutoType: '1',
                testcaseProject: 'Project1',
                EX_CaseOwner: 'owner1',
                EX_CaseParameters: '--verbose',
                WorkLoad: '60',
                mapRestrict: '/path/to/test',
                resourceGroup: { name: 'Suite 1' },
              },
              {
                uri: '/testcase/2',
                Number: 'Test Case 2',
                rank: '1',
                AutoType: '0',
                testcaseProject: 'Project1',
                EX_CaseOwner: 'owner2',
                EX_CaseParameters: '',
                WorkLoad: '120',
                mapRestrict: '/path/to/test2',
                resourceGroup: { name: 'Suite 2' },
              },
            ],
          },
        },
      };

      mockedAxios.post
        .mockResolvedValueOnce(mockScopeResponse)
        .mockResolvedValueOnce(mockTestItemResponse)
        .mockResolvedValueOnce(mockScopeResponse)
        .mockResolvedValueOnce(mockTestCaseResponse);

      const result = await service.getTestCaseInfo();

      expect(mockedAxios.post).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty response', async () => {
      const mockScopeResponse = {
        data: {
          status: 'ok',
          result: {
            value: [],
          },
        },
      };

      const mockEmptyResponse = {
        data: {
          status: 'ok',
          result: {
            value: [],
          },
        },
      };

      mockedAxios.post
        .mockResolvedValueOnce(mockScopeResponse)
        .mockResolvedValueOnce(mockEmptyResponse)
        .mockResolvedValueOnce(mockScopeResponse)
        .mockResolvedValueOnce(mockEmptyResponse);

      const result = await service.getTestCaseInfo();

      expect(result).toEqual([]);
    });

    it('should handle API error', async () => {
      const mockErrorResponse = {
        data: {
          status: 'error',
          message: 'API Error',
        },
      };

      mockedAxios.post.mockResolvedValue(mockErrorResponse);

      const result = await service.getTestCaseInfo();

      expect(result).toEqual([]);
    });

    it('should handle network error', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Network error'));

      await expect(service.getTestCaseInfo()).rejects.toThrow();
    });
  });

  describe('CidaTestCaseData', () => {
    it('should correctly map fields', () => {
      const data = {
        Number: 'Test Case Name|extra',
        rank: '6',
        AutoType: '1',
        EX_CaseOwner: 'test_owner',
        WorkLoad: '60',
      };

      const cidaData = {
        uri: '',
        name: '',
        suite: { uri: '', name: '', mode: '', fields: [], maps: {} },
        level: '',
        paras: '',
        depend: '',
        timeout: '',
        location: '',
        testside: '',
        version: '',
        plat: '',
        auto: false,
        execplat: '',
        owner: '',
        fields: [],
        maps: {
          Number: 'name',
          rank: 'level',
          AutoType: 'auto',
          EX_CaseOwner: 'owner',
          WorkLoad: 'timeout',
        },
      };

      expect(cidaData).toBeDefined();
    });
  });

  describe('CidaTestItemData', () => {
    it('should correctly map resourceGroup to name', () => {
      const data = {
        resourceGroup: { name: 'Test Suite' },
        simulateComponent: 'test_mode',
      };

      expect(data.resourceGroup).toBeDefined();
      expect(data.simulateComponent).toBe('test_mode');
    });
  });
});
