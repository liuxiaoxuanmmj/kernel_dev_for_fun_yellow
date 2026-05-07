import { Test, TestingModule } from '@nestjs/testing';
import { JenkinsService } from './jenkins.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('JenkinsService', () => {
  let service: JenkinsService;
  let prismaService: PrismaService;

  /**
   * PrismaService Mock
   *
   * 遵循依赖倒置原则（DIP）：测试依赖的是 PrismaService 抽象接口，
   * 而非真实数据库连接，确保单元测试快速、稳定、可重复。
   */
  const mockPrismaService = {
    mRRecord: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JenkinsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<JenkinsService>(JenkinsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  /**
   * ============================================================
   * handlePatchsetCheckResult - 正常流程
   * ============================================================
   */
  describe('handlePatchsetCheckResult', () => {
    /**
     * 构造一个符合前置状态要求的 MR 记录。
     *
     * @param status - 当前 reviewStatus
     * @returns 模拟的 MRRecord 对象
     */
    const createMockMR = (status: string) => ({
      id: BigInt(1),
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
      reviewStatus: status,
      patchCheckFailReason: null,
    });

    describe('正常流程：前置状态为 CHECKING', () => {
      it('result=pass 时应更新为 MOUSE_PATCHSET_CHECK_PASS，并清空失败原因', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECKING'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'pass',
        });

        expect(result.mrId).toBe(BigInt(1));
        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_PASS');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_PASS',
            patchCheckFailReason: null,
          },
        });
      });

      it('result=fail 时应更新为 MOUSE_PATCHSET_CHECK_FAIL，并写入失败原因', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECKING'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'fail',
          reason: '编译错误',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_FAIL');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_FAIL',
            patchCheckFailReason: '编译错误',
          },
        });
      });

      it('result=fail 且未提供 reason 时应将 patchCheckFailReason 设为 null', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECKING'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'fail',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_FAIL');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_FAIL',
            patchCheckFailReason: null,
          },
        });
      });
    });

    describe('正常流程：前置状态为 CHECK_PASS（允许覆盖）', () => {
      it('result=pass 时应保持 CHECK_PASS（幂等）', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECK_PASS'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'pass',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_PASS');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_PASS',
            patchCheckFailReason: null,
          },
        });
      });

      it('result=fail 时应更新为 CHECK_FAIL（反向流转）', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECK_PASS'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'fail',
          reason: '回归测试失败',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_FAIL');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_FAIL',
            patchCheckFailReason: '回归测试失败',
          },
        });
      });
    });

    describe('正常流程：前置状态为 CHECK_FAIL（允许覆盖）', () => {
      it('result=pass 时应更新为 CHECK_PASS（重跑后修正）', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECK_FAIL'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'pass',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_PASS');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_PASS',
            patchCheckFailReason: null,
          },
        });
      });

      it('result=fail 时应保持 CHECK_FAIL（幂等），并更新失败原因', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR('MOUSE_PATCHSET_CHECK_FAIL'),
        );
        mockPrismaService.mRRecord.update.mockResolvedValue({});

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'fail',
          reason: '新的失败原因',
        });

        expect(result.status).toBe('MOUSE_PATCHSET_CHECK_FAIL');
        expect(mockPrismaService.mRRecord.update).toHaveBeenCalledWith({
          where: { id: BigInt(1) },
          data: {
            reviewStatus: 'MOUSE_PATCHSET_CHECK_FAIL',
            patchCheckFailReason: '新的失败原因',
          },
        });
      });
    });

    describe('异常流程：MR 不存在', () => {
      it('change_id 找不到对应 MR 时应抛出 NotFoundException', async () => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(null);

        await expect(
          service.handlePatchsetCheckResult({
            changeId: 'not-exist',
            result: 'pass',
          }),
        ).rejects.toThrow(NotFoundException);

        expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
      });
    });

    describe('异常流程：前置状态不在允许集合中', () => {
      /**
       * 验证非法状态下 Jenkins 回调应被拒绝。
       *
       * 参数化测试：减少重复代码，遵循 DRY 原则。
       */
      it.each([
        { status: 'PENDING', label: 'PENDING（待评审）' },
        { status: 'ARCHIVED', label: 'ARCHIVED（已归档）' },
        { status: 'COMMERCIAL_REVIEW_APPROVED', label: 'COMMERCIAL_REVIEW_APPROVED（商分通过）' },
        { status: 'MOUSE_REVIEW_APPROVED', label: 'MOUSE_REVIEW_APPROVED（主干通过）' },
        { status: 'MOUSE_WAIT_RELEASE', label: 'MOUSE_WAIT_RELEASE（准出中）' },
        { status: 'MOUSE_REVIEW_REJECTED', label: 'MOUSE_REVIEW_REJECTED（主干评审拒绝）' },
        { status: 'REVIEW_WITH_MOUSE_ONLY', label: 'REVIEW_WITH_MOUSE_ONLY（仅带小白鼠）' },
        { status: 'MOUSE_RELEASE_APPROVED', label: 'MOUSE_RELEASE_APPROVED（主干准出通过）' },
        { status: 'MOUSE_RELEASE_PARTIAL_APPROVED', label: 'MOUSE_RELEASE_PARTIAL_APPROVED（主干准出部分通过）' },
        { status: 'MOUSE_RELEASE_REJECTED', label: 'MOUSE_RELEASE_REJECTED（主干准出拒绝）' },
        { status: 'COMMERCIAL_PENDING', label: 'COMMERCIAL_PENDING（商分待评审）' },
        { status: 'COMMERCIAL_REVIEW_REJECTED', label: 'COMMERCIAL_REVIEW_REJECTED（商分评审拒绝）' },
        { status: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED', label: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED（商分评审部分通过）' },
      ])(
        '当前状态为 $label 时，回调应抛出 BadRequestException',
        async ({ status }) => {
          mockPrismaService.mRRecord.findFirst.mockResolvedValue(
            createMockMR(status),
          );

          await expect(
            service.handlePatchsetCheckResult({
              changeId: 'abc123',
              result: 'pass',
            }),
          ).rejects.toThrow(BadRequestException);

          // 关键断言：数据库绝对不能被更新
          expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
        },
      );
    });
  });

  /**
   * ============================================================
   * triggerPatchsetCheck - 触发校验
   * ============================================================
   */
  describe('triggerPatchsetCheck', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      // 隔离环境变量，避免测试间相互污染
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('mrUrl 无法提取 change_id 时应抛出 BadRequestException', async () => {
      await expect(
        service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://invalid-url.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('Jenkins 配置缺失时应抛出 BadRequestException', async () => {
      delete process.env.JENKINS_TRIGGER_URL;
      delete process.env.JENKINS_TRIGGER_USER;
      delete process.env.JENKINS_TRIGGER_USER_TOKEN;

      await expect(
        service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
