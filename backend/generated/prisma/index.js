
Object.defineProperty(exports, "__esModule", { value: true });

const {
  PrismaClientKnownRequestError,
  PrismaClientUnknownRequestError,
  PrismaClientRustPanicError,
  PrismaClientInitializationError,
  PrismaClientValidationError,
  NotFoundError,
  getPrismaClient,
  sqltag,
  empty,
  join,
  raw,
  Decimal,
  Debug,
  objectEnumValues,
  makeStrictEnum,
  Extensions,
  warnOnce,
  defineDmmfProperty,
  Public,
  getRuntime
} = require('./runtime/library.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.11.0
 * Query Engine version: efd2449663b3d73d637ea1fd226bafbcf45b3102
 */
Prisma.prismaVersion = {
  client: "5.11.0",
  engine: "efd2449663b3d73d637ea1fd226bafbcf45b3102"
}

Prisma.PrismaClientKnownRequestError = PrismaClientKnownRequestError;
Prisma.PrismaClientUnknownRequestError = PrismaClientUnknownRequestError
Prisma.PrismaClientRustPanicError = PrismaClientRustPanicError
Prisma.PrismaClientInitializationError = PrismaClientInitializationError
Prisma.PrismaClientValidationError = PrismaClientValidationError
Prisma.NotFoundError = NotFoundError
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = sqltag
Prisma.empty = empty
Prisma.join = join
Prisma.raw = raw
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = Extensions.getExtensionContext
Prisma.defineExtension = Extensions.defineExtension

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}


  const path = require('path')

/**
 * Enums
 */
exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  ReadUncommitted: 'ReadUncommitted',
  ReadCommitted: 'ReadCommitted',
  RepeatableRead: 'RepeatableRead',
  Serializable: 'Serializable'
});

exports.Prisma.ApprovalRecordScalarFieldEnum = {
  id: 'id',
  mrRecordId: 'mrRecordId',
  reviewRecordId: 'reviewRecordId',
  approverId: 'approverId',
  status: 'status',
  comments: 'comments',
  createdAt: 'createdAt'
};

exports.Prisma.AuditLogScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  action: 'action',
  details: 'details',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  createdAt: 'createdAt'
};

exports.Prisma.BuildTaskScalarFieldEnum = {
  id: 'id',
  mrRecordId: 'mrRecordId',
  buildType: 'buildType',
  status: 'status',
  buildUrl: 'buildUrl',
  createdBy: 'createdBy',
  createdAt: 'createdAt'
};

exports.Prisma.ReviewBranchScalarFieldEnum = {
  id: 'id',
  name: 'name',
  type: 'type',
  status: 'status',
  description: 'description',
  pmOwnerId: 'pmOwnerId',
  wikiUrl: 'wikiUrl',
  createdAt: 'createdAt'
};

exports.Prisma.MRRecordScalarFieldEnum = {
  id: 'id',
  ar_or_dts_Numbers: 'ar_or_dts_Numbers',
  projectId: 'projectId',
  description: 'description',
  mrUrl: 'mrUrl',
  mrType: 'mrType',
  selfTestResult: 'selfTestResult',
  problemType: 'problemType',
  impactFactors: 'impactFactors',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  plannedReviewDate: 'plannedReviewDate',
  reviewStatus: 'reviewStatus',
  reviewType: 'reviewType'
};

exports.Prisma.ProjectScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  createdAt: 'createdAt'
};

exports.Prisma.ReviewRecordScalarFieldEnum = {
  id: 'id',
  mrRecordId: 'mrRecordId',
  branchId: 'branchId',
  reviewerId: 'reviewerId',
  status: 'status',
  reviewTime: 'reviewTime',
  content: 'content',
  createdAt: 'createdAt'
};

exports.Prisma.TestResultScalarFieldEnum = {
  id: 'id',
  mrRecordId: 'mrRecordId',
  testType: 'testType',
  status: 'status',
  testUrl: 'testUrl',
  summary: 'summary',
  createdBy: 'createdBy',
  createdAt: 'createdAt'
};

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  username: 'username',
  password: 'password',
  email: 'email',
  role: 'role',
  createdAt: 'createdAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.QueryMode = {
  default: 'default',
  insensitive: 'insensitive'
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};
exports.ApprovalStatus = exports.$Enums.ApprovalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED'
};

exports.BranchType = exports.$Enums.BranchType = {
  HIONE_DEV: 'HIONE_DEV',
  HIONE_MAIN: 'HIONE_MAIN',
  COMMERCIAL: 'COMMERCIAL'
};

exports.BuildStatus = exports.$Enums.BuildStatus = {
  PENDING: 'PENDING',
  BUILDING: 'BUILDING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED'
};

exports.BranchStatus = exports.$Enums.BranchStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE'
};

exports.ProblemType = exports.$Enums.ProblemType = {
  PENETRATION: 'PENETRATION',
  STABILITY: 'STABILITY',
  PERFORMANCE: 'PERFORMANCE',
  CONSISTENCY: 'CONSISTENCY'
};

exports.ReviewStatus = exports.$Enums.ReviewStatus = {
  PENDING: 'PENDING',
  APPROVED_WITH_MOUSE: 'APPROVED_WITH_MOUSE',
  APPROVED_AND_RELEASED: 'APPROVED_AND_RELEASED',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED'
};

exports.ImpactFactor = exports.$Enums.ImpactFactor = {
  POWER: 'POWER',
  PERFORMANCE: 'PERFORMANCE',
  SECURITY: 'SECURITY'
};

exports.TestStatus = exports.$Enums.TestStatus = {
  PENDING: 'PENDING',
  TESTING: 'TESTING',
  PASSED: 'PASSED',
  FAILED: 'FAILED'
};

exports.Role = exports.$Enums.Role = {
  PL: 'PL',
  XM: 'XM',
  SE: 'SE',
  LOCAL_CHIEF_SE: 'LOCAL_CHIEF_SE',
  DEVELOPER: 'DEVELOPER',
  TESTER: 'TESTER',
  CHIEF_ARCHITECT: 'CHIEF_ARCHITECT',
  PRODUCT_PM: 'PRODUCT_PM',
  ADMINISTRATOR: 'ADMINISTRATOR'
};

exports.Prisma.ModelName = {
  ApprovalRecord: 'ApprovalRecord',
  AuditLog: 'AuditLog',
  BuildTask: 'BuildTask',
  ReviewBranch: 'ReviewBranch',
  MRRecord: 'MRRecord',
  Project: 'Project',
  ReviewRecord: 'ReviewRecord',
  TestResult: 'TestResult',
  User: 'User'
};
/**
 * Create the Client
 */
const config = {
  "generator": {
    "name": "client",
    "provider": {
      "fromEnvVar": null,
      "value": "prisma-client-js"
    },
    "output": {
      "value": "/home/guoxuenan/kernel_dev_for_fun/generated/prisma",
      "fromEnvVar": null
    },
    "config": {
      "engineType": "library"
    },
    "binaryTargets": [
      {
        "fromEnvVar": null,
        "value": "debian-openssl-3.0.x",
        "native": true
      }
    ],
    "previewFeatures": [],
    "isCustomOutput": true
  },
  "relativeEnvPaths": {
    "rootEnvPath": null,
    "schemaEnvPath": "../../.env"
  },
  "relativePath": "../../prisma",
  "clientVersion": "5.11.0",
  "engineVersion": "efd2449663b3d73d637ea1fd226bafbcf45b3102",
  "datasourceNames": [
    "db"
  ],
  "activeProvider": "postgresql",
  "inlineDatasources": {
    "db": {
      "url": {
        "fromEnvVar": "DATABASE_URL",
        "value": null
      }
    }
  },
  "inlineSchema": "// 数据库连接配置\ngenerator client {\n  provider = \"prisma-client-js\" // 使用Prisma客户端生成器\n  output   = \"../generated/prisma\" // 生成客户端的输出路径\n}\n\ndatasource db {\n  provider = \"postgresql\" // 使用PostgreSQL数据库\n  url      = env(\"DATABASE_URL\") // 从环境变量获取数据库连接URL\n}\n\ngenerator erd {\n  provider = \"prisma-erd-generator\"\n  output = \"./erd.svg\"\n  theme    = \"forest\"\n  includeRelationFromFields = true // 显示关联字段\n  ignoreEnums = true // 隐藏枚举类型实体\n  tableOnly = false  // true 仅显示表名和关系，隐藏字段细节\n  disableEmoji = false //禁用主键/外键的 Emoji 标记（默认显示 🔑 和 🔄）\n}\n\n// 审批记录表 - 记录MR的审批历史和状态\nmodel ApprovalRecord {\n  id             BigInt         @id @default(autoincrement()) // 审批记录ID，自增主键\n  mrRecordId     BigInt         // 关联的MR记录ID\n  reviewRecordId BigInt?        // 关联的评审记录ID（可选）\n  approverId     String         // 审批人ID\n  status         ApprovalStatus @default(PENDING) // 审批状态：待审批、已通过、已拒绝\n  comments       String?        // 审批意见\n  createdAt      DateTime       @default(now()) // 创建时间\n  \n  // 关联关系\n  MRRecord     MRRecord       @relation(fields: [mrRecordId], references: [id], onDelete: Cascade) // 关联MR记录\n  ReviewRecord ReviewRecord?  @relation(fields: [reviewRecordId], references: [id], onDelete: SetNull) // 关联评审记录（可选）\n\n  // 索引定义\n  @@index([approverId])     // 按审批人ID索引，用于快速查询特定审批人的审批记录\n  @@index([mrRecordId])     // 按MR记录ID索引，用于快速查询特定MR的所有审批记录\n  @@index([status])         // 按审批状态索引，用于快速查询特定状态的审批记录\n}\n\n// 审计日志表 - 记录系统中所有用户操作的审计日志\nmodel AuditLog {\n  id        BigInt   @id @default(autoincrement()) // 审计日志ID，自增主键\n  userId    String   // 操作用户ID\n  action    String   // 操作类型\n  details   String?  // 操作详情\n  ipAddress String?  // 操作IP地址\n  userAgent String?  // 操作浏览器信息\n  createdAt DateTime @default(now()) // 创建时间\n  User      User     @relation(fields: [userId], references: [id], onDelete: Cascade) // 关联用户表\n\n  // 索引定义\n  @@index([action])     // 按操作类型索引，用于快速查询特定类型的操作日志\n  @@index([createdAt])  // 按创建时间索引，用于按时间范围查询日志\n  @@index([userId])     // 按用户ID索引，用于快速查询特定用户的操作日志\n}\n\n// 构建任务表 - 记录MR的构建任务信息\nmodel BuildTask {\n  id         BigInt     @id @default(autoincrement()) // 构建任务ID，自增主键\n  mrRecordId BigInt     // 关联的MR记录ID\n  buildType  BranchType  // 构建类型（对应不同的）分支或版本）\n  status     BuildStatus @default(PENDING) // 构建状态：待构建、构建中、成功、失败\n  buildUrl   String?     // 构建结果URL\n  createdBy  String      // 创建人ID\n  createdAt  DateTime    @default(now()) // 创建时间\n  User       User        @relation(fields: [createdBy], references: [id], onDelete: Cascade) // 关联创建人\n  MRRecord   MRRecord    @relation(fields: [mrRecordId], references: [id], onDelete: Cascade) // 关联MR记录\n\n  // 索引定义\n  @@index([buildType])  // 按构建类型索引，用于快速查询特定类型的构建任务\n  @@index([mrRecordId]) // 按MR记录ID索引，用于快速查询特定MR的构建任务\n  @@index([status])     // 按构建状态索引，用于快速查询特定状态的构建任务\n}\n\n// 分支表 - 存储所有商用分支和主线分支信息\nmodel ReviewBranch {\n  id        BigInt         @id @default(autoincrement()) // 分支ID，自增主键\n  name      String         @unique // 分支名称（如HIONE_MAIN, COMMERCIAL_0903等）\n  type      BranchType     // 分支类型（HIONE或COMMERCIAL）\n  status    BranchStatus   @default(ACTIVE) // 分支状态（活跃或 inactive）\n  description String?      // 分支描述，描述分支功能\n  pmOwnerId String?        // 分支PM Owner的员工ID\n  wikiUrl   String?        // 分支wiki URL地址\n  createdAt DateTime       @default(now()) // 创建时间\n  ReviewRecord ReviewRecord[] // 关联的评审结果列表\n  User       User?         @relation(fields: [pmOwnerId], references: [id], onDelete: SetNull) // 关联分支PM Owner\n\n  // 索引定义\n  @@index([type]) // 按分支类型索引，用于快速查询特定类型的分支\n  @@index([status]) // 按分支状态索引，用于快速查询特定状态的分支\n  @@index([name]) // 按分支名称，用于快速查询特定名称的分支\n}\n\n// MR记录表 - 记录合并请求(MR)的详细信息\nmodel MRRecord {\n  id             BigInt          @id @default(autoincrement()) // MR记录ID，自增主键\n  ar_or_dts_Numbers      String[]    // AR(变更请求) 或者 DTS(缺陷跟踪系统) 编号列表\n  projectId      BigInt          // 所属项目ID\n  description    String          // MR描述\n  mrUrl          String          // MR的URL地址\n  mrType         BranchType[]      // MR类型（对应不同的分支或版本）\n  selfTestResult String          // 自测结果\n  problemType    ProblemType     // 问题类型\n  impactFactors  ImpactFactor[]  // 影响因素列表\n  createdBy      String          // MR提交人/创建人ID\n\n  createdAt      DateTime        @default(now()) // 创建时间\n  plannedReviewDate DateTime?    // 计划评审日期\n  reviewStatus   ReviewStatus    @default(PENDING) // 整体评审状态\n  reviewType     String          // 评审类型\n  BuildTask      BuildTask[]     // 关联的构建任务列表\n  User           User            @relation(fields: [createdBy], references: [id]) // 关联MR提交人/创建人\n  Project        Project         @relation(fields: [projectId], references: [id], onDelete: Cascade) // 关联所属项目\n  ReviewRecord   ReviewRecord[]  // 关联的评审结果列表\n  TestResult     TestResult[]    // 关联的测试结果列表\n  ApprovalRecord ApprovalRecord[] // 关联的审批记录列表\n\n  // 索引定义\n  @@index([createdBy])     // 按MR提交人/创建人ID索引，用于快速查询特定用户创建的MR\n  @@index([mrType])        // 按MR类型索引，用于快速查询特定类型的MR\n  @@index([projectId])     // 按项目ID索引，用于快速查询特定项目的MR\n  @@index([reviewStatus])  // 按评审状态索引，所以快速查询特定状态的MR\n}\n\n// 项目表 - 记录系统中的项目信息\nmodel Project {\n  id            BigInt          @id @default(autoincrement()) // 项目ID，自增主键\n  name          String          @unique // 项目名称，唯一约束\n  description   String?         // 项目描述\n  createdAt     DateTime        @default(now()) // 创建时间\n  MRRecord      MRRecord[]      // 关联的MR记录列表\n  members       User[]          // 关联的项目成员列表\n}\n\n// 评审结果表 - 记录MR的评审结果和评审意见\nmodel ReviewRecord {\n  id         BigInt       @id @default(autoincrement()) // 评审结果ID，自增主键\n  mrRecordId BigInt       // 关联的MR记录ID\n  branchId   BigInt?      // 关联的分支ID（可选，用于分支评审）\n  reviewerId String?      // 评审人ID（可选，用于评审意见）\n  status     ReviewStatus @default(PENDING) // 评审状态\n  reviewTime DateTime?    // 评审时间\n  content    String?      // 评审意见内容（可选）\n  createdAt  DateTime     @default(now()) // 创建时间\n  MRRecord   MRRecord     @relation(fields: [mrRecordId], references: [id], onDelete: Cascade) // 关联MR记录\n  ReviewBranch ReviewBranch? @relation(fields: [branchId], references: [id], onDelete: Cascade) // 关联分支（可选）\n  User       User?       @relation(fields: [reviewerId], references: [id], onDelete: Cascade) // 关联评审人（可选）\n  ApprovalRecord ApprovalRecord[] // 关联的审批记录列表\n\n  // 约束和索引定义\n  @@unique([mrRecordId, branchId]) // MR和分支的组合唯一约束，确保每个MR在每个分支上只有一条评审结果\n  @@index([branchId]) // 按分支ID索引，用于快速查询特定分支的所有评审结果\n  @@index([mrRecordId]) // 按MR记录ID索引，用于快速查询特定MR的所有评审结果\n  @@index([reviewerId]) // 按评审人ID索引，用于快速查询特定评审人的所有评审结果结果\n  @@index([status]) // 按评审状态索引，用于快速查询特定状态的评审结果\n}\n\n// 测试结果表 - 记录MR的测试结果\nmodel TestResult {\n  id         BigInt     @id @default(autoincrement()) // 测试结果ID，自增主键\n  mrRecordId BigInt     // 关联的MR记录ID\n  testType   BranchType // 测试类型（对应不同的分支或版本）\n  status     TestStatus @default(PENDING) // 测试状态：待测试、测试中、通过、失败\n  testUrl    String?    // 测试结果URL\n  summary    String?    // 测试结果摘要\n  createdBy  String     // 创建人ID\n  createdAt  DateTime   @default(now()) // 创建时间\n  User       User       @relation(fields: [createdBy], references: [id], onDelete: Cascade) // 关联创建人\n  MRRecord   MRRecord   @relation(fields: [mrRecordId], references: [id], onDelete: Cascade) // 关联MR记录\n\n  // 索引定义\n  @@index([mrRecordId]) // 按MR记录ID索引，用于快速查询特定MR的所有测试结果\n  @@index([status])     // 按测试状态索引，用于快速查询特定状态的测试结果\n  @@index([testType])   // 按测试类型索引，用于快速查询特定类型的测试结果\n}\n\n// 用户表 - 记录系统中的用户信息\nmodel User {\n  id            String          @id @unique // 员工employeeId ID，唯一约束\n  username      String          // 用户名，唯一约束\n  password      String          // 密码（加密存储）\n  email         String?         @unique // 邮箱，唯一约束\n  role          Role            // 系统角色\n  createdAt     DateTime        @default(now()) // 创建时间\n  AuditLog      AuditLog[]      // 关联的审计日志列表\n  BuildTask     BuildTask[]     // 关联的构建任务列表\n  MRRecord      MRRecord[]      // 关联的MR记录列表\n  Projects      Project[]       // 关联的项目成员列表\n  ReviewRecord  ReviewRecord[]  // 关联的评审结果列表\n  TestResult    TestResult[]    // 关联的测试结果列表\n  managedBranches ReviewBranch[] // 关联的分支PM Owner管理的分支列表\n\n  // 索引定义\n  @@index([id]) // 按员工ID索引，用于快速查询特定员工\n  @@index([role])       // 按角色索引，用于快速查询特定角色的用户\n  @@index([username])   // 按用户名索引，用于快速查询特定用户\n}\n\n// 分支类型枚举 - 归一的分支类型，包含HIONE开发分支、HIONE主线分支和商业版分支\nenum BranchType {\n  HIONE_DEV    // HIONE开发分支\n  HIONE_MAIN   // HIONE主线分支\n  COMMERCIAL   // 商业版分支\n}\n\n// 分支状态枚举\nenum BranchStatus {\n  ACTIVE      // 活跃\n  INACTIVE    // 非活跃\n}\n\n// 审批状态枚举\nenum ApprovalStatus {\n  PENDING  // 待审批\n  APPROVED // 已通过\n  REJECTED // 已拒绝\n}\n\n// 构建状态枚举\nenum BuildStatus {\n  PENDING  // 待构建\n  BUILDING // 构建中\n  SUCCESS  // 构建成功\n  FAILED   // 构建失败\n}\n\n// 影响因素枚举\nenum ImpactFactor {\n  POWER       // 功耗\n  PERFORMANCE // 性能\n  SECURITY    // 安全性\n}\n\n// 问题类型枚举\nenum ProblemType {\n  PENETRATION  // 渗透测试\n  STABILITY    // 稳定性\n  PERFORMANCE  // 性能\n  CONSISTENCY  // 一致性\n}\n\n// 评审状态枚举\nenum ReviewStatus {\n  PENDING            // 待评审\n  APPROVED_WITH_MOUSE // 已批准（鼠标点击）\n  APPROVED_AND_RELEASED // 已批准并发布\n  REJECTED           // 已拒绝\n  ARCHIVED           // 已归档\n}\n\n// 系统角色枚举\nenum Role {\n  PL              // 项目经理\n  XM              // 项目协调人\n  SE              // 系统工程师\n  LOCAL_CHIEF_SE  // 属地系统工程师\n  DEVELOPER       // 开发人员\n  TESTER          // 测试人员\n  CHIEF_ARCHITECT // 首席架构师\n  PRODUCT_PM      // 产品经理\n  ADMINISTRATOR   // 系统管理员\n}\n\n// 测试状态枚举\nenum TestStatus {\n  PENDING  // 待测试\n  TESTING  // 测试中\n  PASSED   // 测试通过\n  FAILED   // 测试失败\n}",
  "inlineSchemaHash": "cb7b4fda573843032071a3c740c19f8c695798499e96ff5dc4a6602cb18652b0",
  "copyEngine": true
}

const fs = require('fs')

config.dirname = __dirname
if (!fs.existsSync(path.join(__dirname, 'schema.prisma'))) {
  const alternativePaths = [
    "generated/prisma",
    "prisma",
  ]
  
  const alternativePath = alternativePaths.find((altPath) => {
    return fs.existsSync(path.join(process.cwd(), altPath, 'schema.prisma'))
  }) ?? alternativePaths[0]

  config.dirname = path.join(process.cwd(), alternativePath)
  config.isBundled = true
}

config.runtimeDataModel = JSON.parse("{\"models\":{\"ApprovalRecord\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrRecordId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"reviewRecordId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"approverId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"status\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"ApprovalStatus\",\"default\":\"PENDING\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"comments\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"ApprovalRecordToMRRecord\",\"relationFromFields\":[\"mrRecordId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ReviewRecord\",\"kind\":\"object\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewRecord\",\"relationName\":\"ApprovalRecordToReviewRecord\",\"relationFromFields\":[\"reviewRecordId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"SetNull\",\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"AuditLog\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"userId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"action\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"details\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ipAddress\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"userAgent\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"AuditLogToUser\",\"relationFromFields\":[\"userId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"BuildTask\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrRecordId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"buildType\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BranchType\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"status\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BuildStatus\",\"default\":\"PENDING\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"buildUrl\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdBy\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"BuildTaskToUser\",\"relationFromFields\":[\"createdBy\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"BuildTaskToMRRecord\",\"relationFromFields\":[\"mrRecordId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"ReviewBranch\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"name\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":true,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"type\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BranchType\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"status\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BranchStatus\",\"default\":\"ACTIVE\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"description\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"pmOwnerId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"wikiUrl\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ReviewRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewRecord\",\"relationName\":\"ReviewBranchToReviewRecord\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"ReviewBranchToUser\",\"relationFromFields\":[\"pmOwnerId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"SetNull\",\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"MRRecord\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ar_or_dts_Numbers\",\"kind\":\"scalar\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"projectId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"description\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrUrl\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrType\",\"kind\":\"enum\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BranchType\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"selfTestResult\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"problemType\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ProblemType\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"impactFactors\",\"kind\":\"enum\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ImpactFactor\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdBy\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"plannedReviewDate\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"DateTime\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"reviewStatus\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"ReviewStatus\",\"default\":\"PENDING\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"reviewType\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"BuildTask\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BuildTask\",\"relationName\":\"BuildTaskToMRRecord\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"MRRecordToUser\",\"relationFromFields\":[\"createdBy\"],\"relationToFields\":[\"id\"],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"Project\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"Project\",\"relationName\":\"MRRecordToProject\",\"relationFromFields\":[\"projectId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ReviewRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewRecord\",\"relationName\":\"MRRecordToReviewRecord\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"TestResult\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"TestResult\",\"relationName\":\"MRRecordToTestResult\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ApprovalRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ApprovalRecord\",\"relationName\":\"ApprovalRecordToMRRecord\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"Project\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"name\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":true,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"description\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"MRRecordToProject\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"members\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"ProjectToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"ReviewRecord\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrRecordId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"branchId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"reviewerId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"status\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"ReviewStatus\",\"default\":\"PENDING\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"reviewTime\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"DateTime\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"content\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"MRRecordToReviewRecord\",\"relationFromFields\":[\"mrRecordId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ReviewBranch\",\"kind\":\"object\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewBranch\",\"relationName\":\"ReviewBranchToReviewRecord\",\"relationFromFields\":[\"branchId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"ReviewRecordToUser\",\"relationFromFields\":[\"reviewerId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ApprovalRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ApprovalRecord\",\"relationName\":\"ApprovalRecordToReviewRecord\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[[\"mrRecordId\",\"branchId\"]],\"uniqueIndexes\":[{\"name\":null,\"fields\":[\"mrRecordId\",\"branchId\"]}],\"isGenerated\":false},\"TestResult\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"BigInt\",\"default\":{\"name\":\"autoincrement\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"mrRecordId\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"BigInt\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"testType\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BranchType\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"status\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"TestStatus\",\"default\":\"PENDING\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"testUrl\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"summary\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdBy\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":true,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"User\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"User\",\"relationName\":\"TestResultToUser\",\"relationFromFields\":[\"createdBy\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"MRRecordToTestResult\",\"relationFromFields\":[\"mrRecordId\"],\"relationToFields\":[\"id\"],\"relationOnDelete\":\"Cascade\",\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false},\"User\":{\"dbName\":null,\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":true,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"username\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"password\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"email\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":false,\"isUnique\":true,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"String\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"role\",\"kind\":\"enum\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"Role\",\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"isList\":false,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":true,\"type\":\"DateTime\",\"default\":{\"name\":\"now\",\"args\":[]},\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"AuditLog\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"AuditLog\",\"relationName\":\"AuditLogToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"BuildTask\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"BuildTask\",\"relationName\":\"BuildTaskToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"MRRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"MRRecord\",\"relationName\":\"MRRecordToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"Projects\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"Project\",\"relationName\":\"ProjectToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"ReviewRecord\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewRecord\",\"relationName\":\"ReviewRecordToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"TestResult\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"TestResult\",\"relationName\":\"TestResultToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false},{\"name\":\"managedBranches\",\"kind\":\"object\",\"isList\":true,\"isRequired\":true,\"isUnique\":false,\"isId\":false,\"isReadOnly\":false,\"hasDefaultValue\":false,\"type\":\"ReviewBranch\",\"relationName\":\"ReviewBranchToUser\",\"relationFromFields\":[],\"relationToFields\":[],\"isGenerated\":false,\"isUpdatedAt\":false}],\"primaryKey\":null,\"uniqueFields\":[],\"uniqueIndexes\":[],\"isGenerated\":false}},\"enums\":{\"BranchType\":{\"values\":[{\"name\":\"HIONE_DEV\",\"dbName\":null},{\"name\":\"HIONE_MAIN\",\"dbName\":null},{\"name\":\"COMMERCIAL\",\"dbName\":null}],\"dbName\":null},\"BranchStatus\":{\"values\":[{\"name\":\"ACTIVE\",\"dbName\":null},{\"name\":\"INACTIVE\",\"dbName\":null}],\"dbName\":null},\"ApprovalStatus\":{\"values\":[{\"name\":\"PENDING\",\"dbName\":null},{\"name\":\"APPROVED\",\"dbName\":null},{\"name\":\"REJECTED\",\"dbName\":null}],\"dbName\":null},\"BuildStatus\":{\"values\":[{\"name\":\"PENDING\",\"dbName\":null},{\"name\":\"BUILDING\",\"dbName\":null},{\"name\":\"SUCCESS\",\"dbName\":null},{\"name\":\"FAILED\",\"dbName\":null}],\"dbName\":null},\"ImpactFactor\":{\"values\":[{\"name\":\"POWER\",\"dbName\":null},{\"name\":\"PERFORMANCE\",\"dbName\":null},{\"name\":\"SECURITY\",\"dbName\":null}],\"dbName\":null},\"ProblemType\":{\"values\":[{\"name\":\"PENETRATION\",\"dbName\":null},{\"name\":\"STABILITY\",\"dbName\":null},{\"name\":\"PERFORMANCE\",\"dbName\":null},{\"name\":\"CONSISTENCY\",\"dbName\":null}],\"dbName\":null},\"ReviewStatus\":{\"values\":[{\"name\":\"PENDING\",\"dbName\":null},{\"name\":\"APPROVED_WITH_MOUSE\",\"dbName\":null},{\"name\":\"APPROVED_AND_RELEASED\",\"dbName\":null},{\"name\":\"REJECTED\",\"dbName\":null},{\"name\":\"ARCHIVED\",\"dbName\":null}],\"dbName\":null},\"Role\":{\"values\":[{\"name\":\"PL\",\"dbName\":null},{\"name\":\"XM\",\"dbName\":null},{\"name\":\"SE\",\"dbName\":null},{\"name\":\"LOCAL_CHIEF_SE\",\"dbName\":null},{\"name\":\"DEVELOPER\",\"dbName\":null},{\"name\":\"TESTER\",\"dbName\":null},{\"name\":\"CHIEF_ARCHITECT\",\"dbName\":null},{\"name\":\"PRODUCT_PM\",\"dbName\":null},{\"name\":\"ADMINISTRATOR\",\"dbName\":null}],\"dbName\":null},\"TestStatus\":{\"values\":[{\"name\":\"PENDING\",\"dbName\":null},{\"name\":\"TESTING\",\"dbName\":null},{\"name\":\"PASSED\",\"dbName\":null},{\"name\":\"FAILED\",\"dbName\":null}],\"dbName\":null}},\"types\":{}}")
defineDmmfProperty(exports.Prisma, config.runtimeDataModel)
config.engineWasm = undefined


const { warnEnvConflicts } = require('./runtime/library.js')

warnEnvConflicts({
    rootEnvPath: config.relativeEnvPaths.rootEnvPath && path.resolve(config.dirname, config.relativeEnvPaths.rootEnvPath),
    schemaEnvPath: config.relativeEnvPaths.schemaEnvPath && path.resolve(config.dirname, config.relativeEnvPaths.schemaEnvPath)
})

const PrismaClient = getPrismaClient(config)
exports.PrismaClient = PrismaClient
Object.assign(exports, Prisma)

// file annotations for bundling tools to include these files
path.join(__dirname, "libquery_engine-debian-openssl-3.0.x.so.node");
path.join(process.cwd(), "generated/prisma/libquery_engine-debian-openssl-3.0.x.so.node")
// file annotations for bundling tools to include these files
path.join(__dirname, "schema.prisma");
path.join(process.cwd(), "generated/prisma/schema.prisma")
