import api from './api';

export interface Issue {
  id: number;
  issueNumber: string;
  description: string;
  domain: string;
  severity: string;
  tags: string[];
  status: string;
  version: string;
  assignee: {
    email: string;
    username: string;
    displayName?: string;
  };
  pl: {
    email: string;
    username: string;
    displayName?: string;
  };
  xm: {
    email: string;
    username: string;
    displayName?: string;
  };
  plannedResolutionTime: string;
  criticalType?: string;
  impactScope: string;
  rootCause: string;
  progress?: string;
  parentNo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IssueQueryParams {
  versionId?: number;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  issueNumbers?: string[];
  domains?: string[];
  tags?: string[];
  severities?: string[];
  versions?: string[];
  assignees?: string[];
  statuses?: string[];
  xms?: string[];
  pls?: string[];
  criticalType?: string;
}

export interface IssueQueryResult {
  data: Issue[];
  total: number;
  page: number;
  pageSize: number;
}

class IssueService {
  async queryIssues(params: IssueQueryParams): Promise<IssueQueryResult> {
    const response = await api.get<IssueQueryResult>('/issues', {
      params,
      paramsSerializer: {
        indexes: null // 使用bracket notation: domains[]=value1&domains[]=value2
      }
    });
    return response.data;
  }

  async getIssueById(id: string): Promise<Issue> {
    const response = await api.get<Issue>(`/issues/${id}`);
    return response.data;
  }

  async getTags(): Promise<{ id: number; name: string; description?: string }[]> {
    const response = await api.get('/issues/tags');
    return response.data;
  }

  async getUsers(): Promise<{ email: string; username: string; displayName?: string }[]> {
    const response = await api.get('/issues/users');
    return response.data;
  }

  async getXMUsers(): Promise<{ email: string; username: string; displayName?: string }[]> {
    const response = await api.get('/issues/xm-users');
    return response.data;
  }

  async updateIssue(id: number, data: any): Promise<Issue> {
    const response = await api.put<Issue>(`/issues/${id}`, data);
    return response.data;
  }
}

export default new IssueService();
