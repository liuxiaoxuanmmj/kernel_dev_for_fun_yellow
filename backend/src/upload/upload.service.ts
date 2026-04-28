import { Injectable, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

export interface UploadedFile {
  url: string;
  filename: string;
  originalName: string;
  size: number;
  mimetype: string;
}

@Injectable()
export class UploadService {
  private readonly uploadDir: string;
  private readonly maxFileSize: number;

  constructor() {
    this.uploadDir = path.join(process.cwd(), 'uploads');
    this.maxFileSize = 500 * 1024 * 1024; // 500MB

    // 确保上传目录存在
    this.ensureUploadDirExists();
  }

  /**
   * 确保上传目录存在
   */
  private ensureUploadDirExists(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /**
   * 生成存储路径：uploads/yyyy/MM/dd/
   */
  private generateStoragePath(): string {
    const now = new Date();
    const year = now.getFullYear().toString();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    const storagePath = path.join(year, month, day);
    const fullPath = path.join(this.uploadDir, storagePath);

    // 确保日期目录存在
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }

    return storagePath;
  }

  /**
   * 生成唯一文件名
   */
  private generateUniqueFileName(originalName: string): string {
    const ext = path.extname(originalName);
    const timestamp = Date.now();
    const uuid = uuidv4().split('-')[0];
    return `${timestamp}-${uuid}${ext}`;
  }

  /**
   * 修复 multer 中文文件名乱码问题
   * multer 默认使用 Latin1 编码解析文件名，需要转回 UTF-8
   */
  private fixFilenameEncoding(filename: string): string {
    try {
      // 将 Latin1 编码的字符串转回 UTF-8
      return Buffer.from(filename, 'latin1').toString('utf8');
    } catch {
      return filename;
    }
  }

  /**
   * 保存上传的文件
   */
  saveFile(file: Express.Multer.File): UploadedFile {
    // 验证文件大小
    if (file.size > this.maxFileSize) {
      throw new BadRequestException(`文件大小不能超过 100MB`);
    }

    // 修复中文文件名编码
    const originalname = this.fixFilenameEncoding(file.originalname);

    // 生成存储路径和文件名
    const storagePath = this.generateStoragePath();
    const fileName = this.generateUniqueFileName(originalname);
    const fullPath = path.join(this.uploadDir, storagePath, fileName);

    // 写入文件
    fs.writeFileSync(fullPath, file.buffer as any);

    // 返回文件信息 - 使用 encodeURIComponent 确保中文文件名在 URL 中正确显示
    return {
      url: `/uploads/${storagePath.replace(/\\/g, '/')}/${encodeURIComponent(fileName)}`,
      filename: originalname,
      originalName: originalname,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  /**
   * 删除文件
   */
  deleteFile(fileUrl: string): boolean {
    try {
      // 从 URL 中提取相对路径
      const relativePath = fileUrl.replace(/^\/uploads\//, '');
      const fullPath = path.join(this.uploadDir, relativePath);

      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
      }
      return false;
    } catch (error) {
      console.error('删除文件失败:', error);
      return false;
    }
  }

  /**
   * 获取文件的完整路径
   */
  getFullPath(fileUrl: string): string {
    const relativePath = fileUrl.replace(/^\/uploads\//, '');
    return path.join(this.uploadDir, relativePath);
  }
}
