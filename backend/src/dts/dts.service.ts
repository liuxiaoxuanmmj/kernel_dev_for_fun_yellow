import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';

interface DTSQueryParams {
  pageIndex: number;
  pageSize: number;
  productId: number;
  startTime: number;
  endTime: number;
}

interface DTSResponse {
  result: {
    total: number;
    dataList: Array<{ data: any }>;
  };
}

@Injectable()
export class DTSService {
  private readonly logger = new Logger(DTSService.name);
  private readonly dtsApiUrl: string;
  private readonly dtsApiHeaders: Record<string, string>;
  private readonly dtsProjectIdMap: Map<string, number>;
  private readonly dtsColumnMap: Map<string, string>;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    // 从环境变量获取配置
    this.dtsApiUrl = this.configService.get<string>('DTS_API_URL') || '';
    
    // 解析请求头
    const headersStr = this.configService.get<string>('DTS_API_HEADERS') || '{}';
    try {
      this.dtsApiHeaders = JSON.parse(headersStr);
    } catch (error) {
      this.logger.error('Failed to parse DTS_API_HEADERS, using empty object');
      this.dtsApiHeaders = {};
    }

    // 解析项目ID映射
    this.dtsProjectIdMap = new Map();
    const projectIdMapStr = this.configService.get<string>('DTS_PROJECT_ID_MAP') || '';
    if (projectIdMapStr) {
      const mappings = projectIdMapStr.split(',');
      mappings.forEach(mapping => {
        const [name, id] = mapping.trim().split(':');
        if (name && id) {
          this.dtsProjectIdMap.set(name.trim(), parseInt(id.trim(), 10));
        }
      });
    }

    // 解析列映射
    this.dtsColumnMap = new Map();
    const columnMapStr = this.configService.get<string>('DTS_COLUMN_MAP') || '{}';
    try {
      const columnMapObj = JSON.parse(columnMapStr);
      Object.entries(columnMapObj).forEach(([key, value]) => {
        this.dtsColumnMap.set(key, value as string);
      });
    } catch (error) {
      this.logger.error('Failed to parse DTS_COLUMN_MAP, using empty map');
    }

    this.logger.log(`DTS API URL: ${this.dtsApiUrl}`);
    this.logger.log(`DTS Project ID Map: ${JSON.stringify(Array.from(this.dtsProjectIdMap.entries()))}`);
    this.logger.log(`DTS Column Map: ${JSON.stringify(Array.from(this.dtsColumnMap.entries()))}`);
  }

  /**
   * 获取项目ID
   * @param projectName 项目名称
   * @returns 项目ID,如果不存在返回null
   */
  getProjectId(projectName: string): number | null {
    return this.dtsProjectIdMap.get(projectName) || null;
  }

  /**
   * 获取所有项目列表
   * @returns 项目列表
   */
  getAllProjects(): Array<{ name: string; id: number }> {
    return Array.from(this.dtsProjectIdMap.entries()).map(([name, id]) => ({ name, id }));
  }

  /**
   * 获取列映射配置
   * @returns 列映射对象
   */
  getColumnMap(): Record<string, string> {
    const result: Record<string, string> = {};
    this.dtsColumnMap.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  /**
   * 应用字段映射
   * @param data 原始数据
   * @returns 映射后的数据
   */
  private applyColumnMapping(data: any): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const mappedData: any = {};
    
    // 遍历列映射,只保留映射中存在的字段
    this.dtsColumnMap.forEach((sourceField, targetField) => {
      if (data.hasOwnProperty(sourceField)) {
        mappedData[targetField] = data[sourceField];
      }
    });

    return mappedData;
  }

  /**
   * 从DTS API获取问题单数据
   * @param params 查询参数
   * @returns DTS响应数据
   */
  async fetchIssues(params: DTSQueryParams): Promise<DTSResponse> {
    this.logger.log(`Fetching issues from DTS API: ${JSON.stringify(params)}`);

    if (!this.dtsApiUrl) {
      throw new Error('DTS_API_URL is not configured');
    }

    try {
      const response = await fetch(this.dtsApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.dtsApiHeaders,
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error(`DTS API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      this.logger.log(`Fetched ${data?.result?.dataList?.length || 0} issues from DTS API`);
      
      return data;
    } catch (error) {
      this.logger.error(`Failed to fetch issues from DTS API: ${error.message}`);
      throw error;
    }
  }

  /**
   * 查询问题单数据
   * @param projectName 项目名称
   * @param startTime 开始时间(13位时间戳)
   * @param endTime 结束时间(13位时间戳)
   * @returns 问题单数据和总数
   */
  async queryIssues(
    projectName: string,
    startTime: number,
    endTime: number,
  ): Promise<{ total: number; data: any[] }> {
    // 获取项目ID
    const productId = this.getProjectId(projectName);
    if (!productId) {
      throw new Error(`Project not found: ${projectName}`);
    }

    // 构建查询参数
    const params: DTSQueryParams = {
      pageIndex: 1,
      pageSize: 1000,
      productId,
      startTime,
      endTime,
    };

    // 调用DTS API
    const response = await this.fetchIssues(params);

    // 提取数据并应用字段映射
    const total = response?.result?.total || 0;
    const rawData = response?.result?.dataList?.map(item => item.data) || [];
    
    // 应用字段映射
    const data = rawData.map(item => this.applyColumnMapping(item));

    return { total, data };
  }
}
