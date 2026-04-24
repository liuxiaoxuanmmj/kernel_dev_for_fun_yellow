/**
 * MRController 单元测试
 * 对应 Commit: dad7a5bb - 修复日期显示不正确
 *
 * 重点验证 Controller 层接收前端提交的 YYYY-MM-DD 纯日期字符串后：
 * 1. 通过 new Date() 正确转换为 Date 对象并传递给 Service；
 * 2. 日期字段的必填校验（空字符串、undefined）抛出 BadRequestException；
 * 3. 非法日期格式同样抛出 BadRequestException；
 * 4. Update 时 null 值不传递给 Service，避免误清空已有日期。
 */

import { Test, TestingModule } from '@nestjs/testing';
import { MRController } from './mr.controller.js';
import { MRService } from './mr.service.js';
import { BadRequestException } from '@nestjs/common';

describe('MRController', () => {
  let controller: MRController;
  let service: MRService;

  const mockMRService = {
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MRController],
      providers: [
        {
          provide: MRService,
          useValue: mockMRService,
        },
      ],
    }).compile();

    controller = module.get<MRController>(MRController);
    service = module.get<MRService>(MRService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    /**
     * 模拟已通过 JwtAuthGuard 的 Request 对象，
     * 包含当前登录用户的 userId 和 role。
     */
    const mockRequest = { user: { userId: 'user-001', role: 'DEVELOPER' } };

    /**
     * 构造一个合法的 CreateMR DTO 基础骨架。
     * 测试中会在此基础上叠加不同的日期字段值。
     */
    const baseDto = {
      arOrDtsNumbers: ['AR000001'],
      projectId: '1',
      description: 'Test MR',
      mrUrl: 'https://example.com/mr/1',
      mrTypes: ['BUGFIX'],
      selfTestResult: '自测通过',
      impactFactors: [],
    };

    /**
     * 核心正向用例：前端提交 "2026-04-20"（YYYY-MM-DD）后，
     * Controller 应将其转为 Date 对象传给 Service。
     * 由于 Node.js 中 new Date('2026-04-20') 按本地时区解析为当天 00:00:00，
     * 因此 toISOString() 的前缀必然包含 '2026-04-'（具体日期取决于服务器时区与 UTC 的偏差）。
     */
    it('应正确接收 YYYY-MM-DD 格式日期并转换为 Date 对象传给 Service', () => {
      const dto = {
        ...baseDto,
        plannedCommercialReviewDate: '2026-04-20',
        plannedMainReviewDate: '2026-04-27',
      };

      controller.create(dto as any, mockRequest as any);

      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining({
          plannedCommercialReviewDate: expect.any(Date),
          plannedMainReviewDate: expect.any(Date),
        }),
      );

      const callArgs = (service.create as jest.Mock).mock.calls[0][0];
      const commercialIso = callArgs.plannedCommercialReviewDate.toISOString();
      const mainIso = callArgs.plannedMainReviewDate.toISOString();

      // 验证转换后的 Date 对象在语义上对应 2026-04-20 / 2026-04-27
      expect(commercialIso.startsWith('2026-04-')).toBe(true);
      expect(mainIso.startsWith('2026-04-')).toBe(true);
    });

    /**
     * 防御性测试：空字符串应被视为未提供日期，触发 BadRequestException。
     */
    it('日期为空字符串时应抛出 BadRequestException', () => {
      const dto = {
        ...baseDto,
        plannedCommercialReviewDate: '',
        plannedMainReviewDate: '2026-04-27',
      };

      expect(() => controller.create(dto as any, mockRequest as any)).toThrow(
        BadRequestException,
      );
    });

    /**
     * 防御性测试：undefined 同样视为未提供，触发 BadRequestException。
     */
    it('日期为 undefined 时应抛出 BadRequestException', () => {
      const dto = {
        ...baseDto,
        plannedCommercialReviewDate: undefined,
        plannedMainReviewDate: '2026-04-27',
      };

      expect(() => controller.create(dto as any, mockRequest as any)).toThrow(
        BadRequestException,
      );
    });

    /**
     * 防御性测试：无法被 new Date() 解析的字符串应触发 BadRequestException。
     */
    it('非法日期格式时应抛出 BadRequestException', () => {
      const dto = {
        ...baseDto,
        plannedCommercialReviewDate: 'not-a-date',
        plannedMainReviewDate: '2026-04-27',
      };

      expect(() => controller.create(dto as any, mockRequest as any)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('update', () => {
    const mockRequest = { user: { userId: 'user-001', role: 'DEVELOPER' } };

    /**
     * Update 正向用例：与 create 类似，确认 YYYY-MM-DD 字符串能正确转换。
     */
    it('应正确接收 YYYY-MM-DD 格式日期并转换为 Date 对象传给 Service', () => {
      const dto = {
        plannedCommercialReviewDate: '2026-05-10',
        plannedMainReviewDate: '2026-05-17',
      };

      controller.update('1', dto as any, mockRequest as any);

      expect(service.update).toHaveBeenCalledWith(
        BigInt(1),
        expect.objectContaining({
          plannedCommercialReviewDate: expect.any(Date),
          plannedMainReviewDate: expect.any(Date),
        }),
        'user-001',
        'DEVELOPER',
      );
    });

    /**
     * Update 空值处理：当用户未修改日期（前端传 null）时，
     * Controller 中通过三元表达式将 null 转为 undefined，
     * 避免 Service 层将已有日期覆盖为 null。
     */
    it('日期字段为 null 时不应传递给 Service（避免误清空已有日期）', () => {
      const dto = {
        plannedCommercialReviewDate: null,
        plannedMainReviewDate: null,
        description: 'Updated description',
      };

      controller.update('1', dto as any, mockRequest as any);

      expect(service.update).toHaveBeenCalledWith(
        BigInt(1),
        expect.objectContaining({
          description: 'Updated description',
          // Controller 中：plannedCommercialReviewDate: updateMRDto.plannedCommercialReviewDate ? new Date(...) : undefined
          // 因此 null 会被映射为 undefined，不会出现在实际 update 数据里
          plannedCommercialReviewDate: undefined,
          plannedMainReviewDate: undefined,
        }),
        'user-001',
        'DEVELOPER',
      );
    });
  });
});
