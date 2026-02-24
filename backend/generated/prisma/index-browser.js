
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
} = require('./runtime/index-browser.js')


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

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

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
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
