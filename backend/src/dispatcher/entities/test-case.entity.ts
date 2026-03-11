// 测试类型枚举
type TestType =
  | 'CIDE'
  | 'CONSIST'
  | 'LONG_RUN'
  | 'MICRO_PERF'
  | 'SYSTEM_FUNC'
  | 'SYSTEM_STABILITY'
  | 'SYSTEM_PERF'
  | 'COMPATIBILITY'
  | 'FUZZING'
  | 'MODULE';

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
