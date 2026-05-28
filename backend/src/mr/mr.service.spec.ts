import { Test, TestingModule } from '@nestjs/testing';
import { MRService } from './mr.service';
import { ReviewsService } from '../reviews/reviews.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

describe('MRService', () => {
  let service: MRService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MRService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((cb) => {
              const txClient = {
                mRRecord: {
                  create: jest.fn().mockImplementation((args: any) => {
                    return Promise.resolve({
                      id: BigInt(1),
                      ...args.data,
                      createdAt: new Date(),
                      reviewStatus: 'PENDING',
                    });
                  }),
                  findUnique: jest.fn(),
                },
                project: {
                  findUnique: jest.fn().mockResolvedValue({
                    id: BigInt(1), name: 'Test Project', members: [],
                  }),
                  update: jest.fn(),
                },
                reviewRecord: {
                  create: jest.fn(),
                },
              };
              return cb(txClient);
            }),
            mRRecord: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
            reviewBranch: {
              findFirst: jest.fn(),
              findUnique: jest.fn(),
            },
            problemTag: {
              findMany: jest.fn(),
            },
            project: {
              findUnique: jest.fn(),
            },
            user: {
              findUnique: jest.fn().mockResolvedValue({
                id: BigInt(1),
                email: 'test@example.com',
                groupsAsMember: [
                  { id: BigInt(1), active: true, localChiefSeId: 'localchiefse@example.com', localChiefSe: { email: 'localchiefse@example.com' } },
                ],
              }),
            },
            reviewRecord: {
              findFirst: jest.fn().mockResolvedValue(null),
            },
            reviewSchedule: {
              findFirst: jest.fn().mockResolvedValue({
                id: BigInt(1),
                scheduleDate: new Date(),
                participants: [],
              }),
            },
            $transaction: jest.fn((fn) => fn({
              mRRecord: {
                create: jest.fn().mockImplementation((args: any) => {
                  return Promise.resolve({
                    id: BigInt(1),
                    ...args.data,
                    createdAt: new Date(),
                    reviewStatus: 'PENDING',
                  });
                }),
                update: jest.fn().mockImplementation((args: any) => Promise.resolve({ id: BigInt(1), ...args.data })),
              },
              project: {
                findUnique: jest.fn().mockResolvedValue({ id: BigInt(1), name: 'Test Project', members: [] }),
                update: jest.fn(),
              },
              reviewRecord: {
                create: jest.fn(),
                findFirst: jest.fn().mockResolvedValue(null),
                update: jest.fn().mockResolvedValue({}),
              },
            })),
          },
        },
      ],
    }).compile();

    service = module.get<MRService>(MRService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('normalizeUrl', () => {
    it('should remove leading and trailing spaces', () => {
      const result = (service as any).normalizeUrl(
        '  https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345  ',
      );
      expect(result).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345');
    });

    it('should remove trailing slash', () => {
      const result = (service as any).normalizeUrl(
        'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345/',
      );
      expect(result).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345');
    });

    it('should preserve uppercase letters', () => {
      const result = (service as any).normalizeUrl(
        'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=ABC123def45678901234567890123456789010000/',
      );
      expect(result).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=ABC123def45678901234567890123456789010000');
    });

    it('should handle multiple trailing slashes', () => {
      const result = (service as any).normalizeUrl(
        'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345///',
      );
      expect(result).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345');
    });

    it('should handle empty string', () => {
      const result = (service as any).normalizeUrl('');
      expect(result).toBe('');
    });
  });

  /**
   * MRUrlValidator 单元测试
   *
   * 直接实例化 MRUrlValidator 进行测试，避免通过 service 反射调用私有方法，
   * 符合封装原则（不依赖 MRService 内部实现细节）。
   */
  describe('MRUrlValidator', () => {
    const validator = new (require('./mr-url.validator.js').MRUrlValidator)();

    it('should not throw for valid URL with change_id', () => {
      expect(() => {
        validator.validateExternalUrl(
          'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
          'hione_dev MR URL',
        );
      }).not.toThrow();
    });

    it('should throw BadRequestException for invalid domain', () => {
      expect(() => {
        validator.validateExternalUrl(
          'https://example.com/',
          'hione_dev MR URL',
        );
      }).toThrow(BadRequestException);
    });

    it('should throw with domain error message for invalid domain', () => {
      expect(() => {
        validator.validateExternalUrl(
          'https://example.com/',
          'hione_dev MR URL',
        );
      }).toThrow('hione_dev MR URL域名或路由不正确');
    });

    it('should throw with change_id error message for short change_id', () => {
      expect(() => {
        validator.validateExternalUrl(
          'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=short',
          'hione_dev MR URL',
        );
      }).toThrow('hione_dev MR URL的change_id部分格式不正确');
    });
  });

  describe('getHioneDevBranch', () => {
    it('should return hione_dev branch when it exists', async () => {
      const mockBranch = { id: BigInt(1), name: 'hione_dev', type: 'HIONE_DEV' };
      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(mockBranch as any);

      const result = await (service as any).getHioneDevBranch();
      expect(result).toEqual(mockBranch);
    });

    it('should throw BadRequestException when hione_dev branch does not exist', async () => {
      jest.spyOn(prisma.reviewBranch, 'findFirst').mockResolvedValue(null);

      await expect((service as any).getHioneDevBranch()).rejects.toThrow(
        BadRequestException,
      );
      await expect((service as any).getHioneDevBranch()).rejects.toThrow(
        '系统中不存在 HIONE_DEV 类型的分支',
      );
    });
  });

  describe('calculateBranchIds', () => {
    it('should include hione_dev branch and other MR URL branches', () => {
      const hioneDevId = BigInt(1);
      const otherMrUrls = {
        '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
        '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000',
      };

      const result = (service as any).calculateBranchIds(
        hioneDevId,
        otherMrUrls,
      );
      expect(result).toEqual([BigInt(1), BigInt(2), BigInt(3)]);
    });

    it('should deduplicate branch IDs', () => {
      const hioneDevId = BigInt(1);
      const otherMrUrls = {
        '1': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345', // Same as hione_dev
        '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000',
      };

      const result = (service as any).calculateBranchIds(
        hioneDevId,
        otherMrUrls,
      );
      expect(result).toEqual([BigInt(1), BigInt(2)]);
    });

    it('should return only hione_dev branch when no other MR URLs', () => {
      const hioneDevId = BigInt(1);
      const otherMrUrls = {};

      const result = (service as any).calculateBranchIds(
        hioneDevId,
        otherMrUrls,
      );
      expect(result).toEqual([BigInt(1)]);
    });
  });

  describe('create', () => {
    const validCreateData = {
      arOrDtsNumbers: ['AR000001'],
      projectId: BigInt(1),
      description: 'Test MR',
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
      otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000' },
      mrTypes: ['BUGFIX'],
      selfTestResult: 'Pass',
      createdBy: 'TEST001',
      plannedCommercialReviewDate: new Date('2026-03-20'),
      plannedMainReviewDate: new Date('2026-03-27'),
    };

    const mockHioneDevBranch = { id: BigInt(1), name: 'hione_dev', type: 'HIONE_DEV' };
    const mockHioneMainBranch = { id: BigInt(2), name: 'hione_main' };

    beforeEach(() => {
      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockImplementation((args: any) => {
          if (args?.where?.name === 'hione_main') {
            return Promise.resolve(mockHioneMainBranch as any);
          }
          return Promise.resolve(mockHioneDevBranch as any);
        });
      jest.spyOn(service as any, 'validateFutureDate').mockImplementation(() => {});
    });

    it('should create MR successfully with valid data', async () => {
      const createdMR = {
        id: BigInt(1),
        ...validCreateData,
        branchIds: [BigInt(1), BigInt(2)],
        problemTagIds: [],
        impactFactors: [],
        createdAt: new Date(),
        reviewStatus: 'PENDING',
        otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      const result = await service.create(validCreateData);

      expect(result).toBeDefined();
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should create MR with problemTagIds successfully', async () => {
      const dataWithTags = {
        ...validCreateData,
        problemTagIds: [1, 2, 3],
      };

      const createdMR = {
        id: BigInt(1),
        ...dataWithTags,
        branchIds: [BigInt(1), BigInt(2)],
        impactFactors: [],
        createdAt: new Date(),
        reviewStatus: 'PENDING',
        otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest
        .spyOn(prisma.problemTag, 'findMany')
        .mockResolvedValue([
          { id: BigInt(1) },
          { id: BigInt(2) },
          { id: BigInt(3) },
        ] as any);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.problemTagIds).toEqual([1, 2, 3]);
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      const result = await service.create(dataWithTags);
      expect(result).toBeDefined();
    });

    it('should create MR with empty problemTagIds array successfully', async () => {
      const dataWithEmptyTags = {
        ...validCreateData,
        problemTagIds: [],
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.problemTagIds).toEqual([]);
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      const result = await service.create(dataWithEmptyTags);
      expect(result).toBeDefined();
    });

    it('should create MR without problemTagIds field successfully', async () => {
      const dataWithoutTags = {
        ...validCreateData,
      };
      delete (dataWithoutTags as any).problemTagIds;

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.problemTagIds).toEqual([]);
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      const result = await service.create(dataWithoutTags);
      expect(result).toBeDefined();
    });

    it('should throw BadRequestException when hione_dev branch does not exist', async () => {
      jest.spyOn(prisma.reviewBranch, 'findFirst').mockResolvedValue(null);

      await expect(service.create(validCreateData)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(validCreateData)).rejects.toThrow(
        '系统中不存在 HIONE_DEV 类型的分支',
      );
    });

    it('should throw BadRequestException when hione_dev MR URL is empty', async () => {
      const invalidData = { ...validCreateData, mrUrl: '' };

      await expect(service.create(invalidData)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(invalidData)).rejects.toThrow(
        'hione_dev MR URL不能为空',
      );
    });

    it('should throw BadRequestException when hione_dev MR URL does not contain change_id', async () => {
      const invalidData = { ...validCreateData, mrUrl: 'https://example.com/' };

      await expect(service.create(invalidData)).rejects.toThrow(
        BadRequestException,
      );
      // 两步校验：域名不正确时，第一步即返回域名错误提示
      await expect(service.create(invalidData)).rejects.toThrow(
        'hione_dev MR URL域名或路由不正确',
      );
    });

    it('should throw ConflictException when mrUrl already exists', async () => {
      const existingMR = {
        id: BigInt(1),
        mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(service.create(validCreateData)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(validCreateData)).rejects.toThrow(
        'MR URL已存在',
      );
    });

    it('should throw BadRequestException when other MR URL branch is hione_dev', async () => {
      const hioneDevBranch2 = { id: BigInt(2), name: 'hione_dev', type: 'HIONE_DEV' };
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue(hioneDevBranch2 as any);

      const invalidData = {
        ...validCreateData,
        otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.create(invalidData)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(invalidData)).rejects.toThrow(
        '其他MR URL不能选择HIONE_DEV类型的分支',
      );
    });

    it('should throw BadRequestException when other MR URL is empty', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(2), name: 'other_branch' } as any);

      const invalidData = {
        ...validCreateData,
        otherMrUrls: { '2': '' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.create(invalidData)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(invalidData)).rejects.toThrow(
        '分支 2 的MR URL不能为空',
      );
    });

    it('should normalize hione_dev MR URL before saving', async () => {
      const dataWithSpaces = {
        ...validCreateData,
        mrUrl: '  https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345/  ',
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.mrUrl).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345');
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(dataWithSpaces);
    });

    it('should normalize other MR URLs before saving', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(2), name: 'other_branch' } as any);

      const dataWithSpaces = {
        ...validCreateData,
        otherMrUrls: { '2': '  https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000/  ' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.otherMrUrls).toEqual({
          '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000',
        });
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(dataWithSpaces);
    });

    it('should calculate branchIds correctly with hione_dev and other branches', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(2), name: 'other_branch' } as any);

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
        expect(args.data.branchIds).toContainEqual(BigInt(2)); // other branch
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(validCreateData);
    });

    it('should handle empty otherMrUrls', async () => {
      const dataWithoutOtherUrls = {
        ...validCreateData,
        otherMrUrls: {},
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.otherMrUrls).toEqual({});
        expect(args.data.branchIds).toEqual([BigInt(1)]); // Only hione_dev
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(dataWithoutOtherUrls);
    });

    it('should handle undefined otherMrUrls', async () => {
      const dataWithoutOtherUrls = {
        ...validCreateData,
        otherMrUrls: undefined,
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.branchIds).toEqual([BigInt(1)]); // Only hione_dev
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(dataWithoutOtherUrls);
    });

    it('should create MR with hmcc branch successfully', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(2), name: 'hmcc' } as any);

      const dataWithHmcc = {
        ...validCreateData,
        otherMrUrls: { '2': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/1234' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
        expect(args.data.branchIds).toContainEqual(BigInt(2)); // hmcc
        expect(args.data.otherMrUrls).toEqual({
          '2': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/1234',
        });
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      const result = await service.create(dataWithHmcc);
      expect(result).toBeDefined();
    });

    // ==================== selfTestResult Markdown 测试 ====================
    describe('selfTestResult with Markdown', () => {
      it('should create MR with Markdown format selfTestResult', async () => {
        const markdownContent =
          '# 自测结果\n\n## 功能测试\n- [x] 功能1测试通过\n- [x] 功能2测试通过\n\n## 截图\n![测试结果截图](/uploads/test.png)\n\n```代码块示例```';
        const dataWithMarkdown = {
          ...validCreateData,
          selfTestResult: markdownContent,
        };

        const createdMR = {
          id: BigInt(1),
          ...dataWithMarkdown,
          branchIds: [BigInt(1)],
          problemTagIds: [],
          impactFactors: [],
          createdAt: new Date(),
          reviewStatus: 'PENDING',
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithMarkdown);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should support long selfTestResult text up to 65535 characters', async () => {
        const longContent = 'A'.repeat(65535);
        const dataWithLongContent = {
          ...validCreateData,
          selfTestResult: longContent,
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithLongContent);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should handle selfTestResult with special characters', async () => {
        const specialContent =
          '<script>alert("xss")</script>\n&\n<>&"\'\n\\n\\t\n中文测试\n日本語テスト\n🎉🎊';
        const dataWithSpecialChars = {
          ...validCreateData,
          selfTestResult: specialContent,
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithSpecialChars);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should handle selfTestResult with image links in Markdown syntax', async () => {
        const contentWithImages = `# Test Results
![Test Screenshot 1](/uploads/2024/03/15/test1.png)
![Test Screenshot 2](/uploads/2024/03/15/test2.jpg)
<img src="/uploads/2024/03/15/test3.gif" alt="Test 3"/>
[Link to report](/reports/2024/03/15/report.pdf)`;
        const dataWithImageLinks = {
          ...validCreateData,
          selfTestResult: contentWithImages,
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithImageLinks);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should handle empty string selfTestResult', async () => {
        const dataWithEmptyString = {
          ...validCreateData,
          selfTestResult: '',
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithEmptyString);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should handle various Markdown formatting syntax', async () => {
        const markdownWithFormatting = `# Heading 1
## Heading 2
### Heading 3

**Bold text**
*Italic text*
***Bold and italic***
~~Strikethrough~~

- Unordered list item 1
- Unordered list item 2
  - Nested item

1. Ordered list item 1
2. Ordered list item 2

> Blockquote
> Multiple lines

\`inline code\`

\`\`\`
Code block
with multiple lines
\`\`\`

| Table | Column 2 |
|-------|----------|
| Row 1 | Data 1   |
| Row 2 | Data 2   |

---

[Link text](https://example.com)`;
        const dataWithFormatting = {
          ...validCreateData,
          selfTestResult: markdownWithFormatting,
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithFormatting);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });
    });

    it('should throw BadRequestException when hmcc MR URL is empty', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(2), name: 'hmcc' } as any);

      const dataWithEmptyHmcc = {
        ...validCreateData,
        otherMrUrls: { '2': '' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.create(dataWithEmptyHmcc)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(dataWithEmptyHmcc)).rejects.toThrow(
        '分支 2 的MR URL不能为空',
      );
    });

    it('should throw BadRequestException when hmcc MR URL is whitespace only', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(2), name: 'hmcc' } as any);

      const dataWithWhitespaceHmcc = {
        ...validCreateData,
        otherMrUrls: { '2': '   ' },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.create(dataWithWhitespaceHmcc)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should handle multiple branches including hmcc', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(2), name: 'other_branch' } as any)
        .mockResolvedValueOnce({ id: BigInt(3), name: 'hmcc' } as any);

      const dataWithMultipleBranches = {
        ...validCreateData,
        otherMrUrls: {
          '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other123abc456789012345678901234567800000',
          '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/5678',
        },
      };

      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
        expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
        expect(args.data.branchIds).toContainEqual(BigInt(2)); // other
        expect(args.data.branchIds).toContainEqual(BigInt(3)); // hmcc
        return Promise.resolve({ id: BigInt(1), ...args.data });
      });

      await service.create(dataWithMultipleBranches);
    });

    // ==================== 日期字段测试 ====================
    describe('date fields', () => {
      it('should create MR with both plannedCommercialReviewDate and plannedMainReviewDate', async () => {
        const commercialDate = new Date('2026-03-20');
        const mainDate = new Date('2026-03-27');
        const dataWithDates = {
          ...validCreateData,
          plannedCommercialReviewDate: commercialDate,
          plannedMainReviewDate: mainDate,
        };

        const createdMR = {
          id: BigInt(1),
          ...dataWithDates,
          branchIds: [BigInt(1)],
          problemTagIds: [],
          impactFactors: [],
          createdAt: new Date(),
          reviewStatus: 'PENDING',
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

        const result = await service.create(dataWithDates);
        expect(result).toBeDefined();
        expect(prisma.$transaction).toHaveBeenCalled();
      });

      it('should handle date fields with ISO string format', async () => {
        const dataWithIsoDates = {
          ...validCreateData,
          plannedCommercialReviewDate: new Date('2026-03-20T00:00:00.000Z'),
          plannedMainReviewDate: new Date('2026-03-27T00:00:00.000Z'),
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
        jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toBeInstanceOf(Date);
          expect(args.data.plannedMainReviewDate).toBeInstanceOf(Date);
          return Promise.resolve({ id: BigInt(1), ...args.data });
        });

        const result = await service.create(dataWithIsoDates);
        expect(result).toBeDefined();
      });

      it('should handle date fields with leap year date (Feb 29)', async () => {
        const leapYearDate = new Date('2024-02-29');
        const dataWithLeapYear = {
          ...validCreateData,
          plannedCommercialReviewDate: leapYearDate,
          plannedMainReviewDate: new Date('2024-03-07'),
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
        jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toEqual(leapYearDate);
          return Promise.resolve({ id: BigInt(1), ...args.data });
        });

        const result = await service.create(dataWithLeapYear);
        expect(result).toBeDefined();
      });

      it('should handle future dates', async () => {
        const futureDate = new Date('2030-12-31');
        const dataWithFutureDates = {
          ...validCreateData,
          plannedCommercialReviewDate: futureDate,
          plannedMainReviewDate: new Date('2031-01-07'),
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
        jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toEqual(futureDate);
          return Promise.resolve({ id: BigInt(1), ...args.data });
        });

        const result = await service.create(dataWithFutureDates);
        expect(result).toBeDefined();
      });

      it('should handle dates with timezone offset', async () => {
        const dateWithTimezone = new Date('2026-03-20T08:00:00+08:00');
        const dataWithTimezone = {
          ...validCreateData,
          plannedCommercialReviewDate: dateWithTimezone,
          plannedMainReviewDate: new Date('2026-03-27T08:00:00+08:00'),
        };

        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);
        jest.spyOn(prisma.mRRecord, 'create').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toBeInstanceOf(Date);
          return Promise.resolve({ id: BigInt(1), ...args.data });
        });

        const result = await service.create(dataWithTimezone);
        expect(result).toBeDefined();
      });

    });
  });

  describe('update', () => {
    const existingMR = {
      id: BigInt(1),
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
      otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000' },
      createdBy: 'TEST001',
    };

    const mockHioneDevBranch = { id: BigInt(1), name: 'hione_dev', type: 'HIONE_DEV' };

    beforeEach(() => {
      jest
        .spyOn(prisma.reviewBranch, 'findFirst')
        .mockResolvedValue(mockHioneDevBranch as any);
      jest.spyOn(service as any, 'validateFutureDate').mockImplementation(() => {});
    });

    it('should update MR successfully with valid data', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(3), name: 'other_branch' } as any);

      const updateData = {
        description: 'Updated description',
        otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
      };

      const updatedMR = {
        ...existingMR,
        ...updateData,
        branchIds: [BigInt(1), BigInt(3)],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockResolvedValue(updatedMR as any);

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'ADMINISTRATOR',
      );

      expect(result).toBeDefined();
      expect(prisma.mRRecord.update).toHaveBeenCalled();
    });

    it('should update MR problemTagIds successfully', async () => {
      const updateData = {
        problemTagIds: [4, 5, 6],
      };

      const updatedMR = {
        ...existingMR,
        problemTagIds: [4, 5, 6],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.problemTag, 'findMany')
        .mockResolvedValue([
          { id: BigInt(4) },
          { id: BigInt(5) },
          { id: BigInt(6) },
        ] as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.problemTagIds).toEqual([4, 5, 6]);
        return Promise.resolve({ ...existingMR, ...args.data });
      });

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'ADMINISTRATOR',
      );
      expect(result).toBeDefined();
    });

    it('should clear MR problemTagIds successfully', async () => {
      const updateData = {
        problemTagIds: [],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue({ ...existingMR, problemTagIds: [1, 2] } as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.problemTagIds).toEqual([]);
        return Promise.resolve({ ...existingMR, problemTagIds: [] } as any);
      });

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'ADMINISTRATOR',
      );
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when MR does not exist', async () => {
      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(
        service.update(BigInt(999), { description: 'Test' }, 'TEST001'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not creator or admin', async () => {
      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(
          BigInt(1),
          { description: 'Test' },
          'OTHER001',
          'DEVELOPER',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow update when user is creator', async () => {
      const updateData = { description: 'Updated' };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.mRRecord, 'update')
        .mockResolvedValue({ ...existingMR, ...updateData } as any);

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'DEVELOPER',
      );

      expect(result).toBeDefined();
    });

    it('should allow update when user is ADMINISTRATOR', async () => {
      const updateData = { description: 'Updated' };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.mRRecord, 'update')
        .mockResolvedValue({ ...existingMR, ...updateData } as any);

      const result = await service.update(
        BigInt(1),
        updateData,
        'ADMIN001',
        'ADMINISTRATOR',
      );

      expect(result).toBeDefined();
    });

    it('should throw ConflictException when updating to existing mrUrl', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(2), name: 'other_branch' } as any);

      const updateData = {
        mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=existingabc012345678901234567890120000000',
      };

      const anotherMR = {
        id: BigInt(2),
        mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=existingabc012345678901234567890120000000',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValueOnce(existingMR as any)
        .mockResolvedValueOnce(anotherMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow keeping same mrUrl without uniqueness check conflict', async () => {
      const updateData = {
        mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345',
        description: 'Updated',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.mRRecord, 'update')
        .mockResolvedValue({ ...existingMR, ...updateData } as any);

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'ADMINISTRATOR',
      );

      expect(result).toBeDefined();
    });

    it('should throw BadRequestException when updated hione_dev MR URL is empty', async () => {
      const updateData = {
        mrUrl: '',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow('hione_dev MR URL不能为空');
    });

    it('should throw BadRequestException when updated hione_dev MR URL does not contain change_id', async () => {
      const updateData = {
        mrUrl: 'https://example.com/invalid',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when updated other MR URL branch is hione_dev', async () => {
      const hioneDevBranch2 = { id: BigInt(2), name: 'hione_dev', type: 'HIONE_DEV' };
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue(hioneDevBranch2 as any);

      const updateData = {
        otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=def456abc78901234567890123456789010000000' },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow('其他MR URL不能选择HIONE_DEV类型的分支');
    });

    it('should throw BadRequestException when other MR URL is empty', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(3), name: 'other_branch' } as any);

      const updateData = {
        otherMrUrls: { '3': '' },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should normalize hione_dev MR URL when updating', async () => {
      const updateData = {
        mrUrl: '  https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000/  ',
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.mrUrl).toBe('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000');
        return Promise.resolve({ ...existingMR, ...args.data });
      });

      await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
    });

    it('should normalize other MR URLs when updating', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(3), name: 'other_branch' } as any);

      const updateData = {
        otherMrUrls: { '3': '  https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000/  ' },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.otherMrUrls).toEqual({
          '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000',
        });
        return Promise.resolve({ ...existingMR, ...args.data });
      });

      await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
    });

    it('should recalculate branchIds when updating otherMrUrls', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValue({ id: BigInt(3), name: 'other_branch' } as any);

      const updateData = {
        otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
        expect(args.data.branchIds).toContainEqual(BigInt(3)); // new branch
        expect(args.data.branchIds).not.toContainEqual(BigInt(2)); // old branch removed
        return Promise.resolve({ ...existingMR, ...args.data });
      });

      await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
    });

    it('should update MR with hmcc branch successfully', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(3), name: 'hmcc' } as any);

      const updateData = {
        otherMrUrls: { '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/9012' },
      };

      const updatedMR = {
        ...existingMR,
        ...updateData,
        branchIds: [BigInt(1), BigInt(3)],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockResolvedValue(updatedMR as any);

      const result = await service.update(
        BigInt(1),
        updateData,
        'TEST001',
        'ADMINISTRATOR',
      );
      expect(result).toBeDefined();
    });

    it('should throw BadRequestException when updated hmcc MR URL is empty', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(3), name: 'hmcc' } as any);

      const updateData = {
        otherMrUrls: { '3': '' },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR'),
      ).rejects.toThrow('分支 3 的MR URL不能为空');
    });

    it('should update MR with multiple branches including hmcc', async () => {
      jest
        .spyOn(prisma.reviewBranch, 'findUnique')
        .mockResolvedValueOnce({ id: BigInt(3), name: 'other_branch' } as any)
        .mockResolvedValueOnce({ id: BigInt(4), name: 'hmcc' } as any);

      const updateData = {
        otherMrUrls: {
          '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other789abc012345678901234567890120000000',
          '4': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/9012',
        },
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
        expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
        expect(args.data.branchIds).toContainEqual(BigInt(3)); // other
        expect(args.data.branchIds).toContainEqual(BigInt(4)); // hmcc
        return Promise.resolve({ ...existingMR, ...args.data });
      });

      await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
    });

    // ==================== Update selfTestResult Markdown 测试 ====================
    describe('update selfTestResult with Markdown', () => {
      it('should update MR with Markdown format selfTestResult', async () => {
        const markdownContent = '# Updated Test Results\n\n## Changes\n- Fixed bug #123\n- Added feature #456\n\n![Screenshot](/uploads/2024/03/updated.png)';

        const updateData = {
          selfTestResult: markdownContent,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.selfTestResult).toBe(markdownContent);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
        expect(result.selfTestResult).toBe(markdownContent);
      });

      it('should update MR selfTestResult from plain text to Markdown', async () => {
        const mrWithPlainText = {
          ...existingMR,
          selfTestResult: 'Plain text result',
        };

        const markdownContent = '# Updated\n\n**Bold** and *italic* text';
        const updateData = {
          selfTestResult: markdownContent,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(mrWithPlainText as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.selfTestResult).toBe(markdownContent);
          return Promise.resolve({ ...mrWithPlainText, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result.selfTestResult).toBe(markdownContent);
      });

      it('should update MR selfTestResult with long content (65535 chars)', async () => {
        const longContent = 'B'.repeat(65535);
        const updateData = {
          selfTestResult: longContent,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.selfTestResult).toBe(longContent);
          expect(args.data.selfTestResult.length).toBe(65535);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result.selfTestResult.length).toBe(65535);
      });

      it('should handle empty string selfTestResult when updating', async () => {
        const updateData = {
          selfTestResult: '',
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.selfTestResult).toBe('');
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result.selfTestResult).toBe('');
      });

      it('should handle selfTestResult with potential XSS content (should preserve as-is, escaping handled at presentation layer)', async () => {
        const xssContent = '<script>alert("XSS Attack")</script>\n<img src=x onerror=alert(1)>\n<iframe src="evil.com"></iframe>';
        const updateData = {
          selfTestResult: xssContent,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          // Service layer should store content as-is (escaping handled at presentation layer)
          expect(args.data.selfTestResult).toBe(xssContent);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result.selfTestResult).toBe(xssContent);
      });

      it('should handle selfTestResult with mixed content: Markdown, HTML, and special chars', async () => {
        const mixedContent = `# Test Report

**Date:** 2024-03-15

## Results
<div>Some HTML content</div>

\`\`\`javascript
const x = "<script>alert(1)</script>";
\`\`\`

Special chars: &lt; &gt; &amp; &quot; &#x27;
Unicode: 中文 🎉 émojis

![Image with "quotes"](/uploads/test "title")`;

        const updateData = {
          selfTestResult: mixedContent,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.selfTestResult).toContain('<div>');
          expect(args.data.selfTestResult).toContain('```javascript');
          expect(args.data.selfTestResult).toContain('中文');
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result.selfTestResult).toContain('中文');
      });
    });

    // ==================== Update hmcc 独立输入框测试 ====================
    describe('update with hmcc separate input', () => {
      it('should update MR with hmcc value from separate input field', async () => {
        const hmccBranch = { id: BigInt(3), name: 'hmcc' };
        jest
          .spyOn(prisma.reviewBranch, 'findUnique')
          .mockResolvedValueOnce(hmccBranch as any);

        // 模拟前端传 hmccMrUrl 字段（实际上后端直接使用 otherMrUrls）
        const updateData = {
          otherMrUrls: { '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/1111' },
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.otherMrUrls).toEqual({
            '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/1111',
          });
          return Promise.resolve({ ...existingMR, ...args.data });
        });

        const result = await service.update(
          BigInt(1),
          updateData,
          'TEST001',
          'ADMINISTRATOR',
        );
        expect(result).toBeDefined();
      });

      it('should handle hmcc update without other branches', async () => {
        const hmccBranch = { id: BigInt(3), name: 'hmcc' };
        jest
          .spyOn(prisma.reviewBranch, 'findUnique')
          .mockResolvedValueOnce(hmccBranch as any);

        const updateData = {
          otherMrUrls: { '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/2222' },
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.otherMrUrls).toEqual({
            '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/2222',
          });
          expect(args.data.branchIds).toContainEqual(BigInt(1)); // hione_dev
          expect(args.data.branchIds).toContainEqual(BigInt(3)); // hmcc
          return Promise.resolve({ ...existingMR, ...args.data });
        });

        await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
      });

      it('should remove hmcc when otherMrUrls does not contain hmcc branch', async () => {
        const existingMRWithHmcc = {
          ...existingMR,
          otherMrUrls: { '3': 'https://codehub-y.huawei.com/HongMengOS/hmcc/-/merge_requests/3333' },
          branchIds: [BigInt(1), BigInt(3)],
        };

        // 更新时不包含 hmcc
        const updateData = {
          otherMrUrls: {},
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMRWithHmcc as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.otherMrUrls).toEqual({});
          expect(args.data.branchIds).toEqual([BigInt(1)]); // only hione_dev
          return Promise.resolve({ ...existingMRWithHmcc, ...args.data });
        });

        await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
      });
    });

    // ==================== Update 日期字段测试 ====================
    describe('update date fields', () => {
      it('should update MR with new plannedCommercialReviewDate', async () => {
        const newCommercialDate = new Date('2026-04-15');
        const updateData = {
          plannedCommercialReviewDate: newCommercialDate,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toEqual(newCommercialDate);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
      });

      it('should update MR with new plannedMainReviewDate', async () => {
        const newMainDate = new Date('2026-04-22');
        const updateData = {
          plannedMainReviewDate: newMainDate,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.plannedMainReviewDate).toEqual(newMainDate);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
      });

      it('should update MR with both date fields simultaneously', async () => {
        const newCommercialDate = new Date('2026-05-01');
        const newMainDate = new Date('2026-05-08');
        const updateData = {
          plannedCommercialReviewDate: newCommercialDate,
          plannedMainReviewDate: newMainDate,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.plannedCommercialReviewDate).toEqual(newCommercialDate);
          expect(args.data.plannedMainReviewDate).toEqual(newMainDate);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
      });

      it('should ignore null date fields in update (dates are required fields)', async () => {
        const updateData = {
          plannedCommercialReviewDate: null,
          plannedMainReviewDate: null,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          // null 值应该被忽略，日期字段不应出现在更新数据中
          expect(args.data.plannedCommercialReviewDate).toBeUndefined();
          expect(args.data.plannedMainReviewDate).toBeUndefined();
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
      });

      it('should update date fields along with other fields', async () => {
        const newCommercialDate = new Date('2026-06-01');
        const newMainDate = new Date('2026-06-08');
        const updateData = {
          description: 'Updated description with new dates',
          plannedCommercialReviewDate: newCommercialDate,
          plannedMainReviewDate: newMainDate,
        };

        jest
          .spyOn(prisma.mRRecord, 'findUnique')
          .mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.mRRecord, 'update').mockImplementation((args: any) => {
          expect(args.data.description).toBe('Updated description with new dates');
          expect(args.data.plannedCommercialReviewDate).toEqual(newCommercialDate);
          expect(args.data.plannedMainReviewDate).toEqual(newMainDate);
          return Promise.resolve({ ...existingMR, ...args.data } as any);
        });

        const result = await service.update(BigInt(1), updateData, 'TEST001', 'ADMINISTRATOR');
        expect(result).toBeDefined();
      });
    });

    // ==================== Commit a6c380e0: 评审拒绝场景状态流转测试 ====================
    describe('review rejection status flow (commit a6c380e0)', () => {
      /**
       * 编辑权限控制测试
       * 验证不同评审状态下 MR 的编辑权限是否正确受限
       */

      it('商分评审已通过时编辑应抛 ForbiddenException', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
          ...existingMR,
          reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
        } as any);

        await expect(
          service.update(BigInt(1), { description: 'test' }, 'TEST001', 'ADMINISTRATOR'),
        ).rejects.toThrow(ForbiddenException);
      });

      it('商分评审进行中时传入非白名单字段应抛 ForbiddenException', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
          ...existingMR,
          reviewStatus: 'COMMERCIAL_PENDING',
        } as any);
        jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
          status: 'MOUSE_REVIEW_APPROVED',
          createdAt: new Date(),
        } as any);

        await expect(
          service.update(
            BigInt(1),
            {
              description: 'should be rejected',
              otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          ),
        ).rejects.toThrow(ForbiddenException);
      });

      it('主线评审结论为 REVIEW_WITH_MOUSE_ONLY 时传入白名单字段应成功', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
          status: 'REVIEW_WITH_MOUSE_ONLY',
          createdAt: new Date(),
        } as any);
        jest.spyOn(prisma.mRRecord, 'update').mockResolvedValue({
          ...existingMR,
          plannedCommercialReviewDate: new Date('2026-04-20'),
        } as any);

        const result = await service.update(
          BigInt(1),
          {
            otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
            plannedCommercialReviewDate: new Date('2026-04-20'),
          },
          'TEST001',
          'ADMINISTRATOR',
        );

        expect(result).toBeDefined();
        expect(prisma.mRRecord.update).toHaveBeenCalled();
      });

      it('主线评审结论为 REVIEW_WITH_MOUSE_ONLY 时传入非白名单字段应抛 ForbiddenException', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
          status: 'REVIEW_WITH_MOUSE_ONLY',
          createdAt: new Date(),
        } as any);

        await expect(
          service.update(
            BigInt(1),
            {
              description: 'should be rejected',
              otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          ),
        ).rejects.toThrow(ForbiddenException);
      });

      it('主线评审结论为 MOUSE_REVIEW_APPROVED 时传入非白名单字段应抛 ForbiddenException', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(existingMR as any);
        jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
          status: 'MOUSE_REVIEW_APPROVED',
          createdAt: new Date(),
        } as any);

        await expect(
          service.update(
            BigInt(1),
            {
              description: 'should be rejected',
              otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          ),
        ).rejects.toThrow(ForbiddenException);
      });

      /**
       * 规划主干评审日期变更同步测试
       * 验证修改 plannedMainReviewDate 时是否正确同步 HIONE_MAIN 评审记录
       */

      it('最新主干评审为 PENDING 时，修改日期不应同步更新 reviewTime', async () => {
        const mockTx = {
          mRRecord: { update: jest.fn().mockResolvedValue({}) },
          reviewRecord: {
            findFirst: jest.fn().mockResolvedValue({ id: BigInt(10), status: 'PENDING' }),
            update: jest.fn().mockResolvedValue({}),
          },
        };
        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
        jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
        jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
          ...existingMR,
          plannedMainReviewDate: new Date('2026-04-01'),
        } as any);

        await service.update(
          BigInt(1),
          { plannedMainReviewDate: new Date('2026-04-20') },
          'TEST001',
          'ADMINISTRATOR',
        );

        // [2026-04-15] 修复：pending 状态不再自动赋值 reviewTime
        expect(mockTx.reviewRecord.update).not.toHaveBeenCalled();
      });

      it('最新主干评审为 MOUSE_REVIEW_REJECTED 时，修改日期应重新发起评审', async () => {
        const mockTx = {
          mRRecord: { update: jest.fn().mockResolvedValue({}) },
          reviewRecord: {
            findFirst: jest.fn().mockResolvedValue({ id: BigInt(10), status: 'MOUSE_REVIEW_REJECTED' }),
            create: jest.fn().mockResolvedValue({}),
          },
        };
        jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
        jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
        jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
          ...existingMR,
          plannedMainReviewDate: new Date('2026-04-01'),
        } as any);

        await service.update(
          BigInt(1),
          { plannedMainReviewDate: new Date('2026-04-20') },
          'TEST001',
          'ADMINISTRATOR',
        );

        // [2026-04-15] 修复：创建新的主干评审记录时不再自动赋值 reviewTime
        expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              branchType: 'HIONE_MAIN',
              status: 'PENDING',
            }),
          }),
        );
        expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
          expect.not.objectContaining({
            data: expect.objectContaining({
              reviewTime: expect.anything(),
            }),
          }),
        );
      });

      /**
       * [commit 1f5a79be] 白名单模式下 MOUSE_RELEASE_APPROVED 状态编辑测试
       */
      it('MOUSE_RELEASE_APPROVED 状态下传入非白名单字段应抛 ForbiddenException', async () => {
        jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
          ...existingMR,
          reviewStatus: 'MOUSE_RELEASE_APPROVED',
        } as any);
        // 主干评审状态不是 MOUSE_REVIEW_APPROVED，但 reviewStatus 在白名单范围内
        jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
          status: 'PENDING',
          createdAt: new Date(),
        } as any);

        await expect(
          service.update(
            BigInt(1),
            {
              description: 'should be rejected',
              otherMrUrls: { '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          ),
        ).rejects.toThrow(ForbiddenException);
      });

      /**
       * [commit 1f5a79be] 白名单模式下商分分支增删处理测试
       */
      describe('whitelist commercial branch changes', () => {
        it('新增商分分支且存在评审排班时应创建新的 COMMERCIAL_PENDING 评审记录（不带 reviewTime）', async () => {
          // 模拟 MR 处于白名单状态，旧 otherMrUrls 只有 branch 2
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            reviewStatus: 'MOUSE_RELEASE_APPROVED',
            otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000' },
            plannedCommercialReviewDate: new Date('2026-04-20'),
          } as any);
          jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
            status: 'MOUSE_REVIEW_APPROVED',
            createdAt: new Date(),
          } as any);
          // branch 2 和 3 均为 COMMERCIAL 类型
          jest.spyOn(prisma.reviewBranch, 'findUnique')
            .mockResolvedValue({ type: 'COMMERCIAL' } as any);

          const mockTx = {
            mRRecord: { update: jest.fn().mockResolvedValue({}) },
            reviewSchedule: {
              findFirst: jest.fn().mockResolvedValue({
                id: BigInt(1),
                participants: [{ userEmail: 'reviewer1@example.com' }, { userEmail: 'reviewer2@example.com' }],
              }),
            },
            reviewRecord: {
              create: jest.fn().mockResolvedValue({}),
              findFirst: jest.fn().mockResolvedValue(null),
              findMany: jest.fn().mockResolvedValue([]),
              update: jest.fn().mockResolvedValue({}),
            },
          };
          jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
          jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
          jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);

          await service.update(
            BigInt(1),
            {
              otherMrUrls: {
                '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000',
                '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=new789abc01234567890123456789012345678901',
              },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          );

          // 应为新增的 branch 3 创建评审记录，且不带 reviewTime
          expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
            expect.objectContaining({
              data: expect.objectContaining({
                branchId: BigInt(3),
                branchType: 'COMMERCIAL',
                status: 'COMMERCIAL_PENDING',
              }),
            }),
          );
          expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
            expect.not.objectContaining({
              data: expect.objectContaining({
                reviewTime: expect.anything(),
              }),
            }),
          );
          // 应为两位排班参与者创建 reviewers
          expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
            expect.objectContaining({
              data: expect.objectContaining({
                reviewers: {
                  create: [
                    { reviewerId: 'reviewer1@example.com' },
                    { reviewerId: 'reviewer2@example.com' },
                  ],
                },
              }),
            }),
          );
        });

        it('新增商分分支但无评审排班时应抛 BadRequestException', async () => {
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            reviewStatus: 'COMMERCIAL_PENDING',
            otherMrUrls: { '2': 'https://example.com/old' },
            plannedCommercialReviewDate: new Date('2026-04-20'),
          } as any);
          jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
            status: 'MOUSE_REVIEW_APPROVED',
            createdAt: new Date(),
          } as any);
          jest.spyOn(prisma.reviewBranch, 'findUnique')
            .mockResolvedValue({ type: 'COMMERCIAL' } as any);

          const mockTx = {
            mRRecord: { update: jest.fn().mockResolvedValue({}) },
            reviewSchedule: { findFirst: jest.fn().mockResolvedValue(null) },
            reviewRecord: {
              create: jest.fn().mockResolvedValue({}),
              findFirst: jest.fn().mockResolvedValue(null),
              findMany: jest.fn().mockResolvedValue([]),
              update: jest.fn().mockResolvedValue({}),
            },
          };
          jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
          jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
          jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);

          await expect(
            service.update(
              BigInt(1),
              {
                otherMrUrls: { '2': 'https://example.com/old', '3': 'https://example.com/new' },
                plannedCommercialReviewDate: new Date('2026-04-20'),
              },
              'TEST001',
              'ADMINISTRATOR',
            ),
          ).rejects.toThrow(BadRequestException);
        });

        it('删除商分分支时应自动拒绝最新 Pending 评审并重新计算 MR 状态', async () => {
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            reviewStatus: 'MOUSE_RELEASE_APPROVED',
            otherMrUrls: {
              '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000',
              '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=del789abc01234567890123456789012345678901',
            },
            plannedCommercialReviewDate: new Date('2026-04-20'),
          } as any);
          jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
            status: 'MOUSE_REVIEW_APPROVED',
            createdAt: new Date(),
          } as any);
          jest.spyOn(prisma.reviewBranch, 'findUnique')
            .mockResolvedValue({ type: 'COMMERCIAL' } as any);

          const mockTx = {
            mRRecord: { update: jest.fn().mockResolvedValue({}) },
            reviewSchedule: { findFirst: jest.fn().mockResolvedValue(null) },
            reviewRecord: {
              create: jest.fn().mockResolvedValue({}),
              // 被删除的 branch 3 最新评审为 COMMERCIAL_PENDING
              findFirst: jest.fn().mockResolvedValue({ id: BigInt(30), status: 'COMMERCIAL_PENDING' }),
              findMany: jest.fn().mockResolvedValue([
                { branchId: BigInt(2), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2026-04-01') },
                { branchId: BigInt(3), status: 'COMMERCIAL_PENDING', createdAt: new Date('2026-04-02') },
              ]),
              update: jest.fn().mockResolvedValue({}),
            },
          };
          jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
          jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
          jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);

          //  spy on static methods to verify recalculation
          const getLatestSpy = jest
            .spyOn(ReviewsService, 'getLatestCommercialReviewPerBranch')
            .mockReturnValue([{ status: 'COMMERCIAL_REVIEW_APPROVED' }] as any);
          const calcStatusSpy = jest
            .spyOn(ReviewsService, 'calculateMRStatusFromCommercialReviews')
            .mockReturnValue('COMMERCIAL_REVIEW_APPROVED');

          await service.update(
            BigInt(1),
            {
              otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          );

          // 应自动拒绝 branch 3 的 Pending 评审
          expect(mockTx.reviewRecord.update).toHaveBeenCalledWith(
            expect.objectContaining({
              where: { id: BigInt(30) },
              data: expect.objectContaining({
                status: 'COMMERCIAL_REVIEW_REJECTED',
                content: '用户编辑MR信息，删除了该分支，评审自动拒绝',
                reviewTime: expect.any(Date),
              }),
            }),
          );
          // 应调用状态重算工具方法
          expect(getLatestSpy).toHaveBeenCalled();
          expect(calcStatusSpy).toHaveBeenCalled();
          // 应更新 MR 的 reviewStatus
          expect(mockTx.mRRecord.update).toHaveBeenLastCalledWith(
            expect.objectContaining({
              where: { id: BigInt(1) },
              data: { reviewStatus: 'COMMERCIAL_REVIEW_APPROVED' },
            }),
          );

          getLatestSpy.mockRestore();
          calcStatusSpy.mockRestore();
        });

        it('删除商分分支时若最新评审已为最终状态则不应自动拒绝', async () => {
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            reviewStatus: 'COMMERCIAL_PENDING',
            otherMrUrls: {
              '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000',
              '3': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=fin789abc01234567890123456789012345678901',
            },
            plannedCommercialReviewDate: new Date('2026-04-20'),
          } as any);
          jest.spyOn(prisma.reviewRecord, 'findFirst').mockResolvedValue({
            status: 'MOUSE_REVIEW_APPROVED',
            createdAt: new Date(),
          } as any);
          jest.spyOn(prisma.reviewBranch, 'findUnique')
            .mockResolvedValue({ type: 'COMMERCIAL' } as any);

          const mockTx = {
            mRRecord: { update: jest.fn().mockResolvedValue({}) },
            reviewSchedule: { findFirst: jest.fn().mockResolvedValue(null) },
            reviewRecord: {
              create: jest.fn().mockResolvedValue({}),
              // 被删除的 branch 3 最新评审已为 COMMERCIAL_REVIEW_APPROVED
              findFirst: jest.fn().mockResolvedValue({ id: BigInt(30), status: 'COMMERCIAL_REVIEW_APPROVED', reviewers: [{ reviewerId: 'reviewer@example.com' }] }),
              findMany: jest.fn().mockResolvedValue([
                { branchId: BigInt(2), status: 'COMMERCIAL_PENDING', createdAt: new Date('2026-04-01') },
                { branchId: BigInt(3), status: 'COMMERCIAL_REVIEW_APPROVED', createdAt: new Date('2026-04-02') },
              ]),
              update: jest.fn().mockResolvedValue({}),
            },
          };
          jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));
          jest.spyOn(service as any, 'getHioneMainBranch').mockResolvedValue({ id: BigInt(2), name: 'hione_main' });
          jest.spyOn(service as any, 'getCreatorLocalChiefSEs').mockResolvedValue(['se1@example.com']);

          await service.update(
            BigInt(1),
            {
              otherMrUrls: { '2': 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=old456abc78901234567890123456789010000000' },
              plannedCommercialReviewDate: new Date('2026-04-20'),
            },
            'TEST001',
            'ADMINISTRATOR',
          );

          // 不应调用 reviewRecord.update 进行自动拒绝
          expect(mockTx.reviewRecord.update).not.toHaveBeenCalled();
          // 但仍应重新计算 MR 状态
          expect(mockTx.mRRecord.update).toHaveBeenCalled();
        });
      });

      /**
       * 商分评审重新发起测试（直接调用 private 方法）
       * 验证 MR 处于商分拒绝/部分通过状态时，修改 plannedCommercialReviewDate 的行为
       */

      describe('recreateCommercialReviews', () => {
        it('新日期无评审排班时应抛 BadRequestException', async () => {
          jest.spyOn(prisma.reviewSchedule, 'findFirst').mockResolvedValue(null);

          await expect(
            (service as any).recreateCommercialReviews(BigInt(1), new Date('2026-04-20')),
          ).rejects.toThrow(BadRequestException);
        });

        it('MR 无 COMMERCIAL 分支时应抛 BadRequestException', async () => {
          jest.spyOn(prisma.reviewSchedule, 'findFirst').mockResolvedValue({
            id: BigInt(1),
            participants: [{ userEmail: 'reviewer@example.com' }],
          } as any);
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            otherMrUrls: { '1': 'https://example.com/1' },
          } as any);
          jest.spyOn(prisma.reviewBranch, 'findUnique').mockResolvedValue({ id: BigInt(1), type: 'HIONE_DEV' } as any);

          await expect(
            (service as any).recreateCommercialReviews(BigInt(1), new Date('2026-04-20')),
          ).rejects.toThrow(BadRequestException);
        });

        it('应跳过 PENDING/APPROVED 分支，仅为拒绝分支创建新评审，并回退 MR 状态', async () => {
          const mockTx = {
            reviewRecord: {
              findFirst: jest.fn()
                .mockResolvedValueOnce({ status: 'COMMERCIAL_REVIEW_REJECTED' }) // branch 100
                .mockResolvedValueOnce({ status: 'COMMERCIAL_PENDING' }),       // branch 101
              create: jest.fn().mockResolvedValue({}),
            },
            mRRecord: { update: jest.fn().mockResolvedValue({}) },
          };
          jest.spyOn(prisma.reviewSchedule, 'findFirst').mockResolvedValue({
            id: BigInt(1),
            participants: [{ userEmail: 'reviewer@example.com' }],
          } as any);
          jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue({
            ...existingMR,
            otherMrUrls: { '100': 'https://example.com/100', '101': 'https://example.com/101' },
          } as any);
          jest.spyOn(prisma.reviewBranch, 'findUnique')
            .mockResolvedValueOnce({ id: BigInt(100), type: 'COMMERCIAL' } as any)
            .mockResolvedValueOnce({ id: BigInt(101), type: 'COMMERCIAL' } as any);
          jest.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));

          await (service as any).recreateCommercialReviews(BigInt(1), new Date('2026-04-20'));

          // 只应为被拒绝的 branch 100 创建新记录
          expect(mockTx.reviewRecord.create).toHaveBeenCalledTimes(1);
          expect(mockTx.reviewRecord.create).toHaveBeenCalledWith(
            expect.objectContaining({
              data: expect.objectContaining({ branchId: BigInt(100), status: 'COMMERCIAL_PENDING' }),
            }),
          );
          // MR 状态应回退为 COMMERCIAL_PENDING
          expect(mockTx.mRRecord.update).toHaveBeenCalledWith(
            expect.objectContaining({
              data: { reviewStatus: 'COMMERCIAL_PENDING' },
            }),
          );
        });
      });
    });
  });

  describe('findOne', () => {
    it('should return MR with problemTagIds', async () => {
      const mockMR = {
        id: BigInt(1),
        arOrDtsNumbers: ['AR000001'],
        description: 'Test MR',
        problemTagIds: [1, 2, 3],
        createdBy: 'TEST001',
        User: null,
        Project: null,
        ReviewRecord: [],
        BuildTask: [],
        TestResult: [],
        ApprovalRecord: [],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(mockMR as any);

      const result = await service.findOne(BigInt(1));

      expect(result).toBeDefined();
      expect(result.problemTagIds).toEqual([1, 2, 3]);
    });

    it('should return MR with empty problemTagIds array', async () => {
      const mockMR = {
        id: BigInt(1),
        arOrDtsNumbers: ['AR000001'],
        description: 'Test MR',
        problemTagIds: [],
        createdBy: 'TEST001',
        User: null,
        Project: null,
        ReviewRecord: [],
        BuildTask: [],
        TestResult: [],
        ApprovalRecord: [],
      };

      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(mockMR as any);

      const result = await service.findOne(BigInt(1));

      expect(result).toBeDefined();
      expect(result.problemTagIds).toEqual([]);
    });

    it('should throw NotFoundException when MR does not exist', async () => {
      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.findOne(BigInt(999))).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      // 为 problemTag 添加 mock
      (prisma as any).problemTag = {
        findMany: jest.fn(),
      };
    });

    it('should return MRs with problemTagIds', async () => {
      const mockMRs = [
        {
          id: BigInt(1),
          arOrDtsNumbers: ['AR000001'],
          description: 'Test MR 1',
          problemTagIds: [1, 2],
          createdBy: 'TEST001',
          User: null,
          Project: null,
          ReviewRecord: [],
          BuildTask: [],
          TestResult: [],
          ApprovalRecord: [],
        },
        {
          id: BigInt(2),
          arOrDtsNumbers: ['AR000002'],
          description: 'Test MR 2',
          problemTagIds: [3],
          createdBy: 'TEST002',
          User: null,
          Project: null,
          ReviewRecord: [],
          BuildTask: [],
          TestResult: [],
          ApprovalRecord: [],
        },
      ];

      jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(2);
      jest.spyOn(prisma.mRRecord, 'findMany').mockResolvedValue(mockMRs as any);

      const result = await service.findAll();

      expect(result).toBeDefined();
      expect(result.data).toHaveLength(2);
      expect(result.data[0].problemTagIds).toEqual([1, 2]);
      expect(result.data[1].problemTagIds).toEqual([3]);
    });

    describe('problemTagIds filtering', () => {
      it('should filter MRs by single problemTagId', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            arOrDtsNumbers: ['AR000001'],
            description: 'Test MR with tag 1',
            problemTagIds: [BigInt(1), BigInt(2)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        const findManySpy = jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagIds: [BigInt(1)],
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(1);
        expect(result.total).toBe(1);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [BigInt(1)] },
            }),
          }),
        );
        expect(findManySpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [BigInt(1)] },
            }),
          }),
        );
      });

      it('should filter MRs by multiple problemTagIds (OR logic)', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1), BigInt(2)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
          {
            id: BigInt(2),
            problemTagIds: [BigInt(3)],
            createdBy: 'TEST002',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(2);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagIds: [BigInt(1), BigInt(3)],
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(2);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [BigInt(1), BigInt(3)] },
            }),
          }),
        );
      });

      it('should not apply problemTagIds filter when empty array is provided', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagIds: [],
        });

        expect(result).toBeDefined();
        // Empty array should not add any filter
      });
    });

    describe('problemTagKeyword filtering', () => {
      it('should filter MRs by problemTagKeyword', async () => {
        const mockMatchingTags = [{ id: BigInt(1) }, { id: BigInt(2) }];
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const tagFindManySpy = jest
          .spyOn(prisma.problemTag, 'findMany')
          .mockResolvedValue(mockMatchingTags as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagKeyword: 'memory',
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(1);
        expect(tagFindManySpy).toHaveBeenCalledWith({
          where: {
            name: {
              contains: 'memory',
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
          },
        });
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [BigInt(1), BigInt(2)] },
            }),
          }),
        );
      });

      it('should return empty result when keyword matches no tags', async () => {
        jest.spyOn(prisma.problemTag, 'findMany').mockResolvedValue([]);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(0);
        jest.spyOn(prisma.mRRecord, 'findMany').mockResolvedValue([]);

        const result = await service.findAll({
          problemTagKeyword: 'nonexistent',
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(0);
        expect(result.total).toBe(0);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [] },
            }),
          }),
        );
      });

      it('should handle keyword with empty string', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagKeyword: '',
        });

        expect(result).toBeDefined();
        // Empty string should not apply keyword filter
      });

      it('should handle keyword with whitespace only', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagKeyword: '   ',
        });

        expect(result).toBeDefined();
        // Whitespace-only string should not apply keyword filter
      });
    });

    describe('combined problemTagIds and problemTagKeyword filtering', () => {
      it('should filter with intersection when both params are provided', async () => {
        // 标签ID 1, 2, 3 都在前端多选列表中
        // 关键词匹配到标签ID 1, 4（1在选中列表中，4不在）
        // 最终结果应该是只包含标签1的MR
        const mockMatchingTags = [
          { id: BigInt(1) }, // 在选中列表中
          { id: BigInt(4) }, // 不在选中列表中
        ];
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [BigInt(1)],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest
          .spyOn(prisma.problemTag, 'findMany')
          .mockResolvedValue(mockMatchingTags as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          problemTagIds: [BigInt(1), BigInt(2), BigInt(3)],
          problemTagKeyword: 'memory',
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(1);
        // 交集应该是 [1]
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [BigInt(1)] },
            }),
          }),
        );
      });

      it('should return empty result when intersection is empty', async () => {
        // 标签ID 2, 3 在选中列表中
        // 关键词匹配到标签ID 1, 4（都不在选中列表中）
        // 交集为空，返回空结果
        const mockMatchingTags = [{ id: BigInt(1) }, { id: BigInt(4) }];

        jest
          .spyOn(prisma.problemTag, 'findMany')
          .mockResolvedValue(mockMatchingTags as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(0);
        jest.spyOn(prisma.mRRecord, 'findMany').mockResolvedValue([]);

        const result = await service.findAll({
          problemTagIds: [BigInt(2), BigInt(3)],
          problemTagKeyword: 'memory',
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(0);
        expect(result.total).toBe(0);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [] },
            }),
          }),
        );
      });

      it('should use problemTagIds only when keyword matches no tags', async () => {
        // 标签ID 1, 2 在选中列表中
        // 关键词没有匹配到任何标签
        // 返回空结果
        jest.spyOn(prisma.problemTag, 'findMany').mockResolvedValue([]);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(0);
        jest.spyOn(prisma.mRRecord, 'findMany').mockResolvedValue([]);

        const result = await service.findAll({
          problemTagIds: [BigInt(1), BigInt(2)],
          problemTagKeyword: 'nonexistent',
        });

        expect(result).toBeDefined();
        expect(result.data).toHaveLength(0);
        expect(result.total).toBe(0);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              problemTagIds: { hasSome: [] },
            }),
          }),
        );
      });
    });

    describe('pagination', () => {
      it('should use default pagination when not specified', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(100);
        const findManySpy = jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({});

        expect(result).toBeDefined();
        expect(result.page).toBe(1);
        expect(result.pageSize).toBe(10);
        expect(findManySpy).toHaveBeenCalledWith(
          expect.objectContaining({
            skip: 0,
            take: 10,
          }),
        );
      });

      it('should use custom pagination when specified', async () => {
        const mockMRs = [
          {
            id: BigInt(11),
            problemTagIds: [],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest.spyOn(prisma.mRRecord, 'count').mockResolvedValue(100);
        const findManySpy = jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          page: 2,
          pageSize: 20,
        });

        expect(result).toBeDefined();
        expect(result.page).toBe(2);
        expect(result.pageSize).toBe(20);
        expect(findManySpy).toHaveBeenCalledWith(
          expect.objectContaining({
            skip: 20,
            take: 20,
          }),
        );
      });
    });

    describe('date filtering', () => {
      it('should filter MRs by commercialStartDate', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedCommercialReviewDate: new Date('2026-03-20'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          commercialStartDate: new Date('2026-03-01'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedCommercialReviewDate: expect.objectContaining({
                gte: new Date('2026-03-01'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by commercialEndDate', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedCommercialReviewDate: new Date('2026-03-20'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          commercialEndDate: new Date('2026-03-31'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedCommercialReviewDate: expect.objectContaining({
                lte: new Date('2026-03-31'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by commercial date range', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedCommercialReviewDate: new Date('2026-03-20'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          commercialStartDate: new Date('2026-03-01'),
          commercialEndDate: new Date('2026-03-31'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedCommercialReviewDate: expect.objectContaining({
                gte: new Date('2026-03-01'),
                lte: new Date('2026-03-31'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by mainStartDate', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedMainReviewDate: new Date('2026-03-27'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          mainStartDate: new Date('2026-03-01'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedMainReviewDate: expect.objectContaining({
                gte: new Date('2026-03-01'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by mainEndDate', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedMainReviewDate: new Date('2026-03-27'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          mainEndDate: new Date('2026-03-31'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedMainReviewDate: expect.objectContaining({
                lte: new Date('2026-03-31'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by main date range', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedMainReviewDate: new Date('2026-03-27'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          mainStartDate: new Date('2026-03-01'),
          mainEndDate: new Date('2026-03-31'),
        });

        expect(result).toBeDefined();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              plannedMainReviewDate: expect.objectContaining({
                gte: new Date('2026-03-01'),
                lte: new Date('2026-03-31'),
              }),
            }),
          }),
        );
      });

      it('should filter MRs by both commercial and main date ranges', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            plannedCommercialReviewDate: new Date('2026-03-20'),
            plannedMainReviewDate: new Date('2026-03-27'),
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          commercialStartDate: new Date('2026-03-01'),
          commercialEndDate: new Date('2026-03-31'),
          mainStartDate: new Date('2026-03-01'),
          mainEndDate: new Date('2026-03-31'),
        });

        expect(result).toBeDefined();
        const whereArg = countSpy.mock.calls[0][0].where;
        expect(whereArg.plannedCommercialReviewDate).toBeDefined();
        expect(whereArg.plannedMainReviewDate).toBeDefined();
      });
    });

    describe('arOrDtsNumber filtering', () => {
      beforeEach(() => {
        (prisma as any).$queryRaw = jest.fn();
      });

      it('should filter MRs by arOrDtsNumber keyword', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            arOrDtsNumbers: ['DTS000001'],
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        jest
          .spyOn(prisma as any, '$queryRaw')
          .mockResolvedValue([{ id: BigInt(1) }] as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          arOrDtsNumber: 'DTS000001',
        });

        expect(result).toBeDefined();
        expect(prisma.$queryRaw).toHaveBeenCalled();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              id: expect.objectContaining({
                in: [BigInt(1)],
              }),
            }),
          }),
        );
      });

      it('should return empty result when arOrDtsNumber matches no records', async () => {
        jest
          .spyOn(prisma as any, '$queryRaw')
          .mockResolvedValue([] as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(0);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue([] as any);

        const result = await service.findAll({
          arOrDtsNumber: 'NONEXISTENT',
        });

        expect(result.data).toEqual([]);
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              id: expect.objectContaining({
                in: [],
              }),
            }),
          }),
        );
      });

      it('should not apply arOrDtsNumber filter when empty string is provided', async () => {
        const mockMRs = [
          {
            id: BigInt(1),
            problemTagIds: [],
            createdBy: 'TEST001',
            User: null,
            Project: null,
            ReviewRecord: [],
            BuildTask: [],
            TestResult: [],
            ApprovalRecord: [],
          },
        ];

        const queryRawSpy = jest
          .spyOn(prisma as any, '$queryRaw')
          .mockResolvedValue([] as any);
        const countSpy = jest
          .spyOn(prisma.mRRecord, 'count')
          .mockResolvedValue(1);
        jest
          .spyOn(prisma.mRRecord, 'findMany')
          .mockResolvedValue(mockMRs as any);

        const result = await service.findAll({
          arOrDtsNumber: '',
        });

        expect(result).toBeDefined();
        expect(queryRawSpy).not.toHaveBeenCalled();
        expect(countSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.not.objectContaining({
              id: expect.anything(),
            }),
          }),
        );
      });
    });
  });

  describe('remove', () => {
    const existingMR = {
      id: BigInt(1),
      createdBy: 'TEST001',
    };

    it('should delete MR successfully when user is creator', async () => {
      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.mRRecord, 'delete')
        .mockResolvedValue(existingMR as any);

      const result = await service.remove(BigInt(1), 'TEST001', 'DEVELOPER');

      expect(result).toBeDefined();
      expect(prisma.mRRecord.delete).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
      });
    });

    it('should delete MR successfully when user is ADMINISTRATOR', async () => {
      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);
      jest
        .spyOn(prisma.mRRecord, 'delete')
        .mockResolvedValue(existingMR as any);

      const result = await service.remove(
        BigInt(1),
        'ADMIN001',
        'ADMINISTRATOR',
      );

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when MR does not exist', async () => {
      jest.spyOn(prisma.mRRecord, 'findUnique').mockResolvedValue(null);

      await expect(service.remove(BigInt(999), 'TEST001')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when user is not creator or admin', async () => {
      jest
        .spyOn(prisma.mRRecord, 'findUnique')
        .mockResolvedValue(existingMR as any);

      await expect(
        service.remove(BigInt(1), 'OTHER001', 'DEVELOPER'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
