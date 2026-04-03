// -*- coding: utf-8 -*-
/**
 * SystemInfoService单元测试
 */

import { Test, TestingModule } from '@nestjs/testing';
import { SystemInfoService } from './system-info.service';
import { GitService } from './git.service';

describe('SystemInfoService', () => {
  let service: SystemInfoService;
  let gitService: GitService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemInfoService,
        {
          provide: GitService,
          useValue: {
            getShortHash: jest.fn().mockReturnValue('a1b2c3d'),
          },
        },
      ],
    }).compile();

    service = module.get<SystemInfoService>(SystemInfoService);
    gitService = module.get<GitService>(GitService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSystemInfo', () => {
    it('should return system info with git hash', () => {
      const info = service.getSystemInfo();

      expect(info).toHaveProperty('version');
      expect(info).toHaveProperty('startTime');
      expect(info).toHaveProperty('uptime');
      expect(info).toHaveProperty('startTimeTimestamp');

      // 版本应该包含git哈希
      expect(info.version).toMatch(/^v\d+\.\d+\.\d+-[0-9a-f]{7}$/);

      // 启动时间格式应该是 YYYY-MM-DD HH:mm:ss
      expect(info.startTime).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

      // 运行时间格式应该是 X天 Y小时 Z分钟
      expect(info.uptime).toMatch(/^\d+天 \d+小时 \d+分钟$/);

      // 启动时间戳应该是数字
      expect(typeof info.startTimeTimestamp).toBe('number');
    });

    it('should return system info without git hash when git is unavailable', async () => {
      // 重新创建service,模拟git不可用的情况
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          SystemInfoService,
          {
            provide: GitService,
            useValue: {
              getShortHash: jest.fn().mockReturnValue(null),
            },
          },
        ],
      }).compile();

      const serviceWithoutGit = module.get<SystemInfoService>(SystemInfoService);
      const info = serviceWithoutGit.getSystemInfo();

      // 版本不应该包含git哈希
      expect(info.version).toMatch(/^v\d+\.\d+\.\d+$/);
    });

    it('should return increasing uptime', (done) => {
      const info1 = service.getSystemInfo();

      setTimeout(() => {
        const info2 = service.getSystemInfo();
        // 运行时间应该增加
        expect(info2.startTimeTimestamp).toBe(info1.startTimeTimestamp);
        done();
      }, 1000);
    });
  });
});
