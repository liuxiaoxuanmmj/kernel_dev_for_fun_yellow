import api from './api';

export interface DTSQueryParams {
  productId: number;
  startTime: number; // 13位时间戳
  endTime: number; // 13位时间戳
}

export interface DTSIssueResponse {
  total: number;
  data: any[];
}

export interface DTSProject {
  name: string;
  id: number;
}

class DTSService {
  /**
   * 获取所有项目列表
   */
  async getProjects(): Promise<DTSProject[]> {
    const response = await api.get<DTSProject[]>('/dts/projects');
    return response.data;
  }

  /**
   * 查询问题单数据（单次查询，不超过3天）
   */
  async queryIssuesSingle(params: DTSQueryParams): Promise<DTSIssueResponse> {
    const response = await api.post<DTSIssueResponse>('/dts/issues', {
      productId: params.productId,
      startTime: params.startTime,
      endTime: params.endTime,
    });
    return response.data;
  }

  /**
   * 查询问题单数据（支持超过3天的时间范围，自动分割查询）
   * 默认查询半年内的数据
   */
  async queryIssues(params: DTSQueryParams): Promise<DTSIssueResponse> {
    const { productId, startTime, endTime } = params;

    // 计算时间范围（毫秒）
    const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000; // 3天的毫秒数
    const timeRange = endTime - startTime;

    // 如果时间范围不超过3天，直接查询
    if (timeRange <= THREE_DAYS_MS) {
      return await this.queryIssuesSingle(params);
    }

    // 分割时间范围，每段不超过3天
    const segments: Array<{ start: number; end: number }> = [];
    let currentStart = startTime;

    while (currentStart < endTime) {
      let currentEnd = Math.min(currentStart + THREE_DAYS_MS, endTime);
      segments.push({ start: currentStart, end: currentEnd });
      currentStart = currentEnd;
    }

    console.log(`查询时间范围分割为 ${segments.length} 段`);

    // 并发查询所有时间段
    const promises = segments.map(segment =>
      this.queryIssuesSingle({
        productId,
        startTime: segment.start,
        endTime: segment.end,
      })
    );

    const results = await Promise.all(promises);

    // 合并结果
    const allData: any[] = [];
    let totalCount = 0;

    results.forEach(result => {
      allData.push(...result.data);
      totalCount += result.total;
    });

    console.log(`合并完成，总数据量: ${totalCount}`);

    return {
      total: totalCount,
      data: allData,
    };
  }
}

export default new DTSService();
