import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import axios from 'axios';

@Injectable()
export class LogReaderService {
  private readonly logger = new Logger(LogReaderService.name);

  private isHttpUrl(logPath: string): boolean {
    return logPath.startsWith('http://') || logPath.startsWith('https://');
  }

  private async readFromHttp(url: string, lines?: number): Promise<{
    success: boolean;
    content?: string;
    lines?: string[];
    totalLines?: number;
    error?: string;
  }> {
    this.logger.log(`[readFromHttp] 从HTTP URL读取日志: ${url}`);

    try {
      const response = await axios.get(url, {
        timeout: 30000,
        responseType: 'text',
      });

      const content = typeof response.data === 'string' ? response.data : String(response.data);
      const allLines = content.split('\n');
      const totalLines = allLines.length;

      if (lines && totalLines > lines) {
        const selectedLines = allLines.slice(totalLines - lines);
        this.logger.log(`[readFromHttp] 读取完成: 总行数=${totalLines}, 返回行数=${selectedLines.length}`);
        return {
          success: true,
          content: selectedLines.join('\n'),
          lines: selectedLines,
          totalLines,
        };
      }

      this.logger.log(`[readFromHttp] 读取完成: 总行数=${totalLines}`);
      return {
        success: true,
        content,
        lines: allLines,
        totalLines,
      };
    } catch (error) {
      this.logger.error(`[readFromHttp] 读取HTTP日志失败: ${error.message}`);
      return {
        success: false,
        error: `读取HTTP日志失败: ${error.message}`,
      };
    }
  }

  private resolveFilePath(logPath: string): string {
    let filePath = logPath;

    if (logPath.startsWith('file://10.175.114.160')) {
      filePath = logPath.replace('file://10.175.114.160', '');
      if (process.platform === 'win32') {
        filePath = filePath.replace(/\//g, '\\');
      }
    }

    if (logPath.startsWith('file:\\\\')) {
      filePath = logPath.replace('file:\\\\', '\\\\');
    }

    return filePath;
  }

  async readLogFile(logPath: string, options?: {
    lines?: number;
    offset?: number;
    encoding?: BufferEncoding;
  }): Promise<{
    success: boolean;
    content?: string;
    lines?: string[];
    totalLines?: number;
    error?: string;
  }> {
    const { lines = 500, offset = 0, encoding = 'utf-8' } = options || {};

    this.logger.log(`[readLogFile] 开始读取日志文件: ${logPath}`);
    this.logger.log(`[readLogFile] 参数: lines=${lines}, offset=${offset}`);

    try {
      if (this.isHttpUrl(logPath)) {
        const result = await this.readFromHttp(logPath);
        if (!result.success) return result;

        const allLines = result.lines || [];
        const totalLines = allLines.length;
        const startLine = Math.max(0, offset);
        const endLine = Math.min(totalLines, startLine + lines);
        const selectedLines = allLines.slice(startLine, endLine);

        return {
          success: true,
          content: selectedLines.join('\n'),
          lines: selectedLines,
          totalLines,
        };
      }

      const filePath = this.resolveFilePath(logPath);
      this.logger.log(`[readLogFile] 转换后的文件路径: ${filePath}`);

      if (!fs.existsSync(filePath)) {
        this.logger.error(`[readLogFile] 文件不存在: ${filePath}`);
        return {
          success: false,
          error: `文件不存在: ${filePath}`,
        };
      }

      const stats = fs.statSync(filePath);
      const fileSize = stats.size;
      this.logger.log(`[readLogFile] 文件大小: ${fileSize} bytes`);

      const content = fs.readFileSync(filePath, { encoding });

      const allLines = content.split('\n');
      const totalLines = allLines.length;

      const startLine = Math.max(0, offset);
      const endLine = Math.min(totalLines, startLine + lines);
      const selectedLines = allLines.slice(startLine, endLine);

      this.logger.log(`[readLogFile] 读取完成: 总行数=${totalLines}, 返回行数=${selectedLines.length}`);

      return {
        success: true,
        content: selectedLines.join('\n'),
        lines: selectedLines,
        totalLines,
      };
    } catch (error) {
      this.logger.error(`[readLogFile] 读取文件失败: ${error.message}`);
      return {
        success: false,
        error: `读取文件失败: ${error.message}`,
      };
    }
  }

  async tailLogFile(logPath: string, options?: {
    lines?: number;
    encoding?: BufferEncoding;
  }): Promise<{
    success: boolean;
    content?: string;
    lines?: string[];
    totalLines?: number;
    error?: string;
  }> {
    const { lines = 500, encoding = 'utf-8' } = options || {};

    this.logger.log(`[tailLogFile] 开始读取日志文件尾部: ${logPath}`);
    this.logger.log(`[tailLogFile] 参数: lines=${lines}`);

    try {
      if (this.isHttpUrl(logPath)) {
        return this.readFromHttp(logPath, lines);
      }

      const filePath = this.resolveFilePath(logPath);
      this.logger.log(`[tailLogFile] 转换后的文件路径: ${filePath}`);

      if (!fs.existsSync(filePath)) {
        this.logger.error(`[tailLogFile] 文件不存在: ${filePath}`);
        return {
          success: false,
          error: `文件不存在: ${filePath}`,
        };
      }

      const stats = fs.statSync(filePath);
      const fileSize = stats.size;
      this.logger.log(`[tailLogFile] 文件大小: ${fileSize} bytes`);

      const content = fs.readFileSync(filePath, { encoding });

      const allLines = content.split('\n');
      const totalLines = allLines.length;

      const startLine = Math.max(0, totalLines - lines);
      const selectedLines = allLines.slice(startLine);

      this.logger.log(`[tailLogFile] 读取完成: 总行数=${totalLines}, 返回行数=${selectedLines.length}`);

      return {
        success: true,
        content: selectedLines.join('\n'),
        lines: selectedLines,
        totalLines,
      };
    } catch (error) {
      this.logger.error(`[tailLogFile] 读取文件失败: ${error.message}`);
      return {
        success: false,
        error: `读取文件失败: ${error.message}`,
      };
    }
  }

  async listFiles(dirPath: string, pattern?: string): Promise<{
    success: boolean;
    files?: string[];
    error?: string;
  }> {
    this.logger.log(`[listFiles] 列出目录文件: ${dirPath}`);

    try {
      let filePath = dirPath;

      if (dirPath.startsWith('file://10.175.114.160')) {
        filePath = dirPath.replace('file://10.175.114.160', '');
        if (process.platform === 'win32') {
          filePath = filePath.replace(/\//g, '\\');
        }
      }

      if (dirPath.startsWith('file://')) {
        filePath = dirPath.replace('file://', '');
      }

      if (!fs.existsSync(filePath)) {
        this.logger.error(`[listFiles] 目录不存在: ${filePath}`);
        return {
          success: false,
          error: `目录不存在: ${filePath}`,
        };
      }

      const files = fs.readdirSync(filePath);
      
      let filteredFiles = files;
      if (pattern) {
        const regex = new RegExp(pattern);
        filteredFiles = files.filter(file => regex.test(file));
      }

      this.logger.log(`[listFiles] 找到 ${filteredFiles.length} 个匹配文件`);
      return {
        success: true,
        files: filteredFiles,
      };
    } catch (error) {
      this.logger.error(`[listFiles] 列出目录失败: ${error.message}`);
      return {
        success: false,
        error: `列出目录失败: ${error.message}`,
      };
    }
  }
}
