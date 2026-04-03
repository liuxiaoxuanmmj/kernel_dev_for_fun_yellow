// -*- coding: utf-8 -*-
/**
 * SystemInfoController集成测试
 */

import { Test, TestingModule } from '@nestjs/testing';
import { SystemInfoController } from './system-info.controller';
import { SystemInfoService } from './system-info.service';
import { GitService } from './git.service';

describe('SystemInfoController', () => {
  let controller: SystemInfoController;
  let service: SystemInfoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemInfoController],
      providers: [
        SystemInfoService,
        GitService,
      ],
    }).compile();

    controller = module.get<SystemInfoController>(SystemInfoController);
    service = module.get<SystemInfoService>(SystemInfoService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getInfo', () => {
    it('should return system info', () => {
      const result = controller.getInfo();

      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('startTime');
      expect(result).toHaveProperty('uptime');
      expect(result).toHaveProperty('startTimeTimestamp');
    });

    it('should return valid data structure', () => {
      const result = controller.getInfo();

      expect(typeof result.version).toBe('string');
      expect(typeof result.startTime).toBe('string');
      expect(typeof result.uptime).toBe('string');
      expect(typeof result.startTimeTimestamp).toBe('number');
    });

    it('should respond quickly', () => {
      const start = Date.now();
      controller.getInfo();
      const elapsed = Date.now() - start;

      // 响应时间应该小于200ms
      expect(elapsed).toBeLessThan(200);
    });
  });
});
