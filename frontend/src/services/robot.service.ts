/**
 * Robot 压测任务服务
 * 调用后端 API 提交压测任务到 Robot Dispatcher
 */

export interface RobotTaskSubmitRequest {
  // 基础参数
  taskType: string;           // 测试类型: SYSTEM_STABILITY_KINGKONG / SYSTEM_STABILITY_REBOOT / KERNEL_STABILITY_MEMORY 等
  version: string;            // 版本名称
  deviceList: string[];       // 设备 SN 列表
  deviceType: 'local' | 'remote';  // 设备连接类型
  ipPort?: string;            // 远程设备时使用 (如 "192.168.1.100:5555")
  deviceModel?: string;       // 设备型号，如 HED-AL00
  clientIp?: string;          // 客户端 IP（用于本地设备的大网 IP）
  longestTime?: number;       // 测试时长（小时），默认 12
  testcaseId?: number;        // 测试用例 ID（用于写入 BaseTestResult）

  // 镜像参数
  imageResourceUrl?: string;
  sourcePath?: string;
  displayPath?: string;
  notFlash?: boolean;
  isUserImage?: boolean;

  // 监控器列表
  monitorList?: string[];
}

export interface RobotTaskSubmitResponse {
  success: boolean;
  task_id?: string;  // 数据库任务ID，用于前端查询任务状态
  message: string;
}

export type FuncUlistMode = 'all' | 'url' | 'custom';
export type VersionSystem = 'ohos' | 'hongmeng';
export type BuildType = 'debug' | 'release';
export type VersionBranch = 'hmcc' | 'hmdev';

export interface FuncTestConfig {
  taskType: 'SYSTEM_FUNC_GENERAL';
  version: string;
  versionSystem: VersionSystem;
  buildType: BuildType;
  versionBranch: VersionBranch;
  coderepoUrl: string;
  coderepoBranch: string;
  ulistMode: FuncUlistMode;
  ulistUrl?: string;
  ulistCustomCases?: string[];
  backlist?: string[];
  imageResourceUrl?: string;
  notFlash: boolean;
  longestTime: number;
  deviceList: string[];
  deviceType: 'local' | 'remote';
  deviceModel?: string;
  ipPort?: string;
  clientIp?: string;
  testcaseId?: number;
}

export interface FuncTaskSubmitResponse {
  success: boolean;
  task_id?: string;
  message: string;
  invalid_cases?: string[];
}

export interface ValidateTestcaseListResponse {
  valid_cases: string[];
  invalid_cases: string[];
}

/**
 * 整机稳定性压测子类型
 */
export const STABILITY_TEST_TYPES = [
  { key: 'SYSTEM_STABILITY_KINGKONG', title: 'KingKong 压测', desc: '整机稳定性压测', module: 'TerminalKingKongTest' },
  { key: 'SYSTEM_STABILITY_MTBF', title: 'MTBF 压测', desc: 'MTBF压测', module: 'TerminalMTBFTest' },
  { key: 'SYSTEM_STABILITY_REBOOT', title: 'Reboot 压测', desc: '开关机压测', module: 'TerminalRebootTest' },
  { key: 'SYSTEM_STABILITY_SLEEP_WAKE', title: '休眠唤醒压测', desc: '休眠唤醒压测', module: 'TerminalSleepWakeTest' },
] as const;

/**
 * 底层长稳压测子类型
 */
export const LONGRUN_TEST_TYPES = [
  { key: 'KERNEL_STABILITY_MEMORY', title: '内存压测', desc: '内存压力测试', module: 'MemStress' },
] as const;

/**
 * 整机功能测试子类型
 */
export const FUNC_TEST_TYPES = [
  { key: 'SYSTEM_FUNC_GENERAL', title: '整机功能测试', desc: '整机系统基础功能验证', module: 'TerminalFuncTest' },
] as const;

/**
 * 所有压测类型
 */
export const STRESS_TEST_TYPES = [
  ...STABILITY_TEST_TYPES,
  ...LONGRUN_TEST_TYPES,
] as const;

/**
 * 监控器定义
 */
export const MONITORS = [
  { key: 'common', title: '通用检查', desc: '通用检查项', interval: '-' },
  { key: 'battery', title: '电池电量', desc: '电池电量检测', interval: '60s' },
  { key: 'crash_files', title: '崩溃文件', desc: '崩溃文件收集', interval: '60s' },
  { key: 'top', title: 'Top 日志', desc: 'Top 日志收集', interval: '240s' },
  { key: 'hilog', title: 'HiLog', desc: 'HiLog 日志收集', interval: '30s' },
  { key: 'memory', title: '内存信息', desc: '内存信息收集', interval: '300s' },
  { key: 'dmesg_check', title: 'dmesg 检查', desc: 'dmesg 错误检查', interval: '60s' },
  { key: 'testcase_check', title: '用例检查', desc: '测试用例检查', interval: '300s' },
  { key: 'sleep_wake_check', title: '睡眠唤醒检查', desc: '睡眠唤醒检查', interval: '600s' },
  { key: 'memory_pressure', title: '内存压力', desc: '内存压力检测', interval: '300s' },
  { key: 'background_pressure', title: '后台压力', desc: '后台压力检测', interval: '300s' },
  { key: 'app_install_stress', title: 'APP 安装压测', desc: 'APP 安装压测', interval: '600s' },
  { key: 'stress_ng', title: 'stress-ng', desc: 'stress-ng 压测', interval: '180s' },
  { key: 'be_quiet', title: '静默监控', desc: '静默监控', interval: '-' },
  { key: 'forkall_log', title: 'ForkAll 日志', desc: 'ForkAll 日志收集', interval: '1800s' },
] as const;

/**
 * 默认监控器配置（根据测试类型）
 */
export const DEFAULT_MONITOR_MAP: Record<string, string[]> = {
  // 整机稳定性压测
  SYSTEM_STABILITY_KINGKONG: ['common', 'crash_files', 'top', 'hilog', 'memory', 'battery', 'dmesg_check', 'testcase_check', 'app_install_stress', 'memory_pressure'],
  SYSTEM_STABILITY_MTBF: ['common', 'crash_files', 'top', 'hilog', 'memory', 'battery', 'dmesg_check', 'testcase_check'],
  SYSTEM_STABILITY_REBOOT: ['common', 'crash_files', 'top', 'hilog', 'memory', 'battery', 'dmesg_check', 'testcase_check', 'be_quiet'],
  SYSTEM_STABILITY_SLEEP_WAKE: ['common', 'crash_files', 'top', 'hilog', 'memory', 'battery', 'dmesg_check', 'sleep_wake_check'],
  // 底层长稳压测
  KERNEL_STABILITY_MEMORY: ['common', 'hilog', 'memory', 'dmesg_check', 'mem_pressure_check'],
};

/**
 * 获取测试类型的默认监控器列表
 */
export function getDefaultMonitors(testType: string): string[] {
  return DEFAULT_MONITOR_MAP[testType] || ['common'];
}

/**
 * Robot 测试类型对应的用例信息映射
 * 
 * 说明：
 * - 每个 Robot 测试类型对应一个专属的测试用例
 * - 用例创建时按照 name/suiteName/prefix 创建
 * - 查询对应 ID 时用这个结构查询 TestCase 表
 * 
 * 映射关系：
 * - SYSTEM_STABILITY_KINGKONG -> kingkong/kingkong/robot
 * - SYSTEM_STABILITY_MTBF -> mtbf/mtbf/robot
 * - SYSTEM_STABILITY_REBOOT -> reboot/reboot/robot
 * - SYSTEM_STABILITY_SLEEP_WAKE -> sleepwake/sleepwake/robot
 * - KERNEL_STABILITY_MEMORY -> memstress/memstress/robot
 */
export const ROBOT_TESTCASE_INFO_MAP: Record<string, { name: string; suiteName: string; prefix: string }> = {
  // 整机稳定性压测
  SYSTEM_STABILITY_KINGKONG: { name: 'kingkong', suiteName: 'kingkong', prefix: 'robot' },
  SYSTEM_STABILITY_MTBF: { name: 'mtbf', suiteName: 'mtbf', prefix: 'robot' },
  SYSTEM_STABILITY_REBOOT: { name: 'reboot', suiteName: 'reboot', prefix: 'robot' },
  SYSTEM_STABILITY_SLEEP_WAKE: { name: 'sleepwake', suiteName: 'sleepwake', prefix: 'robot' },
  // 底层长稳压测
  KERNEL_STABILITY_MEMORY: { name: 'memstress', suiteName: 'memstress', prefix: 'robot' },
  // 整机功能测试
  SYSTEM_FUNC_GENERAL: { name: 'func', suiteName: 'func', prefix: 'robot' },
};

/**
 * 获取测试类型的用例信息
 */
export function getTestcaseInfo(testType: string): { name: string; suiteName: string; prefix: string } | null {
  return ROBOT_TESTCASE_INFO_MAP[testType] || null;
}

import api from './api.js';

/**
 * 提交 Robot 压测任务
 * timeout 设置为 120 秒，给后端充足的执行时间
 */
export async function submitRobotTask(taskData: RobotTaskSubmitRequest): Promise<RobotTaskSubmitResponse> {
  try {
    const response = await api.post('/robot/task/submit', taskData, {
      timeout: 120000,
    });
    return response.data;
  } catch (error: any) {
    console.error('[submitRobotTask] Error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message || `请求失败: ${error.response?.status}`,
    };
  }
}

export async function submitFuncTask(taskData: FuncTestConfig): Promise<FuncTaskSubmitResponse> {
  try {
    const response = await api.post('/robot/task/submit-func', taskData, {
      timeout: 120000,
    });
    return response.data;
  } catch (error: any) {
    console.error('[submitFuncTask] Error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message || `请求失败: ${error.response?.status}`,
    };
  }
}

export async function validateTestcaseList(testcaseNames: string[]): Promise<ValidateTestcaseListResponse> {
  try {
    const response = await api.post('/dispatcher/testcases/validate-list', { testcase_names: testcaseNames });
    return response.data;
  } catch (error: any) {
    console.error('[validateTestcaseList] Error:', error);
    return { valid_cases: [], invalid_cases: testcaseNames };
  }
}

/**
 * 获取测试类型名称
 */
export function getTestTypeName(key: string): string {
  const found = STRESS_TEST_TYPES.find(t => t.key === key) || FUNC_TEST_TYPES.find(t => t.key === key);
  return found?.title || key;
}

/**
 * 获取监控器名称
 */
export function getMonitorName(key: string): string {
  const found = MONITORS.find(m => m.key === key);
  return found?.title || key;
}

// 默认导出
export default {
  submitRobotTask,
  submitFuncTask,
  validateTestcaseList,
  getTestTypeName,
  getMonitorName,
  getDefaultMonitors,
  getTestcaseInfo,
}