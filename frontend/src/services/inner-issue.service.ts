import api from './api';

interface InnerIssueTracking {
  id: string;
  handlerName?: string;
  expectedTime?: string;
  relatedUrl?: string;
  issueAbstract?: string;
  status?: string;
  remark?: string;
}

interface InnerIssueItem {
  id: string;
  task?: string | null;
  version: string;
  deviceType: string;
  sn: string;
  testcaseId: string;
  testsuite: string;
  testcase: string;
  log?: string;
  startTime?: string;
  testTime?: number;
  poweroffTimes?: number;
  result?: string;
  conclusion?: string;
  issueType?: string;
  dts?: string;
  module: string;
  innerIssueTrackings: InnerIssueTracking[];
}

interface QueryParams {
  page?: number;
  pageSize?: number;
  task?: string;
  version?: string;
  deviceType?: string;
  sn?: string;
  result?: string;
  issueType?: string;
  testsuite?: string;
  testcase?: string;
}

const innerIssueService = {
  query: async (params: QueryParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.pageSize) searchParams.append('pageSize', params.pageSize.toString());
    if (params.task) searchParams.append('task', params.task);
    if (params.version) searchParams.append('version', params.version);
    if (params.deviceType) searchParams.append('deviceType', params.deviceType);
    if (params.sn) searchParams.append('sn', params.sn);
    if (params.result) searchParams.append('result', params.result);
    if (params.issueType) searchParams.append('issueType', params.issueType);
    if (params.testsuite) searchParams.append('testsuite', params.testsuite);
    if (params.testcase) searchParams.append('testcase', params.testcase);

    const response = await api.get(`/base-test-results?${searchParams.toString()}`);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/base-test-results/${id}`);
    return response.data;
  },

  getAllVersions: async () => {
    const response = await api.get('/base-test-results/versions');
    return response.data;
  },

  getAllDeviceTypes: async () => {
    const response = await api.get('/base-test-results/device-types');
    return response.data;
  },

  getAllResults: async () => {
    const response = await api.get('/base-test-results/results');
    return response.data;
  },

  getAllIssueTypes: async () => {
    const response = await api.get('/base-test-results/issue-types');
    return response.data;
  },

  getAllTestsuites: async () => {
    const response = await api.get('/base-test-results/testsuites');
    return response.data;
  },

  getAllModules: async () => {
    const response = await api.get('/base-test-results/modules');
    return response.data;
  },
};

export default innerIssueService;
export type { InnerIssueItem, InnerIssueTracking, QueryParams };