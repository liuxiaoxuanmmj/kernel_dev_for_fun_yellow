// -*- coding: utf-8 -*-
/**
 * GitService单元测试
 */

import { Test, TestingModule } from '@nestjs/testing';
import { GitService } from './git.service';

describe('GitService', () => {
  let service: GitService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GitService],
    }).compile();

    service = module.get<GitService>(GitService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getHeadHash', () => {
    it('should return hash or null', () => {
      const hash = service.getHeadHash();
      // hash可能是null(如果不在git仓库中)或者是40位的哈希字符串
      if (hash !== null) {
        expect(hash).toMatch(/^[0-9a-f]{40}$/i);
      } else {
        expect(hash).toBeNull();
      }
    });
  });

  describe('getShortHash', () => {
    it('should return short hash or null', () => {
      const shortHash = service.getShortHash();
      // shortHash可能是null或者是7位的哈希字符串
      if (shortHash !== null) {
        expect(shortHash).toMatch(/^[0-9a-f]{7}$/i);
      } else {
        expect(shortHash).toBeNull();
      }
    });
  });

  describe('getBranch', () => {
    it('should return branch name or null', () => {
      const branch = service.getBranch();
      // branch可能是null或者是分支名字符串
      expect(branch === null || typeof branch === 'string').toBeTruthy();
    });
  });
});
