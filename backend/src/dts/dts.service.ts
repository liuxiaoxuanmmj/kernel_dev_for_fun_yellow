import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import * as https from 'node:https';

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
      try {
        const projectIdMapArray = JSON.parse(projectIdMapStr);
        if (Array.isArray(projectIdMapArray)) {
          // JSON数组格式: [{"id": "10001", "name": "版本demo1.0"}, ...]
          projectIdMapArray.forEach((item: any) => {
            if (item && item.name && item.id) {
              this.dtsProjectIdMap.set(item.name, parseInt(item.id, 10));
            }
          });
        } else {
          this.logger.warn('DTS_PROJECT_ID_MAP must be a JSON array format, e.g., [{"id": "10001", "name": "版本demo1.0"}]');
        }
      } catch (error) {
        this.logger.warn('Failed to parse DTS_PROJECT_ID_MAP as JSON array. Expected format: [{"id": "10001", "name": "版本demo1.0"}]');
      }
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
   * 获取所有项目列表（从数据库Version表获取）
   * @returns 项目列表
   */
  async getAllProjects(): Promise<Array<{ name: string; id: number }>> {
    const versions = await this.prisma.version.findMany({
      where: { isActive: true },
      select: { id: true, version: true }
    });
    
    return versions.map(v => ({
      id: v.id,
      name: v.version
    }));
  }

  /**
   * 获取项目ID（从数据库Version表获取）
   * @param projectName 项目名称
   * @returns 项目ID,如果不存在返回null
   */
  async getProjectId(projectName: string): Promise<number | null> {
    const version = await this.prisma.version.findFirst({
      where: { version: projectName, isActive: true },
      select: { id: true }
    });
    
    return version?.id || null;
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
   * @param versionType 版本类型（决定提取哪个API字段作为version）
   * @returns 映射后的数据
   */
  private applyColumnMapping(data: any, versionType?: string | null): any {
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

    // 根据versionType动态添加version字段
    // versionType决定提取哪个API字段：sProdRNoName/sProdCNoName/sProdBNoName
    if (!mappedData.version && versionType) {
      // versionType本身就是字段名
      if (data.hasOwnProperty(versionType) && data[versionType] && data[versionType].trim() !== '') {
        mappedData.version = data[versionType];
      }
    }

    // 提取影响版本字段：从bizLog.businessLog中查找"影响产品"字段
    if (data.bizLog && data.bizLog.businessLog && Array.isArray(data.bizLog.businessLog)) {
      for (const logItem of data.bizLog.businessLog) {
        if (logItem.fieldNameCn === '影响产品') {
          const newVal = logItem.newVal;
          if (newVal && newVal.trim() !== '' && newVal.trim().toUpperCase() !== 'NA') {
            // 分割版本字符串，支持多种分隔符：逗号（中英文）、分号（中英文）、空格、制表符、换行符
            const versions = newVal
              .trim()
              .split(/[,，;；\s\t\n\r]+/)
              .map((part: string) => part.trim())
              .filter((part: string) => part !== '' && part.toUpperCase() !== 'NA');
            if (versions.length > 0) {
              mappedData.affectedVersions = versions;
            }
          }
          break;
        }
      }
    }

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
      // 创建 HTTPS agent 以跳过 SSL 验证
      const httpsAgent = new https.Agent({
        rejectUnauthorized: false,
      });

      const config: AxiosRequestConfig = {
        method: 'POST',
        url: this.dtsApiUrl,
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*',
          ...this.dtsApiHeaders,
        },
        data: params,
        httpsAgent,
        timeout: 30000, // 30秒超时
        // 明确禁用代理，直接连接目标服务器
        proxy: false,
      };

      const response = await axios(config);

      if (typeof response.data === 'string') {
        try {
          response.data = JSON.parse(response.data);
        } catch (parseError) {
          this.logger.error(`Failed to parse response as JSON: ${parseError.message}`);
          throw new Error('Invalid JSON response from DTS API');
        }
      }

      this.logger.log(`Fetched ${response.data?.result?.dataList?.length || 0} issue from DTS API`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch issues from DTS API: ${error.message}`);
      throw error;
    }
  }

  /**
   * 查询问题单数据
   * @param productId 项目ID
   * @param startTime 开始时间(13位时间戳)
   * @param endTime 结束时间(13位时间戳)
   * @returns 问题单数据和总数
   */
  async queryIssues(
    productId: number,
    startTime: number,
    endTime: number,
  ): Promise<{ total: number; data: any[] }> {
    // 构建查询参数
    const params: DTSQueryParams = {
      pageIndex: 1,
      pageSize: 500,
      productId,
      startTime,
      endTime,
    };

    // 调用DTS API
    const response = await this.fetchIssues(params);

    // 提取数据
    const total = response?.result?.total || 0;
    const rawData = response?.result?.dataList?.map(item => item.data) || [];

    // 通过flowLog过滤数据
    const filteredData = await this.filterByFlowLog(rawData);

    // 查询Version表获取versionType（productId对应Version.id）
    const version = await this.prisma.version.findUnique({
      where: { id: productId },
      select: { versionType: true }
    });

    // 应用字段映射（传入versionType）
    const data = filteredData.map(item => this.applyColumnMapping(item, version?.versionType));

    return { total, data };
  }

  /**
   * 通过flowLog过滤数据
   * @param rawData 原始数据数组
   * @returns 过滤后的数据数组
   */
  private async filterByFlowLog(rawData: any[]): Promise<any[]> {
    // 获取User表中所有已存在的用户ID
    const existingUserIds = await this.getExistingUserIds();
    // 获取Issue表中所有已存在的issueNumber
    const existingIssueNumbers = await this.getExistingIssueNumbers();
    
    const filteredData: any[] = [];
    
    for (const item of rawData) {
      let matched = false;
      
      // 检查flowLog字段是否存在
      if (item.flowLog && Array.isArray(item.flowLog)) {
        // 倒序遍历flowLog，找到最后一个匹配项（倒序后的第一个）
        const reversedFlowLog = [...item.flowLog].reverse();
        for (const flowItem of reversedFlowLog) {
          const taskLog = flowItem.taskLog;
          if (!taskLog) continue;
          
          // 提取匹配ID
          const matchId = this.extractMatchId(taskLog);
          if (matchId) {
            // 验证用户ID是否存在
            if (existingUserIds.has(matchId)) {
              matched = true;
              item.matchedUserId = matchId; // 保存匹配的用户ID
              break; // 找到最后一个匹配项即可退出
            }
          }
        }
      }
      
      // 如果flowLog没有匹配，尝试通过creator字段匹配
      if (!matched && item.creator) {
        // creator格式：角色名+空格+issueNumber
        const parts = item.creator.split(' ');
        if (parts.length >= 2) {
          // 获取最后一部分作为issueNumber
          const issueNumber = parts[parts.length - 1];
          // 判断issueNumber是否在Issue表中已存在
          if (existingIssueNumbers.has(issueNumber)) {
            matched = true;
            item.matchedUserId = issueNumber;
          }
        }
      }
      
      if (matched) {
        filteredData.push(item);
      }
    }
    
    return filteredData;
  }

  /**
   * 从taskLog中提取匹配ID
   * @param taskLog 任务日志内容
   * @returns 匹配ID或null
   */
  private extractMatchId(taskLog: string): string | null {
    // 正则匹配: "MO人员实施修改,处理人:XXX YYY,"
    // 提取YYY部分作为匹配ID
    const pattern = /MO人员实施修改,处理人:[^,]+\s([^,]+),/;
    const match = taskLog.match(pattern);
    return match ? match[1].trim() : null;
  }

  /**
   * 获取User表中所有已存在的用户ID
   * @returns 用户ID集合
   */
  private async getExistingUserIds(): Promise<Set<string>> {
    const users = await this.prisma.user.findMany({
      select: { id: true }
    });
    return new Set(users.map(u => u.id));
  }

  /**
   * 获取Issue表中所有已存在的issueNumber
   * @returns issueNumber集合
   */
  private async getExistingIssueNumbers(): Promise<Set<string>> {
    const issues = await this.prisma.issue.findMany({
      select: { issueNumber: true }
    });
    return new Set(issues.map(i => i.issueNumber));
  }
}
