import api from './api';

interface InnerIssueTracking {
  id: string;
  handlerName?: string;
  expectedTime?: string;
  relatedUrl?: string;
  issueAbstract?: string;
  status?: string;
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface TestCaseInfo {
  name: string;
  suiteName: string;
  prefix?: string;
  description?: string;
  cidaId?: string;
  level?: string;
  location?: string;
  timeout?: string;
  owner?: string;
  auto: boolean;
  testType: string;
  command?: string;
  commandArgs?: string;
  syncAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface DeviceInfo {
  executor: string;
  status: string;
  assetCode: string;
  deviceName: string;
  deviceModel: string;
  cpu: string;
  ram: string;
  rom: string;
  storageDevice?: string;
  ohosVersion?: string;
  internalVersion?: string;
  batteryLevel: number;
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface TaskInfo {
  taskId: string;
  taskName?: string;
  versionAlias?: string;
  versionType?: string;
  creatorId?: string;
  creatorName?: string;
  createdBy?: string;
  taskSource?: string;
  scheduleDate?: string;
  status: string;
  message?: string;
  isLocal: boolean;
  testType?: string;
  startedAt?: string;
  constructionId?: string;
  flashVersion?: string;
  logLink?: string;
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
  testCase?: TestCaseInfo | null;
  deviceInfo?: DeviceInfo | null;
  taskInfo?: TaskInfo | null;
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
  issueAbstract?: string;
  log?: string;
  handlerName?: string;
  expectedTime?: string;
  expectedTimeStart?: string;
  expectedTimeEnd?: string;
  status?: string;
  relatedUrl?: string;
  remark?: string;
  // BaseTestResult 扩展字段搜索
  btr_startTime?: string;
  btr_testTime?: string;
  btr_poweroffTimes?: string;
  btr_result?: string;
  btr_conclusion?: string;
  btr_issueType?: string;
  btr_dts?: string;
  btr_module?: string;
  // TestCase 关联字段搜索
  tc_name?: string;
  tc_suiteName?: string;
  tc_prefix?: string;
  tc_description?: string;
  tc_cidaId?: string;
  tc_level?: string;
  tc_location?: string;
  tc_timeout?: string;
  tc_owner?: string;
  tc_auto?: string;
  tc_syncAt?: string;
  tc_testType?: string;
  tc_command?: string;
  tc_commandArgs?: string;
  // Device 关联字段搜索
  dv_executor?: string;
  dv_status?: string;
  dv_assetCode?: string;
  dv_deviceName?: string;
  dv_deviceModel?: string;
  dv_cpu?: string;
  dv_ram?: string;
  dv_rom?: string;
  dv_storageDevice?: string;
  dv_ohosVersion?: string;
  dv_internalVersion?: string;
  dv_batteryLevel?: string;
  dv_remark?: string;
  // TaskStatus 关联字段搜索
  ts_taskId?: string;
  ts_taskName?: string;
  ts_versionAlias?: string;
  ts_versionType?: string;
  ts_creatorId?: string;
  ts_creatorName?: string;
  ts_createdBy?: string;
  ts_taskSource?: string;
  ts_scheduleDate?: string;
  ts_status?: string;
  ts_message?: string;
  ts_isLocal?: string;
  ts_testType?: string;
  ts_startedAt?: string;
  ts_constructionId?: string;
  ts_flashVersion?: string;
  ts_logLink?: string;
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
    if (params.issueAbstract) searchParams.append('issueAbstract', params.issueAbstract);
    if (params.log) searchParams.append('log', params.log);
    if (params.handlerName) searchParams.append('handlerName', params.handlerName);
    if (params.expectedTime) searchParams.append('expectedTime', params.expectedTime);
    if (params.expectedTimeStart) searchParams.append('expectedTimeStart', params.expectedTimeStart);
    if (params.expectedTimeEnd) searchParams.append('expectedTimeEnd', params.expectedTimeEnd);
    if (params.status) searchParams.append('status', params.status);
    if (params.relatedUrl) searchParams.append('relatedUrl', params.relatedUrl);
    if (params.remark) searchParams.append('remark', params.remark);
    // BaseTestResult 扩展字段搜索
    if (params.btr_startTime) searchParams.append('btr_startTime', params.btr_startTime);
    if (params.btr_testTime) searchParams.append('btr_testTime', params.btr_testTime);
    if (params.btr_poweroffTimes) searchParams.append('btr_poweroffTimes', params.btr_poweroffTimes);
    if (params.btr_result) searchParams.append('btr_result', params.btr_result);
    if (params.btr_conclusion) searchParams.append('btr_conclusion', params.btr_conclusion);
    if (params.btr_issueType) searchParams.append('btr_issueType', params.btr_issueType);
    if (params.btr_dts) searchParams.append('btr_dts', params.btr_dts);
    if (params.btr_module) searchParams.append('btr_module', params.btr_module);
    // TestCase 关联字段搜索
    if (params.tc_name) searchParams.append('tc_name', params.tc_name);
    if (params.tc_suiteName) searchParams.append('tc_suiteName', params.tc_suiteName);
    if (params.tc_prefix) searchParams.append('tc_prefix', params.tc_prefix);
    if (params.tc_description) searchParams.append('tc_description', params.tc_description);
    if (params.tc_cidaId) searchParams.append('tc_cidaId', params.tc_cidaId);
    if (params.tc_level) searchParams.append('tc_level', params.tc_level);
    if (params.tc_location) searchParams.append('tc_location', params.tc_location);
    if (params.tc_timeout) searchParams.append('tc_timeout', params.tc_timeout);
    if (params.tc_owner) searchParams.append('tc_owner', params.tc_owner);
    if (params.tc_auto) searchParams.append('tc_auto', params.tc_auto);
    if (params.tc_syncAt) searchParams.append('tc_syncAt', params.tc_syncAt);
    if (params.tc_testType) searchParams.append('tc_testType', params.tc_testType);
    if (params.tc_command) searchParams.append('tc_command', params.tc_command);
    if (params.tc_commandArgs) searchParams.append('tc_commandArgs', params.tc_commandArgs);
    // Device 关联字段搜索
    if (params.dv_executor) searchParams.append('dv_executor', params.dv_executor);
    if (params.dv_status) searchParams.append('dv_status', params.dv_status);
    if (params.dv_assetCode) searchParams.append('dv_assetCode', params.dv_assetCode);
    if (params.dv_deviceName) searchParams.append('dv_deviceName', params.dv_deviceName);
    if (params.dv_deviceModel) searchParams.append('dv_deviceModel', params.dv_deviceModel);
    if (params.dv_cpu) searchParams.append('dv_cpu', params.dv_cpu);
    if (params.dv_ram) searchParams.append('dv_ram', params.dv_ram);
    if (params.dv_rom) searchParams.append('dv_rom', params.dv_rom);
    if (params.dv_storageDevice) searchParams.append('dv_storageDevice', params.dv_storageDevice);
    if (params.dv_ohosVersion) searchParams.append('dv_ohosVersion', params.dv_ohosVersion);
    if (params.dv_internalVersion) searchParams.append('dv_internalVersion', params.dv_internalVersion);
    if (params.dv_batteryLevel) searchParams.append('dv_batteryLevel', params.dv_batteryLevel);
    if (params.dv_remark) searchParams.append('dv_remark', params.dv_remark);
    // TaskStatus 关联字段搜索
    if (params.ts_taskId) searchParams.append('ts_taskId', params.ts_taskId);
    if (params.ts_taskName) searchParams.append('ts_taskName', params.ts_taskName);
    if (params.ts_versionAlias) searchParams.append('ts_versionAlias', params.ts_versionAlias);
    if (params.ts_versionType) searchParams.append('ts_versionType', params.ts_versionType);
    if (params.ts_creatorId) searchParams.append('ts_creatorId', params.ts_creatorId);
    if (params.ts_creatorName) searchParams.append('ts_creatorName', params.ts_creatorName);
    if (params.ts_createdBy) searchParams.append('ts_createdBy', params.ts_createdBy);
    if (params.ts_taskSource) searchParams.append('ts_taskSource', params.ts_taskSource);
    if (params.ts_scheduleDate) searchParams.append('ts_scheduleDate', params.ts_scheduleDate);
    if (params.ts_status) searchParams.append('ts_status', params.ts_status);
    if (params.ts_message) searchParams.append('ts_message', params.ts_message);
    if (params.ts_isLocal) searchParams.append('ts_isLocal', params.ts_isLocal);
    if (params.ts_testType) searchParams.append('ts_testType', params.ts_testType);
    if (params.ts_startedAt) searchParams.append('ts_startedAt', params.ts_startedAt);
    if (params.ts_constructionId) searchParams.append('ts_constructionId', params.ts_constructionId);
    if (params.ts_flashVersion) searchParams.append('ts_flashVersion', params.ts_flashVersion);
    if (params.ts_logLink) searchParams.append('ts_logLink', params.ts_logLink);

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
export type { InnerIssueItem, InnerIssueTracking, QueryParams, TestCaseInfo, DeviceInfo, TaskInfo };