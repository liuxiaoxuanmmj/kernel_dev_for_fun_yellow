import api from './api';

export interface DTSQueryParams {
  projectName: string;
  startTime: number; // 13位时间戳
  endTime: number; // 13位时间戳
  page?: number;
  pageSize?: number;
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
   * 查询问题单数据
   */
  async queryIssues(params: DTSQueryParams): Promise<DTSIssueResponse> {
    const response = await api.get<DTSIssueResponse>('/dts/issues', {
      params: {
        projectName: params.projectName,
        startTime: params.startTime,
        endTime: params.endTime,
        page: params.page,
        pageSize: params.pageSize,
      },
    });
    return response.data;
  }
}

export default new DTSService();
