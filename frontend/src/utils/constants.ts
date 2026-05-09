import type { BranchType, BranchStatus, ReviewStatus, ApprovalStatus, BuildStatus, TestStatus, MRType } from '../types'

export const BRANCH_TYPE_OPTIONS: { label: string; value: BranchType }[] = [
  { label: 'HIONE开发分支', value: 'HIONE_DEV' },
  { label: 'HIONE主线分支', value: 'HIONE_MAIN' },
  { label: '商业版分支', value: 'COMMERCIAL' },
  { label: '内部分支', value: 'INTERNAL' },
]

export const BRANCH_STATUS_OPTIONS: { label: string; value: BranchStatus }[] = [
  { label: '活跃', value: 'ACTIVE' },
  { label: '非活跃', value: 'INACTIVE' },
]

export const REVIEW_STATUS_OPTIONS: { label: string; value: ReviewStatus }[] = [
  { label: '主干待评审', value: 'PENDING' },
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
  { label: '主干小白鼠补丁集校验中', value: 'MOUSE_PATCHSET_CHECKING' },
  { label: '主干小白鼠补丁集校验通过', value: 'MOUSE_PATCHSET_CHECK_PASS' },
  { label: '主干小白鼠补丁集校验失败', value: 'MOUSE_PATCHSET_CHECK_FAIL' },
  { label: '主干小白鼠准出', value: 'MOUSE_WAIT_RELEASE' },
  { label: '主干小白鼠准出拒绝', value: 'MOUSE_RELEASE_REJECTED' },
  { label: '主干小白鼠准出通过', value: 'MOUSE_RELEASE_APPROVED' },
  { label: '主干小白鼠准出部分通过', value: 'MOUSE_RELEASE_PARTIAL_APPROVED' },
  { label: '商分待评审', value: 'COMMERCIAL_PENDING' },
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
  { label: '商分评审部分通过', value: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED' },
  { label: '商分小白鼠准出', value: 'COMMERCIAL_MOUSE_WAIT_RELEASE' },
  { label: '商分小白鼠准出拒绝', value: 'COMMERCIAL_MOUSE_RELEASE_REJECTED' },
  { label: '商分小白鼠准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_APPROVED' },
  { label: '商分小白鼠部分准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED' },
  { label: '已归档', value: 'ARCHIVED' },
]

// 商分评审状态选项（只包含商分相关状态）
export const COMMERCIAL_REVIEW_STATUS_OPTIONS: { label: string; value: ReviewStatus }[] = [
  { label: '商分待评审', value: 'COMMERCIAL_PENDING' },
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
  { label: '商分评审部分通过', value: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED' },
  { label: '商分小白鼠准出', value: 'COMMERCIAL_MOUSE_WAIT_RELEASE' },
  { label: '商分小白鼠准出拒绝', value: 'COMMERCIAL_MOUSE_RELEASE_REJECTED' },
  { label: '商分小白鼠准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_APPROVED' },
  { label: '商分小白鼠部分准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED' },
]

export const APPROVAL_STATUS_OPTIONS: { label: string; value: ApprovalStatus }[] = [
  { label: '待审批', value: 'PENDING' },
  { label: '已通过', value: 'APPROVED' },
  { label: '已拒绝', value: 'REJECTED' },
]

export const BUILD_STATUS_OPTIONS: { label: string; value: BuildStatus }[] = [
  { label: '待构建', value: 'PENDING' },
  { label: '构建中', value: 'BUILDING' },
  { label: '构建成功', value: 'SUCCESS' },
  { label: '构建失败', value: 'FAILED' },
]

export const TEST_STATUS_OPTIONS: { label: string; value: TestStatus }[] = [
  { label: '待测试', value: 'PENDING' },
  { label: '测试中', value: 'TESTING' },
  { label: '测试通过', value: 'PASSED' },
  { label: '测试失败', value: 'FAILED' },
]

export const IMPACT_FACTOR_OPTIONS: { label: string; value: string }[] = [
  { label: '功耗', value: 'POWER' },
  { label: '性能', value: 'PERFORMANCE' },
  { label: '安全性', value: 'SECURITY' },
  { label: '兼容性', value: 'COMPATIBILITY' },
  { label: '一致性', value: 'CONSISTENCY' },
]

// 测试类型一级分类选项
export const TEST_TYPE_LEVEL1_OPTIONS: { label: string; value: string }[] = [
  { label: '功能测试', value: 'FUNCTIONAL' },
  { label: '性能测试', value: 'PERFORMANCE' },
  { label: '稳定性测试', value: 'STABILITY' },
  { label: '兼容性测试', value: 'COMPATIBILITY' },
  { label: '可靠性测试', value: 'RELIABILITY' },
  { label: '安全测试', value: 'SECURITY' },
]

// 测试类型二级分类选项
export const TEST_TYPE_LEVEL2_OPTIONS: { label: string; value: string; level1: string }[] = [
  // 功能测试
  { label: '内核功能', value: 'KERNEL_FUNC', level1: 'FUNCTIONAL' },
  { label: '整机功能', value: 'SYSTEM_FUNC', level1: 'FUNCTIONAL' },
  // 性能测试
  { label: '微观性能', value: 'MICRO_PERF', level1: 'PERFORMANCE' },
  { label: '整机性能', value: 'SYSTEM_PERF', level1: 'PERFORMANCE' },
  // 稳定性测试
  { label: '内核压测', value: 'KERNEL_STABILITY', level1: 'STABILITY' },
  { label: '整机压测', value: 'SYSTEM_STABILITY', level1: 'STABILITY' },
  // 兼容性测试
  { label: '开源兼容测试', value: 'COMPAT_OPEN_SOURCE', level1: 'COMPATIBILITY' },
  { label: 'HM-KCTS', value: 'HMKCTS', level1: 'COMPATIBILITY' },
  { label: '应用兼容性', value: 'APP_COMPAT', level1: 'COMPATIBILITY' },
  // 可靠性测试
  { label: 'rHongmeng', value: 'RHONGMENG', level1: 'RELIABILITY' },
  // 安全测试
  { label: 'syzkaller', value: 'SYZKALLER', level1: 'SECURITY' },
  { label: 'dt-fuzz', value: 'DT_FUZZ', level1: 'SECURITY' },
  { label: 'trinity', value: 'TRINITY', level1: 'SECURITY' },
  { label: 'coccinelle', value: 'COCCINELLE', level1: 'SECURITY' },
]

// 测试类型三级分类选项（最细粒度）
export const TEST_TYPE_OPTIONS: { label: string; value: string; level2: string }[] = [
  // 功能测试 - 内核功能
  { label: '内存', value: 'KERNEL_FUNC_MEMORY', level2: 'KERNEL_FUNC' },
  { label: '存储', value: 'KERNEL_FUNC_STORAGE', level2: 'KERNEL_FUNC' },
  { label: '网络', value: 'KERNEL_FUNC_NETWORK', level2: 'KERNEL_FUNC' },
  { label: '驱动&驱动框架', value: 'KERNEL_FUNC_DRIVER', level2: 'KERNEL_FUNC' },
  { label: '调度', value: 'KERNEL_FUNC_SCHEDULE', level2: 'KERNEL_FUNC' },
  { label: '功耗', value: 'KERNEL_FUNC_POWER', level2: 'KERNEL_FUNC' },
  { label: 'DFX', value: 'KERNEL_FUNC_DFX', level2: 'KERNEL_FUNC' },
  { label: '安全', value: 'KERNEL_FUNC_SECURITY', level2: 'KERNEL_FUNC' },
  { label: '微核', value: 'KERNEL_FUNC_MICROKERNEL', level2: 'KERNEL_FUNC' },
  // 功能测试 - 整机功能
  { label: '通用', value: 'SYSTEM_FUNC_GENERAL', level2: 'SYSTEM_FUNC' },
  // 性能测试 - 微观性能
  { label: 'hmbenchmark', value: 'MICRO_PERF_HMBENCHMARK', level2: 'MICRO_PERF' },
  { label: 'musl-benchmark', value: 'MICRO_PERF_MUSL_BENCHMARK', level2: 'MICRO_PERF' },
  { label: 'lmbench', value: 'MICRO_PERF_LMBENCH', level2: 'MICRO_PERF' },
  { label: 'netperf', value: 'MICRO_PERF_NETPERF', level2: 'MICRO_PERF' },
  { label: 'fio', value: 'MICRO_PERF_FIO', level2: 'MICRO_PERF' },
  { label: 'fs-mark', value: 'MICRO_PERF_FS_MARK', level2: 'MICRO_PERF' },
  { label: 'iozone', value: 'MICRO_PERF_IOZONE', level2: 'MICRO_PERF' },
  { label: 'iperf', value: 'MICRO_PERF_IPERF', level2: 'MICRO_PERF' },
  { label: 'libmicro', value: 'MICRO_PERF_LIBMICRO', level2: 'MICRO_PERF' },
  { label: 'sysbench', value: 'MICRO_PERF_SYSBENCH', level2: 'MICRO_PERF' },
  { label: 'rt-tests', value: 'MICRO_PERF_RT_TESTS', level2: 'MICRO_PERF' },
  { label: 'mimalloc-bench-master', value: 'MICRO_PERF_MIMALLOC_BENCH', level2: 'MICRO_PERF' },
  { label: 'libc-bench', value: 'MICRO_PERF_LIBC_BENCH', level2: 'MICRO_PERF' },
  { label: '虚拟化微观性能', value: 'MICRO_PERF_VIRTUALIZATION', level2: 'MICRO_PERF' },
  // 性能测试 - 整机性能
  { label: '存储老化模型', value: 'SYSTEM_PERF_STORAGE_AGING', level2: 'SYSTEM_PERF' },
  { label: '长时重载模型', value: 'SYSTEM_PERF_LONG_RELOAD', level2: 'SYSTEM_PERF' },
  { label: '动态性能模型', value: 'SYSTEM_PERF_DYNAMIC', level2: 'SYSTEM_PERF' },
  { label: '静态性能模型', value: 'SYSTEM_PERF_STATIC', level2: 'SYSTEM_PERF' },
  { label: '内存底噪模型', value: 'SYSTEM_PERF_MEMORY_NOISE', level2: 'SYSTEM_PERF' },
  { label: '降负载模型', value: 'SYSTEM_PERF_LOAD_REDUCTION', level2: 'SYSTEM_PERF' },
  { label: '动态功耗模型', value: 'SYSTEM_PERF_POWER_DYNAMIC', level2: 'SYSTEM_PERF' },
  // 稳定性测试 - 内核压测
  { label: '存储一致性压测', value: 'KERNEL_STABILITY_STORAGE', level2: 'KERNEL_STABILITY' },
  { label: '全量白盒压测', value: 'KERNEL_STABILITY_WHITEBOX', level2: 'KERNEL_STABILITY' },
  { label: '内存专项压测', value: 'KERNEL_STABILITY_MEMORY', level2: 'KERNEL_STABILITY' },
  { label: '网络专项压测', value: 'KERNEL_STABILITY_NETWORK', level2: 'KERNEL_STABILITY' },
  { label: '驱动&驱动框架压测', value: 'KERNEL_STABILITY_DRIVER', level2: 'KERNEL_STABILITY' },
  { label: '调度专项压测', value: 'KERNEL_STABILITY_SCHEDULE', level2: 'KERNEL_STABILITY' },
  { label: '文件系统压测', value: 'KERNEL_STABILITY_FILESYSTEM', level2: 'KERNEL_STABILITY' },
  // 稳定性测试 - 整机压测
  { label: 'kingkong', value: 'SYSTEM_STABILITY_KINGKONG', level2: 'SYSTEM_STABILITY' },
  { label: 'MTBF', value: 'SYSTEM_STABILITY_MTBF', level2: 'SYSTEM_STABILITY' },
  { label: '开关机', value: 'SYSTEM_STABILITY_REBOOT', level2: 'SYSTEM_STABILITY' },
  { label: '休眠唤醒', value: 'SYSTEM_STABILITY_SLEEP_WAKE', level2: 'SYSTEM_STABILITY' },
  // 兼容性测试 - 开源兼容
  { label: 'XTS', value: 'COMPAT_OPEN_SOURCE_XTS', level2: 'COMPAT_OPEN_SOURCE' },
  { label: 'libc-test', value: 'COMPAT_OPEN_SOURCE_LIBC_TEST', level2: 'COMPAT_OPEN_SOURCE' },
  { label: 'VTS-ltp', value: 'COMPAT_OPEN_SOURCE_VTS_LTP', level2: 'COMPAT_OPEN_SOURCE' },
  // 兼容性测试 - HM-KCTS
  { label: '内存', value: 'HMKCTS_MEMORY', level2: 'HMKCTS' },
  { label: '存储', value: 'HMKCTS_STORAGE', level2: 'HMKCTS' },
  { label: '网络', value: 'HMKCTS_NETWORK', level2: 'HMKCTS' },
  { label: '驱动&驱动框架', value: 'HMKCTS_DRIVER', level2: 'HMKCTS' },
  { label: '调度', value: 'HMKCTS_SCHEDULE', level2: 'HMKCTS' },
  { label: '功耗', value: 'HMKCTS_POWER', level2: 'HMKCTS' },
  { label: 'DFX', value: 'HMKCTS_DFX', level2: 'HMKCTS' },
  { label: '安全', value: 'HMKCTS_SECURITY', level2: 'HMKCTS' },
  { label: '微核', value: 'HMKCTS_MICROKERNEL', level2: 'HMKCTS' },
  // 兼容性测试 - 应用兼容性
  { label: '东湖黑花闪测试', value: 'APP_COMPAT_DONGHU', level2: 'APP_COMPAT' },
  // 可靠性测试
  { label: '通用', value: 'RHONGMENG_GENERAL', level2: 'RHONGMENG' },
  // 安全测试 - syzkaller
  { label: 'hm-fuzz-test', value: 'SYZKALLER_HM_FUZZ_TEST', level2: 'SYZKALLER' },
  { label: 'hm-syzkaller', value: 'SYZKALLER_HM_SYZKALLER', level2: 'SYZKALLER' },
  // 安全测试 - dt-fuzz
  { label: '通用', value: 'DT_FUZZ_GENERAL', level2: 'DT_FUZZ' },
  // 安全测试 - trinity
  { label: '通用', value: 'TRINITY_GENERAL', level2: 'TRINITY' },
  // 安全测试 - coccinelle
  { label: '通用', value: 'COCCINELLE_GENERAL', level2: 'COCCINELLE' },
]

export const MR_TYPE_OPTIONS: { label: string; value: MRType }[] = [
  { label: '性能优化', value: 'PERFORMANCE_OPTIMIZATION' },
  { label: '功耗优化', value: 'POWER_OPTIMIZATION' },
  { label: '特性补齐', value: 'FEATURE_COMPLETION' },
  { label: '问题修复', value: 'BUGFIX' },
  { label: '其他', value: 'OTHER' },
]





export const STATUS_COLORS: Record<string, string> = {
  PENDING: 'blue',
  MOUSE_REVIEW_APPROVED: 'green',
  MOUSE_REVIEW_REJECTED: 'red',
  REVIEW_WITH_MOUSE_ONLY: 'orange',
  MOUSE_PATCHSET_CHECKING: 'orange',
  MOUSE_PATCHSET_CHECK_PASS: 'green',
  MOUSE_PATCHSET_CHECK_FAIL: 'red',
  MOUSE_WAIT_RELEASE: 'green',
  MOUSE_RELEASE_REJECTED: 'red',
  MOUSE_RELEASE_APPROVED: 'green',
  MOUSE_RELEASE_PARTIAL_APPROVED: 'orange',
  COMMERCIAL_PENDING: 'blue',
  COMMERCIAL_REVIEW_APPROVED: 'green',
  COMMERCIAL_REVIEW_REJECTED: 'red',
  COMMERCIAL_REVIEW_PARTIAL_APPROVED: 'orange',
  COMMERCIAL_MOUSE_WAIT_RELEASE: 'green',
  COMMERCIAL_MOUSE_RELEASE_REJECTED: 'red',
  COMMERCIAL_MOUSE_RELEASE_APPROVED: 'green',
  COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED: 'orange',
  ARCHIVED: 'default',
  BUILDING: 'orange',
  SUCCESS: 'green',
  FAILED: 'red',
  TESTING: 'orange',
  PASSED: 'green',
  ACTIVE: 'green',
  INACTIVE: 'default',
}
