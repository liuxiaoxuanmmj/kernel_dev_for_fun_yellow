// -*- coding: utf-8 -*-
/**
 * Git服务 - 读取Git仓库信息
 * 用于获取当前代码仓库的HEAD哈希值和分支信息
 */

import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Git信息接口
 */
interface GitInfo {
  /** Git HEAD完整哈希值,40位十六进制字符串 */
  headHash: string | null;
  /** Git短哈希值,7位十六进制字符串 */
  shortHash: string | null;
  /** 当前分支名 */
  branch: string | null;
}

/**
 * Git服务类
 * 在系统启动时读取Git仓库信息并缓存
 */
@Injectable()
export class GitService {
  private readonly logger = new Logger(GitService.name);
  private readonly gitInfo: GitInfo;

  constructor() {
    this.gitInfo = this.readGitInfo();
  }

  /**
   * 读取Git仓库信息
   * @returns Git信息对象
   */
  private readGitInfo(): GitInfo {
    const defaultInfo: GitInfo = {
      headHash: null,
      shortHash: null,
      branch: null,
    };

    try {
      // 获取项目根目录
      const projectRoot = this.findProjectRoot();
      if (!projectRoot) {
        this.logger.warn('无法找到项目根目录,Git信息不可用');
        return defaultInfo;
      }

      const gitDir = path.join(projectRoot, '.git');

      // 检查.git目录是否存在
      if (!fs.existsSync(gitDir)) {
        this.logger.warn('.git目录不存在,Git信息不可用');
        return defaultInfo;
      }

      // 读取HEAD文件
      const headPath = path.join(gitDir, 'HEAD');
      if (!fs.existsSync(headPath)) {
        this.logger.warn('.git/HEAD文件不存在');
        return defaultInfo;
      }

      const headContent = fs.readFileSync(headPath, 'utf-8').trim();

      // 解析分支引用: ref: refs/heads/<branch>
      const refMatch = headContent.match(/^ref:\s*refs\/heads\/(.+)$/);
      if (refMatch) {
        const branch = refMatch[1];
        const refPath = path.join(gitDir, 'refs', 'heads', branch);

        // 读取分支文件获取哈希值
        if (fs.existsSync(refPath)) {
          const hash = fs.readFileSync(refPath, 'utf-8').trim();

          if (hash && /^[0-9a-f]{40}$/i.test(hash)) {
            this.logger.log(`成功读取Git信息: 分支=${branch}, 哈希=${hash.substring(0, 7)}`);
            return {
              headHash: hash,
              shortHash: hash.substring(0, 7),
              branch: branch,
            };
          } else {
            this.logger.warn(`哈希值格式无效: ${hash}`);
          }
        } else {
          this.logger.warn(`分支引用文件不存在: ${refPath}`);
        }
      } else {
        // HEAD可能直接指向一个哈希值( detached HEAD状态)
        if (/^[0-9a-f]{40}$/i.test(headContent)) {
          this.logger.log(`Git处于detached HEAD状态, 哈希=${headContent.substring(0, 7)}`);
          return {
            headHash: headContent,
            shortHash: headContent.substring(0, 7),
            branch: null,
          };
        }
        this.logger.warn(`无法解析HEAD文件内容: ${headContent}`);
      }
    } catch (error) {
      this.logger.warn(`读取Git信息失败: ${error.message}`);
    }

    return defaultInfo;
  }

  /**
   * 查找项目根目录(包含.git目录的目录)
   * @returns 项目根目录路径或null
   */
  private findProjectRoot(): string | null {
    try {
      let currentDir = __dirname;

      // 向上查找,最多查找10层
      for (let i = 0; i < 10; i++) {
        const gitDir = path.join(currentDir, '.git');
        if (fs.existsSync(gitDir)) {
          return currentDir;
        }

        const parentDir = path.dirname(currentDir);
        if (parentDir === currentDir) {
          // 已经到达文件系统根目录
          break;
        }
        currentDir = parentDir;
      }
    } catch (error) {
      this.logger.warn(`查找项目根目录失败: ${error.message}`);
    }

    return null;
  }

  /**
   * 获取HEAD哈希值
   * @returns 完整哈希值或null
   */
  getHeadHash(): string | null {
    return this.gitInfo.headHash;
  }

  /**
   * 获取短哈希值
   * @returns 7位短哈希值或null
   */
  getShortHash(): string | null {
    return this.gitInfo.shortHash;
  }

  /**
   * 获取当前分支名
   * @returns 分支名或null
   */
  getBranch(): string | null {
    return this.gitInfo.branch;
  }
}
