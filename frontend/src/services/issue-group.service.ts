import api from './api';

export interface CreateIssueGroupDto {
  issueNumber: string;
  problemVersion: string;
  reviewConclusion?: string;
  reviewTime?: string;
  isWarning?: boolean;
  legacyIssue?: string;
}

export interface UpdateIssueGroupDto {
  field: string;
  value: any;
}

export interface IssueGroupRecord {
  id: string;
  familyId: number;  // 新增：群组标识ID
  issueNumber: string;
  problemVersion: string;
  reviewConclusion?: string;
  reviewTime?: string;
  isWarning?: boolean;
  legacyIssue?: string;
  operationRecords?: OperationRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface OperationRecord {
  userId: string;
  userName: string;
  operationTime: string;
  fieldName: string;
  oldValue: any;
  newValue: any;
}

export interface GenerateMockDto {
  issueCount?: number;
  groupCount?: number;
  overwrite?: boolean;
}

const issueGroupService = {
  create: async (data: CreateIssueGroupDto): Promise<IssueGroupRecord> => {
    const response = await api.post('/issue-group', data);
    return response.data;
  },

  updateField: async (id: string, data: UpdateIssueGroupDto): Promise<IssueGroupRecord> => {
    const response = await api.put(`/issue-group/${id}`, data);
    return response.data;
  },

  getRecordsByFamily: async (issueGroupId: string): Promise<{ data: IssueGroupRecord[]; total: number }> => {
    const response = await api.get(`/issue-group?family=${issueGroupId}`);
    return response.data;
  },

  generateMock: async (data: GenerateMockDto): Promise<any> => {
    const response = await api.post('/issue-group/mock', data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/issue-group/${id}`);
  },
};

export default issueGroupService;
