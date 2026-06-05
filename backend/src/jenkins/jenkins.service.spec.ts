import { Test, TestingModule } from '@nestjs/testing';
import { JenkinsService } from './jenkins.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('JenkinsService', () => {
  let service: JenkinsService;
  let mockNotificationService: { sendNotification: jest.Mock };

  /**
   * PrismaService Mock
   *
   * 遵循依赖倒置原则（DIP）：测试依赖的是 PrismaService 抽象接口，
   * 而非真实数据库连接，确保单元测试快速、稳定、可重复。
   */
  const mockPrismaService = {
    mRRecord: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    patchsetCheckRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    project: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    mockNotificationService = {
      sendNotification: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JenkinsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
      ],
    }).compile();

    service = module.get<JenkinsService>(JenkinsService);
    jest.clearAllMocks();
  });

  /**
   * ============================================================
   * handlePatchsetCheckResult - 写入 PatchsetCheckRecord
   * ============================================================
   */
  describe('handlePatchsetCheckResult', () => {
    const createMockMR = (status: string) => ({
      id: BigInt(1),
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
      reviewStatus: status,
      User: { domainAccount: 'testuser', username: '测试用户' },
    });

    it('result=pass 时应创建 success=true 的记录，不保存 reason', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );
      mockPrismaService.patchsetCheckRecord.create.mockResolvedValue({
        id: BigInt(100),
      });

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'pass',
      });

      // 验证返回值仅含 mrId，不含 status
      expect(result.mrId).toBe(BigInt(1));
      expect(result).not.toHaveProperty('status');

      // 验证创建了记录，success=true，reason=null
      expect(mockPrismaService.patchsetCheckRecord.create).toHaveBeenCalledWith({
        data: {
          mrRecordId: BigInt(1),
          success: true,
          reason: null,
        },
      });

      // 关键断言：绝不修改 MRRecord
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('result=fail 时应创建 success=false 的记录，并保存失败原因，且通知包含重新触发链接', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );
      mockPrismaService.patchsetCheckRecord.create.mockResolvedValue({
        id: BigInt(101),
      });
      process.env.FRONTEND_URL = 'http://localhost:3001';

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'fail',
        reason: '编译错误：缺少头文件',
      });

      expect(result.mrId).toBe(BigInt(1));
      expect(result).not.toHaveProperty('status');

      // 等待异步通知完成（sendPatchsetCheckNotification 是 fire-and-forget）
      await new Promise((resolve) => setTimeout(resolve, 10));

      // 验证通知内容包含 patchset-checks 页面链接
      expect(mockNotificationService.sendNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '补丁集校验结果 - 失败',
          content: expect.stringContaining('patchset-checks'),
        }),
      );

      expect(mockPrismaService.patchsetCheckRecord.create).toHaveBeenCalledWith({
        data: {
          mrRecordId: BigInt(1),
          success: false,
          reason: '编译错误：缺少头文件',
        },
      });

      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('result=fail 且未提供 reason 时应保存 null', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );
      mockPrismaService.patchsetCheckRecord.create.mockResolvedValue({
        id: BigInt(102),
      });

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'fail',
      });

      expect(result.mrId).toBe(BigInt(1));
      expect(mockPrismaService.patchsetCheckRecord.create).toHaveBeenCalledWith({
        data: {
          mrRecordId: BigInt(1),
          success: false,
          reason: null,
        },
      });
    });

    it('同一 MR 多次回调应产生多条记录（追加式）', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );
      mockPrismaService.patchsetCheckRecord.create.mockResolvedValue({});

      // 第一次回调：fail
      await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'fail',
        reason: '第一次失败',
      });

      // 第二次回调：pass（重跑后通过）
      await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'pass',
      });

      // 验证创建了两条记录
      expect(mockPrismaService.patchsetCheckRecord.create).toHaveBeenCalledTimes(2);
    });

    it('change_id 找不到对应 MR 时应抛出 NotFoundException，且提示包含 patchset-checks 页面链接', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(null);
      process.env.FRONTEND_URL = 'http://localhost:3001';

      await expect(
        service.handlePatchsetCheckResult({
          changeId: 'not-exist',
          result: 'pass',
        }),
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.handlePatchsetCheckResult({
          changeId: 'not-exist',
          result: 'pass',
        }),
      ).rejects.toThrow(/patchset-checks/);

      expect(mockPrismaService.patchsetCheckRecord.create).not.toHaveBeenCalled();
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('任意 MR 状态下回调均应正常写入记录（不阻塞）', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('PENDING'),
      );
      mockPrismaService.patchsetCheckRecord.create.mockResolvedValue({});

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'pass',
      });

      expect(result.mrId).toBe(BigInt(1));
      expect(mockPrismaService.patchsetCheckRecord.create).toHaveBeenCalled();
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });
  });

  /**
   * ============================================================
   * retryPatchsetCheck - 手动重试补丁集校验
   * ============================================================
   *
   * 设计原则：
   * - 每个用例自带独立 mock 数据，互不干扰，可并发执行
   * - 使用 jest.spyOn 隔离 triggerPatchsetCheck 的 HTTP 调用，
   *   确保单元测试不依赖外部 Jenkins 服务
   * - 多次执行均能成功（beforeEach 自动清理 mock）
   */
  describe('retryPatchsetCheck', () => {
    const createMockMRRecord = (overrides: Partial<any> = {}) => ({
      id: BigInt(1),
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
      createdBy: 'user@example.com',
      ...overrides,
    });

    let triggerSpy: jest.SpyInstance;

    beforeEach(() => {
      triggerSpy = jest
        .spyOn(service, 'triggerPatchsetCheck')
        .mockResolvedValue(undefined);
    });

    afterEach(() => {
      triggerSpy.mockRestore();
    });

    it('ADMINISTRATOR 应可以重试任意 MR', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(
        createMockMRRecord({ createdBy: 'other@example.com' }),
      );

      await service.retryPatchsetCheck(
        BigInt(1),
        'admin@example.com',
        'ADMINISTRATOR',
      );

      expect(mockPrismaService.mRRecord.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
      });
      expect(triggerSpy).toHaveBeenCalledWith(
        expect.objectContaining({ id: BigInt(1) }),
      );
    });

    it('创建人应可以重试自己的 MR', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(
        createMockMRRecord({ createdBy: 'owner@example.com' }),
      );

      await service.retryPatchsetCheck(
        BigInt(1),
        'owner@example.com',
        'DEVELOPER',
      );

      expect(triggerSpy).toHaveBeenCalledWith(
        expect.objectContaining({ id: BigInt(1) }),
      );
    });

    it('非创建人且非 ADMINISTRATOR 应抛出 ForbiddenException', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(
        createMockMRRecord({ createdBy: 'owner@example.com' }),
      );

      await expect(
        service.retryPatchsetCheck(
          BigInt(1),
          'hacker@example.com',
          'DEVELOPER',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(triggerSpy).not.toHaveBeenCalled();
    });

    it('MR 不存在时应抛出 NotFoundException', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(null);

      await expect(
        service.retryPatchsetCheck(
          BigInt(999),
          'user@example.com',
          'DEVELOPER',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(triggerSpy).not.toHaveBeenCalled();
    });

    it('mrUrl 为空时应抛出 BadRequestException', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(
        createMockMRRecord({ mrUrl: '', createdBy: 'owner@example.com' }),
      );

      await expect(
        service.retryPatchsetCheck(
          BigInt(1),
          'owner@example.com',
          'DEVELOPER',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(triggerSpy).not.toHaveBeenCalled();
    });

    it('无角色信息时应仅按 createdBy 匹配', async () => {
      mockPrismaService.mRRecord.findUnique.mockResolvedValue(
        createMockMRRecord({ createdBy: 'owner@example.com' }),
      );

      await service.retryPatchsetCheck(
        BigInt(1),
        'owner@example.com',
        undefined,
      );

      expect(triggerSpy).toHaveBeenCalled();
    });
  });

  /**
   * ============================================================
   * findPatchsetChecks - 分页查询
   * ============================================================
   */
  describe('findPatchsetChecks', () => {
    it('应返回分页结果，默认按 createdAt 倒序', async () => {
      const mockData = [
        {
          id: BigInt(2),
          mrRecordId: BigInt(1),
          success: false,
          reason: '编译错误',
          createdAt: new Date('2026-05-12T10:00:00Z'),
          MRRecord: {
            id: BigInt(1),
            description: '修复问题',
            mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
            reviewStatus: 'MOUSE_REVIEW_APPROVED',
            User: { username: '张三', id: '12345' },
            Project: { id: BigInt(1), name: '内核基线' },
          },
        },
      ];

      mockPrismaService.patchsetCheckRecord.count.mockResolvedValue(1);
      mockPrismaService.patchsetCheckRecord.findMany.mockResolvedValue(mockData);

      const result = await service.findPatchsetChecks({ page: 1, pageSize: 20 });

      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].success).toBe(false);

      // 验证排序和分页参数
      expect(mockPrismaService.patchsetCheckRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
          skip: 0,
          take: 20,
        }),
      );
    });

    it('应按 success 参数筛选', async () => {
      mockPrismaService.patchsetCheckRecord.count.mockResolvedValue(0);
      mockPrismaService.patchsetCheckRecord.findMany.mockResolvedValue([]);

      await service.findPatchsetChecks({ success: true });

      expect(mockPrismaService.patchsetCheckRecord.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ success: true }),
        }),
      );
    });

    it('应按 keyword 模糊匹配 MR 描述', async () => {
      mockPrismaService.patchsetCheckRecord.count.mockResolvedValue(0);
      mockPrismaService.patchsetCheckRecord.findMany.mockResolvedValue([]);

      await service.findPatchsetChecks({ keyword: '修复' });

      expect(mockPrismaService.patchsetCheckRecord.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            MRRecord: {
              description: {
                contains: '修复',
                mode: 'insensitive',
              },
            },
          }),
        }),
      );
    });
  });

  /**
   * ============================================================
   * findPatchsetChecksByMR - 按 MR 查历史
   * ============================================================
   */
  describe('findPatchsetChecksByMR', () => {
    it('应返回指定 MR 的所有校验记录，按 createdAt 倒序', async () => {
      const mockData = [
        {
          id: BigInt(3),
          mrRecordId: BigInt(1),
          success: true,
          reason: null,
          createdAt: new Date('2026-05-12T12:00:00Z'),
        },
        {
          id: BigInt(2),
          mrRecordId: BigInt(1),
          success: false,
          reason: '编译错误',
          createdAt: new Date('2026-05-12T10:00:00Z'),
        },
      ];

      mockPrismaService.patchsetCheckRecord.findMany.mockResolvedValue(mockData);

      const result = await service.findPatchsetChecksByMR(BigInt(1));

      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(true);
      expect(result[1].success).toBe(false);
      expect(mockPrismaService.patchsetCheckRecord.findMany).toHaveBeenCalledWith({
        where: { mrRecordId: BigInt(1) },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  /**
   * ============================================================
   * triggerPatchsetCheck
   * ============================================================
   */
  describe('triggerPatchsetCheck', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = {
        ...originalEnv,
        JENKINS_PATCHSET_CHECK_URL: 'http://jenkins.example.com/job/test/build',
        JENKINS_PATCHSET_CHECK_USER: 'admin',
        JENKINS_PATCHSET_CHECK_USER_TOKEN: 'token123',
        JENKINS_PATCHSET_CHECK_BRANCH: 'main',
      };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('mrUrl 无法提取 change_id 时应抛出 BadRequestException', async () => {
      try {
        await service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://invalid-url.com',
          projectId: BigInt(1),
        });
        fail('应抛出 BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
      }
    });

    it('关联项目不存在时应抛出 BadRequestException', async () => {
      mockPrismaService.project.findUnique.mockResolvedValue(null);

      try {
        await service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
          projectId: BigInt(999),
        });
        fail('应抛出 BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
        expect(err.message).toContain('找不到');
      }
    });

    it('Jenkins 配置缺失时应抛出 BadRequestException', async () => {
      delete process.env.JENKINS_PATCHSET_CHECK_URL;
      delete process.env.JENKINS_PATCHSET_CHECK_USER;
      delete process.env.JENKINS_PATCHSET_CHECK_USER_TOKEN;

      mockPrismaService.project.findUnique.mockResolvedValue({
        id: BigInt(1),
        name: '测试项目',
      });

      try {
        await service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
          projectId: BigInt(1),
        });
        fail('应抛出 BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
      }
    });
  });
});
