import api from './api';

export interface UploadResponse {
  url: string;
  filename: string;
  mimetype: string;
}

export const uploadService = {
  /**
   * 上传文件
   * @param file 要上传的文件
   * @returns 上传结果，包含文件 URL
   */
  async uploadFile(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<UploadResponse>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  /**
   * 判断文件是否为图片
   * @param file 文件对象
   * @returns 是否为图片
   */
  isImage(file: File): boolean {
    return file.type.startsWith('image/');
  },

  /**
   * 判断文件是否为图片（根据 mimetype）
   * @param mimetype 文件 MIME 类型
   * @returns 是否为图片
   */
  isImageByMimetype(mimetype: string): boolean {
    return mimetype.startsWith('image/');
  },
};
