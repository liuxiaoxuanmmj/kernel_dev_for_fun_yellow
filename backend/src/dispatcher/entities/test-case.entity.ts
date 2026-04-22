// 测试类型枚举 - 对应二级分类
type TestType =
  | 'KERNEL_FUNC_MEMORY'
  | 'KERNEL_FUNC_STORAGE'
  | 'KERNEL_FUNC_NETWORK'
  | 'KERNEL_FUNC_DRIVER'
  | 'KERNEL_FUNC_SCHEDULE'
  | 'KERNEL_FUNC_POWER'
  | 'KERNEL_FUNC_DFX'
  | 'KERNEL_FUNC_SECURITY'
  | 'KERNEL_FUNC_MICROKERNEL'
  | 'SYSTEM_FUNC'
  | 'MICRO_PERF'
  | 'SYSTEM_PERF'
  | 'KERNEL_STABILITY'
  | 'SYSTEM_STABILITY'
  | 'COMPAT_OPEN_SOURCE'
  | 'HMKCTS'
  | 'APP_COMPAT'
  | 'RHONGMENG'
  | 'SYZKALLER'
  | 'DT_FUZZ'
  | 'TRINITY'
  | 'COCCINELLE';

export class TestCaseEntity {
  id: number;
  name: string;
  suiteName: string;
  description?: string;
  cidaId?: string;
  level?: string;
  location?: string;
  timeout?: string;
  owner?: string;
  auto: boolean;
  syncAt?: Date;
  testType: TestType;
  command?: string;
  commandArgs?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<TestCaseEntity>) {
    Object.assign(this, data);
  }
}
