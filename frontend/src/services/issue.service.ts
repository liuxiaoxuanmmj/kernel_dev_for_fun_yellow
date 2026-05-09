import api from './api';

export interface Issue {
  id: string; // BigInt序列化为字符串
  issueNumber: string;
  description: string;
  source: string;
  domain: string;
  severity: string;
  tags: string[];
  status: string;
  rVersion: string;
  bVersion: string;
  assignee: {
    email: string;
    username: string;
    displayName?: string;
  };
  pl?: {
    email: string;
    username: string;
    displayName?: string;
  };
  xm?: {
    email: string;
    username: string;
    displayName?: string;
  };
  plannedResolutionTime: string;
  criticalType?: string;
  impactScope: string;
  rootCause: string;
  progress?: string;
  fourElements?: string;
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
  bVersions?: string[];
  assignees?: string[];
  statuses?: string[];
  xms?: string[];
  pls?: string[];
  criticalType?: string;
  hideClosed?: boolean;
}

export interface IssueQueryResult {
  data: Issue[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IssueProgress {
  id: number;
  issueId: number;
  content: string;
  updatedBy: {
    email: string;
    username: string;
    displayName?: string;
  };
  createdAt: string;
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

  async getDomains(): Promise<string[]> {
    const response = await api.get('/issues/domains');
    return response.data;
  }

  async getUsers(rVersion?: string): Promise<{ email: string; username: string; displayName?: string }[]> {
    const response = await api.get('/issues/users', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async getXMUsers(rVersion?: string): Promise<{ email: string; username: string; displayName?: string }[]> {
    const response = await api.get('/issues/xm-users', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async getPLUsers(rVersion?: string): Promise<{ email: string; username: string; displayName?: string }[]> {
    const response = await api.get('/issues/pl-users', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async getIssueNumbers(rVersion?: string): Promise<string[]> {
    const response = await api.get('/issues/issue-numbers', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async getStatuses(rVersion?: string): Promise<string[]> {
    const response = await api.get('/issues/statuses', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async getBVersions(rVersion?: string): Promise<string[]> {
    const response = await api.get('/issues/b-versions', {
      params: rVersion ? { rVersion } : undefined,
    });
    return response.data;
  }

  async updateIssue(id: number, data: any): Promise<Issue> {
    const response = await api.put<Issue>(`/issues/${id}`, data);
    return response.data;
  }

  async createProgress(issueId: number, content: string): Promise<IssueProgress> {
    const response = await api.post<IssueProgress>(`/issues/${issueId}/progress`, {
      content,
    });
    return response.data;
  }

  async getProgress(issueId: number): Promise<IssueProgress[]> {
    const response = await api.get<IssueProgress[]>(`/issues/${issueId}/progress`);
    return response.data;
  }

  async deleteIssue(id: number): Promise<{ success: boolean; message: string }> {
    const response = await api.delete<{ success: boolean; message: string }>(`/issues/${id}`);
    return response.data;
  }

  async getVersions(): Promise<{ id: number; name: string; isActive: boolean }[]> {
    const response = await api.get('/issues/versions');
    return response.data;
  }

  async getLastSyncTime(): Promise<{ syncTime: string; message: string } | null> {
    const response = await api.get<{ syncTime: string; message: string } | null>('/issues/sync-time');
    return response.data;
  }

  async createIssue(data: {
    issueNumber: string;
    description: string;
    domain: string;
    rVersion: string;
    bVersion: string;
    assigneeId: string;
  plannedResolutionTime: string | null;
  }): Promise<Issue> {
    const response = await api.post<Issue>('/issues', data);
    return response.data;
  }
}

export default new IssueService();
