import api from './api';

interface CompatTestResult {
  id: string;
  syscallSupportId?: string;
  testCaseId?: string;
  deviceId?: string;
  assigneeId?: string;
  version?: string;
  architecture?: string;
  isSupported?: boolean;
  supportLevel?: string;
  differenceDesc?: string;
  syscallName?: string;
  module?: string;
  parameter?: string;
  parameterDesc?: string;
  parameterOption?: string;
  testCaseName?: string;
  deviceSn?: string;
  deviceName?: string;
  assigneeName?: string;
  actualResult?: string;
  expectResult?: string;
  logContent?: string;
  conclusion?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface QueryParams {
  page?: number;
  pageSize?: number;
  version?: string;
  architecture?: string;
  syscallName?: string;
  module?: string;
  isSupported?: string;
  supportLevel?: string;
  testCaseName?: string;
  deviceSn?: string;
  deviceName?: string;
  assigneeName?: string;
  conclusion?: string;
}

const compatTestResultService = {
  query: async (params: QueryParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.pageSize) searchParams.append('pageSize', params.pageSize.toString());
    if (params.version) searchParams.append('version', params.version);
    if (params.architecture) searchParams.append('architecture', params.architecture);
    if (params.syscallName) searchParams.append('syscallName', params.syscallName);
    if (params.module) searchParams.append('module', params.module);
    if (params.isSupported) searchParams.append('isSupported', params.isSupported);
    if (params.supportLevel) searchParams.append('supportLevel', params.supportLevel);
    if (params.testCaseName) searchParams.append('testCaseName', params.testCaseName);
    if (params.deviceSn) searchParams.append('deviceSn', params.deviceSn);
    if (params.deviceName) searchParams.append('deviceName', params.deviceName);
    if (params.assigneeName) searchParams.append('assigneeName', params.assigneeName);
    if (params.conclusion) searchParams.append('conclusion', params.conclusion);

    const response = await api.get(`/compat-test-result?${searchParams.toString()}`);
    return response.data;
  },

  getStatistics: async (params: QueryParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.version) searchParams.append('version', params.version);
    if (params.architecture) searchParams.append('architecture', params.architecture);
    if (params.syscallName) searchParams.append('syscallName', params.syscallName);
    if (params.module) searchParams.append('module', params.module);

    const response = await api.get(`/compat-test-result/statistics?${searchParams.toString()}`);
    return response.data;
  },

  getVersions: async () => {
    const response = await api.get('/compat-test-result/versions');
    return response.data;
  },

  getArchitectures: async () => {
    const response = await api.get('/compat-test-result/architectures');
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/compat-test-result/${id}`);
    return response.data;
  },

  create: async (data: CompatTestResult) => {
    const response = await api.post('/compat-test-result', data);
    return response.data;
  },

  update: async (id: string, data: CompatTestResult) => {
    const response = await api.put(`/compat-test-result/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/compat-test-result/${id}`);
    return response.data;
  },
};

export default compatTestResultService;
export type { CompatTestResult, QueryParams };