import { Test, TestingModule } from '@nestjs/testing';
import { JenkinsService } from './jenkins.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('JenkinsService', () => {
  let service: JenkinsService;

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
    jest.clearAllMocks();
  });

  /**
   * ============================================================
   * handlePatchsetCheckResult - 空转模式
   * ============================================================
   *
   * 当前策略：回调接口保留，但仅记录日志并返回命中 MR 的当前状态，
   * 不修改任何数据库记录。为后续接入真实 Jenkins 结果处理预留扩展点。
   */
  describe('handlePatchsetCheckResult', () => {
    const createMockMR = (status: string) => ({
      id: BigInt(1),
      mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
      reviewStatus: status,
    });

    it('MR 存在时应返回当前状态，且不调用 update', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'pass',
      });

      expect(result.mrId).toBe(BigInt(1));
      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      // 关键断言：空转模式下数据库绝对不能被更新
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('MR 存在且 result=fail 时也应返回当前状态，不修改数据', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(
        createMockMR('MOUSE_REVIEW_APPROVED'),
      );

      const result = await service.handlePatchsetCheckResult({
        changeId: 'abc123',
        result: 'fail',
        reason: '编译错误',
      });

      expect(result.status).toBe('MOUSE_REVIEW_APPROVED');
      expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
    });

    it('change_id 找不到对应 MR 时应抛出 NotFoundException', async () => {
      mockPrismaService.mRRecord.findFirst.mockResolvedValue(null);

      await expect(
        service.handlePatchsetCheckResult({
          changeId: 'not-exist',
          result: 'pass',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    /**
     * 参数化测试：验证任意合法状态下回调均被接受（空转不拒绝）。
     *
     * 由于已废弃补丁集校验三态的状态机管控，所有状态的 MR 收到回调
     * 均应正常返回，不抛出异常，也不修改数据。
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
      '当前状态为 $label 时，回调应正常返回且不修改数据',
      async ({ status }) => {
        mockPrismaService.mRRecord.findFirst.mockResolvedValue(
          createMockMR(status),
        );

        const result = await service.handlePatchsetCheckResult({
          changeId: 'abc123',
          result: 'pass',
        });

        expect(result.mrId).toBe(BigInt(1));
        expect(result.status).toBe(status);
        expect(mockPrismaService.mRRecord.update).not.toHaveBeenCalled();
      },
    );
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
      try {
        await service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://invalid-url.com',
        });
        fail('应抛出 BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
      }
    });

    it('Jenkins 配置缺失时应抛出 BadRequestException', async () => {
      delete process.env.JENKINS_TRIGGER_URL;
      delete process.env.JENKINS_TRIGGER_USER;
      delete process.env.JENKINS_TRIGGER_USER_TOKEN;

      try {
        await service.triggerPatchsetCheck({
          id: BigInt(1),
          mrUrl: 'https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123',
        });
        fail('应抛出 BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
      }
    });
  });
});
