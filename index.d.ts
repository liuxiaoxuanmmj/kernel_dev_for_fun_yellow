
/**
 * Client
**/

import * as runtime from './runtime/library.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model ApprovalRecord
 * 
 */
export type ApprovalRecord = $Result.DefaultSelection<Prisma.$ApprovalRecordPayload>
/**
 * Model AuditLog
 * 
 */
export type AuditLog = $Result.DefaultSelection<Prisma.$AuditLogPayload>
/**
 * Model BuildTask
 * 
 */
export type BuildTask = $Result.DefaultSelection<Prisma.$BuildTaskPayload>
/**
 * Model ReviewBranch
 * 
 */
export type ReviewBranch = $Result.DefaultSelection<Prisma.$ReviewBranchPayload>
/**
 * Model MRRecord
 * 
 */
export type MRRecord = $Result.DefaultSelection<Prisma.$MRRecordPayload>
/**
 * Model Project
 * 
 */
export type Project = $Result.DefaultSelection<Prisma.$ProjectPayload>
/**
 * Model ReviewRecord
 * 
 */
export type ReviewRecord = $Result.DefaultSelection<Prisma.$ReviewRecordPayload>
/**
 * Model TestResult
 * 
 */
export type TestResult = $Result.DefaultSelection<Prisma.$TestResultPayload>
/**
 * Model User
 * 
 */
export type User = $Result.DefaultSelection<Prisma.$UserPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const ApprovalStatus: {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED'
};

export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus]


export const BranchType: {
  HIONE_DEV: 'HIONE_DEV',
  HIONE_MAIN: 'HIONE_MAIN',
  COMMERCIAL: 'COMMERCIAL'
};

export type BranchType = (typeof BranchType)[keyof typeof BranchType]


export const BuildStatus: {
  PENDING: 'PENDING',
  BUILDING: 'BUILDING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED'
};

export type BuildStatus = (typeof BuildStatus)[keyof typeof BuildStatus]


export const BranchStatus: {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE'
};

export type BranchStatus = (typeof BranchStatus)[keyof typeof BranchStatus]


export const ProblemType: {
  PENETRATION: 'PENETRATION',
  STABILITY: 'STABILITY',
  PERFORMANCE: 'PERFORMANCE',
  CONSISTENCY: 'CONSISTENCY'
};

export type ProblemType = (typeof ProblemType)[keyof typeof ProblemType]


export const ReviewStatus: {
  PENDING: 'PENDING',
  APPROVED_WITH_MOUSE: 'APPROVED_WITH_MOUSE',
  APPROVED_AND_RELEASED: 'APPROVED_AND_RELEASED',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED'
};

export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus]


export const ImpactFactor: {
  POWER: 'POWER',
  PERFORMANCE: 'PERFORMANCE',
  SECURITY: 'SECURITY'
};

export type ImpactFactor = (typeof ImpactFactor)[keyof typeof ImpactFactor]


export const TestStatus: {
  PENDING: 'PENDING',
  TESTING: 'TESTING',
  PASSED: 'PASSED',
  FAILED: 'FAILED'
};

export type TestStatus = (typeof TestStatus)[keyof typeof TestStatus]


export const Role: {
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

export type Role = (typeof Role)[keyof typeof Role]

}

export type ApprovalStatus = $Enums.ApprovalStatus

export const ApprovalStatus: typeof $Enums.ApprovalStatus

export type BranchType = $Enums.BranchType

export const BranchType: typeof $Enums.BranchType

export type BuildStatus = $Enums.BuildStatus

export const BuildStatus: typeof $Enums.BuildStatus

export type BranchStatus = $Enums.BranchStatus

export const BranchStatus: typeof $Enums.BranchStatus

export type ProblemType = $Enums.ProblemType

export const ProblemType: typeof $Enums.ProblemType

export type ReviewStatus = $Enums.ReviewStatus

export const ReviewStatus: typeof $Enums.ReviewStatus

export type ImpactFactor = $Enums.ImpactFactor

export const ImpactFactor: typeof $Enums.ImpactFactor

export type TestStatus = $Enums.TestStatus

export const TestStatus: typeof $Enums.TestStatus

export type Role = $Enums.Role

export const Role: typeof $Enums.Role

/**
 * ##  Prisma Client ʲˢ
 * 
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient()
 * // Fetch zero or more ApprovalRecords
 * const approvalRecords = await prisma.approvalRecord.findMany()
 * ```
 *
 * 
 * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
 */
export class PrismaClient<
  T extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  U = 'log' extends keyof T ? T['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<T['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   * 
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient()
   * // Fetch zero or more ApprovalRecords
   * const approvalRecords = await prisma.approvalRecord.findMany()
   * ```
   *
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
   */

  constructor(optionsArg ?: Prisma.Subset<T, Prisma.PrismaClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): void;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

  /**
   * Add a middleware
   * @deprecated since 4.16.0. For new code, prefer client extensions instead.
   * @see https://pris.ly/d/extensions
   */
  $use(cb: Prisma.Middleware): void

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/concepts/components/prisma-client/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>


  $extends: $Extensions.ExtendsHook<'extends', Prisma.TypeMapCb, ExtArgs>

      /**
   * `prisma.approvalRecord`: Exposes CRUD operations for the **ApprovalRecord** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ApprovalRecords
    * const approvalRecords = await prisma.approvalRecord.findMany()
    * ```
    */
  get approvalRecord(): Prisma.ApprovalRecordDelegate<ExtArgs>;

  /**
   * `prisma.auditLog`: Exposes CRUD operations for the **AuditLog** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AuditLogs
    * const auditLogs = await prisma.auditLog.findMany()
    * ```
    */
  get auditLog(): Prisma.AuditLogDelegate<ExtArgs>;

  /**
   * `prisma.buildTask`: Exposes CRUD operations for the **BuildTask** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more BuildTasks
    * const buildTasks = await prisma.buildTask.findMany()
    * ```
    */
  get buildTask(): Prisma.BuildTaskDelegate<ExtArgs>;

  /**
   * `prisma.reviewBranch`: Exposes CRUD operations for the **ReviewBranch** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ReviewBranches
    * const reviewBranches = await prisma.reviewBranch.findMany()
    * ```
    */
  get reviewBranch(): Prisma.ReviewBranchDelegate<ExtArgs>;

  /**
   * `prisma.mRRecord`: Exposes CRUD operations for the **MRRecord** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more MRRecords
    * const mRRecords = await prisma.mRRecord.findMany()
    * ```
    */
  get mRRecord(): Prisma.MRRecordDelegate<ExtArgs>;

  /**
   * `prisma.project`: Exposes CRUD operations for the **Project** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Projects
    * const projects = await prisma.project.findMany()
    * ```
    */
  get project(): Prisma.ProjectDelegate<ExtArgs>;

  /**
   * `prisma.reviewRecord`: Exposes CRUD operations for the **ReviewRecord** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ReviewRecords
    * const reviewRecords = await prisma.reviewRecord.findMany()
    * ```
    */
  get reviewRecord(): Prisma.ReviewRecordDelegate<ExtArgs>;

  /**
   * `prisma.testResult`: Exposes CRUD operations for the **TestResult** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more TestResults
    * const testResults = await prisma.testResult.findMany()
    * ```
    */
  get testResult(): Prisma.TestResultDelegate<ExtArgs>;

  /**
   * `prisma.user`: Exposes CRUD operations for the **User** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Users
    * const users = await prisma.user.findMany()
    * ```
    */
  get user(): Prisma.UserDelegate<ExtArgs>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError
  export import NotFoundError = runtime.NotFoundError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql

  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
   * Metrics 
   */
  export type Metrics = runtime.Metrics
  export type Metric<T> = runtime.Metric<T>
  export type MetricHistogram = runtime.MetricHistogram
  export type MetricHistogramBucket = runtime.MetricHistogramBucket

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 5.11.0
   * Query Engine version: efd2449663b3d73d637ea1fd226bafbcf45b3102
   */
  export type PrismaVersion = {
    client: string
  }

  export const prismaVersion: PrismaVersion 

  /**
   * Utility Types
   */

  /**
   * From https://github.com/sindresorhus/type-fest/
   * Matches a JSON object.
   * This type can be useful to enforce some input to be JSON-compatible or as a super-type to be extended from. 
   */
  export type JsonObject = {[Key in string]?: JsonValue}

  /**
   * From https://github.com/sindresorhus/type-fest/
   * Matches a JSON array.
   */
  export interface JsonArray extends Array<JsonValue> {}

  /**
   * From https://github.com/sindresorhus/type-fest/
   * Matches any valid JSON value.
   */
  export type JsonValue = string | number | boolean | JsonObject | JsonArray | null

  /**
   * Matches a JSON object.
   * Unlike `JsonObject`, this type allows undefined and read-only properties.
   */
  export type InputJsonObject = {readonly [Key in string]?: InputJsonValue | null}

  /**
   * Matches a JSON array.
   * Unlike `JsonArray`, readonly arrays are assignable to this type.
   */
  export interface InputJsonArray extends ReadonlyArray<InputJsonValue | null> {}

  /**
   * Matches any valid value that can be used as an input for operations like
   * create and update as the value of a JSON field. Unlike `JsonValue`, this
   * type allows read-only arrays and read-only object properties and disallows
   * `null` at the top level.
   *
   * `null` cannot be used as the value of a JSON field because its meaning
   * would be ambiguous. Use `Prisma.JsonNull` to store the JSON null value or
   * `Prisma.DbNull` to clear the JSON value and set the field to the database
   * NULL value instead.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-by-null-values
   */
  export type InputJsonValue = string | number | boolean | InputJsonObject | InputJsonArray | { toJSON(): unknown }

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      (Without<T, U> & U) | (Without<U, T> & T)
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? K : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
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

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]


  export type Datasources = {
    db?: Datasource
  }


  interface TypeMapCb extends $Utils.Fn<{extArgs: $Extensions.InternalArgs}, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs']>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    meta: {
      modelProps: 'approvalRecord' | 'auditLog' | 'buildTask' | 'reviewBranch' | 'mRRecord' | 'project' | 'reviewRecord' | 'testResult' | 'user'
      txIsolationLevel: Prisma.TransactionIsolationLevel
    },
    model: {
      ApprovalRecord: {
        payload: Prisma.$ApprovalRecordPayload<ExtArgs>
        fields: Prisma.ApprovalRecordFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ApprovalRecordFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ApprovalRecordFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          findFirst: {
            args: Prisma.ApprovalRecordFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ApprovalRecordFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          findMany: {
            args: Prisma.ApprovalRecordFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>[]
          }
          create: {
            args: Prisma.ApprovalRecordCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          createMany: {
            args: Prisma.ApprovalRecordCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.ApprovalRecordDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          update: {
            args: Prisma.ApprovalRecordUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          deleteMany: {
            args: Prisma.ApprovalRecordDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.ApprovalRecordUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.ApprovalRecordUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ApprovalRecordPayload>
          }
          aggregate: {
            args: Prisma.ApprovalRecordAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateApprovalRecord>
          }
          groupBy: {
            args: Prisma.ApprovalRecordGroupByArgs<ExtArgs>,
            result: $Utils.Optional<ApprovalRecordGroupByOutputType>[]
          }
          count: {
            args: Prisma.ApprovalRecordCountArgs<ExtArgs>,
            result: $Utils.Optional<ApprovalRecordCountAggregateOutputType> | number
          }
        }
      }
      AuditLog: {
        payload: Prisma.$AuditLogPayload<ExtArgs>
        fields: Prisma.AuditLogFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AuditLogFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AuditLogFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          findFirst: {
            args: Prisma.AuditLogFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AuditLogFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          findMany: {
            args: Prisma.AuditLogFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>[]
          }
          create: {
            args: Prisma.AuditLogCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          createMany: {
            args: Prisma.AuditLogCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.AuditLogDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          update: {
            args: Prisma.AuditLogUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          deleteMany: {
            args: Prisma.AuditLogDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.AuditLogUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.AuditLogUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          aggregate: {
            args: Prisma.AuditLogAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateAuditLog>
          }
          groupBy: {
            args: Prisma.AuditLogGroupByArgs<ExtArgs>,
            result: $Utils.Optional<AuditLogGroupByOutputType>[]
          }
          count: {
            args: Prisma.AuditLogCountArgs<ExtArgs>,
            result: $Utils.Optional<AuditLogCountAggregateOutputType> | number
          }
        }
      }
      BuildTask: {
        payload: Prisma.$BuildTaskPayload<ExtArgs>
        fields: Prisma.BuildTaskFieldRefs
        operations: {
          findUnique: {
            args: Prisma.BuildTaskFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.BuildTaskFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          findFirst: {
            args: Prisma.BuildTaskFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.BuildTaskFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          findMany: {
            args: Prisma.BuildTaskFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>[]
          }
          create: {
            args: Prisma.BuildTaskCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          createMany: {
            args: Prisma.BuildTaskCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.BuildTaskDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          update: {
            args: Prisma.BuildTaskUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          deleteMany: {
            args: Prisma.BuildTaskDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.BuildTaskUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.BuildTaskUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$BuildTaskPayload>
          }
          aggregate: {
            args: Prisma.BuildTaskAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateBuildTask>
          }
          groupBy: {
            args: Prisma.BuildTaskGroupByArgs<ExtArgs>,
            result: $Utils.Optional<BuildTaskGroupByOutputType>[]
          }
          count: {
            args: Prisma.BuildTaskCountArgs<ExtArgs>,
            result: $Utils.Optional<BuildTaskCountAggregateOutputType> | number
          }
        }
      }
      ReviewBranch: {
        payload: Prisma.$ReviewBranchPayload<ExtArgs>
        fields: Prisma.ReviewBranchFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ReviewBranchFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ReviewBranchFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          findFirst: {
            args: Prisma.ReviewBranchFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ReviewBranchFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          findMany: {
            args: Prisma.ReviewBranchFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>[]
          }
          create: {
            args: Prisma.ReviewBranchCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          createMany: {
            args: Prisma.ReviewBranchCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.ReviewBranchDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          update: {
            args: Prisma.ReviewBranchUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          deleteMany: {
            args: Prisma.ReviewBranchDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.ReviewBranchUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.ReviewBranchUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewBranchPayload>
          }
          aggregate: {
            args: Prisma.ReviewBranchAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateReviewBranch>
          }
          groupBy: {
            args: Prisma.ReviewBranchGroupByArgs<ExtArgs>,
            result: $Utils.Optional<ReviewBranchGroupByOutputType>[]
          }
          count: {
            args: Prisma.ReviewBranchCountArgs<ExtArgs>,
            result: $Utils.Optional<ReviewBranchCountAggregateOutputType> | number
          }
        }
      }
      MRRecord: {
        payload: Prisma.$MRRecordPayload<ExtArgs>
        fields: Prisma.MRRecordFieldRefs
        operations: {
          findUnique: {
            args: Prisma.MRRecordFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.MRRecordFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          findFirst: {
            args: Prisma.MRRecordFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.MRRecordFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          findMany: {
            args: Prisma.MRRecordFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>[]
          }
          create: {
            args: Prisma.MRRecordCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          createMany: {
            args: Prisma.MRRecordCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.MRRecordDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          update: {
            args: Prisma.MRRecordUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          deleteMany: {
            args: Prisma.MRRecordDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.MRRecordUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.MRRecordUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$MRRecordPayload>
          }
          aggregate: {
            args: Prisma.MRRecordAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateMRRecord>
          }
          groupBy: {
            args: Prisma.MRRecordGroupByArgs<ExtArgs>,
            result: $Utils.Optional<MRRecordGroupByOutputType>[]
          }
          count: {
            args: Prisma.MRRecordCountArgs<ExtArgs>,
            result: $Utils.Optional<MRRecordCountAggregateOutputType> | number
          }
        }
      }
      Project: {
        payload: Prisma.$ProjectPayload<ExtArgs>
        fields: Prisma.ProjectFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ProjectFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ProjectFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          findFirst: {
            args: Prisma.ProjectFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ProjectFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          findMany: {
            args: Prisma.ProjectFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>[]
          }
          create: {
            args: Prisma.ProjectCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          createMany: {
            args: Prisma.ProjectCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.ProjectDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          update: {
            args: Prisma.ProjectUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          deleteMany: {
            args: Prisma.ProjectDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.ProjectUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.ProjectUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ProjectPayload>
          }
          aggregate: {
            args: Prisma.ProjectAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateProject>
          }
          groupBy: {
            args: Prisma.ProjectGroupByArgs<ExtArgs>,
            result: $Utils.Optional<ProjectGroupByOutputType>[]
          }
          count: {
            args: Prisma.ProjectCountArgs<ExtArgs>,
            result: $Utils.Optional<ProjectCountAggregateOutputType> | number
          }
        }
      }
      ReviewRecord: {
        payload: Prisma.$ReviewRecordPayload<ExtArgs>
        fields: Prisma.ReviewRecordFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ReviewRecordFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ReviewRecordFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          findFirst: {
            args: Prisma.ReviewRecordFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ReviewRecordFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          findMany: {
            args: Prisma.ReviewRecordFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>[]
          }
          create: {
            args: Prisma.ReviewRecordCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          createMany: {
            args: Prisma.ReviewRecordCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.ReviewRecordDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          update: {
            args: Prisma.ReviewRecordUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          deleteMany: {
            args: Prisma.ReviewRecordDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.ReviewRecordUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.ReviewRecordUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$ReviewRecordPayload>
          }
          aggregate: {
            args: Prisma.ReviewRecordAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateReviewRecord>
          }
          groupBy: {
            args: Prisma.ReviewRecordGroupByArgs<ExtArgs>,
            result: $Utils.Optional<ReviewRecordGroupByOutputType>[]
          }
          count: {
            args: Prisma.ReviewRecordCountArgs<ExtArgs>,
            result: $Utils.Optional<ReviewRecordCountAggregateOutputType> | number
          }
        }
      }
      TestResult: {
        payload: Prisma.$TestResultPayload<ExtArgs>
        fields: Prisma.TestResultFieldRefs
        operations: {
          findUnique: {
            args: Prisma.TestResultFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.TestResultFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          findFirst: {
            args: Prisma.TestResultFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.TestResultFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          findMany: {
            args: Prisma.TestResultFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>[]
          }
          create: {
            args: Prisma.TestResultCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          createMany: {
            args: Prisma.TestResultCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.TestResultDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          update: {
            args: Prisma.TestResultUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          deleteMany: {
            args: Prisma.TestResultDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.TestResultUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.TestResultUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$TestResultPayload>
          }
          aggregate: {
            args: Prisma.TestResultAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateTestResult>
          }
          groupBy: {
            args: Prisma.TestResultGroupByArgs<ExtArgs>,
            result: $Utils.Optional<TestResultGroupByOutputType>[]
          }
          count: {
            args: Prisma.TestResultCountArgs<ExtArgs>,
            result: $Utils.Optional<TestResultCountAggregateOutputType> | number
          }
        }
      }
      User: {
        payload: Prisma.$UserPayload<ExtArgs>
        fields: Prisma.UserFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UserFindUniqueArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UserFindUniqueOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findFirst: {
            args: Prisma.UserFindFirstArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UserFindFirstOrThrowArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findMany: {
            args: Prisma.UserFindManyArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          create: {
            args: Prisma.UserCreateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          createMany: {
            args: Prisma.UserCreateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          delete: {
            args: Prisma.UserDeleteArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          update: {
            args: Prisma.UserUpdateArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          deleteMany: {
            args: Prisma.UserDeleteManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          updateMany: {
            args: Prisma.UserUpdateManyArgs<ExtArgs>,
            result: Prisma.BatchPayload
          }
          upsert: {
            args: Prisma.UserUpsertArgs<ExtArgs>,
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          aggregate: {
            args: Prisma.UserAggregateArgs<ExtArgs>,
            result: $Utils.Optional<AggregateUser>
          }
          groupBy: {
            args: Prisma.UserGroupByArgs<ExtArgs>,
            result: $Utils.Optional<UserGroupByOutputType>[]
          }
          count: {
            args: Prisma.UserCountArgs<ExtArgs>,
            result: $Utils.Optional<UserCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<'define', Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasources?: Datasources
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasourceUrl?: string
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Defaults to stdout
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events
     * log: [
     *   { emit: 'stdout', level: 'query' },
     *   { emit: 'stdout', level: 'info' },
     *   { emit: 'stdout', level: 'warn' }
     *   { emit: 'stdout', level: 'error' }
     * ]
     * ```
     * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/logging#the-log-option).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type GetLogType<T extends LogLevel | LogDefinition> = T extends LogDefinition ? T['emit'] extends 'event' ? T['level'] : never : never
  export type GetEvents<T extends any> = T extends Array<LogLevel | LogDefinition> ?
    GetLogType<T[0]> | GetLogType<T[1]> | GetLogType<T[2]> | GetLogType<T[3]>
    : never

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'update'
    | 'updateMany'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  /**
   * These options are being passed into the middleware as "params"
   */
  export type MiddlewareParams = {
    model?: ModelName
    action: PrismaAction
    args: any
    dataPath: string[]
    runInTransaction: boolean
  }

  /**
   * The `T` type makes sure, that the `return proceed` is not forgotten in the middleware implementation
   */
  export type Middleware<T = any> = (
    params: MiddlewareParams,
    next: (params: MiddlewareParams) => $Utils.JsPromise<T>,
  ) => $Utils.JsPromise<T>

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type ReviewBranchCountOutputType
   */

  export type ReviewBranchCountOutputType = {
    ReviewRecord: number
  }

  export type ReviewBranchCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    ReviewRecord?: boolean | ReviewBranchCountOutputTypeCountReviewRecordArgs
  }

  // Custom InputTypes

  /**
   * ReviewBranchCountOutputType without action
   */
  export type ReviewBranchCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranchCountOutputType
     */
    select?: ReviewBranchCountOutputTypeSelect<ExtArgs> | null
  }


  /**
   * ReviewBranchCountOutputType without action
   */
  export type ReviewBranchCountOutputTypeCountReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewRecordWhereInput
  }



  /**
   * Count Type MRRecordCountOutputType
   */

  export type MRRecordCountOutputType = {
    BuildTask: number
    ReviewRecord: number
    TestResult: number
    ApprovalRecord: number
  }

  export type MRRecordCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    BuildTask?: boolean | MRRecordCountOutputTypeCountBuildTaskArgs
    ReviewRecord?: boolean | MRRecordCountOutputTypeCountReviewRecordArgs
    TestResult?: boolean | MRRecordCountOutputTypeCountTestResultArgs
    ApprovalRecord?: boolean | MRRecordCountOutputTypeCountApprovalRecordArgs
  }

  // Custom InputTypes

  /**
   * MRRecordCountOutputType without action
   */
  export type MRRecordCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecordCountOutputType
     */
    select?: MRRecordCountOutputTypeSelect<ExtArgs> | null
  }


  /**
   * MRRecordCountOutputType without action
   */
  export type MRRecordCountOutputTypeCountBuildTaskArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: BuildTaskWhereInput
  }


  /**
   * MRRecordCountOutputType without action
   */
  export type MRRecordCountOutputTypeCountReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewRecordWhereInput
  }


  /**
   * MRRecordCountOutputType without action
   */
  export type MRRecordCountOutputTypeCountTestResultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TestResultWhereInput
  }


  /**
   * MRRecordCountOutputType without action
   */
  export type MRRecordCountOutputTypeCountApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ApprovalRecordWhereInput
  }



  /**
   * Count Type ProjectCountOutputType
   */

  export type ProjectCountOutputType = {
    MRRecord: number
    members: number
  }

  export type ProjectCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    MRRecord?: boolean | ProjectCountOutputTypeCountMRRecordArgs
    members?: boolean | ProjectCountOutputTypeCountMembersArgs
  }

  // Custom InputTypes

  /**
   * ProjectCountOutputType without action
   */
  export type ProjectCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ProjectCountOutputType
     */
    select?: ProjectCountOutputTypeSelect<ExtArgs> | null
  }


  /**
   * ProjectCountOutputType without action
   */
  export type ProjectCountOutputTypeCountMRRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MRRecordWhereInput
  }


  /**
   * ProjectCountOutputType without action
   */
  export type ProjectCountOutputTypeCountMembersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
  }



  /**
   * Count Type ReviewRecordCountOutputType
   */

  export type ReviewRecordCountOutputType = {
    ApprovalRecord: number
  }

  export type ReviewRecordCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    ApprovalRecord?: boolean | ReviewRecordCountOutputTypeCountApprovalRecordArgs
  }

  // Custom InputTypes

  /**
   * ReviewRecordCountOutputType without action
   */
  export type ReviewRecordCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecordCountOutputType
     */
    select?: ReviewRecordCountOutputTypeSelect<ExtArgs> | null
  }


  /**
   * ReviewRecordCountOutputType without action
   */
  export type ReviewRecordCountOutputTypeCountApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ApprovalRecordWhereInput
  }



  /**
   * Count Type UserCountOutputType
   */

  export type UserCountOutputType = {
    AuditLog: number
    BuildTask: number
    MRRecord: number
    Projects: number
    ownedProjects: number
    ReviewRecord: number
    TestResult: number
    managedBranches: number
    ApprovalRecord: number
  }

  export type UserCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    AuditLog?: boolean | UserCountOutputTypeCountAuditLogArgs
    BuildTask?: boolean | UserCountOutputTypeCountBuildTaskArgs
    MRRecord?: boolean | UserCountOutputTypeCountMRRecordArgs
    Projects?: boolean | UserCountOutputTypeCountProjectsArgs
    ownedProjects?: boolean | UserCountOutputTypeCountOwnedProjectsArgs
    ReviewRecord?: boolean | UserCountOutputTypeCountReviewRecordArgs
    TestResult?: boolean | UserCountOutputTypeCountTestResultArgs
    managedBranches?: boolean | UserCountOutputTypeCountManagedBranchesArgs
    ApprovalRecord?: boolean | UserCountOutputTypeCountApprovalRecordArgs
  }

  // Custom InputTypes

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserCountOutputType
     */
    select?: UserCountOutputTypeSelect<ExtArgs> | null
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountAuditLogArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AuditLogWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountBuildTaskArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: BuildTaskWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountMRRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MRRecordWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountProjectsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProjectWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountOwnedProjectsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProjectWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewRecordWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountTestResultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TestResultWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountManagedBranchesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewBranchWhereInput
  }


  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ApprovalRecordWhereInput
  }



  /**
   * Models
   */

  /**
   * Model ApprovalRecord
   */

  export type AggregateApprovalRecord = {
    _count: ApprovalRecordCountAggregateOutputType | null
    _avg: ApprovalRecordAvgAggregateOutputType | null
    _sum: ApprovalRecordSumAggregateOutputType | null
    _min: ApprovalRecordMinAggregateOutputType | null
    _max: ApprovalRecordMaxAggregateOutputType | null
  }

  export type ApprovalRecordAvgAggregateOutputType = {
    id: number | null
    mrRecordId: number | null
    reviewRecordId: number | null
  }

  export type ApprovalRecordSumAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    reviewRecordId: bigint | null
  }

  export type ApprovalRecordMinAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    reviewRecordId: bigint | null
    approverId: string | null
    status: $Enums.ApprovalStatus | null
    comments: string | null
    createdAt: Date | null
  }

  export type ApprovalRecordMaxAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    reviewRecordId: bigint | null
    approverId: string | null
    status: $Enums.ApprovalStatus | null
    comments: string | null
    createdAt: Date | null
  }

  export type ApprovalRecordCountAggregateOutputType = {
    id: number
    mrRecordId: number
    reviewRecordId: number
    approverId: number
    status: number
    comments: number
    createdAt: number
    _all: number
  }


  export type ApprovalRecordAvgAggregateInputType = {
    id?: true
    mrRecordId?: true
    reviewRecordId?: true
  }

  export type ApprovalRecordSumAggregateInputType = {
    id?: true
    mrRecordId?: true
    reviewRecordId?: true
  }

  export type ApprovalRecordMinAggregateInputType = {
    id?: true
    mrRecordId?: true
    reviewRecordId?: true
    approverId?: true
    status?: true
    comments?: true
    createdAt?: true
  }

  export type ApprovalRecordMaxAggregateInputType = {
    id?: true
    mrRecordId?: true
    reviewRecordId?: true
    approverId?: true
    status?: true
    comments?: true
    createdAt?: true
  }

  export type ApprovalRecordCountAggregateInputType = {
    id?: true
    mrRecordId?: true
    reviewRecordId?: true
    approverId?: true
    status?: true
    comments?: true
    createdAt?: true
    _all?: true
  }

  export type ApprovalRecordAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ApprovalRecord to aggregate.
     */
    where?: ApprovalRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ApprovalRecords to fetch.
     */
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ApprovalRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ApprovalRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ApprovalRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ApprovalRecords
    **/
    _count?: true | ApprovalRecordCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: ApprovalRecordAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: ApprovalRecordSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ApprovalRecordMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ApprovalRecordMaxAggregateInputType
  }

  export type GetApprovalRecordAggregateType<T extends ApprovalRecordAggregateArgs> = {
        [P in keyof T & keyof AggregateApprovalRecord]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateApprovalRecord[P]>
      : GetScalarType<T[P], AggregateApprovalRecord[P]>
  }




  export type ApprovalRecordGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ApprovalRecordWhereInput
    orderBy?: ApprovalRecordOrderByWithAggregationInput | ApprovalRecordOrderByWithAggregationInput[]
    by: ApprovalRecordScalarFieldEnum[] | ApprovalRecordScalarFieldEnum
    having?: ApprovalRecordScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ApprovalRecordCountAggregateInputType | true
    _avg?: ApprovalRecordAvgAggregateInputType
    _sum?: ApprovalRecordSumAggregateInputType
    _min?: ApprovalRecordMinAggregateInputType
    _max?: ApprovalRecordMaxAggregateInputType
  }

  export type ApprovalRecordGroupByOutputType = {
    id: bigint
    mrRecordId: bigint
    reviewRecordId: bigint | null
    approverId: string
    status: $Enums.ApprovalStatus
    comments: string | null
    createdAt: Date
    _count: ApprovalRecordCountAggregateOutputType | null
    _avg: ApprovalRecordAvgAggregateOutputType | null
    _sum: ApprovalRecordSumAggregateOutputType | null
    _min: ApprovalRecordMinAggregateOutputType | null
    _max: ApprovalRecordMaxAggregateOutputType | null
  }

  type GetApprovalRecordGroupByPayload<T extends ApprovalRecordGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ApprovalRecordGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ApprovalRecordGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ApprovalRecordGroupByOutputType[P]>
            : GetScalarType<T[P], ApprovalRecordGroupByOutputType[P]>
        }
      >
    >


  export type ApprovalRecordSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    mrRecordId?: boolean
    reviewRecordId?: boolean
    approverId?: boolean
    status?: boolean
    comments?: boolean
    createdAt?: boolean
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
    ReviewRecord?: boolean | ApprovalRecord$ReviewRecordArgs<ExtArgs>
    User?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["approvalRecord"]>

  export type ApprovalRecordSelectScalar = {
    id?: boolean
    mrRecordId?: boolean
    reviewRecordId?: boolean
    approverId?: boolean
    status?: boolean
    comments?: boolean
    createdAt?: boolean
  }

  export type ApprovalRecordInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
    ReviewRecord?: boolean | ApprovalRecord$ReviewRecordArgs<ExtArgs>
    User?: boolean | UserDefaultArgs<ExtArgs>
  }


  export type $ApprovalRecordPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ApprovalRecord"
    objects: {
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>
      ReviewRecord: Prisma.$ReviewRecordPayload<ExtArgs> | null
      User: Prisma.$UserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      mrRecordId: bigint
      reviewRecordId: bigint | null
      approverId: string
      status: $Enums.ApprovalStatus
      comments: string | null
      createdAt: Date
    }, ExtArgs["result"]["approvalRecord"]>
    composites: {}
  }


  type ApprovalRecordGetPayload<S extends boolean | null | undefined | ApprovalRecordDefaultArgs> = $Result.GetResult<Prisma.$ApprovalRecordPayload, S>

  type ApprovalRecordCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<ApprovalRecordFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: ApprovalRecordCountAggregateInputType | true
    }

  export interface ApprovalRecordDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ApprovalRecord'], meta: { name: 'ApprovalRecord' } }
    /**
     * Find zero or one ApprovalRecord that matches the filter.
     * @param {ApprovalRecordFindUniqueArgs} args - Arguments to find a ApprovalRecord
     * @example
     * // Get one ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends ApprovalRecordFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordFindUniqueArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one ApprovalRecord that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {ApprovalRecordFindUniqueOrThrowArgs} args - Arguments to find a ApprovalRecord
     * @example
     * // Get one ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends ApprovalRecordFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first ApprovalRecord that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordFindFirstArgs} args - Arguments to find a ApprovalRecord
     * @example
     * // Get one ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends ApprovalRecordFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordFindFirstArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first ApprovalRecord that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordFindFirstOrThrowArgs} args - Arguments to find a ApprovalRecord
     * @example
     * // Get one ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends ApprovalRecordFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more ApprovalRecords that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ApprovalRecords
     * const approvalRecords = await prisma.approvalRecord.findMany()
     * 
     * // Get first 10 ApprovalRecords
     * const approvalRecords = await prisma.approvalRecord.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const approvalRecordWithIdOnly = await prisma.approvalRecord.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends ApprovalRecordFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a ApprovalRecord.
     * @param {ApprovalRecordCreateArgs} args - Arguments to create a ApprovalRecord.
     * @example
     * // Create one ApprovalRecord
     * const ApprovalRecord = await prisma.approvalRecord.create({
     *   data: {
     *     // ... data to create a ApprovalRecord
     *   }
     * })
     * 
    **/
    create<T extends ApprovalRecordCreateArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordCreateArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many ApprovalRecords.
     *     @param {ApprovalRecordCreateManyArgs} args - Arguments to create many ApprovalRecords.
     *     @example
     *     // Create many ApprovalRecords
     *     const approvalRecord = await prisma.approvalRecord.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends ApprovalRecordCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a ApprovalRecord.
     * @param {ApprovalRecordDeleteArgs} args - Arguments to delete one ApprovalRecord.
     * @example
     * // Delete one ApprovalRecord
     * const ApprovalRecord = await prisma.approvalRecord.delete({
     *   where: {
     *     // ... filter to delete one ApprovalRecord
     *   }
     * })
     * 
    **/
    delete<T extends ApprovalRecordDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordDeleteArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one ApprovalRecord.
     * @param {ApprovalRecordUpdateArgs} args - Arguments to update one ApprovalRecord.
     * @example
     * // Update one ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends ApprovalRecordUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordUpdateArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more ApprovalRecords.
     * @param {ApprovalRecordDeleteManyArgs} args - Arguments to filter ApprovalRecords to delete.
     * @example
     * // Delete a few ApprovalRecords
     * const { count } = await prisma.approvalRecord.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends ApprovalRecordDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ApprovalRecordDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ApprovalRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ApprovalRecords
     * const approvalRecord = await prisma.approvalRecord.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends ApprovalRecordUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one ApprovalRecord.
     * @param {ApprovalRecordUpsertArgs} args - Arguments to update or create a ApprovalRecord.
     * @example
     * // Update or create a ApprovalRecord
     * const approvalRecord = await prisma.approvalRecord.upsert({
     *   create: {
     *     // ... data to create a ApprovalRecord
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ApprovalRecord we want to update
     *   }
     * })
    **/
    upsert<T extends ApprovalRecordUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, ApprovalRecordUpsertArgs<ExtArgs>>
    ): Prisma__ApprovalRecordClient<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of ApprovalRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordCountArgs} args - Arguments to filter ApprovalRecords to count.
     * @example
     * // Count the number of ApprovalRecords
     * const count = await prisma.approvalRecord.count({
     *   where: {
     *     // ... the filter for the ApprovalRecords we want to count
     *   }
     * })
    **/
    count<T extends ApprovalRecordCountArgs>(
      args?: Subset<T, ApprovalRecordCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ApprovalRecordCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ApprovalRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ApprovalRecordAggregateArgs>(args: Subset<T, ApprovalRecordAggregateArgs>): Prisma.PrismaPromise<GetApprovalRecordAggregateType<T>>

    /**
     * Group by ApprovalRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ApprovalRecordGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ApprovalRecordGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ApprovalRecordGroupByArgs['orderBy'] }
        : { orderBy?: ApprovalRecordGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ApprovalRecordGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetApprovalRecordGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ApprovalRecord model
   */
  readonly fields: ApprovalRecordFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ApprovalRecord.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ApprovalRecordClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    MRRecord<T extends MRRecordDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MRRecordDefaultArgs<ExtArgs>>): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    ReviewRecord<T extends ApprovalRecord$ReviewRecordArgs<ExtArgs> = {}>(args?: Subset<T, ApprovalRecord$ReviewRecordArgs<ExtArgs>>): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'> | null, null, ExtArgs>;

    User<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the ApprovalRecord model
   */ 
  interface ApprovalRecordFieldRefs {
    readonly id: FieldRef<"ApprovalRecord", 'BigInt'>
    readonly mrRecordId: FieldRef<"ApprovalRecord", 'BigInt'>
    readonly reviewRecordId: FieldRef<"ApprovalRecord", 'BigInt'>
    readonly approverId: FieldRef<"ApprovalRecord", 'String'>
    readonly status: FieldRef<"ApprovalRecord", 'ApprovalStatus'>
    readonly comments: FieldRef<"ApprovalRecord", 'String'>
    readonly createdAt: FieldRef<"ApprovalRecord", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * ApprovalRecord findUnique
   */
  export type ApprovalRecordFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter, which ApprovalRecord to fetch.
     */
    where: ApprovalRecordWhereUniqueInput
  }


  /**
   * ApprovalRecord findUniqueOrThrow
   */
  export type ApprovalRecordFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter, which ApprovalRecord to fetch.
     */
    where: ApprovalRecordWhereUniqueInput
  }


  /**
   * ApprovalRecord findFirst
   */
  export type ApprovalRecordFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter, which ApprovalRecord to fetch.
     */
    where?: ApprovalRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ApprovalRecords to fetch.
     */
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ApprovalRecords.
     */
    cursor?: ApprovalRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ApprovalRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ApprovalRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ApprovalRecords.
     */
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * ApprovalRecord findFirstOrThrow
   */
  export type ApprovalRecordFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter, which ApprovalRecord to fetch.
     */
    where?: ApprovalRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ApprovalRecords to fetch.
     */
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ApprovalRecords.
     */
    cursor?: ApprovalRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ApprovalRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ApprovalRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ApprovalRecords.
     */
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * ApprovalRecord findMany
   */
  export type ApprovalRecordFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter, which ApprovalRecords to fetch.
     */
    where?: ApprovalRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ApprovalRecords to fetch.
     */
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ApprovalRecords.
     */
    cursor?: ApprovalRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ApprovalRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ApprovalRecords.
     */
    skip?: number
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * ApprovalRecord create
   */
  export type ApprovalRecordCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * The data needed to create a ApprovalRecord.
     */
    data: XOR<ApprovalRecordCreateInput, ApprovalRecordUncheckedCreateInput>
  }


  /**
   * ApprovalRecord createMany
   */
  export type ApprovalRecordCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ApprovalRecords.
     */
    data: ApprovalRecordCreateManyInput | ApprovalRecordCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * ApprovalRecord update
   */
  export type ApprovalRecordUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * The data needed to update a ApprovalRecord.
     */
    data: XOR<ApprovalRecordUpdateInput, ApprovalRecordUncheckedUpdateInput>
    /**
     * Choose, which ApprovalRecord to update.
     */
    where: ApprovalRecordWhereUniqueInput
  }


  /**
   * ApprovalRecord updateMany
   */
  export type ApprovalRecordUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ApprovalRecords.
     */
    data: XOR<ApprovalRecordUpdateManyMutationInput, ApprovalRecordUncheckedUpdateManyInput>
    /**
     * Filter which ApprovalRecords to update
     */
    where?: ApprovalRecordWhereInput
  }


  /**
   * ApprovalRecord upsert
   */
  export type ApprovalRecordUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * The filter to search for the ApprovalRecord to update in case it exists.
     */
    where: ApprovalRecordWhereUniqueInput
    /**
     * In case the ApprovalRecord found by the `where` argument doesn't exist, create a new ApprovalRecord with this data.
     */
    create: XOR<ApprovalRecordCreateInput, ApprovalRecordUncheckedCreateInput>
    /**
     * In case the ApprovalRecord was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ApprovalRecordUpdateInput, ApprovalRecordUncheckedUpdateInput>
  }


  /**
   * ApprovalRecord delete
   */
  export type ApprovalRecordDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    /**
     * Filter which ApprovalRecord to delete.
     */
    where: ApprovalRecordWhereUniqueInput
  }


  /**
   * ApprovalRecord deleteMany
   */
  export type ApprovalRecordDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ApprovalRecords to delete
     */
    where?: ApprovalRecordWhereInput
  }


  /**
   * ApprovalRecord.ReviewRecord
   */
  export type ApprovalRecord$ReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    where?: ReviewRecordWhereInput
  }


  /**
   * ApprovalRecord without action
   */
  export type ApprovalRecordDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
  }



  /**
   * Model AuditLog
   */

  export type AggregateAuditLog = {
    _count: AuditLogCountAggregateOutputType | null
    _avg: AuditLogAvgAggregateOutputType | null
    _sum: AuditLogSumAggregateOutputType | null
    _min: AuditLogMinAggregateOutputType | null
    _max: AuditLogMaxAggregateOutputType | null
  }

  export type AuditLogAvgAggregateOutputType = {
    id: number | null
  }

  export type AuditLogSumAggregateOutputType = {
    id: bigint | null
  }

  export type AuditLogMinAggregateOutputType = {
    id: bigint | null
    userId: string | null
    action: string | null
    details: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date | null
  }

  export type AuditLogMaxAggregateOutputType = {
    id: bigint | null
    userId: string | null
    action: string | null
    details: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date | null
  }

  export type AuditLogCountAggregateOutputType = {
    id: number
    userId: number
    action: number
    details: number
    ipAddress: number
    userAgent: number
    createdAt: number
    _all: number
  }


  export type AuditLogAvgAggregateInputType = {
    id?: true
  }

  export type AuditLogSumAggregateInputType = {
    id?: true
  }

  export type AuditLogMinAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    details?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
  }

  export type AuditLogMaxAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    details?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
  }

  export type AuditLogCountAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    details?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
    _all?: true
  }

  export type AuditLogAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AuditLog to aggregate.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AuditLogs
    **/
    _count?: true | AuditLogCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: AuditLogAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: AuditLogSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AuditLogMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AuditLogMaxAggregateInputType
  }

  export type GetAuditLogAggregateType<T extends AuditLogAggregateArgs> = {
        [P in keyof T & keyof AggregateAuditLog]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAuditLog[P]>
      : GetScalarType<T[P], AggregateAuditLog[P]>
  }




  export type AuditLogGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AuditLogWhereInput
    orderBy?: AuditLogOrderByWithAggregationInput | AuditLogOrderByWithAggregationInput[]
    by: AuditLogScalarFieldEnum[] | AuditLogScalarFieldEnum
    having?: AuditLogScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AuditLogCountAggregateInputType | true
    _avg?: AuditLogAvgAggregateInputType
    _sum?: AuditLogSumAggregateInputType
    _min?: AuditLogMinAggregateInputType
    _max?: AuditLogMaxAggregateInputType
  }

  export type AuditLogGroupByOutputType = {
    id: bigint
    userId: string
    action: string
    details: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date
    _count: AuditLogCountAggregateOutputType | null
    _avg: AuditLogAvgAggregateOutputType | null
    _sum: AuditLogSumAggregateOutputType | null
    _min: AuditLogMinAggregateOutputType | null
    _max: AuditLogMaxAggregateOutputType | null
  }

  type GetAuditLogGroupByPayload<T extends AuditLogGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AuditLogGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AuditLogGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AuditLogGroupByOutputType[P]>
            : GetScalarType<T[P], AuditLogGroupByOutputType[P]>
        }
      >
    >


  export type AuditLogSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    action?: boolean
    details?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
    User?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["auditLog"]>

  export type AuditLogSelectScalar = {
    id?: boolean
    userId?: boolean
    action?: boolean
    details?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
  }

  export type AuditLogInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    User?: boolean | UserDefaultArgs<ExtArgs>
  }


  export type $AuditLogPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AuditLog"
    objects: {
      User: Prisma.$UserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      userId: string
      action: string
      details: string | null
      ipAddress: string | null
      userAgent: string | null
      createdAt: Date
    }, ExtArgs["result"]["auditLog"]>
    composites: {}
  }


  type AuditLogGetPayload<S extends boolean | null | undefined | AuditLogDefaultArgs> = $Result.GetResult<Prisma.$AuditLogPayload, S>

  type AuditLogCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<AuditLogFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: AuditLogCountAggregateInputType | true
    }

  export interface AuditLogDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AuditLog'], meta: { name: 'AuditLog' } }
    /**
     * Find zero or one AuditLog that matches the filter.
     * @param {AuditLogFindUniqueArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends AuditLogFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogFindUniqueArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one AuditLog that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {AuditLogFindUniqueOrThrowArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends AuditLogFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first AuditLog that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindFirstArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends AuditLogFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogFindFirstArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first AuditLog that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindFirstOrThrowArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends AuditLogFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more AuditLogs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AuditLogs
     * const auditLogs = await prisma.auditLog.findMany()
     * 
     * // Get first 10 AuditLogs
     * const auditLogs = await prisma.auditLog.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const auditLogWithIdOnly = await prisma.auditLog.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends AuditLogFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a AuditLog.
     * @param {AuditLogCreateArgs} args - Arguments to create a AuditLog.
     * @example
     * // Create one AuditLog
     * const AuditLog = await prisma.auditLog.create({
     *   data: {
     *     // ... data to create a AuditLog
     *   }
     * })
     * 
    **/
    create<T extends AuditLogCreateArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogCreateArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many AuditLogs.
     *     @param {AuditLogCreateManyArgs} args - Arguments to create many AuditLogs.
     *     @example
     *     // Create many AuditLogs
     *     const auditLog = await prisma.auditLog.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends AuditLogCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a AuditLog.
     * @param {AuditLogDeleteArgs} args - Arguments to delete one AuditLog.
     * @example
     * // Delete one AuditLog
     * const AuditLog = await prisma.auditLog.delete({
     *   where: {
     *     // ... filter to delete one AuditLog
     *   }
     * })
     * 
    **/
    delete<T extends AuditLogDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogDeleteArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one AuditLog.
     * @param {AuditLogUpdateArgs} args - Arguments to update one AuditLog.
     * @example
     * // Update one AuditLog
     * const auditLog = await prisma.auditLog.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends AuditLogUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogUpdateArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more AuditLogs.
     * @param {AuditLogDeleteManyArgs} args - Arguments to filter AuditLogs to delete.
     * @example
     * // Delete a few AuditLogs
     * const { count } = await prisma.auditLog.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends AuditLogDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, AuditLogDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AuditLogs
     * const auditLog = await prisma.auditLog.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends AuditLogUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one AuditLog.
     * @param {AuditLogUpsertArgs} args - Arguments to update or create a AuditLog.
     * @example
     * // Update or create a AuditLog
     * const auditLog = await prisma.auditLog.upsert({
     *   create: {
     *     // ... data to create a AuditLog
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AuditLog we want to update
     *   }
     * })
    **/
    upsert<T extends AuditLogUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, AuditLogUpsertArgs<ExtArgs>>
    ): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of AuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogCountArgs} args - Arguments to filter AuditLogs to count.
     * @example
     * // Count the number of AuditLogs
     * const count = await prisma.auditLog.count({
     *   where: {
     *     // ... the filter for the AuditLogs we want to count
     *   }
     * })
    **/
    count<T extends AuditLogCountArgs>(
      args?: Subset<T, AuditLogCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AuditLogCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AuditLogAggregateArgs>(args: Subset<T, AuditLogAggregateArgs>): Prisma.PrismaPromise<GetAuditLogAggregateType<T>>

    /**
     * Group by AuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AuditLogGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AuditLogGroupByArgs['orderBy'] }
        : { orderBy?: AuditLogGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AuditLogGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAuditLogGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AuditLog model
   */
  readonly fields: AuditLogFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AuditLog.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AuditLogClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    User<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the AuditLog model
   */ 
  interface AuditLogFieldRefs {
    readonly id: FieldRef<"AuditLog", 'BigInt'>
    readonly userId: FieldRef<"AuditLog", 'String'>
    readonly action: FieldRef<"AuditLog", 'String'>
    readonly details: FieldRef<"AuditLog", 'String'>
    readonly ipAddress: FieldRef<"AuditLog", 'String'>
    readonly userAgent: FieldRef<"AuditLog", 'String'>
    readonly createdAt: FieldRef<"AuditLog", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * AuditLog findUnique
   */
  export type AuditLogFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where: AuditLogWhereUniqueInput
  }


  /**
   * AuditLog findUniqueOrThrow
   */
  export type AuditLogFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where: AuditLogWhereUniqueInput
  }


  /**
   * AuditLog findFirst
   */
  export type AuditLogFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AuditLogs.
     */
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }


  /**
   * AuditLog findFirstOrThrow
   */
  export type AuditLogFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AuditLogs.
     */
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }


  /**
   * AuditLog findMany
   */
  export type AuditLogFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLogs to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }


  /**
   * AuditLog create
   */
  export type AuditLogCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The data needed to create a AuditLog.
     */
    data: XOR<AuditLogCreateInput, AuditLogUncheckedCreateInput>
  }


  /**
   * AuditLog createMany
   */
  export type AuditLogCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AuditLogs.
     */
    data: AuditLogCreateManyInput | AuditLogCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * AuditLog update
   */
  export type AuditLogUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The data needed to update a AuditLog.
     */
    data: XOR<AuditLogUpdateInput, AuditLogUncheckedUpdateInput>
    /**
     * Choose, which AuditLog to update.
     */
    where: AuditLogWhereUniqueInput
  }


  /**
   * AuditLog updateMany
   */
  export type AuditLogUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AuditLogs.
     */
    data: XOR<AuditLogUpdateManyMutationInput, AuditLogUncheckedUpdateManyInput>
    /**
     * Filter which AuditLogs to update
     */
    where?: AuditLogWhereInput
  }


  /**
   * AuditLog upsert
   */
  export type AuditLogUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The filter to search for the AuditLog to update in case it exists.
     */
    where: AuditLogWhereUniqueInput
    /**
     * In case the AuditLog found by the `where` argument doesn't exist, create a new AuditLog with this data.
     */
    create: XOR<AuditLogCreateInput, AuditLogUncheckedCreateInput>
    /**
     * In case the AuditLog was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AuditLogUpdateInput, AuditLogUncheckedUpdateInput>
  }


  /**
   * AuditLog delete
   */
  export type AuditLogDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter which AuditLog to delete.
     */
    where: AuditLogWhereUniqueInput
  }


  /**
   * AuditLog deleteMany
   */
  export type AuditLogDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AuditLogs to delete
     */
    where?: AuditLogWhereInput
  }


  /**
   * AuditLog without action
   */
  export type AuditLogDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
  }



  /**
   * Model BuildTask
   */

  export type AggregateBuildTask = {
    _count: BuildTaskCountAggregateOutputType | null
    _avg: BuildTaskAvgAggregateOutputType | null
    _sum: BuildTaskSumAggregateOutputType | null
    _min: BuildTaskMinAggregateOutputType | null
    _max: BuildTaskMaxAggregateOutputType | null
  }

  export type BuildTaskAvgAggregateOutputType = {
    id: number | null
    mrRecordId: number | null
  }

  export type BuildTaskSumAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
  }

  export type BuildTaskMinAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    buildType: $Enums.BranchType | null
    status: $Enums.BuildStatus | null
    buildUrl: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type BuildTaskMaxAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    buildType: $Enums.BranchType | null
    status: $Enums.BuildStatus | null
    buildUrl: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type BuildTaskCountAggregateOutputType = {
    id: number
    mrRecordId: number
    buildType: number
    status: number
    buildUrl: number
    createdBy: number
    createdAt: number
    _all: number
  }


  export type BuildTaskAvgAggregateInputType = {
    id?: true
    mrRecordId?: true
  }

  export type BuildTaskSumAggregateInputType = {
    id?: true
    mrRecordId?: true
  }

  export type BuildTaskMinAggregateInputType = {
    id?: true
    mrRecordId?: true
    buildType?: true
    status?: true
    buildUrl?: true
    createdBy?: true
    createdAt?: true
  }

  export type BuildTaskMaxAggregateInputType = {
    id?: true
    mrRecordId?: true
    buildType?: true
    status?: true
    buildUrl?: true
    createdBy?: true
    createdAt?: true
  }

  export type BuildTaskCountAggregateInputType = {
    id?: true
    mrRecordId?: true
    buildType?: true
    status?: true
    buildUrl?: true
    createdBy?: true
    createdAt?: true
    _all?: true
  }

  export type BuildTaskAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BuildTask to aggregate.
     */
    where?: BuildTaskWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BuildTasks to fetch.
     */
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: BuildTaskWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BuildTasks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BuildTasks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned BuildTasks
    **/
    _count?: true | BuildTaskCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: BuildTaskAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: BuildTaskSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: BuildTaskMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: BuildTaskMaxAggregateInputType
  }

  export type GetBuildTaskAggregateType<T extends BuildTaskAggregateArgs> = {
        [P in keyof T & keyof AggregateBuildTask]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateBuildTask[P]>
      : GetScalarType<T[P], AggregateBuildTask[P]>
  }




  export type BuildTaskGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: BuildTaskWhereInput
    orderBy?: BuildTaskOrderByWithAggregationInput | BuildTaskOrderByWithAggregationInput[]
    by: BuildTaskScalarFieldEnum[] | BuildTaskScalarFieldEnum
    having?: BuildTaskScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: BuildTaskCountAggregateInputType | true
    _avg?: BuildTaskAvgAggregateInputType
    _sum?: BuildTaskSumAggregateInputType
    _min?: BuildTaskMinAggregateInputType
    _max?: BuildTaskMaxAggregateInputType
  }

  export type BuildTaskGroupByOutputType = {
    id: bigint
    mrRecordId: bigint
    buildType: $Enums.BranchType
    status: $Enums.BuildStatus
    buildUrl: string | null
    createdBy: string
    createdAt: Date
    _count: BuildTaskCountAggregateOutputType | null
    _avg: BuildTaskAvgAggregateOutputType | null
    _sum: BuildTaskSumAggregateOutputType | null
    _min: BuildTaskMinAggregateOutputType | null
    _max: BuildTaskMaxAggregateOutputType | null
  }

  type GetBuildTaskGroupByPayload<T extends BuildTaskGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<BuildTaskGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof BuildTaskGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], BuildTaskGroupByOutputType[P]>
            : GetScalarType<T[P], BuildTaskGroupByOutputType[P]>
        }
      >
    >


  export type BuildTaskSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    mrRecordId?: boolean
    buildType?: boolean
    status?: boolean
    buildUrl?: boolean
    createdBy?: boolean
    createdAt?: boolean
    User?: boolean | UserDefaultArgs<ExtArgs>
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["buildTask"]>

  export type BuildTaskSelectScalar = {
    id?: boolean
    mrRecordId?: boolean
    buildType?: boolean
    status?: boolean
    buildUrl?: boolean
    createdBy?: boolean
    createdAt?: boolean
  }

  export type BuildTaskInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    User?: boolean | UserDefaultArgs<ExtArgs>
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
  }


  export type $BuildTaskPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "BuildTask"
    objects: {
      User: Prisma.$UserPayload<ExtArgs>
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      mrRecordId: bigint
      buildType: $Enums.BranchType
      status: $Enums.BuildStatus
      buildUrl: string | null
      createdBy: string
      createdAt: Date
    }, ExtArgs["result"]["buildTask"]>
    composites: {}
  }


  type BuildTaskGetPayload<S extends boolean | null | undefined | BuildTaskDefaultArgs> = $Result.GetResult<Prisma.$BuildTaskPayload, S>

  type BuildTaskCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<BuildTaskFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: BuildTaskCountAggregateInputType | true
    }

  export interface BuildTaskDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['BuildTask'], meta: { name: 'BuildTask' } }
    /**
     * Find zero or one BuildTask that matches the filter.
     * @param {BuildTaskFindUniqueArgs} args - Arguments to find a BuildTask
     * @example
     * // Get one BuildTask
     * const buildTask = await prisma.buildTask.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends BuildTaskFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskFindUniqueArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one BuildTask that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {BuildTaskFindUniqueOrThrowArgs} args - Arguments to find a BuildTask
     * @example
     * // Get one BuildTask
     * const buildTask = await prisma.buildTask.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends BuildTaskFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first BuildTask that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskFindFirstArgs} args - Arguments to find a BuildTask
     * @example
     * // Get one BuildTask
     * const buildTask = await prisma.buildTask.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends BuildTaskFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskFindFirstArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first BuildTask that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskFindFirstOrThrowArgs} args - Arguments to find a BuildTask
     * @example
     * // Get one BuildTask
     * const buildTask = await prisma.buildTask.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends BuildTaskFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more BuildTasks that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all BuildTasks
     * const buildTasks = await prisma.buildTask.findMany()
     * 
     * // Get first 10 BuildTasks
     * const buildTasks = await prisma.buildTask.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const buildTaskWithIdOnly = await prisma.buildTask.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends BuildTaskFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a BuildTask.
     * @param {BuildTaskCreateArgs} args - Arguments to create a BuildTask.
     * @example
     * // Create one BuildTask
     * const BuildTask = await prisma.buildTask.create({
     *   data: {
     *     // ... data to create a BuildTask
     *   }
     * })
     * 
    **/
    create<T extends BuildTaskCreateArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskCreateArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many BuildTasks.
     *     @param {BuildTaskCreateManyArgs} args - Arguments to create many BuildTasks.
     *     @example
     *     // Create many BuildTasks
     *     const buildTask = await prisma.buildTask.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends BuildTaskCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a BuildTask.
     * @param {BuildTaskDeleteArgs} args - Arguments to delete one BuildTask.
     * @example
     * // Delete one BuildTask
     * const BuildTask = await prisma.buildTask.delete({
     *   where: {
     *     // ... filter to delete one BuildTask
     *   }
     * })
     * 
    **/
    delete<T extends BuildTaskDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskDeleteArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one BuildTask.
     * @param {BuildTaskUpdateArgs} args - Arguments to update one BuildTask.
     * @example
     * // Update one BuildTask
     * const buildTask = await prisma.buildTask.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends BuildTaskUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskUpdateArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more BuildTasks.
     * @param {BuildTaskDeleteManyArgs} args - Arguments to filter BuildTasks to delete.
     * @example
     * // Delete a few BuildTasks
     * const { count } = await prisma.buildTask.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends BuildTaskDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, BuildTaskDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more BuildTasks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many BuildTasks
     * const buildTask = await prisma.buildTask.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends BuildTaskUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one BuildTask.
     * @param {BuildTaskUpsertArgs} args - Arguments to update or create a BuildTask.
     * @example
     * // Update or create a BuildTask
     * const buildTask = await prisma.buildTask.upsert({
     *   create: {
     *     // ... data to create a BuildTask
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the BuildTask we want to update
     *   }
     * })
    **/
    upsert<T extends BuildTaskUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, BuildTaskUpsertArgs<ExtArgs>>
    ): Prisma__BuildTaskClient<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of BuildTasks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskCountArgs} args - Arguments to filter BuildTasks to count.
     * @example
     * // Count the number of BuildTasks
     * const count = await prisma.buildTask.count({
     *   where: {
     *     // ... the filter for the BuildTasks we want to count
     *   }
     * })
    **/
    count<T extends BuildTaskCountArgs>(
      args?: Subset<T, BuildTaskCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], BuildTaskCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a BuildTask.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends BuildTaskAggregateArgs>(args: Subset<T, BuildTaskAggregateArgs>): Prisma.PrismaPromise<GetBuildTaskAggregateType<T>>

    /**
     * Group by BuildTask.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BuildTaskGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends BuildTaskGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: BuildTaskGroupByArgs['orderBy'] }
        : { orderBy?: BuildTaskGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, BuildTaskGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetBuildTaskGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the BuildTask model
   */
  readonly fields: BuildTaskFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for BuildTask.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__BuildTaskClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    User<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    MRRecord<T extends MRRecordDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MRRecordDefaultArgs<ExtArgs>>): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the BuildTask model
   */ 
  interface BuildTaskFieldRefs {
    readonly id: FieldRef<"BuildTask", 'BigInt'>
    readonly mrRecordId: FieldRef<"BuildTask", 'BigInt'>
    readonly buildType: FieldRef<"BuildTask", 'BranchType'>
    readonly status: FieldRef<"BuildTask", 'BuildStatus'>
    readonly buildUrl: FieldRef<"BuildTask", 'String'>
    readonly createdBy: FieldRef<"BuildTask", 'String'>
    readonly createdAt: FieldRef<"BuildTask", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * BuildTask findUnique
   */
  export type BuildTaskFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter, which BuildTask to fetch.
     */
    where: BuildTaskWhereUniqueInput
  }


  /**
   * BuildTask findUniqueOrThrow
   */
  export type BuildTaskFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter, which BuildTask to fetch.
     */
    where: BuildTaskWhereUniqueInput
  }


  /**
   * BuildTask findFirst
   */
  export type BuildTaskFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter, which BuildTask to fetch.
     */
    where?: BuildTaskWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BuildTasks to fetch.
     */
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BuildTasks.
     */
    cursor?: BuildTaskWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BuildTasks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BuildTasks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BuildTasks.
     */
    distinct?: BuildTaskScalarFieldEnum | BuildTaskScalarFieldEnum[]
  }


  /**
   * BuildTask findFirstOrThrow
   */
  export type BuildTaskFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter, which BuildTask to fetch.
     */
    where?: BuildTaskWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BuildTasks to fetch.
     */
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BuildTasks.
     */
    cursor?: BuildTaskWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BuildTasks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BuildTasks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BuildTasks.
     */
    distinct?: BuildTaskScalarFieldEnum | BuildTaskScalarFieldEnum[]
  }


  /**
   * BuildTask findMany
   */
  export type BuildTaskFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter, which BuildTasks to fetch.
     */
    where?: BuildTaskWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BuildTasks to fetch.
     */
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing BuildTasks.
     */
    cursor?: BuildTaskWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BuildTasks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BuildTasks.
     */
    skip?: number
    distinct?: BuildTaskScalarFieldEnum | BuildTaskScalarFieldEnum[]
  }


  /**
   * BuildTask create
   */
  export type BuildTaskCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * The data needed to create a BuildTask.
     */
    data: XOR<BuildTaskCreateInput, BuildTaskUncheckedCreateInput>
  }


  /**
   * BuildTask createMany
   */
  export type BuildTaskCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many BuildTasks.
     */
    data: BuildTaskCreateManyInput | BuildTaskCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * BuildTask update
   */
  export type BuildTaskUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * The data needed to update a BuildTask.
     */
    data: XOR<BuildTaskUpdateInput, BuildTaskUncheckedUpdateInput>
    /**
     * Choose, which BuildTask to update.
     */
    where: BuildTaskWhereUniqueInput
  }


  /**
   * BuildTask updateMany
   */
  export type BuildTaskUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update BuildTasks.
     */
    data: XOR<BuildTaskUpdateManyMutationInput, BuildTaskUncheckedUpdateManyInput>
    /**
     * Filter which BuildTasks to update
     */
    where?: BuildTaskWhereInput
  }


  /**
   * BuildTask upsert
   */
  export type BuildTaskUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * The filter to search for the BuildTask to update in case it exists.
     */
    where: BuildTaskWhereUniqueInput
    /**
     * In case the BuildTask found by the `where` argument doesn't exist, create a new BuildTask with this data.
     */
    create: XOR<BuildTaskCreateInput, BuildTaskUncheckedCreateInput>
    /**
     * In case the BuildTask was found with the provided `where` argument, update it with this data.
     */
    update: XOR<BuildTaskUpdateInput, BuildTaskUncheckedUpdateInput>
  }


  /**
   * BuildTask delete
   */
  export type BuildTaskDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    /**
     * Filter which BuildTask to delete.
     */
    where: BuildTaskWhereUniqueInput
  }


  /**
   * BuildTask deleteMany
   */
  export type BuildTaskDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BuildTasks to delete
     */
    where?: BuildTaskWhereInput
  }


  /**
   * BuildTask without action
   */
  export type BuildTaskDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
  }



  /**
   * Model ReviewBranch
   */

  export type AggregateReviewBranch = {
    _count: ReviewBranchCountAggregateOutputType | null
    _avg: ReviewBranchAvgAggregateOutputType | null
    _sum: ReviewBranchSumAggregateOutputType | null
    _min: ReviewBranchMinAggregateOutputType | null
    _max: ReviewBranchMaxAggregateOutputType | null
  }

  export type ReviewBranchAvgAggregateOutputType = {
    id: number | null
  }

  export type ReviewBranchSumAggregateOutputType = {
    id: bigint | null
  }

  export type ReviewBranchMinAggregateOutputType = {
    id: bigint | null
    name: string | null
    type: $Enums.BranchType | null
    status: $Enums.BranchStatus | null
    description: string | null
    pmOwnerId: string | null
    wikiUrl: string | null
    createdAt: Date | null
  }

  export type ReviewBranchMaxAggregateOutputType = {
    id: bigint | null
    name: string | null
    type: $Enums.BranchType | null
    status: $Enums.BranchStatus | null
    description: string | null
    pmOwnerId: string | null
    wikiUrl: string | null
    createdAt: Date | null
  }

  export type ReviewBranchCountAggregateOutputType = {
    id: number
    name: number
    type: number
    status: number
    description: number
    pmOwnerId: number
    wikiUrl: number
    createdAt: number
    _all: number
  }


  export type ReviewBranchAvgAggregateInputType = {
    id?: true
  }

  export type ReviewBranchSumAggregateInputType = {
    id?: true
  }

  export type ReviewBranchMinAggregateInputType = {
    id?: true
    name?: true
    type?: true
    status?: true
    description?: true
    pmOwnerId?: true
    wikiUrl?: true
    createdAt?: true
  }

  export type ReviewBranchMaxAggregateInputType = {
    id?: true
    name?: true
    type?: true
    status?: true
    description?: true
    pmOwnerId?: true
    wikiUrl?: true
    createdAt?: true
  }

  export type ReviewBranchCountAggregateInputType = {
    id?: true
    name?: true
    type?: true
    status?: true
    description?: true
    pmOwnerId?: true
    wikiUrl?: true
    createdAt?: true
    _all?: true
  }

  export type ReviewBranchAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ReviewBranch to aggregate.
     */
    where?: ReviewBranchWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewBranches to fetch.
     */
    orderBy?: ReviewBranchOrderByWithRelationInput | ReviewBranchOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ReviewBranchWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewBranches from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewBranches.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ReviewBranches
    **/
    _count?: true | ReviewBranchCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: ReviewBranchAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: ReviewBranchSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ReviewBranchMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ReviewBranchMaxAggregateInputType
  }

  export type GetReviewBranchAggregateType<T extends ReviewBranchAggregateArgs> = {
        [P in keyof T & keyof AggregateReviewBranch]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateReviewBranch[P]>
      : GetScalarType<T[P], AggregateReviewBranch[P]>
  }




  export type ReviewBranchGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewBranchWhereInput
    orderBy?: ReviewBranchOrderByWithAggregationInput | ReviewBranchOrderByWithAggregationInput[]
    by: ReviewBranchScalarFieldEnum[] | ReviewBranchScalarFieldEnum
    having?: ReviewBranchScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ReviewBranchCountAggregateInputType | true
    _avg?: ReviewBranchAvgAggregateInputType
    _sum?: ReviewBranchSumAggregateInputType
    _min?: ReviewBranchMinAggregateInputType
    _max?: ReviewBranchMaxAggregateInputType
  }

  export type ReviewBranchGroupByOutputType = {
    id: bigint
    name: string
    type: $Enums.BranchType
    status: $Enums.BranchStatus
    description: string | null
    pmOwnerId: string | null
    wikiUrl: string | null
    createdAt: Date
    _count: ReviewBranchCountAggregateOutputType | null
    _avg: ReviewBranchAvgAggregateOutputType | null
    _sum: ReviewBranchSumAggregateOutputType | null
    _min: ReviewBranchMinAggregateOutputType | null
    _max: ReviewBranchMaxAggregateOutputType | null
  }

  type GetReviewBranchGroupByPayload<T extends ReviewBranchGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ReviewBranchGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ReviewBranchGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ReviewBranchGroupByOutputType[P]>
            : GetScalarType<T[P], ReviewBranchGroupByOutputType[P]>
        }
      >
    >


  export type ReviewBranchSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    type?: boolean
    status?: boolean
    description?: boolean
    pmOwnerId?: boolean
    wikiUrl?: boolean
    createdAt?: boolean
    ReviewRecord?: boolean | ReviewBranch$ReviewRecordArgs<ExtArgs>
    User?: boolean | ReviewBranch$UserArgs<ExtArgs>
    _count?: boolean | ReviewBranchCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["reviewBranch"]>

  export type ReviewBranchSelectScalar = {
    id?: boolean
    name?: boolean
    type?: boolean
    status?: boolean
    description?: boolean
    pmOwnerId?: boolean
    wikiUrl?: boolean
    createdAt?: boolean
  }

  export type ReviewBranchInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    ReviewRecord?: boolean | ReviewBranch$ReviewRecordArgs<ExtArgs>
    User?: boolean | ReviewBranch$UserArgs<ExtArgs>
    _count?: boolean | ReviewBranchCountOutputTypeDefaultArgs<ExtArgs>
  }


  export type $ReviewBranchPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ReviewBranch"
    objects: {
      ReviewRecord: Prisma.$ReviewRecordPayload<ExtArgs>[]
      User: Prisma.$UserPayload<ExtArgs> | null
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      name: string
      type: $Enums.BranchType
      status: $Enums.BranchStatus
      description: string | null
      pmOwnerId: string | null
      wikiUrl: string | null
      createdAt: Date
    }, ExtArgs["result"]["reviewBranch"]>
    composites: {}
  }


  type ReviewBranchGetPayload<S extends boolean | null | undefined | ReviewBranchDefaultArgs> = $Result.GetResult<Prisma.$ReviewBranchPayload, S>

  type ReviewBranchCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<ReviewBranchFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: ReviewBranchCountAggregateInputType | true
    }

  export interface ReviewBranchDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ReviewBranch'], meta: { name: 'ReviewBranch' } }
    /**
     * Find zero or one ReviewBranch that matches the filter.
     * @param {ReviewBranchFindUniqueArgs} args - Arguments to find a ReviewBranch
     * @example
     * // Get one ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends ReviewBranchFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchFindUniqueArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one ReviewBranch that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {ReviewBranchFindUniqueOrThrowArgs} args - Arguments to find a ReviewBranch
     * @example
     * // Get one ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends ReviewBranchFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first ReviewBranch that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchFindFirstArgs} args - Arguments to find a ReviewBranch
     * @example
     * // Get one ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends ReviewBranchFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchFindFirstArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first ReviewBranch that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchFindFirstOrThrowArgs} args - Arguments to find a ReviewBranch
     * @example
     * // Get one ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends ReviewBranchFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more ReviewBranches that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ReviewBranches
     * const reviewBranches = await prisma.reviewBranch.findMany()
     * 
     * // Get first 10 ReviewBranches
     * const reviewBranches = await prisma.reviewBranch.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const reviewBranchWithIdOnly = await prisma.reviewBranch.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends ReviewBranchFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a ReviewBranch.
     * @param {ReviewBranchCreateArgs} args - Arguments to create a ReviewBranch.
     * @example
     * // Create one ReviewBranch
     * const ReviewBranch = await prisma.reviewBranch.create({
     *   data: {
     *     // ... data to create a ReviewBranch
     *   }
     * })
     * 
    **/
    create<T extends ReviewBranchCreateArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchCreateArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many ReviewBranches.
     *     @param {ReviewBranchCreateManyArgs} args - Arguments to create many ReviewBranches.
     *     @example
     *     // Create many ReviewBranches
     *     const reviewBranch = await prisma.reviewBranch.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends ReviewBranchCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a ReviewBranch.
     * @param {ReviewBranchDeleteArgs} args - Arguments to delete one ReviewBranch.
     * @example
     * // Delete one ReviewBranch
     * const ReviewBranch = await prisma.reviewBranch.delete({
     *   where: {
     *     // ... filter to delete one ReviewBranch
     *   }
     * })
     * 
    **/
    delete<T extends ReviewBranchDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchDeleteArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one ReviewBranch.
     * @param {ReviewBranchUpdateArgs} args - Arguments to update one ReviewBranch.
     * @example
     * // Update one ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends ReviewBranchUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchUpdateArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more ReviewBranches.
     * @param {ReviewBranchDeleteManyArgs} args - Arguments to filter ReviewBranches to delete.
     * @example
     * // Delete a few ReviewBranches
     * const { count } = await prisma.reviewBranch.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends ReviewBranchDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewBranchDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ReviewBranches.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ReviewBranches
     * const reviewBranch = await prisma.reviewBranch.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends ReviewBranchUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one ReviewBranch.
     * @param {ReviewBranchUpsertArgs} args - Arguments to update or create a ReviewBranch.
     * @example
     * // Update or create a ReviewBranch
     * const reviewBranch = await prisma.reviewBranch.upsert({
     *   create: {
     *     // ... data to create a ReviewBranch
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ReviewBranch we want to update
     *   }
     * })
    **/
    upsert<T extends ReviewBranchUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewBranchUpsertArgs<ExtArgs>>
    ): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of ReviewBranches.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchCountArgs} args - Arguments to filter ReviewBranches to count.
     * @example
     * // Count the number of ReviewBranches
     * const count = await prisma.reviewBranch.count({
     *   where: {
     *     // ... the filter for the ReviewBranches we want to count
     *   }
     * })
    **/
    count<T extends ReviewBranchCountArgs>(
      args?: Subset<T, ReviewBranchCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ReviewBranchCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ReviewBranch.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ReviewBranchAggregateArgs>(args: Subset<T, ReviewBranchAggregateArgs>): Prisma.PrismaPromise<GetReviewBranchAggregateType<T>>

    /**
     * Group by ReviewBranch.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewBranchGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ReviewBranchGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ReviewBranchGroupByArgs['orderBy'] }
        : { orderBy?: ReviewBranchGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ReviewBranchGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetReviewBranchGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ReviewBranch model
   */
  readonly fields: ReviewBranchFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ReviewBranch.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ReviewBranchClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    ReviewRecord<T extends ReviewBranch$ReviewRecordArgs<ExtArgs> = {}>(args?: Subset<T, ReviewBranch$ReviewRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    User<T extends ReviewBranch$UserArgs<ExtArgs> = {}>(args?: Subset<T, ReviewBranch$UserArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | null, null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the ReviewBranch model
   */ 
  interface ReviewBranchFieldRefs {
    readonly id: FieldRef<"ReviewBranch", 'BigInt'>
    readonly name: FieldRef<"ReviewBranch", 'String'>
    readonly type: FieldRef<"ReviewBranch", 'BranchType'>
    readonly status: FieldRef<"ReviewBranch", 'BranchStatus'>
    readonly description: FieldRef<"ReviewBranch", 'String'>
    readonly pmOwnerId: FieldRef<"ReviewBranch", 'String'>
    readonly wikiUrl: FieldRef<"ReviewBranch", 'String'>
    readonly createdAt: FieldRef<"ReviewBranch", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * ReviewBranch findUnique
   */
  export type ReviewBranchFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter, which ReviewBranch to fetch.
     */
    where: ReviewBranchWhereUniqueInput
  }


  /**
   * ReviewBranch findUniqueOrThrow
   */
  export type ReviewBranchFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter, which ReviewBranch to fetch.
     */
    where: ReviewBranchWhereUniqueInput
  }


  /**
   * ReviewBranch findFirst
   */
  export type ReviewBranchFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter, which ReviewBranch to fetch.
     */
    where?: ReviewBranchWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewBranches to fetch.
     */
    orderBy?: ReviewBranchOrderByWithRelationInput | ReviewBranchOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ReviewBranches.
     */
    cursor?: ReviewBranchWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewBranches from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewBranches.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ReviewBranches.
     */
    distinct?: ReviewBranchScalarFieldEnum | ReviewBranchScalarFieldEnum[]
  }


  /**
   * ReviewBranch findFirstOrThrow
   */
  export type ReviewBranchFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter, which ReviewBranch to fetch.
     */
    where?: ReviewBranchWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewBranches to fetch.
     */
    orderBy?: ReviewBranchOrderByWithRelationInput | ReviewBranchOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ReviewBranches.
     */
    cursor?: ReviewBranchWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewBranches from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewBranches.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ReviewBranches.
     */
    distinct?: ReviewBranchScalarFieldEnum | ReviewBranchScalarFieldEnum[]
  }


  /**
   * ReviewBranch findMany
   */
  export type ReviewBranchFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter, which ReviewBranches to fetch.
     */
    where?: ReviewBranchWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewBranches to fetch.
     */
    orderBy?: ReviewBranchOrderByWithRelationInput | ReviewBranchOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ReviewBranches.
     */
    cursor?: ReviewBranchWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewBranches from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewBranches.
     */
    skip?: number
    distinct?: ReviewBranchScalarFieldEnum | ReviewBranchScalarFieldEnum[]
  }


  /**
   * ReviewBranch create
   */
  export type ReviewBranchCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * The data needed to create a ReviewBranch.
     */
    data: XOR<ReviewBranchCreateInput, ReviewBranchUncheckedCreateInput>
  }


  /**
   * ReviewBranch createMany
   */
  export type ReviewBranchCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ReviewBranches.
     */
    data: ReviewBranchCreateManyInput | ReviewBranchCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * ReviewBranch update
   */
  export type ReviewBranchUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * The data needed to update a ReviewBranch.
     */
    data: XOR<ReviewBranchUpdateInput, ReviewBranchUncheckedUpdateInput>
    /**
     * Choose, which ReviewBranch to update.
     */
    where: ReviewBranchWhereUniqueInput
  }


  /**
   * ReviewBranch updateMany
   */
  export type ReviewBranchUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ReviewBranches.
     */
    data: XOR<ReviewBranchUpdateManyMutationInput, ReviewBranchUncheckedUpdateManyInput>
    /**
     * Filter which ReviewBranches to update
     */
    where?: ReviewBranchWhereInput
  }


  /**
   * ReviewBranch upsert
   */
  export type ReviewBranchUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * The filter to search for the ReviewBranch to update in case it exists.
     */
    where: ReviewBranchWhereUniqueInput
    /**
     * In case the ReviewBranch found by the `where` argument doesn't exist, create a new ReviewBranch with this data.
     */
    create: XOR<ReviewBranchCreateInput, ReviewBranchUncheckedCreateInput>
    /**
     * In case the ReviewBranch was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ReviewBranchUpdateInput, ReviewBranchUncheckedUpdateInput>
  }


  /**
   * ReviewBranch delete
   */
  export type ReviewBranchDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    /**
     * Filter which ReviewBranch to delete.
     */
    where: ReviewBranchWhereUniqueInput
  }


  /**
   * ReviewBranch deleteMany
   */
  export type ReviewBranchDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ReviewBranches to delete
     */
    where?: ReviewBranchWhereInput
  }


  /**
   * ReviewBranch.ReviewRecord
   */
  export type ReviewBranch$ReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    where?: ReviewRecordWhereInput
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    cursor?: ReviewRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * ReviewBranch.User
   */
  export type ReviewBranch$UserArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
  }


  /**
   * ReviewBranch without action
   */
  export type ReviewBranchDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
  }



  /**
   * Model MRRecord
   */

  export type AggregateMRRecord = {
    _count: MRRecordCountAggregateOutputType | null
    _avg: MRRecordAvgAggregateOutputType | null
    _sum: MRRecordSumAggregateOutputType | null
    _min: MRRecordMinAggregateOutputType | null
    _max: MRRecordMaxAggregateOutputType | null
  }

  export type MRRecordAvgAggregateOutputType = {
    id: number | null
    projectId: number | null
  }

  export type MRRecordSumAggregateOutputType = {
    id: bigint | null
    projectId: bigint | null
  }

  export type MRRecordMinAggregateOutputType = {
    id: bigint | null
    projectId: bigint | null
    description: string | null
    mrUrl: string | null
    selfTestResult: string | null
    problemType: $Enums.ProblemType | null
    createdBy: string | null
    createdAt: Date | null
    plannedReviewDate: Date | null
    reviewStatus: $Enums.ReviewStatus | null
    reviewType: string | null
  }

  export type MRRecordMaxAggregateOutputType = {
    id: bigint | null
    projectId: bigint | null
    description: string | null
    mrUrl: string | null
    selfTestResult: string | null
    problemType: $Enums.ProblemType | null
    createdBy: string | null
    createdAt: Date | null
    plannedReviewDate: Date | null
    reviewStatus: $Enums.ReviewStatus | null
    reviewType: string | null
  }

  export type MRRecordCountAggregateOutputType = {
    id: number
    ar_or_dts_Numbers: number
    projectId: number
    description: number
    mrUrl: number
    mrType: number
    selfTestResult: number
    problemType: number
    impactFactors: number
    createdBy: number
    createdAt: number
    plannedReviewDate: number
    reviewStatus: number
    reviewType: number
    _all: number
  }


  export type MRRecordAvgAggregateInputType = {
    id?: true
    projectId?: true
  }

  export type MRRecordSumAggregateInputType = {
    id?: true
    projectId?: true
  }

  export type MRRecordMinAggregateInputType = {
    id?: true
    projectId?: true
    description?: true
    mrUrl?: true
    selfTestResult?: true
    problemType?: true
    createdBy?: true
    createdAt?: true
    plannedReviewDate?: true
    reviewStatus?: true
    reviewType?: true
  }

  export type MRRecordMaxAggregateInputType = {
    id?: true
    projectId?: true
    description?: true
    mrUrl?: true
    selfTestResult?: true
    problemType?: true
    createdBy?: true
    createdAt?: true
    plannedReviewDate?: true
    reviewStatus?: true
    reviewType?: true
  }

  export type MRRecordCountAggregateInputType = {
    id?: true
    ar_or_dts_Numbers?: true
    projectId?: true
    description?: true
    mrUrl?: true
    mrType?: true
    selfTestResult?: true
    problemType?: true
    impactFactors?: true
    createdBy?: true
    createdAt?: true
    plannedReviewDate?: true
    reviewStatus?: true
    reviewType?: true
    _all?: true
  }

  export type MRRecordAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MRRecord to aggregate.
     */
    where?: MRRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MRRecords to fetch.
     */
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: MRRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MRRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MRRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned MRRecords
    **/
    _count?: true | MRRecordCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: MRRecordAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: MRRecordSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: MRRecordMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: MRRecordMaxAggregateInputType
  }

  export type GetMRRecordAggregateType<T extends MRRecordAggregateArgs> = {
        [P in keyof T & keyof AggregateMRRecord]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateMRRecord[P]>
      : GetScalarType<T[P], AggregateMRRecord[P]>
  }




  export type MRRecordGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MRRecordWhereInput
    orderBy?: MRRecordOrderByWithAggregationInput | MRRecordOrderByWithAggregationInput[]
    by: MRRecordScalarFieldEnum[] | MRRecordScalarFieldEnum
    having?: MRRecordScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: MRRecordCountAggregateInputType | true
    _avg?: MRRecordAvgAggregateInputType
    _sum?: MRRecordSumAggregateInputType
    _min?: MRRecordMinAggregateInputType
    _max?: MRRecordMaxAggregateInputType
  }

  export type MRRecordGroupByOutputType = {
    id: bigint
    ar_or_dts_Numbers: string[]
    projectId: bigint
    description: string
    mrUrl: string
    mrType: $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors: $Enums.ImpactFactor[]
    createdBy: string
    createdAt: Date
    plannedReviewDate: Date | null
    reviewStatus: $Enums.ReviewStatus
    reviewType: string
    _count: MRRecordCountAggregateOutputType | null
    _avg: MRRecordAvgAggregateOutputType | null
    _sum: MRRecordSumAggregateOutputType | null
    _min: MRRecordMinAggregateOutputType | null
    _max: MRRecordMaxAggregateOutputType | null
  }

  type GetMRRecordGroupByPayload<T extends MRRecordGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<MRRecordGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof MRRecordGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], MRRecordGroupByOutputType[P]>
            : GetScalarType<T[P], MRRecordGroupByOutputType[P]>
        }
      >
    >


  export type MRRecordSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    ar_or_dts_Numbers?: boolean
    projectId?: boolean
    description?: boolean
    mrUrl?: boolean
    mrType?: boolean
    selfTestResult?: boolean
    problemType?: boolean
    impactFactors?: boolean
    createdBy?: boolean
    createdAt?: boolean
    plannedReviewDate?: boolean
    reviewStatus?: boolean
    reviewType?: boolean
    BuildTask?: boolean | MRRecord$BuildTaskArgs<ExtArgs>
    User?: boolean | UserDefaultArgs<ExtArgs>
    Project?: boolean | ProjectDefaultArgs<ExtArgs>
    ReviewRecord?: boolean | MRRecord$ReviewRecordArgs<ExtArgs>
    TestResult?: boolean | MRRecord$TestResultArgs<ExtArgs>
    ApprovalRecord?: boolean | MRRecord$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | MRRecordCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["mRRecord"]>

  export type MRRecordSelectScalar = {
    id?: boolean
    ar_or_dts_Numbers?: boolean
    projectId?: boolean
    description?: boolean
    mrUrl?: boolean
    mrType?: boolean
    selfTestResult?: boolean
    problemType?: boolean
    impactFactors?: boolean
    createdBy?: boolean
    createdAt?: boolean
    plannedReviewDate?: boolean
    reviewStatus?: boolean
    reviewType?: boolean
  }

  export type MRRecordInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    BuildTask?: boolean | MRRecord$BuildTaskArgs<ExtArgs>
    User?: boolean | UserDefaultArgs<ExtArgs>
    Project?: boolean | ProjectDefaultArgs<ExtArgs>
    ReviewRecord?: boolean | MRRecord$ReviewRecordArgs<ExtArgs>
    TestResult?: boolean | MRRecord$TestResultArgs<ExtArgs>
    ApprovalRecord?: boolean | MRRecord$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | MRRecordCountOutputTypeDefaultArgs<ExtArgs>
  }


  export type $MRRecordPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "MRRecord"
    objects: {
      BuildTask: Prisma.$BuildTaskPayload<ExtArgs>[]
      User: Prisma.$UserPayload<ExtArgs>
      Project: Prisma.$ProjectPayload<ExtArgs>
      ReviewRecord: Prisma.$ReviewRecordPayload<ExtArgs>[]
      TestResult: Prisma.$TestResultPayload<ExtArgs>[]
      ApprovalRecord: Prisma.$ApprovalRecordPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      ar_or_dts_Numbers: string[]
      projectId: bigint
      description: string
      mrUrl: string
      mrType: $Enums.BranchType[]
      selfTestResult: string
      problemType: $Enums.ProblemType
      impactFactors: $Enums.ImpactFactor[]
      createdBy: string
      createdAt: Date
      plannedReviewDate: Date | null
      reviewStatus: $Enums.ReviewStatus
      reviewType: string
    }, ExtArgs["result"]["mRRecord"]>
    composites: {}
  }


  type MRRecordGetPayload<S extends boolean | null | undefined | MRRecordDefaultArgs> = $Result.GetResult<Prisma.$MRRecordPayload, S>

  type MRRecordCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<MRRecordFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: MRRecordCountAggregateInputType | true
    }

  export interface MRRecordDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['MRRecord'], meta: { name: 'MRRecord' } }
    /**
     * Find zero or one MRRecord that matches the filter.
     * @param {MRRecordFindUniqueArgs} args - Arguments to find a MRRecord
     * @example
     * // Get one MRRecord
     * const mRRecord = await prisma.mRRecord.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends MRRecordFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordFindUniqueArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one MRRecord that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {MRRecordFindUniqueOrThrowArgs} args - Arguments to find a MRRecord
     * @example
     * // Get one MRRecord
     * const mRRecord = await prisma.mRRecord.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends MRRecordFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first MRRecord that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordFindFirstArgs} args - Arguments to find a MRRecord
     * @example
     * // Get one MRRecord
     * const mRRecord = await prisma.mRRecord.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends MRRecordFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordFindFirstArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first MRRecord that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordFindFirstOrThrowArgs} args - Arguments to find a MRRecord
     * @example
     * // Get one MRRecord
     * const mRRecord = await prisma.mRRecord.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends MRRecordFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more MRRecords that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all MRRecords
     * const mRRecords = await prisma.mRRecord.findMany()
     * 
     * // Get first 10 MRRecords
     * const mRRecords = await prisma.mRRecord.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const mRRecordWithIdOnly = await prisma.mRRecord.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends MRRecordFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a MRRecord.
     * @param {MRRecordCreateArgs} args - Arguments to create a MRRecord.
     * @example
     * // Create one MRRecord
     * const MRRecord = await prisma.mRRecord.create({
     *   data: {
     *     // ... data to create a MRRecord
     *   }
     * })
     * 
    **/
    create<T extends MRRecordCreateArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordCreateArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many MRRecords.
     *     @param {MRRecordCreateManyArgs} args - Arguments to create many MRRecords.
     *     @example
     *     // Create many MRRecords
     *     const mRRecord = await prisma.mRRecord.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends MRRecordCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a MRRecord.
     * @param {MRRecordDeleteArgs} args - Arguments to delete one MRRecord.
     * @example
     * // Delete one MRRecord
     * const MRRecord = await prisma.mRRecord.delete({
     *   where: {
     *     // ... filter to delete one MRRecord
     *   }
     * })
     * 
    **/
    delete<T extends MRRecordDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordDeleteArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one MRRecord.
     * @param {MRRecordUpdateArgs} args - Arguments to update one MRRecord.
     * @example
     * // Update one MRRecord
     * const mRRecord = await prisma.mRRecord.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends MRRecordUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordUpdateArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more MRRecords.
     * @param {MRRecordDeleteManyArgs} args - Arguments to filter MRRecords to delete.
     * @example
     * // Delete a few MRRecords
     * const { count } = await prisma.mRRecord.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends MRRecordDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, MRRecordDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MRRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many MRRecords
     * const mRRecord = await prisma.mRRecord.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends MRRecordUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one MRRecord.
     * @param {MRRecordUpsertArgs} args - Arguments to update or create a MRRecord.
     * @example
     * // Update or create a MRRecord
     * const mRRecord = await prisma.mRRecord.upsert({
     *   create: {
     *     // ... data to create a MRRecord
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the MRRecord we want to update
     *   }
     * })
    **/
    upsert<T extends MRRecordUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, MRRecordUpsertArgs<ExtArgs>>
    ): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of MRRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordCountArgs} args - Arguments to filter MRRecords to count.
     * @example
     * // Count the number of MRRecords
     * const count = await prisma.mRRecord.count({
     *   where: {
     *     // ... the filter for the MRRecords we want to count
     *   }
     * })
    **/
    count<T extends MRRecordCountArgs>(
      args?: Subset<T, MRRecordCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], MRRecordCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a MRRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends MRRecordAggregateArgs>(args: Subset<T, MRRecordAggregateArgs>): Prisma.PrismaPromise<GetMRRecordAggregateType<T>>

    /**
     * Group by MRRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MRRecordGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends MRRecordGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: MRRecordGroupByArgs['orderBy'] }
        : { orderBy?: MRRecordGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, MRRecordGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetMRRecordGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the MRRecord model
   */
  readonly fields: MRRecordFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for MRRecord.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__MRRecordClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    BuildTask<T extends MRRecord$BuildTaskArgs<ExtArgs> = {}>(args?: Subset<T, MRRecord$BuildTaskArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findMany'> | Null>;

    User<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    Project<T extends ProjectDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ProjectDefaultArgs<ExtArgs>>): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    ReviewRecord<T extends MRRecord$ReviewRecordArgs<ExtArgs> = {}>(args?: Subset<T, MRRecord$ReviewRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    TestResult<T extends MRRecord$TestResultArgs<ExtArgs> = {}>(args?: Subset<T, MRRecord$TestResultArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findMany'> | Null>;

    ApprovalRecord<T extends MRRecord$ApprovalRecordArgs<ExtArgs> = {}>(args?: Subset<T, MRRecord$ApprovalRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the MRRecord model
   */ 
  interface MRRecordFieldRefs {
    readonly id: FieldRef<"MRRecord", 'BigInt'>
    readonly ar_or_dts_Numbers: FieldRef<"MRRecord", 'String[]'>
    readonly projectId: FieldRef<"MRRecord", 'BigInt'>
    readonly description: FieldRef<"MRRecord", 'String'>
    readonly mrUrl: FieldRef<"MRRecord", 'String'>
    readonly mrType: FieldRef<"MRRecord", 'BranchType[]'>
    readonly selfTestResult: FieldRef<"MRRecord", 'String'>
    readonly problemType: FieldRef<"MRRecord", 'ProblemType'>
    readonly impactFactors: FieldRef<"MRRecord", 'ImpactFactor[]'>
    readonly createdBy: FieldRef<"MRRecord", 'String'>
    readonly createdAt: FieldRef<"MRRecord", 'DateTime'>
    readonly plannedReviewDate: FieldRef<"MRRecord", 'DateTime'>
    readonly reviewStatus: FieldRef<"MRRecord", 'ReviewStatus'>
    readonly reviewType: FieldRef<"MRRecord", 'String'>
  }
    

  // Custom InputTypes

  /**
   * MRRecord findUnique
   */
  export type MRRecordFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter, which MRRecord to fetch.
     */
    where: MRRecordWhereUniqueInput
  }


  /**
   * MRRecord findUniqueOrThrow
   */
  export type MRRecordFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter, which MRRecord to fetch.
     */
    where: MRRecordWhereUniqueInput
  }


  /**
   * MRRecord findFirst
   */
  export type MRRecordFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter, which MRRecord to fetch.
     */
    where?: MRRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MRRecords to fetch.
     */
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MRRecords.
     */
    cursor?: MRRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MRRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MRRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MRRecords.
     */
    distinct?: MRRecordScalarFieldEnum | MRRecordScalarFieldEnum[]
  }


  /**
   * MRRecord findFirstOrThrow
   */
  export type MRRecordFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter, which MRRecord to fetch.
     */
    where?: MRRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MRRecords to fetch.
     */
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MRRecords.
     */
    cursor?: MRRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MRRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MRRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MRRecords.
     */
    distinct?: MRRecordScalarFieldEnum | MRRecordScalarFieldEnum[]
  }


  /**
   * MRRecord findMany
   */
  export type MRRecordFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter, which MRRecords to fetch.
     */
    where?: MRRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MRRecords to fetch.
     */
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing MRRecords.
     */
    cursor?: MRRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MRRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MRRecords.
     */
    skip?: number
    distinct?: MRRecordScalarFieldEnum | MRRecordScalarFieldEnum[]
  }


  /**
   * MRRecord create
   */
  export type MRRecordCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * The data needed to create a MRRecord.
     */
    data: XOR<MRRecordCreateInput, MRRecordUncheckedCreateInput>
  }


  /**
   * MRRecord createMany
   */
  export type MRRecordCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many MRRecords.
     */
    data: MRRecordCreateManyInput | MRRecordCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * MRRecord update
   */
  export type MRRecordUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * The data needed to update a MRRecord.
     */
    data: XOR<MRRecordUpdateInput, MRRecordUncheckedUpdateInput>
    /**
     * Choose, which MRRecord to update.
     */
    where: MRRecordWhereUniqueInput
  }


  /**
   * MRRecord updateMany
   */
  export type MRRecordUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update MRRecords.
     */
    data: XOR<MRRecordUpdateManyMutationInput, MRRecordUncheckedUpdateManyInput>
    /**
     * Filter which MRRecords to update
     */
    where?: MRRecordWhereInput
  }


  /**
   * MRRecord upsert
   */
  export type MRRecordUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * The filter to search for the MRRecord to update in case it exists.
     */
    where: MRRecordWhereUniqueInput
    /**
     * In case the MRRecord found by the `where` argument doesn't exist, create a new MRRecord with this data.
     */
    create: XOR<MRRecordCreateInput, MRRecordUncheckedCreateInput>
    /**
     * In case the MRRecord was found with the provided `where` argument, update it with this data.
     */
    update: XOR<MRRecordUpdateInput, MRRecordUncheckedUpdateInput>
  }


  /**
   * MRRecord delete
   */
  export type MRRecordDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    /**
     * Filter which MRRecord to delete.
     */
    where: MRRecordWhereUniqueInput
  }


  /**
   * MRRecord deleteMany
   */
  export type MRRecordDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MRRecords to delete
     */
    where?: MRRecordWhereInput
  }


  /**
   * MRRecord.BuildTask
   */
  export type MRRecord$BuildTaskArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    where?: BuildTaskWhereInput
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    cursor?: BuildTaskWhereUniqueInput
    take?: number
    skip?: number
    distinct?: BuildTaskScalarFieldEnum | BuildTaskScalarFieldEnum[]
  }


  /**
   * MRRecord.ReviewRecord
   */
  export type MRRecord$ReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    where?: ReviewRecordWhereInput
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    cursor?: ReviewRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * MRRecord.TestResult
   */
  export type MRRecord$TestResultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    where?: TestResultWhereInput
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    cursor?: TestResultWhereUniqueInput
    take?: number
    skip?: number
    distinct?: TestResultScalarFieldEnum | TestResultScalarFieldEnum[]
  }


  /**
   * MRRecord.ApprovalRecord
   */
  export type MRRecord$ApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    where?: ApprovalRecordWhereInput
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    cursor?: ApprovalRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * MRRecord without action
   */
  export type MRRecordDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
  }



  /**
   * Model Project
   */

  export type AggregateProject = {
    _count: ProjectCountAggregateOutputType | null
    _avg: ProjectAvgAggregateOutputType | null
    _sum: ProjectSumAggregateOutputType | null
    _min: ProjectMinAggregateOutputType | null
    _max: ProjectMaxAggregateOutputType | null
  }

  export type ProjectAvgAggregateOutputType = {
    id: number | null
  }

  export type ProjectSumAggregateOutputType = {
    id: bigint | null
  }

  export type ProjectMinAggregateOutputType = {
    id: bigint | null
    name: string | null
    description: string | null
    ownerId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ProjectMaxAggregateOutputType = {
    id: bigint | null
    name: string | null
    description: string | null
    ownerId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ProjectCountAggregateOutputType = {
    id: number
    name: number
    description: number
    ownerId: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ProjectAvgAggregateInputType = {
    id?: true
  }

  export type ProjectSumAggregateInputType = {
    id?: true
  }

  export type ProjectMinAggregateInputType = {
    id?: true
    name?: true
    description?: true
    ownerId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ProjectMaxAggregateInputType = {
    id?: true
    name?: true
    description?: true
    ownerId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ProjectCountAggregateInputType = {
    id?: true
    name?: true
    description?: true
    ownerId?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ProjectAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Project to aggregate.
     */
    where?: ProjectWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Projects to fetch.
     */
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ProjectWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Projects from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Projects.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Projects
    **/
    _count?: true | ProjectCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: ProjectAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: ProjectSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ProjectMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ProjectMaxAggregateInputType
  }

  export type GetProjectAggregateType<T extends ProjectAggregateArgs> = {
        [P in keyof T & keyof AggregateProject]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateProject[P]>
      : GetScalarType<T[P], AggregateProject[P]>
  }




  export type ProjectGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ProjectWhereInput
    orderBy?: ProjectOrderByWithAggregationInput | ProjectOrderByWithAggregationInput[]
    by: ProjectScalarFieldEnum[] | ProjectScalarFieldEnum
    having?: ProjectScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ProjectCountAggregateInputType | true
    _avg?: ProjectAvgAggregateInputType
    _sum?: ProjectSumAggregateInputType
    _min?: ProjectMinAggregateInputType
    _max?: ProjectMaxAggregateInputType
  }

  export type ProjectGroupByOutputType = {
    id: bigint
    name: string
    description: string | null
    ownerId: string | null
    createdAt: Date
    updatedAt: Date
    _count: ProjectCountAggregateOutputType | null
    _avg: ProjectAvgAggregateOutputType | null
    _sum: ProjectSumAggregateOutputType | null
    _min: ProjectMinAggregateOutputType | null
    _max: ProjectMaxAggregateOutputType | null
  }

  type GetProjectGroupByPayload<T extends ProjectGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ProjectGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ProjectGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ProjectGroupByOutputType[P]>
            : GetScalarType<T[P], ProjectGroupByOutputType[P]>
        }
      >
    >


  export type ProjectSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    description?: boolean
    ownerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    MRRecord?: boolean | Project$MRRecordArgs<ExtArgs>
    members?: boolean | Project$membersArgs<ExtArgs>
    owner?: boolean | Project$ownerArgs<ExtArgs>
    _count?: boolean | ProjectCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["project"]>

  export type ProjectSelectScalar = {
    id?: boolean
    name?: boolean
    description?: boolean
    ownerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ProjectInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    MRRecord?: boolean | Project$MRRecordArgs<ExtArgs>
    members?: boolean | Project$membersArgs<ExtArgs>
    owner?: boolean | Project$ownerArgs<ExtArgs>
    _count?: boolean | ProjectCountOutputTypeDefaultArgs<ExtArgs>
  }


  export type $ProjectPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Project"
    objects: {
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>[]
      members: Prisma.$UserPayload<ExtArgs>[]
      owner: Prisma.$UserPayload<ExtArgs> | null
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      name: string
      description: string | null
      ownerId: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["project"]>
    composites: {}
  }


  type ProjectGetPayload<S extends boolean | null | undefined | ProjectDefaultArgs> = $Result.GetResult<Prisma.$ProjectPayload, S>

  type ProjectCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<ProjectFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: ProjectCountAggregateInputType | true
    }

  export interface ProjectDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Project'], meta: { name: 'Project' } }
    /**
     * Find zero or one Project that matches the filter.
     * @param {ProjectFindUniqueArgs} args - Arguments to find a Project
     * @example
     * // Get one Project
     * const project = await prisma.project.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends ProjectFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectFindUniqueArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one Project that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {ProjectFindUniqueOrThrowArgs} args - Arguments to find a Project
     * @example
     * // Get one Project
     * const project = await prisma.project.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends ProjectFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first Project that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectFindFirstArgs} args - Arguments to find a Project
     * @example
     * // Get one Project
     * const project = await prisma.project.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends ProjectFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectFindFirstArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first Project that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectFindFirstOrThrowArgs} args - Arguments to find a Project
     * @example
     * // Get one Project
     * const project = await prisma.project.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends ProjectFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more Projects that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Projects
     * const projects = await prisma.project.findMany()
     * 
     * // Get first 10 Projects
     * const projects = await prisma.project.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const projectWithIdOnly = await prisma.project.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends ProjectFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a Project.
     * @param {ProjectCreateArgs} args - Arguments to create a Project.
     * @example
     * // Create one Project
     * const Project = await prisma.project.create({
     *   data: {
     *     // ... data to create a Project
     *   }
     * })
     * 
    **/
    create<T extends ProjectCreateArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectCreateArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many Projects.
     *     @param {ProjectCreateManyArgs} args - Arguments to create many Projects.
     *     @example
     *     // Create many Projects
     *     const project = await prisma.project.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends ProjectCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a Project.
     * @param {ProjectDeleteArgs} args - Arguments to delete one Project.
     * @example
     * // Delete one Project
     * const Project = await prisma.project.delete({
     *   where: {
     *     // ... filter to delete one Project
     *   }
     * })
     * 
    **/
    delete<T extends ProjectDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectDeleteArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one Project.
     * @param {ProjectUpdateArgs} args - Arguments to update one Project.
     * @example
     * // Update one Project
     * const project = await prisma.project.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends ProjectUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectUpdateArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more Projects.
     * @param {ProjectDeleteManyArgs} args - Arguments to filter Projects to delete.
     * @example
     * // Delete a few Projects
     * const { count } = await prisma.project.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends ProjectDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ProjectDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Projects.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Projects
     * const project = await prisma.project.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends ProjectUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one Project.
     * @param {ProjectUpsertArgs} args - Arguments to update or create a Project.
     * @example
     * // Update or create a Project
     * const project = await prisma.project.upsert({
     *   create: {
     *     // ... data to create a Project
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Project we want to update
     *   }
     * })
    **/
    upsert<T extends ProjectUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, ProjectUpsertArgs<ExtArgs>>
    ): Prisma__ProjectClient<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of Projects.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectCountArgs} args - Arguments to filter Projects to count.
     * @example
     * // Count the number of Projects
     * const count = await prisma.project.count({
     *   where: {
     *     // ... the filter for the Projects we want to count
     *   }
     * })
    **/
    count<T extends ProjectCountArgs>(
      args?: Subset<T, ProjectCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ProjectCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Project.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ProjectAggregateArgs>(args: Subset<T, ProjectAggregateArgs>): Prisma.PrismaPromise<GetProjectAggregateType<T>>

    /**
     * Group by Project.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ProjectGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ProjectGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ProjectGroupByArgs['orderBy'] }
        : { orderBy?: ProjectGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ProjectGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetProjectGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Project model
   */
  readonly fields: ProjectFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Project.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ProjectClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    MRRecord<T extends Project$MRRecordArgs<ExtArgs> = {}>(args?: Subset<T, Project$MRRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    members<T extends Project$membersArgs<ExtArgs> = {}>(args?: Subset<T, Project$membersArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findMany'> | Null>;

    owner<T extends Project$ownerArgs<ExtArgs> = {}>(args?: Subset<T, Project$ownerArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | null, null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the Project model
   */ 
  interface ProjectFieldRefs {
    readonly id: FieldRef<"Project", 'BigInt'>
    readonly name: FieldRef<"Project", 'String'>
    readonly description: FieldRef<"Project", 'String'>
    readonly ownerId: FieldRef<"Project", 'String'>
    readonly createdAt: FieldRef<"Project", 'DateTime'>
    readonly updatedAt: FieldRef<"Project", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * Project findUnique
   */
  export type ProjectFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter, which Project to fetch.
     */
    where: ProjectWhereUniqueInput
  }


  /**
   * Project findUniqueOrThrow
   */
  export type ProjectFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter, which Project to fetch.
     */
    where: ProjectWhereUniqueInput
  }


  /**
   * Project findFirst
   */
  export type ProjectFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter, which Project to fetch.
     */
    where?: ProjectWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Projects to fetch.
     */
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Projects.
     */
    cursor?: ProjectWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Projects from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Projects.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Projects.
     */
    distinct?: ProjectScalarFieldEnum | ProjectScalarFieldEnum[]
  }


  /**
   * Project findFirstOrThrow
   */
  export type ProjectFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter, which Project to fetch.
     */
    where?: ProjectWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Projects to fetch.
     */
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Projects.
     */
    cursor?: ProjectWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Projects from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Projects.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Projects.
     */
    distinct?: ProjectScalarFieldEnum | ProjectScalarFieldEnum[]
  }


  /**
   * Project findMany
   */
  export type ProjectFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter, which Projects to fetch.
     */
    where?: ProjectWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Projects to fetch.
     */
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Projects.
     */
    cursor?: ProjectWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Projects from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Projects.
     */
    skip?: number
    distinct?: ProjectScalarFieldEnum | ProjectScalarFieldEnum[]
  }


  /**
   * Project create
   */
  export type ProjectCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * The data needed to create a Project.
     */
    data: XOR<ProjectCreateInput, ProjectUncheckedCreateInput>
  }


  /**
   * Project createMany
   */
  export type ProjectCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Projects.
     */
    data: ProjectCreateManyInput | ProjectCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * Project update
   */
  export type ProjectUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * The data needed to update a Project.
     */
    data: XOR<ProjectUpdateInput, ProjectUncheckedUpdateInput>
    /**
     * Choose, which Project to update.
     */
    where: ProjectWhereUniqueInput
  }


  /**
   * Project updateMany
   */
  export type ProjectUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Projects.
     */
    data: XOR<ProjectUpdateManyMutationInput, ProjectUncheckedUpdateManyInput>
    /**
     * Filter which Projects to update
     */
    where?: ProjectWhereInput
  }


  /**
   * Project upsert
   */
  export type ProjectUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * The filter to search for the Project to update in case it exists.
     */
    where: ProjectWhereUniqueInput
    /**
     * In case the Project found by the `where` argument doesn't exist, create a new Project with this data.
     */
    create: XOR<ProjectCreateInput, ProjectUncheckedCreateInput>
    /**
     * In case the Project was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ProjectUpdateInput, ProjectUncheckedUpdateInput>
  }


  /**
   * Project delete
   */
  export type ProjectDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    /**
     * Filter which Project to delete.
     */
    where: ProjectWhereUniqueInput
  }


  /**
   * Project deleteMany
   */
  export type ProjectDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Projects to delete
     */
    where?: ProjectWhereInput
  }


  /**
   * Project.MRRecord
   */
  export type Project$MRRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    where?: MRRecordWhereInput
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    cursor?: MRRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MRRecordScalarFieldEnum | MRRecordScalarFieldEnum[]
  }


  /**
   * Project.members
   */
  export type Project$membersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    cursor?: UserWhereUniqueInput
    take?: number
    skip?: number
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }


  /**
   * Project.owner
   */
  export type Project$ownerArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
  }


  /**
   * Project without action
   */
  export type ProjectDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
  }



  /**
   * Model ReviewRecord
   */

  export type AggregateReviewRecord = {
    _count: ReviewRecordCountAggregateOutputType | null
    _avg: ReviewRecordAvgAggregateOutputType | null
    _sum: ReviewRecordSumAggregateOutputType | null
    _min: ReviewRecordMinAggregateOutputType | null
    _max: ReviewRecordMaxAggregateOutputType | null
  }

  export type ReviewRecordAvgAggregateOutputType = {
    id: number | null
    mrRecordId: number | null
    branchId: number | null
  }

  export type ReviewRecordSumAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    branchId: bigint | null
  }

  export type ReviewRecordMinAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    branchId: bigint | null
    reviewerId: string | null
    status: $Enums.ReviewStatus | null
    reviewTime: Date | null
    content: string | null
    createdAt: Date | null
  }

  export type ReviewRecordMaxAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    branchId: bigint | null
    reviewerId: string | null
    status: $Enums.ReviewStatus | null
    reviewTime: Date | null
    content: string | null
    createdAt: Date | null
  }

  export type ReviewRecordCountAggregateOutputType = {
    id: number
    mrRecordId: number
    branchId: number
    reviewerId: number
    status: number
    reviewTime: number
    content: number
    createdAt: number
    _all: number
  }


  export type ReviewRecordAvgAggregateInputType = {
    id?: true
    mrRecordId?: true
    branchId?: true
  }

  export type ReviewRecordSumAggregateInputType = {
    id?: true
    mrRecordId?: true
    branchId?: true
  }

  export type ReviewRecordMinAggregateInputType = {
    id?: true
    mrRecordId?: true
    branchId?: true
    reviewerId?: true
    status?: true
    reviewTime?: true
    content?: true
    createdAt?: true
  }

  export type ReviewRecordMaxAggregateInputType = {
    id?: true
    mrRecordId?: true
    branchId?: true
    reviewerId?: true
    status?: true
    reviewTime?: true
    content?: true
    createdAt?: true
  }

  export type ReviewRecordCountAggregateInputType = {
    id?: true
    mrRecordId?: true
    branchId?: true
    reviewerId?: true
    status?: true
    reviewTime?: true
    content?: true
    createdAt?: true
    _all?: true
  }

  export type ReviewRecordAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ReviewRecord to aggregate.
     */
    where?: ReviewRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewRecords to fetch.
     */
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ReviewRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ReviewRecords
    **/
    _count?: true | ReviewRecordCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: ReviewRecordAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: ReviewRecordSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ReviewRecordMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ReviewRecordMaxAggregateInputType
  }

  export type GetReviewRecordAggregateType<T extends ReviewRecordAggregateArgs> = {
        [P in keyof T & keyof AggregateReviewRecord]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateReviewRecord[P]>
      : GetScalarType<T[P], AggregateReviewRecord[P]>
  }




  export type ReviewRecordGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReviewRecordWhereInput
    orderBy?: ReviewRecordOrderByWithAggregationInput | ReviewRecordOrderByWithAggregationInput[]
    by: ReviewRecordScalarFieldEnum[] | ReviewRecordScalarFieldEnum
    having?: ReviewRecordScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ReviewRecordCountAggregateInputType | true
    _avg?: ReviewRecordAvgAggregateInputType
    _sum?: ReviewRecordSumAggregateInputType
    _min?: ReviewRecordMinAggregateInputType
    _max?: ReviewRecordMaxAggregateInputType
  }

  export type ReviewRecordGroupByOutputType = {
    id: bigint
    mrRecordId: bigint
    branchId: bigint | null
    reviewerId: string | null
    status: $Enums.ReviewStatus
    reviewTime: Date | null
    content: string | null
    createdAt: Date
    _count: ReviewRecordCountAggregateOutputType | null
    _avg: ReviewRecordAvgAggregateOutputType | null
    _sum: ReviewRecordSumAggregateOutputType | null
    _min: ReviewRecordMinAggregateOutputType | null
    _max: ReviewRecordMaxAggregateOutputType | null
  }

  type GetReviewRecordGroupByPayload<T extends ReviewRecordGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ReviewRecordGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ReviewRecordGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ReviewRecordGroupByOutputType[P]>
            : GetScalarType<T[P], ReviewRecordGroupByOutputType[P]>
        }
      >
    >


  export type ReviewRecordSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    mrRecordId?: boolean
    branchId?: boolean
    reviewerId?: boolean
    status?: boolean
    reviewTime?: boolean
    content?: boolean
    createdAt?: boolean
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
    ReviewBranch?: boolean | ReviewRecord$ReviewBranchArgs<ExtArgs>
    User?: boolean | ReviewRecord$UserArgs<ExtArgs>
    ApprovalRecord?: boolean | ReviewRecord$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | ReviewRecordCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["reviewRecord"]>

  export type ReviewRecordSelectScalar = {
    id?: boolean
    mrRecordId?: boolean
    branchId?: boolean
    reviewerId?: boolean
    status?: boolean
    reviewTime?: boolean
    content?: boolean
    createdAt?: boolean
  }

  export type ReviewRecordInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
    ReviewBranch?: boolean | ReviewRecord$ReviewBranchArgs<ExtArgs>
    User?: boolean | ReviewRecord$UserArgs<ExtArgs>
    ApprovalRecord?: boolean | ReviewRecord$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | ReviewRecordCountOutputTypeDefaultArgs<ExtArgs>
  }


  export type $ReviewRecordPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ReviewRecord"
    objects: {
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>
      ReviewBranch: Prisma.$ReviewBranchPayload<ExtArgs> | null
      User: Prisma.$UserPayload<ExtArgs> | null
      ApprovalRecord: Prisma.$ApprovalRecordPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      mrRecordId: bigint
      branchId: bigint | null
      reviewerId: string | null
      status: $Enums.ReviewStatus
      reviewTime: Date | null
      content: string | null
      createdAt: Date
    }, ExtArgs["result"]["reviewRecord"]>
    composites: {}
  }


  type ReviewRecordGetPayload<S extends boolean | null | undefined | ReviewRecordDefaultArgs> = $Result.GetResult<Prisma.$ReviewRecordPayload, S>

  type ReviewRecordCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<ReviewRecordFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: ReviewRecordCountAggregateInputType | true
    }

  export interface ReviewRecordDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ReviewRecord'], meta: { name: 'ReviewRecord' } }
    /**
     * Find zero or one ReviewRecord that matches the filter.
     * @param {ReviewRecordFindUniqueArgs} args - Arguments to find a ReviewRecord
     * @example
     * // Get one ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends ReviewRecordFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordFindUniqueArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one ReviewRecord that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {ReviewRecordFindUniqueOrThrowArgs} args - Arguments to find a ReviewRecord
     * @example
     * // Get one ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends ReviewRecordFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first ReviewRecord that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordFindFirstArgs} args - Arguments to find a ReviewRecord
     * @example
     * // Get one ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends ReviewRecordFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordFindFirstArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first ReviewRecord that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordFindFirstOrThrowArgs} args - Arguments to find a ReviewRecord
     * @example
     * // Get one ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends ReviewRecordFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more ReviewRecords that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ReviewRecords
     * const reviewRecords = await prisma.reviewRecord.findMany()
     * 
     * // Get first 10 ReviewRecords
     * const reviewRecords = await prisma.reviewRecord.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const reviewRecordWithIdOnly = await prisma.reviewRecord.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends ReviewRecordFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a ReviewRecord.
     * @param {ReviewRecordCreateArgs} args - Arguments to create a ReviewRecord.
     * @example
     * // Create one ReviewRecord
     * const ReviewRecord = await prisma.reviewRecord.create({
     *   data: {
     *     // ... data to create a ReviewRecord
     *   }
     * })
     * 
    **/
    create<T extends ReviewRecordCreateArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordCreateArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many ReviewRecords.
     *     @param {ReviewRecordCreateManyArgs} args - Arguments to create many ReviewRecords.
     *     @example
     *     // Create many ReviewRecords
     *     const reviewRecord = await prisma.reviewRecord.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends ReviewRecordCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a ReviewRecord.
     * @param {ReviewRecordDeleteArgs} args - Arguments to delete one ReviewRecord.
     * @example
     * // Delete one ReviewRecord
     * const ReviewRecord = await prisma.reviewRecord.delete({
     *   where: {
     *     // ... filter to delete one ReviewRecord
     *   }
     * })
     * 
    **/
    delete<T extends ReviewRecordDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordDeleteArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one ReviewRecord.
     * @param {ReviewRecordUpdateArgs} args - Arguments to update one ReviewRecord.
     * @example
     * // Update one ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends ReviewRecordUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordUpdateArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more ReviewRecords.
     * @param {ReviewRecordDeleteManyArgs} args - Arguments to filter ReviewRecords to delete.
     * @example
     * // Delete a few ReviewRecords
     * const { count } = await prisma.reviewRecord.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends ReviewRecordDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, ReviewRecordDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ReviewRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ReviewRecords
     * const reviewRecord = await prisma.reviewRecord.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends ReviewRecordUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one ReviewRecord.
     * @param {ReviewRecordUpsertArgs} args - Arguments to update or create a ReviewRecord.
     * @example
     * // Update or create a ReviewRecord
     * const reviewRecord = await prisma.reviewRecord.upsert({
     *   create: {
     *     // ... data to create a ReviewRecord
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ReviewRecord we want to update
     *   }
     * })
    **/
    upsert<T extends ReviewRecordUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, ReviewRecordUpsertArgs<ExtArgs>>
    ): Prisma__ReviewRecordClient<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of ReviewRecords.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordCountArgs} args - Arguments to filter ReviewRecords to count.
     * @example
     * // Count the number of ReviewRecords
     * const count = await prisma.reviewRecord.count({
     *   where: {
     *     // ... the filter for the ReviewRecords we want to count
     *   }
     * })
    **/
    count<T extends ReviewRecordCountArgs>(
      args?: Subset<T, ReviewRecordCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ReviewRecordCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ReviewRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ReviewRecordAggregateArgs>(args: Subset<T, ReviewRecordAggregateArgs>): Prisma.PrismaPromise<GetReviewRecordAggregateType<T>>

    /**
     * Group by ReviewRecord.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReviewRecordGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ReviewRecordGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ReviewRecordGroupByArgs['orderBy'] }
        : { orderBy?: ReviewRecordGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ReviewRecordGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetReviewRecordGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ReviewRecord model
   */
  readonly fields: ReviewRecordFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ReviewRecord.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ReviewRecordClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    MRRecord<T extends MRRecordDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MRRecordDefaultArgs<ExtArgs>>): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    ReviewBranch<T extends ReviewRecord$ReviewBranchArgs<ExtArgs> = {}>(args?: Subset<T, ReviewRecord$ReviewBranchArgs<ExtArgs>>): Prisma__ReviewBranchClient<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findUniqueOrThrow'> | null, null, ExtArgs>;

    User<T extends ReviewRecord$UserArgs<ExtArgs> = {}>(args?: Subset<T, ReviewRecord$UserArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | null, null, ExtArgs>;

    ApprovalRecord<T extends ReviewRecord$ApprovalRecordArgs<ExtArgs> = {}>(args?: Subset<T, ReviewRecord$ApprovalRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the ReviewRecord model
   */ 
  interface ReviewRecordFieldRefs {
    readonly id: FieldRef<"ReviewRecord", 'BigInt'>
    readonly mrRecordId: FieldRef<"ReviewRecord", 'BigInt'>
    readonly branchId: FieldRef<"ReviewRecord", 'BigInt'>
    readonly reviewerId: FieldRef<"ReviewRecord", 'String'>
    readonly status: FieldRef<"ReviewRecord", 'ReviewStatus'>
    readonly reviewTime: FieldRef<"ReviewRecord", 'DateTime'>
    readonly content: FieldRef<"ReviewRecord", 'String'>
    readonly createdAt: FieldRef<"ReviewRecord", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * ReviewRecord findUnique
   */
  export type ReviewRecordFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter, which ReviewRecord to fetch.
     */
    where: ReviewRecordWhereUniqueInput
  }


  /**
   * ReviewRecord findUniqueOrThrow
   */
  export type ReviewRecordFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter, which ReviewRecord to fetch.
     */
    where: ReviewRecordWhereUniqueInput
  }


  /**
   * ReviewRecord findFirst
   */
  export type ReviewRecordFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter, which ReviewRecord to fetch.
     */
    where?: ReviewRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewRecords to fetch.
     */
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ReviewRecords.
     */
    cursor?: ReviewRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ReviewRecords.
     */
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * ReviewRecord findFirstOrThrow
   */
  export type ReviewRecordFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter, which ReviewRecord to fetch.
     */
    where?: ReviewRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewRecords to fetch.
     */
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ReviewRecords.
     */
    cursor?: ReviewRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewRecords.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ReviewRecords.
     */
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * ReviewRecord findMany
   */
  export type ReviewRecordFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter, which ReviewRecords to fetch.
     */
    where?: ReviewRecordWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ReviewRecords to fetch.
     */
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ReviewRecords.
     */
    cursor?: ReviewRecordWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ReviewRecords from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ReviewRecords.
     */
    skip?: number
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * ReviewRecord create
   */
  export type ReviewRecordCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * The data needed to create a ReviewRecord.
     */
    data: XOR<ReviewRecordCreateInput, ReviewRecordUncheckedCreateInput>
  }


  /**
   * ReviewRecord createMany
   */
  export type ReviewRecordCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ReviewRecords.
     */
    data: ReviewRecordCreateManyInput | ReviewRecordCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * ReviewRecord update
   */
  export type ReviewRecordUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * The data needed to update a ReviewRecord.
     */
    data: XOR<ReviewRecordUpdateInput, ReviewRecordUncheckedUpdateInput>
    /**
     * Choose, which ReviewRecord to update.
     */
    where: ReviewRecordWhereUniqueInput
  }


  /**
   * ReviewRecord updateMany
   */
  export type ReviewRecordUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ReviewRecords.
     */
    data: XOR<ReviewRecordUpdateManyMutationInput, ReviewRecordUncheckedUpdateManyInput>
    /**
     * Filter which ReviewRecords to update
     */
    where?: ReviewRecordWhereInput
  }


  /**
   * ReviewRecord upsert
   */
  export type ReviewRecordUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * The filter to search for the ReviewRecord to update in case it exists.
     */
    where: ReviewRecordWhereUniqueInput
    /**
     * In case the ReviewRecord found by the `where` argument doesn't exist, create a new ReviewRecord with this data.
     */
    create: XOR<ReviewRecordCreateInput, ReviewRecordUncheckedCreateInput>
    /**
     * In case the ReviewRecord was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ReviewRecordUpdateInput, ReviewRecordUncheckedUpdateInput>
  }


  /**
   * ReviewRecord delete
   */
  export type ReviewRecordDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    /**
     * Filter which ReviewRecord to delete.
     */
    where: ReviewRecordWhereUniqueInput
  }


  /**
   * ReviewRecord deleteMany
   */
  export type ReviewRecordDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ReviewRecords to delete
     */
    where?: ReviewRecordWhereInput
  }


  /**
   * ReviewRecord.ReviewBranch
   */
  export type ReviewRecord$ReviewBranchArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    where?: ReviewBranchWhereInput
  }


  /**
   * ReviewRecord.User
   */
  export type ReviewRecord$UserArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
  }


  /**
   * ReviewRecord.ApprovalRecord
   */
  export type ReviewRecord$ApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    where?: ApprovalRecordWhereInput
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    cursor?: ApprovalRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * ReviewRecord without action
   */
  export type ReviewRecordDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
  }



  /**
   * Model TestResult
   */

  export type AggregateTestResult = {
    _count: TestResultCountAggregateOutputType | null
    _avg: TestResultAvgAggregateOutputType | null
    _sum: TestResultSumAggregateOutputType | null
    _min: TestResultMinAggregateOutputType | null
    _max: TestResultMaxAggregateOutputType | null
  }

  export type TestResultAvgAggregateOutputType = {
    id: number | null
    mrRecordId: number | null
  }

  export type TestResultSumAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
  }

  export type TestResultMinAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    testType: $Enums.BranchType | null
    status: $Enums.TestStatus | null
    testUrl: string | null
    summary: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type TestResultMaxAggregateOutputType = {
    id: bigint | null
    mrRecordId: bigint | null
    testType: $Enums.BranchType | null
    status: $Enums.TestStatus | null
    testUrl: string | null
    summary: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type TestResultCountAggregateOutputType = {
    id: number
    mrRecordId: number
    testType: number
    status: number
    testUrl: number
    summary: number
    createdBy: number
    createdAt: number
    _all: number
  }


  export type TestResultAvgAggregateInputType = {
    id?: true
    mrRecordId?: true
  }

  export type TestResultSumAggregateInputType = {
    id?: true
    mrRecordId?: true
  }

  export type TestResultMinAggregateInputType = {
    id?: true
    mrRecordId?: true
    testType?: true
    status?: true
    testUrl?: true
    summary?: true
    createdBy?: true
    createdAt?: true
  }

  export type TestResultMaxAggregateInputType = {
    id?: true
    mrRecordId?: true
    testType?: true
    status?: true
    testUrl?: true
    summary?: true
    createdBy?: true
    createdAt?: true
  }

  export type TestResultCountAggregateInputType = {
    id?: true
    mrRecordId?: true
    testType?: true
    status?: true
    testUrl?: true
    summary?: true
    createdBy?: true
    createdAt?: true
    _all?: true
  }

  export type TestResultAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TestResult to aggregate.
     */
    where?: TestResultWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TestResults to fetch.
     */
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: TestResultWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TestResults from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TestResults.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned TestResults
    **/
    _count?: true | TestResultCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: TestResultAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: TestResultSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: TestResultMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: TestResultMaxAggregateInputType
  }

  export type GetTestResultAggregateType<T extends TestResultAggregateArgs> = {
        [P in keyof T & keyof AggregateTestResult]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateTestResult[P]>
      : GetScalarType<T[P], AggregateTestResult[P]>
  }




  export type TestResultGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TestResultWhereInput
    orderBy?: TestResultOrderByWithAggregationInput | TestResultOrderByWithAggregationInput[]
    by: TestResultScalarFieldEnum[] | TestResultScalarFieldEnum
    having?: TestResultScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: TestResultCountAggregateInputType | true
    _avg?: TestResultAvgAggregateInputType
    _sum?: TestResultSumAggregateInputType
    _min?: TestResultMinAggregateInputType
    _max?: TestResultMaxAggregateInputType
  }

  export type TestResultGroupByOutputType = {
    id: bigint
    mrRecordId: bigint
    testType: $Enums.BranchType
    status: $Enums.TestStatus
    testUrl: string | null
    summary: string | null
    createdBy: string
    createdAt: Date
    _count: TestResultCountAggregateOutputType | null
    _avg: TestResultAvgAggregateOutputType | null
    _sum: TestResultSumAggregateOutputType | null
    _min: TestResultMinAggregateOutputType | null
    _max: TestResultMaxAggregateOutputType | null
  }

  type GetTestResultGroupByPayload<T extends TestResultGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<TestResultGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof TestResultGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], TestResultGroupByOutputType[P]>
            : GetScalarType<T[P], TestResultGroupByOutputType[P]>
        }
      >
    >


  export type TestResultSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    mrRecordId?: boolean
    testType?: boolean
    status?: boolean
    testUrl?: boolean
    summary?: boolean
    createdBy?: boolean
    createdAt?: boolean
    User?: boolean | UserDefaultArgs<ExtArgs>
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["testResult"]>

  export type TestResultSelectScalar = {
    id?: boolean
    mrRecordId?: boolean
    testType?: boolean
    status?: boolean
    testUrl?: boolean
    summary?: boolean
    createdBy?: boolean
    createdAt?: boolean
  }

  export type TestResultInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    User?: boolean | UserDefaultArgs<ExtArgs>
    MRRecord?: boolean | MRRecordDefaultArgs<ExtArgs>
  }


  export type $TestResultPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "TestResult"
    objects: {
      User: Prisma.$UserPayload<ExtArgs>
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: bigint
      mrRecordId: bigint
      testType: $Enums.BranchType
      status: $Enums.TestStatus
      testUrl: string | null
      summary: string | null
      createdBy: string
      createdAt: Date
    }, ExtArgs["result"]["testResult"]>
    composites: {}
  }


  type TestResultGetPayload<S extends boolean | null | undefined | TestResultDefaultArgs> = $Result.GetResult<Prisma.$TestResultPayload, S>

  type TestResultCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<TestResultFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: TestResultCountAggregateInputType | true
    }

  export interface TestResultDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['TestResult'], meta: { name: 'TestResult' } }
    /**
     * Find zero or one TestResult that matches the filter.
     * @param {TestResultFindUniqueArgs} args - Arguments to find a TestResult
     * @example
     * // Get one TestResult
     * const testResult = await prisma.testResult.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends TestResultFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultFindUniqueArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one TestResult that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {TestResultFindUniqueOrThrowArgs} args - Arguments to find a TestResult
     * @example
     * // Get one TestResult
     * const testResult = await prisma.testResult.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends TestResultFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first TestResult that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultFindFirstArgs} args - Arguments to find a TestResult
     * @example
     * // Get one TestResult
     * const testResult = await prisma.testResult.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends TestResultFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultFindFirstArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first TestResult that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultFindFirstOrThrowArgs} args - Arguments to find a TestResult
     * @example
     * // Get one TestResult
     * const testResult = await prisma.testResult.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends TestResultFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more TestResults that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all TestResults
     * const testResults = await prisma.testResult.findMany()
     * 
     * // Get first 10 TestResults
     * const testResults = await prisma.testResult.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const testResultWithIdOnly = await prisma.testResult.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends TestResultFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a TestResult.
     * @param {TestResultCreateArgs} args - Arguments to create a TestResult.
     * @example
     * // Create one TestResult
     * const TestResult = await prisma.testResult.create({
     *   data: {
     *     // ... data to create a TestResult
     *   }
     * })
     * 
    **/
    create<T extends TestResultCreateArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultCreateArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many TestResults.
     *     @param {TestResultCreateManyArgs} args - Arguments to create many TestResults.
     *     @example
     *     // Create many TestResults
     *     const testResult = await prisma.testResult.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends TestResultCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a TestResult.
     * @param {TestResultDeleteArgs} args - Arguments to delete one TestResult.
     * @example
     * // Delete one TestResult
     * const TestResult = await prisma.testResult.delete({
     *   where: {
     *     // ... filter to delete one TestResult
     *   }
     * })
     * 
    **/
    delete<T extends TestResultDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultDeleteArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one TestResult.
     * @param {TestResultUpdateArgs} args - Arguments to update one TestResult.
     * @example
     * // Update one TestResult
     * const testResult = await prisma.testResult.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends TestResultUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultUpdateArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more TestResults.
     * @param {TestResultDeleteManyArgs} args - Arguments to filter TestResults to delete.
     * @example
     * // Delete a few TestResults
     * const { count } = await prisma.testResult.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends TestResultDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, TestResultDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more TestResults.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many TestResults
     * const testResult = await prisma.testResult.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends TestResultUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one TestResult.
     * @param {TestResultUpsertArgs} args - Arguments to update or create a TestResult.
     * @example
     * // Update or create a TestResult
     * const testResult = await prisma.testResult.upsert({
     *   create: {
     *     // ... data to create a TestResult
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the TestResult we want to update
     *   }
     * })
    **/
    upsert<T extends TestResultUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, TestResultUpsertArgs<ExtArgs>>
    ): Prisma__TestResultClient<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of TestResults.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultCountArgs} args - Arguments to filter TestResults to count.
     * @example
     * // Count the number of TestResults
     * const count = await prisma.testResult.count({
     *   where: {
     *     // ... the filter for the TestResults we want to count
     *   }
     * })
    **/
    count<T extends TestResultCountArgs>(
      args?: Subset<T, TestResultCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], TestResultCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a TestResult.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends TestResultAggregateArgs>(args: Subset<T, TestResultAggregateArgs>): Prisma.PrismaPromise<GetTestResultAggregateType<T>>

    /**
     * Group by TestResult.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TestResultGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends TestResultGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: TestResultGroupByArgs['orderBy'] }
        : { orderBy?: TestResultGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, TestResultGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetTestResultGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the TestResult model
   */
  readonly fields: TestResultFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for TestResult.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__TestResultClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    User<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    MRRecord<T extends MRRecordDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MRRecordDefaultArgs<ExtArgs>>): Prisma__MRRecordClient<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findUniqueOrThrow'> | Null, Null, ExtArgs>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the TestResult model
   */ 
  interface TestResultFieldRefs {
    readonly id: FieldRef<"TestResult", 'BigInt'>
    readonly mrRecordId: FieldRef<"TestResult", 'BigInt'>
    readonly testType: FieldRef<"TestResult", 'BranchType'>
    readonly status: FieldRef<"TestResult", 'TestStatus'>
    readonly testUrl: FieldRef<"TestResult", 'String'>
    readonly summary: FieldRef<"TestResult", 'String'>
    readonly createdBy: FieldRef<"TestResult", 'String'>
    readonly createdAt: FieldRef<"TestResult", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * TestResult findUnique
   */
  export type TestResultFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter, which TestResult to fetch.
     */
    where: TestResultWhereUniqueInput
  }


  /**
   * TestResult findUniqueOrThrow
   */
  export type TestResultFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter, which TestResult to fetch.
     */
    where: TestResultWhereUniqueInput
  }


  /**
   * TestResult findFirst
   */
  export type TestResultFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter, which TestResult to fetch.
     */
    where?: TestResultWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TestResults to fetch.
     */
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TestResults.
     */
    cursor?: TestResultWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TestResults from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TestResults.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TestResults.
     */
    distinct?: TestResultScalarFieldEnum | TestResultScalarFieldEnum[]
  }


  /**
   * TestResult findFirstOrThrow
   */
  export type TestResultFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter, which TestResult to fetch.
     */
    where?: TestResultWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TestResults to fetch.
     */
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TestResults.
     */
    cursor?: TestResultWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TestResults from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TestResults.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TestResults.
     */
    distinct?: TestResultScalarFieldEnum | TestResultScalarFieldEnum[]
  }


  /**
   * TestResult findMany
   */
  export type TestResultFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter, which TestResults to fetch.
     */
    where?: TestResultWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TestResults to fetch.
     */
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing TestResults.
     */
    cursor?: TestResultWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TestResults from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TestResults.
     */
    skip?: number
    distinct?: TestResultScalarFieldEnum | TestResultScalarFieldEnum[]
  }


  /**
   * TestResult create
   */
  export type TestResultCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * The data needed to create a TestResult.
     */
    data: XOR<TestResultCreateInput, TestResultUncheckedCreateInput>
  }


  /**
   * TestResult createMany
   */
  export type TestResultCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many TestResults.
     */
    data: TestResultCreateManyInput | TestResultCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * TestResult update
   */
  export type TestResultUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * The data needed to update a TestResult.
     */
    data: XOR<TestResultUpdateInput, TestResultUncheckedUpdateInput>
    /**
     * Choose, which TestResult to update.
     */
    where: TestResultWhereUniqueInput
  }


  /**
   * TestResult updateMany
   */
  export type TestResultUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update TestResults.
     */
    data: XOR<TestResultUpdateManyMutationInput, TestResultUncheckedUpdateManyInput>
    /**
     * Filter which TestResults to update
     */
    where?: TestResultWhereInput
  }


  /**
   * TestResult upsert
   */
  export type TestResultUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * The filter to search for the TestResult to update in case it exists.
     */
    where: TestResultWhereUniqueInput
    /**
     * In case the TestResult found by the `where` argument doesn't exist, create a new TestResult with this data.
     */
    create: XOR<TestResultCreateInput, TestResultUncheckedCreateInput>
    /**
     * In case the TestResult was found with the provided `where` argument, update it with this data.
     */
    update: XOR<TestResultUpdateInput, TestResultUncheckedUpdateInput>
  }


  /**
   * TestResult delete
   */
  export type TestResultDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    /**
     * Filter which TestResult to delete.
     */
    where: TestResultWhereUniqueInput
  }


  /**
   * TestResult deleteMany
   */
  export type TestResultDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TestResults to delete
     */
    where?: TestResultWhereInput
  }


  /**
   * TestResult without action
   */
  export type TestResultDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
  }



  /**
   * Model User
   */

  export type AggregateUser = {
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  export type UserMinAggregateOutputType = {
    id: string | null
    username: string | null
    password: string | null
    email: string | null
    role: $Enums.Role | null
    createdAt: Date | null
  }

  export type UserMaxAggregateOutputType = {
    id: string | null
    username: string | null
    password: string | null
    email: string | null
    role: $Enums.Role | null
    createdAt: Date | null
  }

  export type UserCountAggregateOutputType = {
    id: number
    username: number
    password: number
    email: number
    role: number
    createdAt: number
    _all: number
  }


  export type UserMinAggregateInputType = {
    id?: true
    username?: true
    password?: true
    email?: true
    role?: true
    createdAt?: true
  }

  export type UserMaxAggregateInputType = {
    id?: true
    username?: true
    password?: true
    email?: true
    role?: true
    createdAt?: true
  }

  export type UserCountAggregateInputType = {
    id?: true
    username?: true
    password?: true
    email?: true
    role?: true
    createdAt?: true
    _all?: true
  }

  export type UserAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which User to aggregate.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Users
    **/
    _count?: true | UserCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UserMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UserMaxAggregateInputType
  }

  export type GetUserAggregateType<T extends UserAggregateArgs> = {
        [P in keyof T & keyof AggregateUser]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUser[P]>
      : GetScalarType<T[P], AggregateUser[P]>
  }




  export type UserGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
    orderBy?: UserOrderByWithAggregationInput | UserOrderByWithAggregationInput[]
    by: UserScalarFieldEnum[] | UserScalarFieldEnum
    having?: UserScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UserCountAggregateInputType | true
    _min?: UserMinAggregateInputType
    _max?: UserMaxAggregateInputType
  }

  export type UserGroupByOutputType = {
    id: string
    username: string
    password: string
    email: string | null
    role: $Enums.Role
    createdAt: Date
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  type GetUserGroupByPayload<T extends UserGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UserGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UserGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UserGroupByOutputType[P]>
            : GetScalarType<T[P], UserGroupByOutputType[P]>
        }
      >
    >


  export type UserSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    username?: boolean
    password?: boolean
    email?: boolean
    role?: boolean
    createdAt?: boolean
    AuditLog?: boolean | User$AuditLogArgs<ExtArgs>
    BuildTask?: boolean | User$BuildTaskArgs<ExtArgs>
    MRRecord?: boolean | User$MRRecordArgs<ExtArgs>
    Projects?: boolean | User$ProjectsArgs<ExtArgs>
    ownedProjects?: boolean | User$ownedProjectsArgs<ExtArgs>
    ReviewRecord?: boolean | User$ReviewRecordArgs<ExtArgs>
    TestResult?: boolean | User$TestResultArgs<ExtArgs>
    managedBranches?: boolean | User$managedBranchesArgs<ExtArgs>
    ApprovalRecord?: boolean | User$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectScalar = {
    id?: boolean
    username?: boolean
    password?: boolean
    email?: boolean
    role?: boolean
    createdAt?: boolean
  }

  export type UserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    AuditLog?: boolean | User$AuditLogArgs<ExtArgs>
    BuildTask?: boolean | User$BuildTaskArgs<ExtArgs>
    MRRecord?: boolean | User$MRRecordArgs<ExtArgs>
    Projects?: boolean | User$ProjectsArgs<ExtArgs>
    ownedProjects?: boolean | User$ownedProjectsArgs<ExtArgs>
    ReviewRecord?: boolean | User$ReviewRecordArgs<ExtArgs>
    TestResult?: boolean | User$TestResultArgs<ExtArgs>
    managedBranches?: boolean | User$managedBranchesArgs<ExtArgs>
    ApprovalRecord?: boolean | User$ApprovalRecordArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }


  export type $UserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "User"
    objects: {
      AuditLog: Prisma.$AuditLogPayload<ExtArgs>[]
      BuildTask: Prisma.$BuildTaskPayload<ExtArgs>[]
      MRRecord: Prisma.$MRRecordPayload<ExtArgs>[]
      Projects: Prisma.$ProjectPayload<ExtArgs>[]
      ownedProjects: Prisma.$ProjectPayload<ExtArgs>[]
      ReviewRecord: Prisma.$ReviewRecordPayload<ExtArgs>[]
      TestResult: Prisma.$TestResultPayload<ExtArgs>[]
      managedBranches: Prisma.$ReviewBranchPayload<ExtArgs>[]
      ApprovalRecord: Prisma.$ApprovalRecordPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      username: string
      password: string
      email: string | null
      role: $Enums.Role
      createdAt: Date
    }, ExtArgs["result"]["user"]>
    composites: {}
  }


  type UserGetPayload<S extends boolean | null | undefined | UserDefaultArgs> = $Result.GetResult<Prisma.$UserPayload, S>

  type UserCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<UserFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: UserCountAggregateInputType | true
    }

  export interface UserDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['User'], meta: { name: 'User' } }
    /**
     * Find zero or one User that matches the filter.
     * @param {UserFindUniqueArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUnique<T extends UserFindUniqueArgs<ExtArgs>>(
      args: SelectSubset<T, UserFindUniqueArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUnique'> | null, null, ExtArgs>

    /**
     * Find one User that matches the filter or throw an error  with `error.code='P2025'` 
     *     if no matches were found.
     * @param {UserFindUniqueOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findUniqueOrThrow<T extends UserFindUniqueOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, UserFindUniqueOrThrowArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findUniqueOrThrow'>, never, ExtArgs>

    /**
     * Find the first User that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirst<T extends UserFindFirstArgs<ExtArgs>>(
      args?: SelectSubset<T, UserFindFirstArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findFirst'> | null, null, ExtArgs>

    /**
     * Find the first User that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
    **/
    findFirstOrThrow<T extends UserFindFirstOrThrowArgs<ExtArgs>>(
      args?: SelectSubset<T, UserFindFirstOrThrowArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findFirstOrThrow'>, never, ExtArgs>

    /**
     * Find zero or more Users that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindManyArgs=} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Users
     * const users = await prisma.user.findMany()
     * 
     * // Get first 10 Users
     * const users = await prisma.user.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const userWithIdOnly = await prisma.user.findMany({ select: { id: true } })
     * 
    **/
    findMany<T extends UserFindManyArgs<ExtArgs>>(
      args?: SelectSubset<T, UserFindManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'findMany'>>

    /**
     * Create a User.
     * @param {UserCreateArgs} args - Arguments to create a User.
     * @example
     * // Create one User
     * const User = await prisma.user.create({
     *   data: {
     *     // ... data to create a User
     *   }
     * })
     * 
    **/
    create<T extends UserCreateArgs<ExtArgs>>(
      args: SelectSubset<T, UserCreateArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'create'>, never, ExtArgs>

    /**
     * Create many Users.
     *     @param {UserCreateManyArgs} args - Arguments to create many Users.
     *     @example
     *     // Create many Users
     *     const user = await prisma.user.createMany({
     *       data: {
     *         // ... provide data here
     *       }
     *     })
     *     
    **/
    createMany<T extends UserCreateManyArgs<ExtArgs>>(
      args?: SelectSubset<T, UserCreateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Delete a User.
     * @param {UserDeleteArgs} args - Arguments to delete one User.
     * @example
     * // Delete one User
     * const User = await prisma.user.delete({
     *   where: {
     *     // ... filter to delete one User
     *   }
     * })
     * 
    **/
    delete<T extends UserDeleteArgs<ExtArgs>>(
      args: SelectSubset<T, UserDeleteArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'delete'>, never, ExtArgs>

    /**
     * Update one User.
     * @param {UserUpdateArgs} args - Arguments to update one User.
     * @example
     * // Update one User
     * const user = await prisma.user.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    update<T extends UserUpdateArgs<ExtArgs>>(
      args: SelectSubset<T, UserUpdateArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'update'>, never, ExtArgs>

    /**
     * Delete zero or more Users.
     * @param {UserDeleteManyArgs} args - Arguments to filter Users to delete.
     * @example
     * // Delete a few Users
     * const { count } = await prisma.user.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
    **/
    deleteMany<T extends UserDeleteManyArgs<ExtArgs>>(
      args?: SelectSubset<T, UserDeleteManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
    **/
    updateMany<T extends UserUpdateManyArgs<ExtArgs>>(
      args: SelectSubset<T, UserUpdateManyArgs<ExtArgs>>
    ): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one User.
     * @param {UserUpsertArgs} args - Arguments to update or create a User.
     * @example
     * // Update or create a User
     * const user = await prisma.user.upsert({
     *   create: {
     *     // ... data to create a User
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the User we want to update
     *   }
     * })
    **/
    upsert<T extends UserUpsertArgs<ExtArgs>>(
      args: SelectSubset<T, UserUpsertArgs<ExtArgs>>
    ): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, 'upsert'>, never, ExtArgs>

    /**
     * Count the number of Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserCountArgs} args - Arguments to filter Users to count.
     * @example
     * // Count the number of Users
     * const count = await prisma.user.count({
     *   where: {
     *     // ... the filter for the Users we want to count
     *   }
     * })
    **/
    count<T extends UserCountArgs>(
      args?: Subset<T, UserCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UserCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends UserAggregateArgs>(args: Subset<T, UserAggregateArgs>): Prisma.PrismaPromise<GetUserAggregateType<T>>

    /**
     * Group by User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends UserGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UserGroupByArgs['orderBy'] }
        : { orderBy?: UserGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, UserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the User model
   */
  readonly fields: UserFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for User.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UserClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: 'PrismaPromise';

    AuditLog<T extends User$AuditLogArgs<ExtArgs> = {}>(args?: Subset<T, User$AuditLogArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, 'findMany'> | Null>;

    BuildTask<T extends User$BuildTaskArgs<ExtArgs> = {}>(args?: Subset<T, User$BuildTaskArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BuildTaskPayload<ExtArgs>, T, 'findMany'> | Null>;

    MRRecord<T extends User$MRRecordArgs<ExtArgs> = {}>(args?: Subset<T, User$MRRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MRRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    Projects<T extends User$ProjectsArgs<ExtArgs> = {}>(args?: Subset<T, User$ProjectsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findMany'> | Null>;

    ownedProjects<T extends User$ownedProjectsArgs<ExtArgs> = {}>(args?: Subset<T, User$ownedProjectsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ProjectPayload<ExtArgs>, T, 'findMany'> | Null>;

    ReviewRecord<T extends User$ReviewRecordArgs<ExtArgs> = {}>(args?: Subset<T, User$ReviewRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    TestResult<T extends User$TestResultArgs<ExtArgs> = {}>(args?: Subset<T, User$TestResultArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TestResultPayload<ExtArgs>, T, 'findMany'> | Null>;

    managedBranches<T extends User$managedBranchesArgs<ExtArgs> = {}>(args?: Subset<T, User$managedBranchesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReviewBranchPayload<ExtArgs>, T, 'findMany'> | Null>;

    ApprovalRecord<T extends User$ApprovalRecordArgs<ExtArgs> = {}>(args?: Subset<T, User$ApprovalRecordArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ApprovalRecordPayload<ExtArgs>, T, 'findMany'> | Null>;

    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>;
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>;
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>;
  }



  /**
   * Fields of the User model
   */ 
  interface UserFieldRefs {
    readonly id: FieldRef<"User", 'String'>
    readonly username: FieldRef<"User", 'String'>
    readonly password: FieldRef<"User", 'String'>
    readonly email: FieldRef<"User", 'String'>
    readonly role: FieldRef<"User", 'Role'>
    readonly createdAt: FieldRef<"User", 'DateTime'>
  }
    

  // Custom InputTypes

  /**
   * User findUnique
   */
  export type UserFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }


  /**
   * User findUniqueOrThrow
   */
  export type UserFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }


  /**
   * User findFirst
   */
  export type UserFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }


  /**
   * User findFirstOrThrow
   */
  export type UserFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }


  /**
   * User findMany
   */
  export type UserFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which Users to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }


  /**
   * User create
   */
  export type UserCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to create a User.
     */
    data: XOR<UserCreateInput, UserUncheckedCreateInput>
  }


  /**
   * User createMany
   */
  export type UserCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }


  /**
   * User update
   */
  export type UserUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to update a User.
     */
    data: XOR<UserUpdateInput, UserUncheckedUpdateInput>
    /**
     * Choose, which User to update.
     */
    where: UserWhereUniqueInput
  }


  /**
   * User updateMany
   */
  export type UserUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
  }


  /**
   * User upsert
   */
  export type UserUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The filter to search for the User to update in case it exists.
     */
    where: UserWhereUniqueInput
    /**
     * In case the User found by the `where` argument doesn't exist, create a new User with this data.
     */
    create: XOR<UserCreateInput, UserUncheckedCreateInput>
    /**
     * In case the User was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UserUpdateInput, UserUncheckedUpdateInput>
  }


  /**
   * User delete
   */
  export type UserDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter which User to delete.
     */
    where: UserWhereUniqueInput
  }


  /**
   * User deleteMany
   */
  export type UserDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Users to delete
     */
    where?: UserWhereInput
  }


  /**
   * User.AuditLog
   */
  export type User$AuditLogArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: AuditLogInclude<ExtArgs> | null
    where?: AuditLogWhereInput
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    cursor?: AuditLogWhereUniqueInput
    take?: number
    skip?: number
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }


  /**
   * User.BuildTask
   */
  export type User$BuildTaskArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BuildTask
     */
    select?: BuildTaskSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: BuildTaskInclude<ExtArgs> | null
    where?: BuildTaskWhereInput
    orderBy?: BuildTaskOrderByWithRelationInput | BuildTaskOrderByWithRelationInput[]
    cursor?: BuildTaskWhereUniqueInput
    take?: number
    skip?: number
    distinct?: BuildTaskScalarFieldEnum | BuildTaskScalarFieldEnum[]
  }


  /**
   * User.MRRecord
   */
  export type User$MRRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MRRecord
     */
    select?: MRRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: MRRecordInclude<ExtArgs> | null
    where?: MRRecordWhereInput
    orderBy?: MRRecordOrderByWithRelationInput | MRRecordOrderByWithRelationInput[]
    cursor?: MRRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MRRecordScalarFieldEnum | MRRecordScalarFieldEnum[]
  }


  /**
   * User.Projects
   */
  export type User$ProjectsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    where?: ProjectWhereInput
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    cursor?: ProjectWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ProjectScalarFieldEnum | ProjectScalarFieldEnum[]
  }


  /**
   * User.ownedProjects
   */
  export type User$ownedProjectsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Project
     */
    select?: ProjectSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ProjectInclude<ExtArgs> | null
    where?: ProjectWhereInput
    orderBy?: ProjectOrderByWithRelationInput | ProjectOrderByWithRelationInput[]
    cursor?: ProjectWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ProjectScalarFieldEnum | ProjectScalarFieldEnum[]
  }


  /**
   * User.ReviewRecord
   */
  export type User$ReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewRecord
     */
    select?: ReviewRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewRecordInclude<ExtArgs> | null
    where?: ReviewRecordWhereInput
    orderBy?: ReviewRecordOrderByWithRelationInput | ReviewRecordOrderByWithRelationInput[]
    cursor?: ReviewRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ReviewRecordScalarFieldEnum | ReviewRecordScalarFieldEnum[]
  }


  /**
   * User.TestResult
   */
  export type User$TestResultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TestResult
     */
    select?: TestResultSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: TestResultInclude<ExtArgs> | null
    where?: TestResultWhereInput
    orderBy?: TestResultOrderByWithRelationInput | TestResultOrderByWithRelationInput[]
    cursor?: TestResultWhereUniqueInput
    take?: number
    skip?: number
    distinct?: TestResultScalarFieldEnum | TestResultScalarFieldEnum[]
  }


  /**
   * User.managedBranches
   */
  export type User$managedBranchesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ReviewBranch
     */
    select?: ReviewBranchSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ReviewBranchInclude<ExtArgs> | null
    where?: ReviewBranchWhereInput
    orderBy?: ReviewBranchOrderByWithRelationInput | ReviewBranchOrderByWithRelationInput[]
    cursor?: ReviewBranchWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ReviewBranchScalarFieldEnum | ReviewBranchScalarFieldEnum[]
  }


  /**
   * User.ApprovalRecord
   */
  export type User$ApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ApprovalRecord
     */
    select?: ApprovalRecordSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: ApprovalRecordInclude<ExtArgs> | null
    where?: ApprovalRecordWhereInput
    orderBy?: ApprovalRecordOrderByWithRelationInput | ApprovalRecordOrderByWithRelationInput[]
    cursor?: ApprovalRecordWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ApprovalRecordScalarFieldEnum | ApprovalRecordScalarFieldEnum[]
  }


  /**
   * User without action
   */
  export type UserDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well.
     */
    include?: UserInclude<ExtArgs> | null
  }



  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const ApprovalRecordScalarFieldEnum: {
    id: 'id',
    mrRecordId: 'mrRecordId',
    reviewRecordId: 'reviewRecordId',
    approverId: 'approverId',
    status: 'status',
    comments: 'comments',
    createdAt: 'createdAt'
  };

  export type ApprovalRecordScalarFieldEnum = (typeof ApprovalRecordScalarFieldEnum)[keyof typeof ApprovalRecordScalarFieldEnum]


  export const AuditLogScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    action: 'action',
    details: 'details',
    ipAddress: 'ipAddress',
    userAgent: 'userAgent',
    createdAt: 'createdAt'
  };

  export type AuditLogScalarFieldEnum = (typeof AuditLogScalarFieldEnum)[keyof typeof AuditLogScalarFieldEnum]


  export const BuildTaskScalarFieldEnum: {
    id: 'id',
    mrRecordId: 'mrRecordId',
    buildType: 'buildType',
    status: 'status',
    buildUrl: 'buildUrl',
    createdBy: 'createdBy',
    createdAt: 'createdAt'
  };

  export type BuildTaskScalarFieldEnum = (typeof BuildTaskScalarFieldEnum)[keyof typeof BuildTaskScalarFieldEnum]


  export const ReviewBranchScalarFieldEnum: {
    id: 'id',
    name: 'name',
    type: 'type',
    status: 'status',
    description: 'description',
    pmOwnerId: 'pmOwnerId',
    wikiUrl: 'wikiUrl',
    createdAt: 'createdAt'
  };

  export type ReviewBranchScalarFieldEnum = (typeof ReviewBranchScalarFieldEnum)[keyof typeof ReviewBranchScalarFieldEnum]


  export const MRRecordScalarFieldEnum: {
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

  export type MRRecordScalarFieldEnum = (typeof MRRecordScalarFieldEnum)[keyof typeof MRRecordScalarFieldEnum]


  export const ProjectScalarFieldEnum: {
    id: 'id',
    name: 'name',
    description: 'description',
    ownerId: 'ownerId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ProjectScalarFieldEnum = (typeof ProjectScalarFieldEnum)[keyof typeof ProjectScalarFieldEnum]


  export const ReviewRecordScalarFieldEnum: {
    id: 'id',
    mrRecordId: 'mrRecordId',
    branchId: 'branchId',
    reviewerId: 'reviewerId',
    status: 'status',
    reviewTime: 'reviewTime',
    content: 'content',
    createdAt: 'createdAt'
  };

  export type ReviewRecordScalarFieldEnum = (typeof ReviewRecordScalarFieldEnum)[keyof typeof ReviewRecordScalarFieldEnum]


  export const TestResultScalarFieldEnum: {
    id: 'id',
    mrRecordId: 'mrRecordId',
    testType: 'testType',
    status: 'status',
    testUrl: 'testUrl',
    summary: 'summary',
    createdBy: 'createdBy',
    createdAt: 'createdAt'
  };

  export type TestResultScalarFieldEnum = (typeof TestResultScalarFieldEnum)[keyof typeof TestResultScalarFieldEnum]


  export const UserScalarFieldEnum: {
    id: 'id',
    username: 'username',
    password: 'password',
    email: 'email',
    role: 'role',
    createdAt: 'createdAt'
  };

  export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  /**
   * Field references 
   */


  /**
   * Reference to a field of type 'BigInt'
   */
  export type BigIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BigInt'>
    


  /**
   * Reference to a field of type 'BigInt[]'
   */
  export type ListBigIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BigInt[]'>
    


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'ApprovalStatus'
   */
  export type EnumApprovalStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ApprovalStatus'>
    


  /**
   * Reference to a field of type 'ApprovalStatus[]'
   */
  export type ListEnumApprovalStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ApprovalStatus[]'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'BranchType'
   */
  export type EnumBranchTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BranchType'>
    


  /**
   * Reference to a field of type 'BranchType[]'
   */
  export type ListEnumBranchTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BranchType[]'>
    


  /**
   * Reference to a field of type 'BuildStatus'
   */
  export type EnumBuildStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BuildStatus'>
    


  /**
   * Reference to a field of type 'BuildStatus[]'
   */
  export type ListEnumBuildStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BuildStatus[]'>
    


  /**
   * Reference to a field of type 'BranchStatus'
   */
  export type EnumBranchStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BranchStatus'>
    


  /**
   * Reference to a field of type 'BranchStatus[]'
   */
  export type ListEnumBranchStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BranchStatus[]'>
    


  /**
   * Reference to a field of type 'ProblemType'
   */
  export type EnumProblemTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ProblemType'>
    


  /**
   * Reference to a field of type 'ProblemType[]'
   */
  export type ListEnumProblemTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ProblemType[]'>
    


  /**
   * Reference to a field of type 'ImpactFactor[]'
   */
  export type ListEnumImpactFactorFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ImpactFactor[]'>
    


  /**
   * Reference to a field of type 'ImpactFactor'
   */
  export type EnumImpactFactorFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ImpactFactor'>
    


  /**
   * Reference to a field of type 'ReviewStatus'
   */
  export type EnumReviewStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReviewStatus'>
    


  /**
   * Reference to a field of type 'ReviewStatus[]'
   */
  export type ListEnumReviewStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReviewStatus[]'>
    


  /**
   * Reference to a field of type 'TestStatus'
   */
  export type EnumTestStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'TestStatus'>
    


  /**
   * Reference to a field of type 'TestStatus[]'
   */
  export type ListEnumTestStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'TestStatus[]'>
    


  /**
   * Reference to a field of type 'Role'
   */
  export type EnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role'>
    


  /**
   * Reference to a field of type 'Role[]'
   */
  export type ListEnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role[]'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    


  /**
   * Reference to a field of type 'Float[]'
   */
  export type ListFloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float[]'>
    
  /**
   * Deep Input Types
   */


  export type ApprovalRecordWhereInput = {
    AND?: ApprovalRecordWhereInput | ApprovalRecordWhereInput[]
    OR?: ApprovalRecordWhereInput[]
    NOT?: ApprovalRecordWhereInput | ApprovalRecordWhereInput[]
    id?: BigIntFilter<"ApprovalRecord"> | bigint | number
    mrRecordId?: BigIntFilter<"ApprovalRecord"> | bigint | number
    reviewRecordId?: BigIntNullableFilter<"ApprovalRecord"> | bigint | number | null
    approverId?: StringFilter<"ApprovalRecord"> | string
    status?: EnumApprovalStatusFilter<"ApprovalRecord"> | $Enums.ApprovalStatus
    comments?: StringNullableFilter<"ApprovalRecord"> | string | null
    createdAt?: DateTimeFilter<"ApprovalRecord"> | Date | string
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
    ReviewRecord?: XOR<ReviewRecordNullableRelationFilter, ReviewRecordWhereInput> | null
    User?: XOR<UserRelationFilter, UserWhereInput>
  }

  export type ApprovalRecordOrderByWithRelationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrderInput | SortOrder
    approverId?: SortOrder
    status?: SortOrder
    comments?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    MRRecord?: MRRecordOrderByWithRelationInput
    ReviewRecord?: ReviewRecordOrderByWithRelationInput
    User?: UserOrderByWithRelationInput
  }

  export type ApprovalRecordWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    AND?: ApprovalRecordWhereInput | ApprovalRecordWhereInput[]
    OR?: ApprovalRecordWhereInput[]
    NOT?: ApprovalRecordWhereInput | ApprovalRecordWhereInput[]
    mrRecordId?: BigIntFilter<"ApprovalRecord"> | bigint | number
    reviewRecordId?: BigIntNullableFilter<"ApprovalRecord"> | bigint | number | null
    approverId?: StringFilter<"ApprovalRecord"> | string
    status?: EnumApprovalStatusFilter<"ApprovalRecord"> | $Enums.ApprovalStatus
    comments?: StringNullableFilter<"ApprovalRecord"> | string | null
    createdAt?: DateTimeFilter<"ApprovalRecord"> | Date | string
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
    ReviewRecord?: XOR<ReviewRecordNullableRelationFilter, ReviewRecordWhereInput> | null
    User?: XOR<UserRelationFilter, UserWhereInput>
  }, "id">

  export type ApprovalRecordOrderByWithAggregationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrderInput | SortOrder
    approverId?: SortOrder
    status?: SortOrder
    comments?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: ApprovalRecordCountOrderByAggregateInput
    _avg?: ApprovalRecordAvgOrderByAggregateInput
    _max?: ApprovalRecordMaxOrderByAggregateInput
    _min?: ApprovalRecordMinOrderByAggregateInput
    _sum?: ApprovalRecordSumOrderByAggregateInput
  }

  export type ApprovalRecordScalarWhereWithAggregatesInput = {
    AND?: ApprovalRecordScalarWhereWithAggregatesInput | ApprovalRecordScalarWhereWithAggregatesInput[]
    OR?: ApprovalRecordScalarWhereWithAggregatesInput[]
    NOT?: ApprovalRecordScalarWhereWithAggregatesInput | ApprovalRecordScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"ApprovalRecord"> | bigint | number
    mrRecordId?: BigIntWithAggregatesFilter<"ApprovalRecord"> | bigint | number
    reviewRecordId?: BigIntNullableWithAggregatesFilter<"ApprovalRecord"> | bigint | number | null
    approverId?: StringWithAggregatesFilter<"ApprovalRecord"> | string
    status?: EnumApprovalStatusWithAggregatesFilter<"ApprovalRecord"> | $Enums.ApprovalStatus
    comments?: StringNullableWithAggregatesFilter<"ApprovalRecord"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"ApprovalRecord"> | Date | string
  }

  export type AuditLogWhereInput = {
    AND?: AuditLogWhereInput | AuditLogWhereInput[]
    OR?: AuditLogWhereInput[]
    NOT?: AuditLogWhereInput | AuditLogWhereInput[]
    id?: BigIntFilter<"AuditLog"> | bigint | number
    userId?: StringFilter<"AuditLog"> | string
    action?: StringFilter<"AuditLog"> | string
    details?: StringNullableFilter<"AuditLog"> | string | null
    ipAddress?: StringNullableFilter<"AuditLog"> | string | null
    userAgent?: StringNullableFilter<"AuditLog"> | string | null
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
  }

  export type AuditLogOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    details?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    User?: UserOrderByWithRelationInput
  }

  export type AuditLogWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    AND?: AuditLogWhereInput | AuditLogWhereInput[]
    OR?: AuditLogWhereInput[]
    NOT?: AuditLogWhereInput | AuditLogWhereInput[]
    userId?: StringFilter<"AuditLog"> | string
    action?: StringFilter<"AuditLog"> | string
    details?: StringNullableFilter<"AuditLog"> | string | null
    ipAddress?: StringNullableFilter<"AuditLog"> | string | null
    userAgent?: StringNullableFilter<"AuditLog"> | string | null
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
  }, "id">

  export type AuditLogOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    details?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: AuditLogCountOrderByAggregateInput
    _avg?: AuditLogAvgOrderByAggregateInput
    _max?: AuditLogMaxOrderByAggregateInput
    _min?: AuditLogMinOrderByAggregateInput
    _sum?: AuditLogSumOrderByAggregateInput
  }

  export type AuditLogScalarWhereWithAggregatesInput = {
    AND?: AuditLogScalarWhereWithAggregatesInput | AuditLogScalarWhereWithAggregatesInput[]
    OR?: AuditLogScalarWhereWithAggregatesInput[]
    NOT?: AuditLogScalarWhereWithAggregatesInput | AuditLogScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"AuditLog"> | bigint | number
    userId?: StringWithAggregatesFilter<"AuditLog"> | string
    action?: StringWithAggregatesFilter<"AuditLog"> | string
    details?: StringNullableWithAggregatesFilter<"AuditLog"> | string | null
    ipAddress?: StringNullableWithAggregatesFilter<"AuditLog"> | string | null
    userAgent?: StringNullableWithAggregatesFilter<"AuditLog"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"AuditLog"> | Date | string
  }

  export type BuildTaskWhereInput = {
    AND?: BuildTaskWhereInput | BuildTaskWhereInput[]
    OR?: BuildTaskWhereInput[]
    NOT?: BuildTaskWhereInput | BuildTaskWhereInput[]
    id?: BigIntFilter<"BuildTask"> | bigint | number
    mrRecordId?: BigIntFilter<"BuildTask"> | bigint | number
    buildType?: EnumBranchTypeFilter<"BuildTask"> | $Enums.BranchType
    status?: EnumBuildStatusFilter<"BuildTask"> | $Enums.BuildStatus
    buildUrl?: StringNullableFilter<"BuildTask"> | string | null
    createdBy?: StringFilter<"BuildTask"> | string
    createdAt?: DateTimeFilter<"BuildTask"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
  }

  export type BuildTaskOrderByWithRelationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    buildType?: SortOrder
    status?: SortOrder
    buildUrl?: SortOrderInput | SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    User?: UserOrderByWithRelationInput
    MRRecord?: MRRecordOrderByWithRelationInput
  }

  export type BuildTaskWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    AND?: BuildTaskWhereInput | BuildTaskWhereInput[]
    OR?: BuildTaskWhereInput[]
    NOT?: BuildTaskWhereInput | BuildTaskWhereInput[]
    mrRecordId?: BigIntFilter<"BuildTask"> | bigint | number
    buildType?: EnumBranchTypeFilter<"BuildTask"> | $Enums.BranchType
    status?: EnumBuildStatusFilter<"BuildTask"> | $Enums.BuildStatus
    buildUrl?: StringNullableFilter<"BuildTask"> | string | null
    createdBy?: StringFilter<"BuildTask"> | string
    createdAt?: DateTimeFilter<"BuildTask"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
  }, "id">

  export type BuildTaskOrderByWithAggregationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    buildType?: SortOrder
    status?: SortOrder
    buildUrl?: SortOrderInput | SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    _count?: BuildTaskCountOrderByAggregateInput
    _avg?: BuildTaskAvgOrderByAggregateInput
    _max?: BuildTaskMaxOrderByAggregateInput
    _min?: BuildTaskMinOrderByAggregateInput
    _sum?: BuildTaskSumOrderByAggregateInput
  }

  export type BuildTaskScalarWhereWithAggregatesInput = {
    AND?: BuildTaskScalarWhereWithAggregatesInput | BuildTaskScalarWhereWithAggregatesInput[]
    OR?: BuildTaskScalarWhereWithAggregatesInput[]
    NOT?: BuildTaskScalarWhereWithAggregatesInput | BuildTaskScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"BuildTask"> | bigint | number
    mrRecordId?: BigIntWithAggregatesFilter<"BuildTask"> | bigint | number
    buildType?: EnumBranchTypeWithAggregatesFilter<"BuildTask"> | $Enums.BranchType
    status?: EnumBuildStatusWithAggregatesFilter<"BuildTask"> | $Enums.BuildStatus
    buildUrl?: StringNullableWithAggregatesFilter<"BuildTask"> | string | null
    createdBy?: StringWithAggregatesFilter<"BuildTask"> | string
    createdAt?: DateTimeWithAggregatesFilter<"BuildTask"> | Date | string
  }

  export type ReviewBranchWhereInput = {
    AND?: ReviewBranchWhereInput | ReviewBranchWhereInput[]
    OR?: ReviewBranchWhereInput[]
    NOT?: ReviewBranchWhereInput | ReviewBranchWhereInput[]
    id?: BigIntFilter<"ReviewBranch"> | bigint | number
    name?: StringFilter<"ReviewBranch"> | string
    type?: EnumBranchTypeFilter<"ReviewBranch"> | $Enums.BranchType
    status?: EnumBranchStatusFilter<"ReviewBranch"> | $Enums.BranchStatus
    description?: StringNullableFilter<"ReviewBranch"> | string | null
    pmOwnerId?: StringNullableFilter<"ReviewBranch"> | string | null
    wikiUrl?: StringNullableFilter<"ReviewBranch"> | string | null
    createdAt?: DateTimeFilter<"ReviewBranch"> | Date | string
    ReviewRecord?: ReviewRecordListRelationFilter
    User?: XOR<UserNullableRelationFilter, UserWhereInput> | null
  }

  export type ReviewBranchOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    type?: SortOrder
    status?: SortOrder
    description?: SortOrderInput | SortOrder
    pmOwnerId?: SortOrderInput | SortOrder
    wikiUrl?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    ReviewRecord?: ReviewRecordOrderByRelationAggregateInput
    User?: UserOrderByWithRelationInput
  }

  export type ReviewBranchWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    name?: string
    AND?: ReviewBranchWhereInput | ReviewBranchWhereInput[]
    OR?: ReviewBranchWhereInput[]
    NOT?: ReviewBranchWhereInput | ReviewBranchWhereInput[]
    type?: EnumBranchTypeFilter<"ReviewBranch"> | $Enums.BranchType
    status?: EnumBranchStatusFilter<"ReviewBranch"> | $Enums.BranchStatus
    description?: StringNullableFilter<"ReviewBranch"> | string | null
    pmOwnerId?: StringNullableFilter<"ReviewBranch"> | string | null
    wikiUrl?: StringNullableFilter<"ReviewBranch"> | string | null
    createdAt?: DateTimeFilter<"ReviewBranch"> | Date | string
    ReviewRecord?: ReviewRecordListRelationFilter
    User?: XOR<UserNullableRelationFilter, UserWhereInput> | null
  }, "id" | "name">

  export type ReviewBranchOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    type?: SortOrder
    status?: SortOrder
    description?: SortOrderInput | SortOrder
    pmOwnerId?: SortOrderInput | SortOrder
    wikiUrl?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: ReviewBranchCountOrderByAggregateInput
    _avg?: ReviewBranchAvgOrderByAggregateInput
    _max?: ReviewBranchMaxOrderByAggregateInput
    _min?: ReviewBranchMinOrderByAggregateInput
    _sum?: ReviewBranchSumOrderByAggregateInput
  }

  export type ReviewBranchScalarWhereWithAggregatesInput = {
    AND?: ReviewBranchScalarWhereWithAggregatesInput | ReviewBranchScalarWhereWithAggregatesInput[]
    OR?: ReviewBranchScalarWhereWithAggregatesInput[]
    NOT?: ReviewBranchScalarWhereWithAggregatesInput | ReviewBranchScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"ReviewBranch"> | bigint | number
    name?: StringWithAggregatesFilter<"ReviewBranch"> | string
    type?: EnumBranchTypeWithAggregatesFilter<"ReviewBranch"> | $Enums.BranchType
    status?: EnumBranchStatusWithAggregatesFilter<"ReviewBranch"> | $Enums.BranchStatus
    description?: StringNullableWithAggregatesFilter<"ReviewBranch"> | string | null
    pmOwnerId?: StringNullableWithAggregatesFilter<"ReviewBranch"> | string | null
    wikiUrl?: StringNullableWithAggregatesFilter<"ReviewBranch"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"ReviewBranch"> | Date | string
  }

  export type MRRecordWhereInput = {
    AND?: MRRecordWhereInput | MRRecordWhereInput[]
    OR?: MRRecordWhereInput[]
    NOT?: MRRecordWhereInput | MRRecordWhereInput[]
    id?: BigIntFilter<"MRRecord"> | bigint | number
    ar_or_dts_Numbers?: StringNullableListFilter<"MRRecord">
    projectId?: BigIntFilter<"MRRecord"> | bigint | number
    description?: StringFilter<"MRRecord"> | string
    mrUrl?: StringFilter<"MRRecord"> | string
    mrType?: EnumBranchTypeNullableListFilter<"MRRecord">
    selfTestResult?: StringFilter<"MRRecord"> | string
    problemType?: EnumProblemTypeFilter<"MRRecord"> | $Enums.ProblemType
    impactFactors?: EnumImpactFactorNullableListFilter<"MRRecord">
    createdBy?: StringFilter<"MRRecord"> | string
    createdAt?: DateTimeFilter<"MRRecord"> | Date | string
    plannedReviewDate?: DateTimeNullableFilter<"MRRecord"> | Date | string | null
    reviewStatus?: EnumReviewStatusFilter<"MRRecord"> | $Enums.ReviewStatus
    reviewType?: StringFilter<"MRRecord"> | string
    BuildTask?: BuildTaskListRelationFilter
    User?: XOR<UserRelationFilter, UserWhereInput>
    Project?: XOR<ProjectRelationFilter, ProjectWhereInput>
    ReviewRecord?: ReviewRecordListRelationFilter
    TestResult?: TestResultListRelationFilter
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }

  export type MRRecordOrderByWithRelationInput = {
    id?: SortOrder
    ar_or_dts_Numbers?: SortOrder
    projectId?: SortOrder
    description?: SortOrder
    mrUrl?: SortOrder
    mrType?: SortOrder
    selfTestResult?: SortOrder
    problemType?: SortOrder
    impactFactors?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    plannedReviewDate?: SortOrderInput | SortOrder
    reviewStatus?: SortOrder
    reviewType?: SortOrder
    BuildTask?: BuildTaskOrderByRelationAggregateInput
    User?: UserOrderByWithRelationInput
    Project?: ProjectOrderByWithRelationInput
    ReviewRecord?: ReviewRecordOrderByRelationAggregateInput
    TestResult?: TestResultOrderByRelationAggregateInput
    ApprovalRecord?: ApprovalRecordOrderByRelationAggregateInput
  }

  export type MRRecordWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    AND?: MRRecordWhereInput | MRRecordWhereInput[]
    OR?: MRRecordWhereInput[]
    NOT?: MRRecordWhereInput | MRRecordWhereInput[]
    ar_or_dts_Numbers?: StringNullableListFilter<"MRRecord">
    projectId?: BigIntFilter<"MRRecord"> | bigint | number
    description?: StringFilter<"MRRecord"> | string
    mrUrl?: StringFilter<"MRRecord"> | string
    mrType?: EnumBranchTypeNullableListFilter<"MRRecord">
    selfTestResult?: StringFilter<"MRRecord"> | string
    problemType?: EnumProblemTypeFilter<"MRRecord"> | $Enums.ProblemType
    impactFactors?: EnumImpactFactorNullableListFilter<"MRRecord">
    createdBy?: StringFilter<"MRRecord"> | string
    createdAt?: DateTimeFilter<"MRRecord"> | Date | string
    plannedReviewDate?: DateTimeNullableFilter<"MRRecord"> | Date | string | null
    reviewStatus?: EnumReviewStatusFilter<"MRRecord"> | $Enums.ReviewStatus
    reviewType?: StringFilter<"MRRecord"> | string
    BuildTask?: BuildTaskListRelationFilter
    User?: XOR<UserRelationFilter, UserWhereInput>
    Project?: XOR<ProjectRelationFilter, ProjectWhereInput>
    ReviewRecord?: ReviewRecordListRelationFilter
    TestResult?: TestResultListRelationFilter
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }, "id">

  export type MRRecordOrderByWithAggregationInput = {
    id?: SortOrder
    ar_or_dts_Numbers?: SortOrder
    projectId?: SortOrder
    description?: SortOrder
    mrUrl?: SortOrder
    mrType?: SortOrder
    selfTestResult?: SortOrder
    problemType?: SortOrder
    impactFactors?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    plannedReviewDate?: SortOrderInput | SortOrder
    reviewStatus?: SortOrder
    reviewType?: SortOrder
    _count?: MRRecordCountOrderByAggregateInput
    _avg?: MRRecordAvgOrderByAggregateInput
    _max?: MRRecordMaxOrderByAggregateInput
    _min?: MRRecordMinOrderByAggregateInput
    _sum?: MRRecordSumOrderByAggregateInput
  }

  export type MRRecordScalarWhereWithAggregatesInput = {
    AND?: MRRecordScalarWhereWithAggregatesInput | MRRecordScalarWhereWithAggregatesInput[]
    OR?: MRRecordScalarWhereWithAggregatesInput[]
    NOT?: MRRecordScalarWhereWithAggregatesInput | MRRecordScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"MRRecord"> | bigint | number
    ar_or_dts_Numbers?: StringNullableListFilter<"MRRecord">
    projectId?: BigIntWithAggregatesFilter<"MRRecord"> | bigint | number
    description?: StringWithAggregatesFilter<"MRRecord"> | string
    mrUrl?: StringWithAggregatesFilter<"MRRecord"> | string
    mrType?: EnumBranchTypeNullableListFilter<"MRRecord">
    selfTestResult?: StringWithAggregatesFilter<"MRRecord"> | string
    problemType?: EnumProblemTypeWithAggregatesFilter<"MRRecord"> | $Enums.ProblemType
    impactFactors?: EnumImpactFactorNullableListFilter<"MRRecord">
    createdBy?: StringWithAggregatesFilter<"MRRecord"> | string
    createdAt?: DateTimeWithAggregatesFilter<"MRRecord"> | Date | string
    plannedReviewDate?: DateTimeNullableWithAggregatesFilter<"MRRecord"> | Date | string | null
    reviewStatus?: EnumReviewStatusWithAggregatesFilter<"MRRecord"> | $Enums.ReviewStatus
    reviewType?: StringWithAggregatesFilter<"MRRecord"> | string
  }

  export type ProjectWhereInput = {
    AND?: ProjectWhereInput | ProjectWhereInput[]
    OR?: ProjectWhereInput[]
    NOT?: ProjectWhereInput | ProjectWhereInput[]
    id?: BigIntFilter<"Project"> | bigint | number
    name?: StringFilter<"Project"> | string
    description?: StringNullableFilter<"Project"> | string | null
    ownerId?: StringNullableFilter<"Project"> | string | null
    createdAt?: DateTimeFilter<"Project"> | Date | string
    updatedAt?: DateTimeFilter<"Project"> | Date | string
    MRRecord?: MRRecordListRelationFilter
    members?: UserListRelationFilter
    owner?: XOR<UserNullableRelationFilter, UserWhereInput> | null
  }

  export type ProjectOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    description?: SortOrderInput | SortOrder
    ownerId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    MRRecord?: MRRecordOrderByRelationAggregateInput
    members?: UserOrderByRelationAggregateInput
    owner?: UserOrderByWithRelationInput
  }

  export type ProjectWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    name?: string
    AND?: ProjectWhereInput | ProjectWhereInput[]
    OR?: ProjectWhereInput[]
    NOT?: ProjectWhereInput | ProjectWhereInput[]
    description?: StringNullableFilter<"Project"> | string | null
    ownerId?: StringNullableFilter<"Project"> | string | null
    createdAt?: DateTimeFilter<"Project"> | Date | string
    updatedAt?: DateTimeFilter<"Project"> | Date | string
    MRRecord?: MRRecordListRelationFilter
    members?: UserListRelationFilter
    owner?: XOR<UserNullableRelationFilter, UserWhereInput> | null
  }, "id" | "name">

  export type ProjectOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    description?: SortOrderInput | SortOrder
    ownerId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ProjectCountOrderByAggregateInput
    _avg?: ProjectAvgOrderByAggregateInput
    _max?: ProjectMaxOrderByAggregateInput
    _min?: ProjectMinOrderByAggregateInput
    _sum?: ProjectSumOrderByAggregateInput
  }

  export type ProjectScalarWhereWithAggregatesInput = {
    AND?: ProjectScalarWhereWithAggregatesInput | ProjectScalarWhereWithAggregatesInput[]
    OR?: ProjectScalarWhereWithAggregatesInput[]
    NOT?: ProjectScalarWhereWithAggregatesInput | ProjectScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"Project"> | bigint | number
    name?: StringWithAggregatesFilter<"Project"> | string
    description?: StringNullableWithAggregatesFilter<"Project"> | string | null
    ownerId?: StringNullableWithAggregatesFilter<"Project"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Project"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Project"> | Date | string
  }

  export type ReviewRecordWhereInput = {
    AND?: ReviewRecordWhereInput | ReviewRecordWhereInput[]
    OR?: ReviewRecordWhereInput[]
    NOT?: ReviewRecordWhereInput | ReviewRecordWhereInput[]
    id?: BigIntFilter<"ReviewRecord"> | bigint | number
    mrRecordId?: BigIntFilter<"ReviewRecord"> | bigint | number
    branchId?: BigIntNullableFilter<"ReviewRecord"> | bigint | number | null
    reviewerId?: StringNullableFilter<"ReviewRecord"> | string | null
    status?: EnumReviewStatusFilter<"ReviewRecord"> | $Enums.ReviewStatus
    reviewTime?: DateTimeNullableFilter<"ReviewRecord"> | Date | string | null
    content?: StringNullableFilter<"ReviewRecord"> | string | null
    createdAt?: DateTimeFilter<"ReviewRecord"> | Date | string
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
    ReviewBranch?: XOR<ReviewBranchNullableRelationFilter, ReviewBranchWhereInput> | null
    User?: XOR<UserNullableRelationFilter, UserWhereInput> | null
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }

  export type ReviewRecordOrderByWithRelationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrderInput | SortOrder
    reviewerId?: SortOrderInput | SortOrder
    status?: SortOrder
    reviewTime?: SortOrderInput | SortOrder
    content?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    MRRecord?: MRRecordOrderByWithRelationInput
    ReviewBranch?: ReviewBranchOrderByWithRelationInput
    User?: UserOrderByWithRelationInput
    ApprovalRecord?: ApprovalRecordOrderByRelationAggregateInput
  }

  export type ReviewRecordWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    mrRecordId_branchId?: ReviewRecordMrRecordIdBranchIdCompoundUniqueInput
    AND?: ReviewRecordWhereInput | ReviewRecordWhereInput[]
    OR?: ReviewRecordWhereInput[]
    NOT?: ReviewRecordWhereInput | ReviewRecordWhereInput[]
    mrRecordId?: BigIntFilter<"ReviewRecord"> | bigint | number
    branchId?: BigIntNullableFilter<"ReviewRecord"> | bigint | number | null
    reviewerId?: StringNullableFilter<"ReviewRecord"> | string | null
    status?: EnumReviewStatusFilter<"ReviewRecord"> | $Enums.ReviewStatus
    reviewTime?: DateTimeNullableFilter<"ReviewRecord"> | Date | string | null
    content?: StringNullableFilter<"ReviewRecord"> | string | null
    createdAt?: DateTimeFilter<"ReviewRecord"> | Date | string
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
    ReviewBranch?: XOR<ReviewBranchNullableRelationFilter, ReviewBranchWhereInput> | null
    User?: XOR<UserNullableRelationFilter, UserWhereInput> | null
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }, "id" | "mrRecordId_branchId">

  export type ReviewRecordOrderByWithAggregationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrderInput | SortOrder
    reviewerId?: SortOrderInput | SortOrder
    status?: SortOrder
    reviewTime?: SortOrderInput | SortOrder
    content?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: ReviewRecordCountOrderByAggregateInput
    _avg?: ReviewRecordAvgOrderByAggregateInput
    _max?: ReviewRecordMaxOrderByAggregateInput
    _min?: ReviewRecordMinOrderByAggregateInput
    _sum?: ReviewRecordSumOrderByAggregateInput
  }

  export type ReviewRecordScalarWhereWithAggregatesInput = {
    AND?: ReviewRecordScalarWhereWithAggregatesInput | ReviewRecordScalarWhereWithAggregatesInput[]
    OR?: ReviewRecordScalarWhereWithAggregatesInput[]
    NOT?: ReviewRecordScalarWhereWithAggregatesInput | ReviewRecordScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"ReviewRecord"> | bigint | number
    mrRecordId?: BigIntWithAggregatesFilter<"ReviewRecord"> | bigint | number
    branchId?: BigIntNullableWithAggregatesFilter<"ReviewRecord"> | bigint | number | null
    reviewerId?: StringNullableWithAggregatesFilter<"ReviewRecord"> | string | null
    status?: EnumReviewStatusWithAggregatesFilter<"ReviewRecord"> | $Enums.ReviewStatus
    reviewTime?: DateTimeNullableWithAggregatesFilter<"ReviewRecord"> | Date | string | null
    content?: StringNullableWithAggregatesFilter<"ReviewRecord"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"ReviewRecord"> | Date | string
  }

  export type TestResultWhereInput = {
    AND?: TestResultWhereInput | TestResultWhereInput[]
    OR?: TestResultWhereInput[]
    NOT?: TestResultWhereInput | TestResultWhereInput[]
    id?: BigIntFilter<"TestResult"> | bigint | number
    mrRecordId?: BigIntFilter<"TestResult"> | bigint | number
    testType?: EnumBranchTypeFilter<"TestResult"> | $Enums.BranchType
    status?: EnumTestStatusFilter<"TestResult"> | $Enums.TestStatus
    testUrl?: StringNullableFilter<"TestResult"> | string | null
    summary?: StringNullableFilter<"TestResult"> | string | null
    createdBy?: StringFilter<"TestResult"> | string
    createdAt?: DateTimeFilter<"TestResult"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
  }

  export type TestResultOrderByWithRelationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    testType?: SortOrder
    status?: SortOrder
    testUrl?: SortOrderInput | SortOrder
    summary?: SortOrderInput | SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    User?: UserOrderByWithRelationInput
    MRRecord?: MRRecordOrderByWithRelationInput
  }

  export type TestResultWhereUniqueInput = Prisma.AtLeast<{
    id?: bigint | number
    AND?: TestResultWhereInput | TestResultWhereInput[]
    OR?: TestResultWhereInput[]
    NOT?: TestResultWhereInput | TestResultWhereInput[]
    mrRecordId?: BigIntFilter<"TestResult"> | bigint | number
    testType?: EnumBranchTypeFilter<"TestResult"> | $Enums.BranchType
    status?: EnumTestStatusFilter<"TestResult"> | $Enums.TestStatus
    testUrl?: StringNullableFilter<"TestResult"> | string | null
    summary?: StringNullableFilter<"TestResult"> | string | null
    createdBy?: StringFilter<"TestResult"> | string
    createdAt?: DateTimeFilter<"TestResult"> | Date | string
    User?: XOR<UserRelationFilter, UserWhereInput>
    MRRecord?: XOR<MRRecordRelationFilter, MRRecordWhereInput>
  }, "id">

  export type TestResultOrderByWithAggregationInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    testType?: SortOrder
    status?: SortOrder
    testUrl?: SortOrderInput | SortOrder
    summary?: SortOrderInput | SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    _count?: TestResultCountOrderByAggregateInput
    _avg?: TestResultAvgOrderByAggregateInput
    _max?: TestResultMaxOrderByAggregateInput
    _min?: TestResultMinOrderByAggregateInput
    _sum?: TestResultSumOrderByAggregateInput
  }

  export type TestResultScalarWhereWithAggregatesInput = {
    AND?: TestResultScalarWhereWithAggregatesInput | TestResultScalarWhereWithAggregatesInput[]
    OR?: TestResultScalarWhereWithAggregatesInput[]
    NOT?: TestResultScalarWhereWithAggregatesInput | TestResultScalarWhereWithAggregatesInput[]
    id?: BigIntWithAggregatesFilter<"TestResult"> | bigint | number
    mrRecordId?: BigIntWithAggregatesFilter<"TestResult"> | bigint | number
    testType?: EnumBranchTypeWithAggregatesFilter<"TestResult"> | $Enums.BranchType
    status?: EnumTestStatusWithAggregatesFilter<"TestResult"> | $Enums.TestStatus
    testUrl?: StringNullableWithAggregatesFilter<"TestResult"> | string | null
    summary?: StringNullableWithAggregatesFilter<"TestResult"> | string | null
    createdBy?: StringWithAggregatesFilter<"TestResult"> | string
    createdAt?: DateTimeWithAggregatesFilter<"TestResult"> | Date | string
  }

  export type UserWhereInput = {
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    id?: StringFilter<"User"> | string
    username?: StringFilter<"User"> | string
    password?: StringFilter<"User"> | string
    email?: StringNullableFilter<"User"> | string | null
    role?: EnumRoleFilter<"User"> | $Enums.Role
    createdAt?: DateTimeFilter<"User"> | Date | string
    AuditLog?: AuditLogListRelationFilter
    BuildTask?: BuildTaskListRelationFilter
    MRRecord?: MRRecordListRelationFilter
    Projects?: ProjectListRelationFilter
    ownedProjects?: ProjectListRelationFilter
    ReviewRecord?: ReviewRecordListRelationFilter
    TestResult?: TestResultListRelationFilter
    managedBranches?: ReviewBranchListRelationFilter
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }

  export type UserOrderByWithRelationInput = {
    id?: SortOrder
    username?: SortOrder
    password?: SortOrder
    email?: SortOrderInput | SortOrder
    role?: SortOrder
    createdAt?: SortOrder
    AuditLog?: AuditLogOrderByRelationAggregateInput
    BuildTask?: BuildTaskOrderByRelationAggregateInput
    MRRecord?: MRRecordOrderByRelationAggregateInput
    Projects?: ProjectOrderByRelationAggregateInput
    ownedProjects?: ProjectOrderByRelationAggregateInput
    ReviewRecord?: ReviewRecordOrderByRelationAggregateInput
    TestResult?: TestResultOrderByRelationAggregateInput
    managedBranches?: ReviewBranchOrderByRelationAggregateInput
    ApprovalRecord?: ApprovalRecordOrderByRelationAggregateInput
  }

  export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    username?: StringFilter<"User"> | string
    password?: StringFilter<"User"> | string
    role?: EnumRoleFilter<"User"> | $Enums.Role
    createdAt?: DateTimeFilter<"User"> | Date | string
    AuditLog?: AuditLogListRelationFilter
    BuildTask?: BuildTaskListRelationFilter
    MRRecord?: MRRecordListRelationFilter
    Projects?: ProjectListRelationFilter
    ownedProjects?: ProjectListRelationFilter
    ReviewRecord?: ReviewRecordListRelationFilter
    TestResult?: TestResultListRelationFilter
    managedBranches?: ReviewBranchListRelationFilter
    ApprovalRecord?: ApprovalRecordListRelationFilter
  }, "id" | "id" | "email">

  export type UserOrderByWithAggregationInput = {
    id?: SortOrder
    username?: SortOrder
    password?: SortOrder
    email?: SortOrderInput | SortOrder
    role?: SortOrder
    createdAt?: SortOrder
    _count?: UserCountOrderByAggregateInput
    _max?: UserMaxOrderByAggregateInput
    _min?: UserMinOrderByAggregateInput
  }

  export type UserScalarWhereWithAggregatesInput = {
    AND?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    OR?: UserScalarWhereWithAggregatesInput[]
    NOT?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"User"> | string
    username?: StringWithAggregatesFilter<"User"> | string
    password?: StringWithAggregatesFilter<"User"> | string
    email?: StringNullableWithAggregatesFilter<"User"> | string | null
    role?: EnumRoleWithAggregatesFilter<"User"> | $Enums.Role
    createdAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
  }

  export type ApprovalRecordCreateInput = {
    id?: bigint | number
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutApprovalRecordInput
    ReviewRecord?: ReviewRecordCreateNestedOneWithoutApprovalRecordInput
    User: UserCreateNestedOneWithoutApprovalRecordInput
  }

  export type ApprovalRecordUncheckedCreateInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewRecordId?: bigint | number | null
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutApprovalRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateOneWithoutApprovalRecordNestedInput
    User?: UserUpdateOneRequiredWithoutApprovalRecordNestedInput
  }

  export type ApprovalRecordUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordCreateManyInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewRecordId?: bigint | number | null
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogCreateInput = {
    id?: bigint | number
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    User: UserCreateNestedOneWithoutAuditLogInput
  }

  export type AuditLogUncheckedCreateInput = {
    id?: bigint | number
    userId: string
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
  }

  export type AuditLogUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneRequiredWithoutAuditLogNestedInput
  }

  export type AuditLogUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    userId?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogCreateManyInput = {
    id?: bigint | number
    userId: string
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
  }

  export type AuditLogUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    userId?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskCreateInput = {
    id?: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdAt?: Date | string
    User: UserCreateNestedOneWithoutBuildTaskInput
    MRRecord: MRRecordCreateNestedOneWithoutBuildTaskInput
  }

  export type BuildTaskUncheckedCreateInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type BuildTaskUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneRequiredWithoutBuildTaskNestedInput
    MRRecord?: MRRecordUpdateOneRequiredWithoutBuildTaskNestedInput
  }

  export type BuildTaskUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskCreateManyInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type BuildTaskUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewBranchCreateInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutReviewBranchInput
    User?: UserCreateNestedOneWithoutManagedBranchesInput
  }

  export type ReviewBranchUncheckedCreateInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    pmOwnerId?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutReviewBranchInput
  }

  export type ReviewBranchUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewRecord?: ReviewRecordUpdateManyWithoutReviewBranchNestedInput
    User?: UserUpdateOneWithoutManagedBranchesNestedInput
  }

  export type ReviewBranchUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    pmOwnerId?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutReviewBranchNestedInput
  }

  export type ReviewBranchCreateManyInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    pmOwnerId?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
  }

  export type ReviewBranchUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewBranchUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    pmOwnerId?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MRRecordCreateInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    User: UserCreateNestedOneWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordCreateManyInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
  }

  export type MRRecordUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
  }

  export type MRRecordUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
  }

  export type ProjectCreateInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordCreateNestedManyWithoutProjectInput
    members?: UserCreateNestedManyWithoutProjectsInput
    owner?: UserCreateNestedOneWithoutOwnedProjectsInput
  }

  export type ProjectUncheckedCreateInput = {
    id?: bigint | number
    name: string
    description?: string | null
    ownerId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutProjectInput
    members?: UserUncheckedCreateNestedManyWithoutProjectsInput
  }

  export type ProjectUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateManyWithoutProjectNestedInput
    members?: UserUpdateManyWithoutProjectsNestedInput
    owner?: UserUpdateOneWithoutOwnedProjectsNestedInput
  }

  export type ProjectUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    ownerId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUncheckedUpdateManyWithoutProjectNestedInput
    members?: UserUncheckedUpdateManyWithoutProjectsNestedInput
  }

  export type ProjectCreateManyInput = {
    id?: bigint | number
    name: string
    description?: string | null
    ownerId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ProjectUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ProjectUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    ownerId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewRecordCreateInput = {
    id?: bigint | number
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutReviewRecordInput
    ReviewBranch?: ReviewBranchCreateNestedOneWithoutReviewRecordInput
    User?: UserCreateNestedOneWithoutReviewRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordUncheckedCreateInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    branchId?: bigint | number | null
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutReviewRecordNestedInput
    ReviewBranch?: ReviewBranchUpdateOneWithoutReviewRecordNestedInput
    User?: UserUpdateOneWithoutReviewRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordCreateManyInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    branchId?: bigint | number | null
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
  }

  export type ReviewRecordUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewRecordUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultCreateInput = {
    id?: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdAt?: Date | string
    User: UserCreateNestedOneWithoutTestResultInput
    MRRecord: MRRecordCreateNestedOneWithoutTestResultInput
  }

  export type TestResultUncheckedCreateInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type TestResultUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneRequiredWithoutTestResultNestedInput
    MRRecord?: MRRecordUpdateOneRequiredWithoutTestResultNestedInput
  }

  export type TestResultUncheckedUpdateInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultCreateManyInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type TestResultUpdateManyMutationInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultUncheckedUpdateManyInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserCreateInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateManyInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
  }

  export type UserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BigIntFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntFilter<$PrismaModel> | bigint | number
  }

  export type BigIntNullableFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel> | null
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntNullableFilter<$PrismaModel> | bigint | number | null
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type EnumApprovalStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ApprovalStatus | EnumApprovalStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumApprovalStatusFilter<$PrismaModel> | $Enums.ApprovalStatus
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type MRRecordRelationFilter = {
    is?: MRRecordWhereInput
    isNot?: MRRecordWhereInput
  }

  export type ReviewRecordNullableRelationFilter = {
    is?: ReviewRecordWhereInput | null
    isNot?: ReviewRecordWhereInput | null
  }

  export type UserRelationFilter = {
    is?: UserWhereInput
    isNot?: UserWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type ApprovalRecordCountOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrder
    approverId?: SortOrder
    status?: SortOrder
    comments?: SortOrder
    createdAt?: SortOrder
  }

  export type ApprovalRecordAvgOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrder
  }

  export type ApprovalRecordMaxOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrder
    approverId?: SortOrder
    status?: SortOrder
    comments?: SortOrder
    createdAt?: SortOrder
  }

  export type ApprovalRecordMinOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrder
    approverId?: SortOrder
    status?: SortOrder
    comments?: SortOrder
    createdAt?: SortOrder
  }

  export type ApprovalRecordSumOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    reviewRecordId?: SortOrder
  }

  export type BigIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntWithAggregatesFilter<$PrismaModel> | bigint | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedBigIntFilter<$PrismaModel>
    _min?: NestedBigIntFilter<$PrismaModel>
    _max?: NestedBigIntFilter<$PrismaModel>
  }

  export type BigIntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel> | null
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntNullableWithAggregatesFilter<$PrismaModel> | bigint | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedBigIntNullableFilter<$PrismaModel>
    _min?: NestedBigIntNullableFilter<$PrismaModel>
    _max?: NestedBigIntNullableFilter<$PrismaModel>
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type EnumApprovalStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ApprovalStatus | EnumApprovalStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumApprovalStatusWithAggregatesFilter<$PrismaModel> | $Enums.ApprovalStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumApprovalStatusFilter<$PrismaModel>
    _max?: NestedEnumApprovalStatusFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type AuditLogCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
  }

  export type AuditLogAvgOrderByAggregateInput = {
    id?: SortOrder
  }

  export type AuditLogMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
  }

  export type AuditLogMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
  }

  export type AuditLogSumOrderByAggregateInput = {
    id?: SortOrder
  }

  export type EnumBranchTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchType | EnumBranchTypeFieldRefInput<$PrismaModel>
    in?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchTypeFilter<$PrismaModel> | $Enums.BranchType
  }

  export type EnumBuildStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.BuildStatus | EnumBuildStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBuildStatusFilter<$PrismaModel> | $Enums.BuildStatus
  }

  export type BuildTaskCountOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    buildType?: SortOrder
    status?: SortOrder
    buildUrl?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type BuildTaskAvgOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
  }

  export type BuildTaskMaxOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    buildType?: SortOrder
    status?: SortOrder
    buildUrl?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type BuildTaskMinOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    buildType?: SortOrder
    status?: SortOrder
    buildUrl?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type BuildTaskSumOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
  }

  export type EnumBranchTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchType | EnumBranchTypeFieldRefInput<$PrismaModel>
    in?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchTypeWithAggregatesFilter<$PrismaModel> | $Enums.BranchType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBranchTypeFilter<$PrismaModel>
    _max?: NestedEnumBranchTypeFilter<$PrismaModel>
  }

  export type EnumBuildStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BuildStatus | EnumBuildStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBuildStatusWithAggregatesFilter<$PrismaModel> | $Enums.BuildStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBuildStatusFilter<$PrismaModel>
    _max?: NestedEnumBuildStatusFilter<$PrismaModel>
  }

  export type EnumBranchStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchStatus | EnumBranchStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchStatusFilter<$PrismaModel> | $Enums.BranchStatus
  }

  export type ReviewRecordListRelationFilter = {
    every?: ReviewRecordWhereInput
    some?: ReviewRecordWhereInput
    none?: ReviewRecordWhereInput
  }

  export type UserNullableRelationFilter = {
    is?: UserWhereInput | null
    isNot?: UserWhereInput | null
  }

  export type ReviewRecordOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ReviewBranchCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    type?: SortOrder
    status?: SortOrder
    description?: SortOrder
    pmOwnerId?: SortOrder
    wikiUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewBranchAvgOrderByAggregateInput = {
    id?: SortOrder
  }

  export type ReviewBranchMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    type?: SortOrder
    status?: SortOrder
    description?: SortOrder
    pmOwnerId?: SortOrder
    wikiUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewBranchMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    type?: SortOrder
    status?: SortOrder
    description?: SortOrder
    pmOwnerId?: SortOrder
    wikiUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewBranchSumOrderByAggregateInput = {
    id?: SortOrder
  }

  export type EnumBranchStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchStatus | EnumBranchStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchStatusWithAggregatesFilter<$PrismaModel> | $Enums.BranchStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBranchStatusFilter<$PrismaModel>
    _max?: NestedEnumBranchStatusFilter<$PrismaModel>
  }

  export type StringNullableListFilter<$PrismaModel = never> = {
    equals?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    has?: string | StringFieldRefInput<$PrismaModel> | null
    hasEvery?: string[] | ListStringFieldRefInput<$PrismaModel>
    hasSome?: string[] | ListStringFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type EnumBranchTypeNullableListFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel> | null
    has?: $Enums.BranchType | EnumBranchTypeFieldRefInput<$PrismaModel> | null
    hasEvery?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    hasSome?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type EnumProblemTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.ProblemType | EnumProblemTypeFieldRefInput<$PrismaModel>
    in?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumProblemTypeFilter<$PrismaModel> | $Enums.ProblemType
  }

  export type EnumImpactFactorNullableListFilter<$PrismaModel = never> = {
    equals?: $Enums.ImpactFactor[] | ListEnumImpactFactorFieldRefInput<$PrismaModel> | null
    has?: $Enums.ImpactFactor | EnumImpactFactorFieldRefInput<$PrismaModel> | null
    hasEvery?: $Enums.ImpactFactor[] | ListEnumImpactFactorFieldRefInput<$PrismaModel>
    hasSome?: $Enums.ImpactFactor[] | ListEnumImpactFactorFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type EnumReviewStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ReviewStatus | EnumReviewStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumReviewStatusFilter<$PrismaModel> | $Enums.ReviewStatus
  }

  export type BuildTaskListRelationFilter = {
    every?: BuildTaskWhereInput
    some?: BuildTaskWhereInput
    none?: BuildTaskWhereInput
  }

  export type ProjectRelationFilter = {
    is?: ProjectWhereInput
    isNot?: ProjectWhereInput
  }

  export type TestResultListRelationFilter = {
    every?: TestResultWhereInput
    some?: TestResultWhereInput
    none?: TestResultWhereInput
  }

  export type ApprovalRecordListRelationFilter = {
    every?: ApprovalRecordWhereInput
    some?: ApprovalRecordWhereInput
    none?: ApprovalRecordWhereInput
  }

  export type BuildTaskOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type TestResultOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ApprovalRecordOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type MRRecordCountOrderByAggregateInput = {
    id?: SortOrder
    ar_or_dts_Numbers?: SortOrder
    projectId?: SortOrder
    description?: SortOrder
    mrUrl?: SortOrder
    mrType?: SortOrder
    selfTestResult?: SortOrder
    problemType?: SortOrder
    impactFactors?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    plannedReviewDate?: SortOrder
    reviewStatus?: SortOrder
    reviewType?: SortOrder
  }

  export type MRRecordAvgOrderByAggregateInput = {
    id?: SortOrder
    projectId?: SortOrder
  }

  export type MRRecordMaxOrderByAggregateInput = {
    id?: SortOrder
    projectId?: SortOrder
    description?: SortOrder
    mrUrl?: SortOrder
    selfTestResult?: SortOrder
    problemType?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    plannedReviewDate?: SortOrder
    reviewStatus?: SortOrder
    reviewType?: SortOrder
  }

  export type MRRecordMinOrderByAggregateInput = {
    id?: SortOrder
    projectId?: SortOrder
    description?: SortOrder
    mrUrl?: SortOrder
    selfTestResult?: SortOrder
    problemType?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
    plannedReviewDate?: SortOrder
    reviewStatus?: SortOrder
    reviewType?: SortOrder
  }

  export type MRRecordSumOrderByAggregateInput = {
    id?: SortOrder
    projectId?: SortOrder
  }

  export type EnumProblemTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ProblemType | EnumProblemTypeFieldRefInput<$PrismaModel>
    in?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumProblemTypeWithAggregatesFilter<$PrismaModel> | $Enums.ProblemType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumProblemTypeFilter<$PrismaModel>
    _max?: NestedEnumProblemTypeFilter<$PrismaModel>
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnumReviewStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReviewStatus | EnumReviewStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumReviewStatusWithAggregatesFilter<$PrismaModel> | $Enums.ReviewStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReviewStatusFilter<$PrismaModel>
    _max?: NestedEnumReviewStatusFilter<$PrismaModel>
  }

  export type MRRecordListRelationFilter = {
    every?: MRRecordWhereInput
    some?: MRRecordWhereInput
    none?: MRRecordWhereInput
  }

  export type UserListRelationFilter = {
    every?: UserWhereInput
    some?: UserWhereInput
    none?: UserWhereInput
  }

  export type MRRecordOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type UserOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ProjectCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    description?: SortOrder
    ownerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ProjectAvgOrderByAggregateInput = {
    id?: SortOrder
  }

  export type ProjectMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    description?: SortOrder
    ownerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ProjectMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    description?: SortOrder
    ownerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ProjectSumOrderByAggregateInput = {
    id?: SortOrder
  }

  export type ReviewBranchNullableRelationFilter = {
    is?: ReviewBranchWhereInput | null
    isNot?: ReviewBranchWhereInput | null
  }

  export type ReviewRecordMrRecordIdBranchIdCompoundUniqueInput = {
    mrRecordId: bigint | number
    branchId: bigint | number
  }

  export type ReviewRecordCountOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrder
    reviewerId?: SortOrder
    status?: SortOrder
    reviewTime?: SortOrder
    content?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewRecordAvgOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrder
  }

  export type ReviewRecordMaxOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrder
    reviewerId?: SortOrder
    status?: SortOrder
    reviewTime?: SortOrder
    content?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewRecordMinOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrder
    reviewerId?: SortOrder
    status?: SortOrder
    reviewTime?: SortOrder
    content?: SortOrder
    createdAt?: SortOrder
  }

  export type ReviewRecordSumOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    branchId?: SortOrder
  }

  export type EnumTestStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.TestStatus | EnumTestStatusFieldRefInput<$PrismaModel>
    in?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumTestStatusFilter<$PrismaModel> | $Enums.TestStatus
  }

  export type TestResultCountOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    testType?: SortOrder
    status?: SortOrder
    testUrl?: SortOrder
    summary?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type TestResultAvgOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
  }

  export type TestResultMaxOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    testType?: SortOrder
    status?: SortOrder
    testUrl?: SortOrder
    summary?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type TestResultMinOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
    testType?: SortOrder
    status?: SortOrder
    testUrl?: SortOrder
    summary?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type TestResultSumOrderByAggregateInput = {
    id?: SortOrder
    mrRecordId?: SortOrder
  }

  export type EnumTestStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.TestStatus | EnumTestStatusFieldRefInput<$PrismaModel>
    in?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumTestStatusWithAggregatesFilter<$PrismaModel> | $Enums.TestStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumTestStatusFilter<$PrismaModel>
    _max?: NestedEnumTestStatusFilter<$PrismaModel>
  }

  export type EnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type AuditLogListRelationFilter = {
    every?: AuditLogWhereInput
    some?: AuditLogWhereInput
    none?: AuditLogWhereInput
  }

  export type ProjectListRelationFilter = {
    every?: ProjectWhereInput
    some?: ProjectWhereInput
    none?: ProjectWhereInput
  }

  export type ReviewBranchListRelationFilter = {
    every?: ReviewBranchWhereInput
    some?: ReviewBranchWhereInput
    none?: ReviewBranchWhereInput
  }

  export type AuditLogOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ProjectOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ReviewBranchOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type UserCountOrderByAggregateInput = {
    id?: SortOrder
    username?: SortOrder
    password?: SortOrder
    email?: SortOrder
    role?: SortOrder
    createdAt?: SortOrder
  }

  export type UserMaxOrderByAggregateInput = {
    id?: SortOrder
    username?: SortOrder
    password?: SortOrder
    email?: SortOrder
    role?: SortOrder
    createdAt?: SortOrder
  }

  export type UserMinOrderByAggregateInput = {
    id?: SortOrder
    username?: SortOrder
    password?: SortOrder
    email?: SortOrder
    role?: SortOrder
    createdAt?: SortOrder
  }

  export type EnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }

  export type MRRecordCreateNestedOneWithoutApprovalRecordInput = {
    create?: XOR<MRRecordCreateWithoutApprovalRecordInput, MRRecordUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutApprovalRecordInput
    connect?: MRRecordWhereUniqueInput
  }

  export type ReviewRecordCreateNestedOneWithoutApprovalRecordInput = {
    create?: XOR<ReviewRecordCreateWithoutApprovalRecordInput, ReviewRecordUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutApprovalRecordInput
    connect?: ReviewRecordWhereUniqueInput
  }

  export type UserCreateNestedOneWithoutApprovalRecordInput = {
    create?: XOR<UserCreateWithoutApprovalRecordInput, UserUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutApprovalRecordInput
    connect?: UserWhereUniqueInput
  }

  export type BigIntFieldUpdateOperationsInput = {
    set?: bigint | number
    increment?: bigint | number
    decrement?: bigint | number
    multiply?: bigint | number
    divide?: bigint | number
  }

  export type EnumApprovalStatusFieldUpdateOperationsInput = {
    set?: $Enums.ApprovalStatus
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type MRRecordUpdateOneRequiredWithoutApprovalRecordNestedInput = {
    create?: XOR<MRRecordCreateWithoutApprovalRecordInput, MRRecordUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutApprovalRecordInput
    upsert?: MRRecordUpsertWithoutApprovalRecordInput
    connect?: MRRecordWhereUniqueInput
    update?: XOR<XOR<MRRecordUpdateToOneWithWhereWithoutApprovalRecordInput, MRRecordUpdateWithoutApprovalRecordInput>, MRRecordUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type ReviewRecordUpdateOneWithoutApprovalRecordNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutApprovalRecordInput, ReviewRecordUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutApprovalRecordInput
    upsert?: ReviewRecordUpsertWithoutApprovalRecordInput
    disconnect?: ReviewRecordWhereInput | boolean
    delete?: ReviewRecordWhereInput | boolean
    connect?: ReviewRecordWhereUniqueInput
    update?: XOR<XOR<ReviewRecordUpdateToOneWithWhereWithoutApprovalRecordInput, ReviewRecordUpdateWithoutApprovalRecordInput>, ReviewRecordUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type UserUpdateOneRequiredWithoutApprovalRecordNestedInput = {
    create?: XOR<UserCreateWithoutApprovalRecordInput, UserUncheckedCreateWithoutApprovalRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutApprovalRecordInput
    upsert?: UserUpsertWithoutApprovalRecordInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutApprovalRecordInput, UserUpdateWithoutApprovalRecordInput>, UserUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type NullableBigIntFieldUpdateOperationsInput = {
    set?: bigint | number | null
    increment?: bigint | number
    decrement?: bigint | number
    multiply?: bigint | number
    divide?: bigint | number
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type UserCreateNestedOneWithoutAuditLogInput = {
    create?: XOR<UserCreateWithoutAuditLogInput, UserUncheckedCreateWithoutAuditLogInput>
    connectOrCreate?: UserCreateOrConnectWithoutAuditLogInput
    connect?: UserWhereUniqueInput
  }

  export type UserUpdateOneRequiredWithoutAuditLogNestedInput = {
    create?: XOR<UserCreateWithoutAuditLogInput, UserUncheckedCreateWithoutAuditLogInput>
    connectOrCreate?: UserCreateOrConnectWithoutAuditLogInput
    upsert?: UserUpsertWithoutAuditLogInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutAuditLogInput, UserUpdateWithoutAuditLogInput>, UserUncheckedUpdateWithoutAuditLogInput>
  }

  export type UserCreateNestedOneWithoutBuildTaskInput = {
    create?: XOR<UserCreateWithoutBuildTaskInput, UserUncheckedCreateWithoutBuildTaskInput>
    connectOrCreate?: UserCreateOrConnectWithoutBuildTaskInput
    connect?: UserWhereUniqueInput
  }

  export type MRRecordCreateNestedOneWithoutBuildTaskInput = {
    create?: XOR<MRRecordCreateWithoutBuildTaskInput, MRRecordUncheckedCreateWithoutBuildTaskInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutBuildTaskInput
    connect?: MRRecordWhereUniqueInput
  }

  export type EnumBranchTypeFieldUpdateOperationsInput = {
    set?: $Enums.BranchType
  }

  export type EnumBuildStatusFieldUpdateOperationsInput = {
    set?: $Enums.BuildStatus
  }

  export type UserUpdateOneRequiredWithoutBuildTaskNestedInput = {
    create?: XOR<UserCreateWithoutBuildTaskInput, UserUncheckedCreateWithoutBuildTaskInput>
    connectOrCreate?: UserCreateOrConnectWithoutBuildTaskInput
    upsert?: UserUpsertWithoutBuildTaskInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutBuildTaskInput, UserUpdateWithoutBuildTaskInput>, UserUncheckedUpdateWithoutBuildTaskInput>
  }

  export type MRRecordUpdateOneRequiredWithoutBuildTaskNestedInput = {
    create?: XOR<MRRecordCreateWithoutBuildTaskInput, MRRecordUncheckedCreateWithoutBuildTaskInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutBuildTaskInput
    upsert?: MRRecordUpsertWithoutBuildTaskInput
    connect?: MRRecordWhereUniqueInput
    update?: XOR<XOR<MRRecordUpdateToOneWithWhereWithoutBuildTaskInput, MRRecordUpdateWithoutBuildTaskInput>, MRRecordUncheckedUpdateWithoutBuildTaskInput>
  }

  export type ReviewRecordCreateNestedManyWithoutReviewBranchInput = {
    create?: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput> | ReviewRecordCreateWithoutReviewBranchInput[] | ReviewRecordUncheckedCreateWithoutReviewBranchInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutReviewBranchInput | ReviewRecordCreateOrConnectWithoutReviewBranchInput[]
    createMany?: ReviewRecordCreateManyReviewBranchInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type UserCreateNestedOneWithoutManagedBranchesInput = {
    create?: XOR<UserCreateWithoutManagedBranchesInput, UserUncheckedCreateWithoutManagedBranchesInput>
    connectOrCreate?: UserCreateOrConnectWithoutManagedBranchesInput
    connect?: UserWhereUniqueInput
  }

  export type ReviewRecordUncheckedCreateNestedManyWithoutReviewBranchInput = {
    create?: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput> | ReviewRecordCreateWithoutReviewBranchInput[] | ReviewRecordUncheckedCreateWithoutReviewBranchInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutReviewBranchInput | ReviewRecordCreateOrConnectWithoutReviewBranchInput[]
    createMany?: ReviewRecordCreateManyReviewBranchInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type EnumBranchStatusFieldUpdateOperationsInput = {
    set?: $Enums.BranchStatus
  }

  export type ReviewRecordUpdateManyWithoutReviewBranchNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput> | ReviewRecordCreateWithoutReviewBranchInput[] | ReviewRecordUncheckedCreateWithoutReviewBranchInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutReviewBranchInput | ReviewRecordCreateOrConnectWithoutReviewBranchInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutReviewBranchInput | ReviewRecordUpsertWithWhereUniqueWithoutReviewBranchInput[]
    createMany?: ReviewRecordCreateManyReviewBranchInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutReviewBranchInput | ReviewRecordUpdateWithWhereUniqueWithoutReviewBranchInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutReviewBranchInput | ReviewRecordUpdateManyWithWhereWithoutReviewBranchInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type UserUpdateOneWithoutManagedBranchesNestedInput = {
    create?: XOR<UserCreateWithoutManagedBranchesInput, UserUncheckedCreateWithoutManagedBranchesInput>
    connectOrCreate?: UserCreateOrConnectWithoutManagedBranchesInput
    upsert?: UserUpsertWithoutManagedBranchesInput
    disconnect?: UserWhereInput | boolean
    delete?: UserWhereInput | boolean
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutManagedBranchesInput, UserUpdateWithoutManagedBranchesInput>, UserUncheckedUpdateWithoutManagedBranchesInput>
  }

  export type ReviewRecordUncheckedUpdateManyWithoutReviewBranchNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput> | ReviewRecordCreateWithoutReviewBranchInput[] | ReviewRecordUncheckedCreateWithoutReviewBranchInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutReviewBranchInput | ReviewRecordCreateOrConnectWithoutReviewBranchInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutReviewBranchInput | ReviewRecordUpsertWithWhereUniqueWithoutReviewBranchInput[]
    createMany?: ReviewRecordCreateManyReviewBranchInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutReviewBranchInput | ReviewRecordUpdateWithWhereUniqueWithoutReviewBranchInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutReviewBranchInput | ReviewRecordUpdateManyWithWhereWithoutReviewBranchInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type MRRecordCreatear_or_dts_NumbersInput = {
    set: string[]
  }

  export type MRRecordCreatemrTypeInput = {
    set: $Enums.BranchType[]
  }

  export type MRRecordCreateimpactFactorsInput = {
    set: $Enums.ImpactFactor[]
  }

  export type BuildTaskCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput> | BuildTaskCreateWithoutMRRecordInput[] | BuildTaskUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutMRRecordInput | BuildTaskCreateOrConnectWithoutMRRecordInput[]
    createMany?: BuildTaskCreateManyMRRecordInputEnvelope
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
  }

  export type UserCreateNestedOneWithoutMRRecordInput = {
    create?: XOR<UserCreateWithoutMRRecordInput, UserUncheckedCreateWithoutMRRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutMRRecordInput
    connect?: UserWhereUniqueInput
  }

  export type ProjectCreateNestedOneWithoutMRRecordInput = {
    create?: XOR<ProjectCreateWithoutMRRecordInput, ProjectUncheckedCreateWithoutMRRecordInput>
    connectOrCreate?: ProjectCreateOrConnectWithoutMRRecordInput
    connect?: ProjectWhereUniqueInput
  }

  export type ReviewRecordCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput> | ReviewRecordCreateWithoutMRRecordInput[] | ReviewRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutMRRecordInput | ReviewRecordCreateOrConnectWithoutMRRecordInput[]
    createMany?: ReviewRecordCreateManyMRRecordInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type TestResultCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput> | TestResultCreateWithoutMRRecordInput[] | TestResultUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutMRRecordInput | TestResultCreateOrConnectWithoutMRRecordInput[]
    createMany?: TestResultCreateManyMRRecordInputEnvelope
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
  }

  export type ApprovalRecordCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput> | ApprovalRecordCreateWithoutMRRecordInput[] | ApprovalRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutMRRecordInput | ApprovalRecordCreateOrConnectWithoutMRRecordInput[]
    createMany?: ApprovalRecordCreateManyMRRecordInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput> | BuildTaskCreateWithoutMRRecordInput[] | BuildTaskUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutMRRecordInput | BuildTaskCreateOrConnectWithoutMRRecordInput[]
    createMany?: BuildTaskCreateManyMRRecordInputEnvelope
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
  }

  export type ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput> | ReviewRecordCreateWithoutMRRecordInput[] | ReviewRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutMRRecordInput | ReviewRecordCreateOrConnectWithoutMRRecordInput[]
    createMany?: ReviewRecordCreateManyMRRecordInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type TestResultUncheckedCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput> | TestResultCreateWithoutMRRecordInput[] | TestResultUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutMRRecordInput | TestResultCreateOrConnectWithoutMRRecordInput[]
    createMany?: TestResultCreateManyMRRecordInputEnvelope
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
  }

  export type ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput = {
    create?: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput> | ApprovalRecordCreateWithoutMRRecordInput[] | ApprovalRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutMRRecordInput | ApprovalRecordCreateOrConnectWithoutMRRecordInput[]
    createMany?: ApprovalRecordCreateManyMRRecordInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type MRRecordUpdatear_or_dts_NumbersInput = {
    set?: string[]
    push?: string | string[]
  }

  export type MRRecordUpdatemrTypeInput = {
    set?: $Enums.BranchType[]
    push?: $Enums.BranchType | $Enums.BranchType[]
  }

  export type EnumProblemTypeFieldUpdateOperationsInput = {
    set?: $Enums.ProblemType
  }

  export type MRRecordUpdateimpactFactorsInput = {
    set?: $Enums.ImpactFactor[]
    push?: $Enums.ImpactFactor | $Enums.ImpactFactor[]
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type EnumReviewStatusFieldUpdateOperationsInput = {
    set?: $Enums.ReviewStatus
  }

  export type BuildTaskUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput> | BuildTaskCreateWithoutMRRecordInput[] | BuildTaskUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutMRRecordInput | BuildTaskCreateOrConnectWithoutMRRecordInput[]
    upsert?: BuildTaskUpsertWithWhereUniqueWithoutMRRecordInput | BuildTaskUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: BuildTaskCreateManyMRRecordInputEnvelope
    set?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    disconnect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    delete?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    update?: BuildTaskUpdateWithWhereUniqueWithoutMRRecordInput | BuildTaskUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: BuildTaskUpdateManyWithWhereWithoutMRRecordInput | BuildTaskUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
  }

  export type UserUpdateOneRequiredWithoutMRRecordNestedInput = {
    create?: XOR<UserCreateWithoutMRRecordInput, UserUncheckedCreateWithoutMRRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutMRRecordInput
    upsert?: UserUpsertWithoutMRRecordInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutMRRecordInput, UserUpdateWithoutMRRecordInput>, UserUncheckedUpdateWithoutMRRecordInput>
  }

  export type ProjectUpdateOneRequiredWithoutMRRecordNestedInput = {
    create?: XOR<ProjectCreateWithoutMRRecordInput, ProjectUncheckedCreateWithoutMRRecordInput>
    connectOrCreate?: ProjectCreateOrConnectWithoutMRRecordInput
    upsert?: ProjectUpsertWithoutMRRecordInput
    connect?: ProjectWhereUniqueInput
    update?: XOR<XOR<ProjectUpdateToOneWithWhereWithoutMRRecordInput, ProjectUpdateWithoutMRRecordInput>, ProjectUncheckedUpdateWithoutMRRecordInput>
  }

  export type ReviewRecordUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput> | ReviewRecordCreateWithoutMRRecordInput[] | ReviewRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutMRRecordInput | ReviewRecordCreateOrConnectWithoutMRRecordInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutMRRecordInput | ReviewRecordUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: ReviewRecordCreateManyMRRecordInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutMRRecordInput | ReviewRecordUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutMRRecordInput | ReviewRecordUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type TestResultUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput> | TestResultCreateWithoutMRRecordInput[] | TestResultUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutMRRecordInput | TestResultCreateOrConnectWithoutMRRecordInput[]
    upsert?: TestResultUpsertWithWhereUniqueWithoutMRRecordInput | TestResultUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: TestResultCreateManyMRRecordInputEnvelope
    set?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    disconnect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    delete?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    update?: TestResultUpdateWithWhereUniqueWithoutMRRecordInput | TestResultUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: TestResultUpdateManyWithWhereWithoutMRRecordInput | TestResultUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
  }

  export type ApprovalRecordUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput> | ApprovalRecordCreateWithoutMRRecordInput[] | ApprovalRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutMRRecordInput | ApprovalRecordCreateOrConnectWithoutMRRecordInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutMRRecordInput | ApprovalRecordUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: ApprovalRecordCreateManyMRRecordInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutMRRecordInput | ApprovalRecordUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutMRRecordInput | ApprovalRecordUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput> | BuildTaskCreateWithoutMRRecordInput[] | BuildTaskUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutMRRecordInput | BuildTaskCreateOrConnectWithoutMRRecordInput[]
    upsert?: BuildTaskUpsertWithWhereUniqueWithoutMRRecordInput | BuildTaskUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: BuildTaskCreateManyMRRecordInputEnvelope
    set?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    disconnect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    delete?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    update?: BuildTaskUpdateWithWhereUniqueWithoutMRRecordInput | BuildTaskUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: BuildTaskUpdateManyWithWhereWithoutMRRecordInput | BuildTaskUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
  }

  export type ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput> | ReviewRecordCreateWithoutMRRecordInput[] | ReviewRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutMRRecordInput | ReviewRecordCreateOrConnectWithoutMRRecordInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutMRRecordInput | ReviewRecordUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: ReviewRecordCreateManyMRRecordInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutMRRecordInput | ReviewRecordUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutMRRecordInput | ReviewRecordUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type TestResultUncheckedUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput> | TestResultCreateWithoutMRRecordInput[] | TestResultUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutMRRecordInput | TestResultCreateOrConnectWithoutMRRecordInput[]
    upsert?: TestResultUpsertWithWhereUniqueWithoutMRRecordInput | TestResultUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: TestResultCreateManyMRRecordInputEnvelope
    set?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    disconnect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    delete?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    update?: TestResultUpdateWithWhereUniqueWithoutMRRecordInput | TestResultUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: TestResultUpdateManyWithWhereWithoutMRRecordInput | TestResultUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput> | ApprovalRecordCreateWithoutMRRecordInput[] | ApprovalRecordUncheckedCreateWithoutMRRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutMRRecordInput | ApprovalRecordCreateOrConnectWithoutMRRecordInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutMRRecordInput | ApprovalRecordUpsertWithWhereUniqueWithoutMRRecordInput[]
    createMany?: ApprovalRecordCreateManyMRRecordInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutMRRecordInput | ApprovalRecordUpdateWithWhereUniqueWithoutMRRecordInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutMRRecordInput | ApprovalRecordUpdateManyWithWhereWithoutMRRecordInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type MRRecordCreateNestedManyWithoutProjectInput = {
    create?: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput> | MRRecordCreateWithoutProjectInput[] | MRRecordUncheckedCreateWithoutProjectInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutProjectInput | MRRecordCreateOrConnectWithoutProjectInput[]
    createMany?: MRRecordCreateManyProjectInputEnvelope
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
  }

  export type UserCreateNestedManyWithoutProjectsInput = {
    create?: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput> | UserCreateWithoutProjectsInput[] | UserUncheckedCreateWithoutProjectsInput[]
    connectOrCreate?: UserCreateOrConnectWithoutProjectsInput | UserCreateOrConnectWithoutProjectsInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
  }

  export type UserCreateNestedOneWithoutOwnedProjectsInput = {
    create?: XOR<UserCreateWithoutOwnedProjectsInput, UserUncheckedCreateWithoutOwnedProjectsInput>
    connectOrCreate?: UserCreateOrConnectWithoutOwnedProjectsInput
    connect?: UserWhereUniqueInput
  }

  export type MRRecordUncheckedCreateNestedManyWithoutProjectInput = {
    create?: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput> | MRRecordCreateWithoutProjectInput[] | MRRecordUncheckedCreateWithoutProjectInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutProjectInput | MRRecordCreateOrConnectWithoutProjectInput[]
    createMany?: MRRecordCreateManyProjectInputEnvelope
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
  }

  export type UserUncheckedCreateNestedManyWithoutProjectsInput = {
    create?: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput> | UserCreateWithoutProjectsInput[] | UserUncheckedCreateWithoutProjectsInput[]
    connectOrCreate?: UserCreateOrConnectWithoutProjectsInput | UserCreateOrConnectWithoutProjectsInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
  }

  export type MRRecordUpdateManyWithoutProjectNestedInput = {
    create?: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput> | MRRecordCreateWithoutProjectInput[] | MRRecordUncheckedCreateWithoutProjectInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutProjectInput | MRRecordCreateOrConnectWithoutProjectInput[]
    upsert?: MRRecordUpsertWithWhereUniqueWithoutProjectInput | MRRecordUpsertWithWhereUniqueWithoutProjectInput[]
    createMany?: MRRecordCreateManyProjectInputEnvelope
    set?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    disconnect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    delete?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    update?: MRRecordUpdateWithWhereUniqueWithoutProjectInput | MRRecordUpdateWithWhereUniqueWithoutProjectInput[]
    updateMany?: MRRecordUpdateManyWithWhereWithoutProjectInput | MRRecordUpdateManyWithWhereWithoutProjectInput[]
    deleteMany?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
  }

  export type UserUpdateManyWithoutProjectsNestedInput = {
    create?: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput> | UserCreateWithoutProjectsInput[] | UserUncheckedCreateWithoutProjectsInput[]
    connectOrCreate?: UserCreateOrConnectWithoutProjectsInput | UserCreateOrConnectWithoutProjectsInput[]
    upsert?: UserUpsertWithWhereUniqueWithoutProjectsInput | UserUpsertWithWhereUniqueWithoutProjectsInput[]
    set?: UserWhereUniqueInput | UserWhereUniqueInput[]
    disconnect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    delete?: UserWhereUniqueInput | UserWhereUniqueInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    update?: UserUpdateWithWhereUniqueWithoutProjectsInput | UserUpdateWithWhereUniqueWithoutProjectsInput[]
    updateMany?: UserUpdateManyWithWhereWithoutProjectsInput | UserUpdateManyWithWhereWithoutProjectsInput[]
    deleteMany?: UserScalarWhereInput | UserScalarWhereInput[]
  }

  export type UserUpdateOneWithoutOwnedProjectsNestedInput = {
    create?: XOR<UserCreateWithoutOwnedProjectsInput, UserUncheckedCreateWithoutOwnedProjectsInput>
    connectOrCreate?: UserCreateOrConnectWithoutOwnedProjectsInput
    upsert?: UserUpsertWithoutOwnedProjectsInput
    disconnect?: UserWhereInput | boolean
    delete?: UserWhereInput | boolean
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutOwnedProjectsInput, UserUpdateWithoutOwnedProjectsInput>, UserUncheckedUpdateWithoutOwnedProjectsInput>
  }

  export type MRRecordUncheckedUpdateManyWithoutProjectNestedInput = {
    create?: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput> | MRRecordCreateWithoutProjectInput[] | MRRecordUncheckedCreateWithoutProjectInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutProjectInput | MRRecordCreateOrConnectWithoutProjectInput[]
    upsert?: MRRecordUpsertWithWhereUniqueWithoutProjectInput | MRRecordUpsertWithWhereUniqueWithoutProjectInput[]
    createMany?: MRRecordCreateManyProjectInputEnvelope
    set?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    disconnect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    delete?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    update?: MRRecordUpdateWithWhereUniqueWithoutProjectInput | MRRecordUpdateWithWhereUniqueWithoutProjectInput[]
    updateMany?: MRRecordUpdateManyWithWhereWithoutProjectInput | MRRecordUpdateManyWithWhereWithoutProjectInput[]
    deleteMany?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
  }

  export type UserUncheckedUpdateManyWithoutProjectsNestedInput = {
    create?: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput> | UserCreateWithoutProjectsInput[] | UserUncheckedCreateWithoutProjectsInput[]
    connectOrCreate?: UserCreateOrConnectWithoutProjectsInput | UserCreateOrConnectWithoutProjectsInput[]
    upsert?: UserUpsertWithWhereUniqueWithoutProjectsInput | UserUpsertWithWhereUniqueWithoutProjectsInput[]
    set?: UserWhereUniqueInput | UserWhereUniqueInput[]
    disconnect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    delete?: UserWhereUniqueInput | UserWhereUniqueInput[]
    connect?: UserWhereUniqueInput | UserWhereUniqueInput[]
    update?: UserUpdateWithWhereUniqueWithoutProjectsInput | UserUpdateWithWhereUniqueWithoutProjectsInput[]
    updateMany?: UserUpdateManyWithWhereWithoutProjectsInput | UserUpdateManyWithWhereWithoutProjectsInput[]
    deleteMany?: UserScalarWhereInput | UserScalarWhereInput[]
  }

  export type MRRecordCreateNestedOneWithoutReviewRecordInput = {
    create?: XOR<MRRecordCreateWithoutReviewRecordInput, MRRecordUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutReviewRecordInput
    connect?: MRRecordWhereUniqueInput
  }

  export type ReviewBranchCreateNestedOneWithoutReviewRecordInput = {
    create?: XOR<ReviewBranchCreateWithoutReviewRecordInput, ReviewBranchUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutReviewRecordInput
    connect?: ReviewBranchWhereUniqueInput
  }

  export type UserCreateNestedOneWithoutReviewRecordInput = {
    create?: XOR<UserCreateWithoutReviewRecordInput, UserUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutReviewRecordInput
    connect?: UserWhereUniqueInput
  }

  export type ApprovalRecordCreateNestedManyWithoutReviewRecordInput = {
    create?: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput> | ApprovalRecordCreateWithoutReviewRecordInput[] | ApprovalRecordUncheckedCreateWithoutReviewRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutReviewRecordInput | ApprovalRecordCreateOrConnectWithoutReviewRecordInput[]
    createMany?: ApprovalRecordCreateManyReviewRecordInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type ApprovalRecordUncheckedCreateNestedManyWithoutReviewRecordInput = {
    create?: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput> | ApprovalRecordCreateWithoutReviewRecordInput[] | ApprovalRecordUncheckedCreateWithoutReviewRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutReviewRecordInput | ApprovalRecordCreateOrConnectWithoutReviewRecordInput[]
    createMany?: ApprovalRecordCreateManyReviewRecordInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type MRRecordUpdateOneRequiredWithoutReviewRecordNestedInput = {
    create?: XOR<MRRecordCreateWithoutReviewRecordInput, MRRecordUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutReviewRecordInput
    upsert?: MRRecordUpsertWithoutReviewRecordInput
    connect?: MRRecordWhereUniqueInput
    update?: XOR<XOR<MRRecordUpdateToOneWithWhereWithoutReviewRecordInput, MRRecordUpdateWithoutReviewRecordInput>, MRRecordUncheckedUpdateWithoutReviewRecordInput>
  }

  export type ReviewBranchUpdateOneWithoutReviewRecordNestedInput = {
    create?: XOR<ReviewBranchCreateWithoutReviewRecordInput, ReviewBranchUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutReviewRecordInput
    upsert?: ReviewBranchUpsertWithoutReviewRecordInput
    disconnect?: ReviewBranchWhereInput | boolean
    delete?: ReviewBranchWhereInput | boolean
    connect?: ReviewBranchWhereUniqueInput
    update?: XOR<XOR<ReviewBranchUpdateToOneWithWhereWithoutReviewRecordInput, ReviewBranchUpdateWithoutReviewRecordInput>, ReviewBranchUncheckedUpdateWithoutReviewRecordInput>
  }

  export type UserUpdateOneWithoutReviewRecordNestedInput = {
    create?: XOR<UserCreateWithoutReviewRecordInput, UserUncheckedCreateWithoutReviewRecordInput>
    connectOrCreate?: UserCreateOrConnectWithoutReviewRecordInput
    upsert?: UserUpsertWithoutReviewRecordInput
    disconnect?: UserWhereInput | boolean
    delete?: UserWhereInput | boolean
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutReviewRecordInput, UserUpdateWithoutReviewRecordInput>, UserUncheckedUpdateWithoutReviewRecordInput>
  }

  export type ApprovalRecordUpdateManyWithoutReviewRecordNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput> | ApprovalRecordCreateWithoutReviewRecordInput[] | ApprovalRecordUncheckedCreateWithoutReviewRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutReviewRecordInput | ApprovalRecordCreateOrConnectWithoutReviewRecordInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutReviewRecordInput | ApprovalRecordUpsertWithWhereUniqueWithoutReviewRecordInput[]
    createMany?: ApprovalRecordCreateManyReviewRecordInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutReviewRecordInput | ApprovalRecordUpdateWithWhereUniqueWithoutReviewRecordInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutReviewRecordInput | ApprovalRecordUpdateManyWithWhereWithoutReviewRecordInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutReviewRecordNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput> | ApprovalRecordCreateWithoutReviewRecordInput[] | ApprovalRecordUncheckedCreateWithoutReviewRecordInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutReviewRecordInput | ApprovalRecordCreateOrConnectWithoutReviewRecordInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutReviewRecordInput | ApprovalRecordUpsertWithWhereUniqueWithoutReviewRecordInput[]
    createMany?: ApprovalRecordCreateManyReviewRecordInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutReviewRecordInput | ApprovalRecordUpdateWithWhereUniqueWithoutReviewRecordInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutReviewRecordInput | ApprovalRecordUpdateManyWithWhereWithoutReviewRecordInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type UserCreateNestedOneWithoutTestResultInput = {
    create?: XOR<UserCreateWithoutTestResultInput, UserUncheckedCreateWithoutTestResultInput>
    connectOrCreate?: UserCreateOrConnectWithoutTestResultInput
    connect?: UserWhereUniqueInput
  }

  export type MRRecordCreateNestedOneWithoutTestResultInput = {
    create?: XOR<MRRecordCreateWithoutTestResultInput, MRRecordUncheckedCreateWithoutTestResultInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutTestResultInput
    connect?: MRRecordWhereUniqueInput
  }

  export type EnumTestStatusFieldUpdateOperationsInput = {
    set?: $Enums.TestStatus
  }

  export type UserUpdateOneRequiredWithoutTestResultNestedInput = {
    create?: XOR<UserCreateWithoutTestResultInput, UserUncheckedCreateWithoutTestResultInput>
    connectOrCreate?: UserCreateOrConnectWithoutTestResultInput
    upsert?: UserUpsertWithoutTestResultInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutTestResultInput, UserUpdateWithoutTestResultInput>, UserUncheckedUpdateWithoutTestResultInput>
  }

  export type MRRecordUpdateOneRequiredWithoutTestResultNestedInput = {
    create?: XOR<MRRecordCreateWithoutTestResultInput, MRRecordUncheckedCreateWithoutTestResultInput>
    connectOrCreate?: MRRecordCreateOrConnectWithoutTestResultInput
    upsert?: MRRecordUpsertWithoutTestResultInput
    connect?: MRRecordWhereUniqueInput
    update?: XOR<XOR<MRRecordUpdateToOneWithWhereWithoutTestResultInput, MRRecordUpdateWithoutTestResultInput>, MRRecordUncheckedUpdateWithoutTestResultInput>
  }

  export type AuditLogCreateNestedManyWithoutUserInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
  }

  export type BuildTaskCreateNestedManyWithoutUserInput = {
    create?: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput> | BuildTaskCreateWithoutUserInput[] | BuildTaskUncheckedCreateWithoutUserInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutUserInput | BuildTaskCreateOrConnectWithoutUserInput[]
    createMany?: BuildTaskCreateManyUserInputEnvelope
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
  }

  export type MRRecordCreateNestedManyWithoutUserInput = {
    create?: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput> | MRRecordCreateWithoutUserInput[] | MRRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutUserInput | MRRecordCreateOrConnectWithoutUserInput[]
    createMany?: MRRecordCreateManyUserInputEnvelope
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
  }

  export type ProjectCreateNestedManyWithoutMembersInput = {
    create?: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput> | ProjectCreateWithoutMembersInput[] | ProjectUncheckedCreateWithoutMembersInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutMembersInput | ProjectCreateOrConnectWithoutMembersInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
  }

  export type ProjectCreateNestedManyWithoutOwnerInput = {
    create?: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput> | ProjectCreateWithoutOwnerInput[] | ProjectUncheckedCreateWithoutOwnerInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutOwnerInput | ProjectCreateOrConnectWithoutOwnerInput[]
    createMany?: ProjectCreateManyOwnerInputEnvelope
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
  }

  export type ReviewRecordCreateNestedManyWithoutUserInput = {
    create?: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput> | ReviewRecordCreateWithoutUserInput[] | ReviewRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutUserInput | ReviewRecordCreateOrConnectWithoutUserInput[]
    createMany?: ReviewRecordCreateManyUserInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type TestResultCreateNestedManyWithoutUserInput = {
    create?: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput> | TestResultCreateWithoutUserInput[] | TestResultUncheckedCreateWithoutUserInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutUserInput | TestResultCreateOrConnectWithoutUserInput[]
    createMany?: TestResultCreateManyUserInputEnvelope
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
  }

  export type ReviewBranchCreateNestedManyWithoutUserInput = {
    create?: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput> | ReviewBranchCreateWithoutUserInput[] | ReviewBranchUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutUserInput | ReviewBranchCreateOrConnectWithoutUserInput[]
    createMany?: ReviewBranchCreateManyUserInputEnvelope
    connect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
  }

  export type ApprovalRecordCreateNestedManyWithoutUserInput = {
    create?: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput> | ApprovalRecordCreateWithoutUserInput[] | ApprovalRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutUserInput | ApprovalRecordCreateOrConnectWithoutUserInput[]
    createMany?: ApprovalRecordCreateManyUserInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type AuditLogUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
  }

  export type BuildTaskUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput> | BuildTaskCreateWithoutUserInput[] | BuildTaskUncheckedCreateWithoutUserInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutUserInput | BuildTaskCreateOrConnectWithoutUserInput[]
    createMany?: BuildTaskCreateManyUserInputEnvelope
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
  }

  export type MRRecordUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput> | MRRecordCreateWithoutUserInput[] | MRRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutUserInput | MRRecordCreateOrConnectWithoutUserInput[]
    createMany?: MRRecordCreateManyUserInputEnvelope
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
  }

  export type ProjectUncheckedCreateNestedManyWithoutMembersInput = {
    create?: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput> | ProjectCreateWithoutMembersInput[] | ProjectUncheckedCreateWithoutMembersInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutMembersInput | ProjectCreateOrConnectWithoutMembersInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
  }

  export type ProjectUncheckedCreateNestedManyWithoutOwnerInput = {
    create?: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput> | ProjectCreateWithoutOwnerInput[] | ProjectUncheckedCreateWithoutOwnerInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutOwnerInput | ProjectCreateOrConnectWithoutOwnerInput[]
    createMany?: ProjectCreateManyOwnerInputEnvelope
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
  }

  export type ReviewRecordUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput> | ReviewRecordCreateWithoutUserInput[] | ReviewRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutUserInput | ReviewRecordCreateOrConnectWithoutUserInput[]
    createMany?: ReviewRecordCreateManyUserInputEnvelope
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
  }

  export type TestResultUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput> | TestResultCreateWithoutUserInput[] | TestResultUncheckedCreateWithoutUserInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutUserInput | TestResultCreateOrConnectWithoutUserInput[]
    createMany?: TestResultCreateManyUserInputEnvelope
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
  }

  export type ReviewBranchUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput> | ReviewBranchCreateWithoutUserInput[] | ReviewBranchUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutUserInput | ReviewBranchCreateOrConnectWithoutUserInput[]
    createMany?: ReviewBranchCreateManyUserInputEnvelope
    connect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
  }

  export type ApprovalRecordUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput> | ApprovalRecordCreateWithoutUserInput[] | ApprovalRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutUserInput | ApprovalRecordCreateOrConnectWithoutUserInput[]
    createMany?: ApprovalRecordCreateManyUserInputEnvelope
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
  }

  export type EnumRoleFieldUpdateOperationsInput = {
    set?: $Enums.Role
  }

  export type AuditLogUpdateManyWithoutUserNestedInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    upsert?: AuditLogUpsertWithWhereUniqueWithoutUserInput | AuditLogUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    set?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    disconnect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    delete?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    update?: AuditLogUpdateWithWhereUniqueWithoutUserInput | AuditLogUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AuditLogUpdateManyWithWhereWithoutUserInput | AuditLogUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
  }

  export type BuildTaskUpdateManyWithoutUserNestedInput = {
    create?: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput> | BuildTaskCreateWithoutUserInput[] | BuildTaskUncheckedCreateWithoutUserInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutUserInput | BuildTaskCreateOrConnectWithoutUserInput[]
    upsert?: BuildTaskUpsertWithWhereUniqueWithoutUserInput | BuildTaskUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: BuildTaskCreateManyUserInputEnvelope
    set?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    disconnect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    delete?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    update?: BuildTaskUpdateWithWhereUniqueWithoutUserInput | BuildTaskUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: BuildTaskUpdateManyWithWhereWithoutUserInput | BuildTaskUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
  }

  export type MRRecordUpdateManyWithoutUserNestedInput = {
    create?: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput> | MRRecordCreateWithoutUserInput[] | MRRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutUserInput | MRRecordCreateOrConnectWithoutUserInput[]
    upsert?: MRRecordUpsertWithWhereUniqueWithoutUserInput | MRRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: MRRecordCreateManyUserInputEnvelope
    set?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    disconnect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    delete?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    update?: MRRecordUpdateWithWhereUniqueWithoutUserInput | MRRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: MRRecordUpdateManyWithWhereWithoutUserInput | MRRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
  }

  export type ProjectUpdateManyWithoutMembersNestedInput = {
    create?: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput> | ProjectCreateWithoutMembersInput[] | ProjectUncheckedCreateWithoutMembersInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutMembersInput | ProjectCreateOrConnectWithoutMembersInput[]
    upsert?: ProjectUpsertWithWhereUniqueWithoutMembersInput | ProjectUpsertWithWhereUniqueWithoutMembersInput[]
    set?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    disconnect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    delete?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    update?: ProjectUpdateWithWhereUniqueWithoutMembersInput | ProjectUpdateWithWhereUniqueWithoutMembersInput[]
    updateMany?: ProjectUpdateManyWithWhereWithoutMembersInput | ProjectUpdateManyWithWhereWithoutMembersInput[]
    deleteMany?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
  }

  export type ProjectUpdateManyWithoutOwnerNestedInput = {
    create?: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput> | ProjectCreateWithoutOwnerInput[] | ProjectUncheckedCreateWithoutOwnerInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutOwnerInput | ProjectCreateOrConnectWithoutOwnerInput[]
    upsert?: ProjectUpsertWithWhereUniqueWithoutOwnerInput | ProjectUpsertWithWhereUniqueWithoutOwnerInput[]
    createMany?: ProjectCreateManyOwnerInputEnvelope
    set?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    disconnect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    delete?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    update?: ProjectUpdateWithWhereUniqueWithoutOwnerInput | ProjectUpdateWithWhereUniqueWithoutOwnerInput[]
    updateMany?: ProjectUpdateManyWithWhereWithoutOwnerInput | ProjectUpdateManyWithWhereWithoutOwnerInput[]
    deleteMany?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
  }

  export type ReviewRecordUpdateManyWithoutUserNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput> | ReviewRecordCreateWithoutUserInput[] | ReviewRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutUserInput | ReviewRecordCreateOrConnectWithoutUserInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutUserInput | ReviewRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ReviewRecordCreateManyUserInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutUserInput | ReviewRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutUserInput | ReviewRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type TestResultUpdateManyWithoutUserNestedInput = {
    create?: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput> | TestResultCreateWithoutUserInput[] | TestResultUncheckedCreateWithoutUserInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutUserInput | TestResultCreateOrConnectWithoutUserInput[]
    upsert?: TestResultUpsertWithWhereUniqueWithoutUserInput | TestResultUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: TestResultCreateManyUserInputEnvelope
    set?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    disconnect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    delete?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    update?: TestResultUpdateWithWhereUniqueWithoutUserInput | TestResultUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: TestResultUpdateManyWithWhereWithoutUserInput | TestResultUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
  }

  export type ReviewBranchUpdateManyWithoutUserNestedInput = {
    create?: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput> | ReviewBranchCreateWithoutUserInput[] | ReviewBranchUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutUserInput | ReviewBranchCreateOrConnectWithoutUserInput[]
    upsert?: ReviewBranchUpsertWithWhereUniqueWithoutUserInput | ReviewBranchUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ReviewBranchCreateManyUserInputEnvelope
    set?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    disconnect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    delete?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    connect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    update?: ReviewBranchUpdateWithWhereUniqueWithoutUserInput | ReviewBranchUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ReviewBranchUpdateManyWithWhereWithoutUserInput | ReviewBranchUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ReviewBranchScalarWhereInput | ReviewBranchScalarWhereInput[]
  }

  export type ApprovalRecordUpdateManyWithoutUserNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput> | ApprovalRecordCreateWithoutUserInput[] | ApprovalRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutUserInput | ApprovalRecordCreateOrConnectWithoutUserInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutUserInput | ApprovalRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ApprovalRecordCreateManyUserInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutUserInput | ApprovalRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutUserInput | ApprovalRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type AuditLogUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    upsert?: AuditLogUpsertWithWhereUniqueWithoutUserInput | AuditLogUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    set?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    disconnect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    delete?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    update?: AuditLogUpdateWithWhereUniqueWithoutUserInput | AuditLogUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AuditLogUpdateManyWithWhereWithoutUserInput | AuditLogUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
  }

  export type BuildTaskUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput> | BuildTaskCreateWithoutUserInput[] | BuildTaskUncheckedCreateWithoutUserInput[]
    connectOrCreate?: BuildTaskCreateOrConnectWithoutUserInput | BuildTaskCreateOrConnectWithoutUserInput[]
    upsert?: BuildTaskUpsertWithWhereUniqueWithoutUserInput | BuildTaskUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: BuildTaskCreateManyUserInputEnvelope
    set?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    disconnect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    delete?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    connect?: BuildTaskWhereUniqueInput | BuildTaskWhereUniqueInput[]
    update?: BuildTaskUpdateWithWhereUniqueWithoutUserInput | BuildTaskUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: BuildTaskUpdateManyWithWhereWithoutUserInput | BuildTaskUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
  }

  export type MRRecordUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput> | MRRecordCreateWithoutUserInput[] | MRRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: MRRecordCreateOrConnectWithoutUserInput | MRRecordCreateOrConnectWithoutUserInput[]
    upsert?: MRRecordUpsertWithWhereUniqueWithoutUserInput | MRRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: MRRecordCreateManyUserInputEnvelope
    set?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    disconnect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    delete?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    connect?: MRRecordWhereUniqueInput | MRRecordWhereUniqueInput[]
    update?: MRRecordUpdateWithWhereUniqueWithoutUserInput | MRRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: MRRecordUpdateManyWithWhereWithoutUserInput | MRRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
  }

  export type ProjectUncheckedUpdateManyWithoutMembersNestedInput = {
    create?: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput> | ProjectCreateWithoutMembersInput[] | ProjectUncheckedCreateWithoutMembersInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutMembersInput | ProjectCreateOrConnectWithoutMembersInput[]
    upsert?: ProjectUpsertWithWhereUniqueWithoutMembersInput | ProjectUpsertWithWhereUniqueWithoutMembersInput[]
    set?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    disconnect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    delete?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    update?: ProjectUpdateWithWhereUniqueWithoutMembersInput | ProjectUpdateWithWhereUniqueWithoutMembersInput[]
    updateMany?: ProjectUpdateManyWithWhereWithoutMembersInput | ProjectUpdateManyWithWhereWithoutMembersInput[]
    deleteMany?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
  }

  export type ProjectUncheckedUpdateManyWithoutOwnerNestedInput = {
    create?: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput> | ProjectCreateWithoutOwnerInput[] | ProjectUncheckedCreateWithoutOwnerInput[]
    connectOrCreate?: ProjectCreateOrConnectWithoutOwnerInput | ProjectCreateOrConnectWithoutOwnerInput[]
    upsert?: ProjectUpsertWithWhereUniqueWithoutOwnerInput | ProjectUpsertWithWhereUniqueWithoutOwnerInput[]
    createMany?: ProjectCreateManyOwnerInputEnvelope
    set?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    disconnect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    delete?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    connect?: ProjectWhereUniqueInput | ProjectWhereUniqueInput[]
    update?: ProjectUpdateWithWhereUniqueWithoutOwnerInput | ProjectUpdateWithWhereUniqueWithoutOwnerInput[]
    updateMany?: ProjectUpdateManyWithWhereWithoutOwnerInput | ProjectUpdateManyWithWhereWithoutOwnerInput[]
    deleteMany?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
  }

  export type ReviewRecordUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput> | ReviewRecordCreateWithoutUserInput[] | ReviewRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewRecordCreateOrConnectWithoutUserInput | ReviewRecordCreateOrConnectWithoutUserInput[]
    upsert?: ReviewRecordUpsertWithWhereUniqueWithoutUserInput | ReviewRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ReviewRecordCreateManyUserInputEnvelope
    set?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    disconnect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    delete?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    connect?: ReviewRecordWhereUniqueInput | ReviewRecordWhereUniqueInput[]
    update?: ReviewRecordUpdateWithWhereUniqueWithoutUserInput | ReviewRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ReviewRecordUpdateManyWithWhereWithoutUserInput | ReviewRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
  }

  export type TestResultUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput> | TestResultCreateWithoutUserInput[] | TestResultUncheckedCreateWithoutUserInput[]
    connectOrCreate?: TestResultCreateOrConnectWithoutUserInput | TestResultCreateOrConnectWithoutUserInput[]
    upsert?: TestResultUpsertWithWhereUniqueWithoutUserInput | TestResultUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: TestResultCreateManyUserInputEnvelope
    set?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    disconnect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    delete?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    connect?: TestResultWhereUniqueInput | TestResultWhereUniqueInput[]
    update?: TestResultUpdateWithWhereUniqueWithoutUserInput | TestResultUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: TestResultUpdateManyWithWhereWithoutUserInput | TestResultUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
  }

  export type ReviewBranchUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput> | ReviewBranchCreateWithoutUserInput[] | ReviewBranchUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ReviewBranchCreateOrConnectWithoutUserInput | ReviewBranchCreateOrConnectWithoutUserInput[]
    upsert?: ReviewBranchUpsertWithWhereUniqueWithoutUserInput | ReviewBranchUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ReviewBranchCreateManyUserInputEnvelope
    set?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    disconnect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    delete?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    connect?: ReviewBranchWhereUniqueInput | ReviewBranchWhereUniqueInput[]
    update?: ReviewBranchUpdateWithWhereUniqueWithoutUserInput | ReviewBranchUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ReviewBranchUpdateManyWithWhereWithoutUserInput | ReviewBranchUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ReviewBranchScalarWhereInput | ReviewBranchScalarWhereInput[]
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput> | ApprovalRecordCreateWithoutUserInput[] | ApprovalRecordUncheckedCreateWithoutUserInput[]
    connectOrCreate?: ApprovalRecordCreateOrConnectWithoutUserInput | ApprovalRecordCreateOrConnectWithoutUserInput[]
    upsert?: ApprovalRecordUpsertWithWhereUniqueWithoutUserInput | ApprovalRecordUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: ApprovalRecordCreateManyUserInputEnvelope
    set?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    disconnect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    delete?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    connect?: ApprovalRecordWhereUniqueInput | ApprovalRecordWhereUniqueInput[]
    update?: ApprovalRecordUpdateWithWhereUniqueWithoutUserInput | ApprovalRecordUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: ApprovalRecordUpdateManyWithWhereWithoutUserInput | ApprovalRecordUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
  }

  export type NestedBigIntFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntFilter<$PrismaModel> | bigint | number
  }

  export type NestedBigIntNullableFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel> | null
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntNullableFilter<$PrismaModel> | bigint | number | null
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedEnumApprovalStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ApprovalStatus | EnumApprovalStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumApprovalStatusFilter<$PrismaModel> | $Enums.ApprovalStatus
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedBigIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntWithAggregatesFilter<$PrismaModel> | bigint | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedBigIntFilter<$PrismaModel>
    _min?: NestedBigIntFilter<$PrismaModel>
    _max?: NestedBigIntFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedFloatFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel>
    in?: number[] | ListFloatFieldRefInput<$PrismaModel>
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel>
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatFilter<$PrismaModel> | number
  }

  export type NestedBigIntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel> | null
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel> | null
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntNullableWithAggregatesFilter<$PrismaModel> | bigint | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedBigIntNullableFilter<$PrismaModel>
    _min?: NestedBigIntNullableFilter<$PrismaModel>
    _max?: NestedBigIntNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedFloatNullableFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel> | null
    in?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatNullableFilter<$PrismaModel> | number | null
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedEnumApprovalStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ApprovalStatus | EnumApprovalStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ApprovalStatus[] | ListEnumApprovalStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumApprovalStatusWithAggregatesFilter<$PrismaModel> | $Enums.ApprovalStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumApprovalStatusFilter<$PrismaModel>
    _max?: NestedEnumApprovalStatusFilter<$PrismaModel>
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedEnumBranchTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchType | EnumBranchTypeFieldRefInput<$PrismaModel>
    in?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchTypeFilter<$PrismaModel> | $Enums.BranchType
  }

  export type NestedEnumBuildStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.BuildStatus | EnumBuildStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBuildStatusFilter<$PrismaModel> | $Enums.BuildStatus
  }

  export type NestedEnumBranchTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchType | EnumBranchTypeFieldRefInput<$PrismaModel>
    in?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchType[] | ListEnumBranchTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchTypeWithAggregatesFilter<$PrismaModel> | $Enums.BranchType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBranchTypeFilter<$PrismaModel>
    _max?: NestedEnumBranchTypeFilter<$PrismaModel>
  }

  export type NestedEnumBuildStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BuildStatus | EnumBuildStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BuildStatus[] | ListEnumBuildStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBuildStatusWithAggregatesFilter<$PrismaModel> | $Enums.BuildStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBuildStatusFilter<$PrismaModel>
    _max?: NestedEnumBuildStatusFilter<$PrismaModel>
  }

  export type NestedEnumBranchStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchStatus | EnumBranchStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchStatusFilter<$PrismaModel> | $Enums.BranchStatus
  }

  export type NestedEnumBranchStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.BranchStatus | EnumBranchStatusFieldRefInput<$PrismaModel>
    in?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.BranchStatus[] | ListEnumBranchStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumBranchStatusWithAggregatesFilter<$PrismaModel> | $Enums.BranchStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumBranchStatusFilter<$PrismaModel>
    _max?: NestedEnumBranchStatusFilter<$PrismaModel>
  }

  export type NestedEnumProblemTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.ProblemType | EnumProblemTypeFieldRefInput<$PrismaModel>
    in?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumProblemTypeFilter<$PrismaModel> | $Enums.ProblemType
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedEnumReviewStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ReviewStatus | EnumReviewStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumReviewStatusFilter<$PrismaModel> | $Enums.ReviewStatus
  }

  export type NestedEnumProblemTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ProblemType | EnumProblemTypeFieldRefInput<$PrismaModel>
    in?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.ProblemType[] | ListEnumProblemTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumProblemTypeWithAggregatesFilter<$PrismaModel> | $Enums.ProblemType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumProblemTypeFilter<$PrismaModel>
    _max?: NestedEnumProblemTypeFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedEnumReviewStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReviewStatus | EnumReviewStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReviewStatus[] | ListEnumReviewStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumReviewStatusWithAggregatesFilter<$PrismaModel> | $Enums.ReviewStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReviewStatusFilter<$PrismaModel>
    _max?: NestedEnumReviewStatusFilter<$PrismaModel>
  }

  export type NestedEnumTestStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.TestStatus | EnumTestStatusFieldRefInput<$PrismaModel>
    in?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumTestStatusFilter<$PrismaModel> | $Enums.TestStatus
  }

  export type NestedEnumTestStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.TestStatus | EnumTestStatusFieldRefInput<$PrismaModel>
    in?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.TestStatus[] | ListEnumTestStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumTestStatusWithAggregatesFilter<$PrismaModel> | $Enums.TestStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumTestStatusFilter<$PrismaModel>
    _max?: NestedEnumTestStatusFilter<$PrismaModel>
  }

  export type NestedEnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type NestedEnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }

  export type MRRecordCreateWithoutApprovalRecordInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    User: UserCreateNestedOneWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutApprovalRecordInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutApprovalRecordInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutApprovalRecordInput, MRRecordUncheckedCreateWithoutApprovalRecordInput>
  }

  export type ReviewRecordCreateWithoutApprovalRecordInput = {
    id?: bigint | number
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutReviewRecordInput
    ReviewBranch?: ReviewBranchCreateNestedOneWithoutReviewRecordInput
    User?: UserCreateNestedOneWithoutReviewRecordInput
  }

  export type ReviewRecordUncheckedCreateWithoutApprovalRecordInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    branchId?: bigint | number | null
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
  }

  export type ReviewRecordCreateOrConnectWithoutApprovalRecordInput = {
    where: ReviewRecordWhereUniqueInput
    create: XOR<ReviewRecordCreateWithoutApprovalRecordInput, ReviewRecordUncheckedCreateWithoutApprovalRecordInput>
  }

  export type UserCreateWithoutApprovalRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutApprovalRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutApprovalRecordInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutApprovalRecordInput, UserUncheckedCreateWithoutApprovalRecordInput>
  }

  export type MRRecordUpsertWithoutApprovalRecordInput = {
    update: XOR<MRRecordUpdateWithoutApprovalRecordInput, MRRecordUncheckedUpdateWithoutApprovalRecordInput>
    create: XOR<MRRecordCreateWithoutApprovalRecordInput, MRRecordUncheckedCreateWithoutApprovalRecordInput>
    where?: MRRecordWhereInput
  }

  export type MRRecordUpdateToOneWithWhereWithoutApprovalRecordInput = {
    where?: MRRecordWhereInput
    data: XOR<MRRecordUpdateWithoutApprovalRecordInput, MRRecordUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type MRRecordUpdateWithoutApprovalRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutApprovalRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type ReviewRecordUpsertWithoutApprovalRecordInput = {
    update: XOR<ReviewRecordUpdateWithoutApprovalRecordInput, ReviewRecordUncheckedUpdateWithoutApprovalRecordInput>
    create: XOR<ReviewRecordCreateWithoutApprovalRecordInput, ReviewRecordUncheckedCreateWithoutApprovalRecordInput>
    where?: ReviewRecordWhereInput
  }

  export type ReviewRecordUpdateToOneWithWhereWithoutApprovalRecordInput = {
    where?: ReviewRecordWhereInput
    data: XOR<ReviewRecordUpdateWithoutApprovalRecordInput, ReviewRecordUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type ReviewRecordUpdateWithoutApprovalRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutReviewRecordNestedInput
    ReviewBranch?: ReviewBranchUpdateOneWithoutReviewRecordNestedInput
    User?: UserUpdateOneWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateWithoutApprovalRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUpsertWithoutApprovalRecordInput = {
    update: XOR<UserUpdateWithoutApprovalRecordInput, UserUncheckedUpdateWithoutApprovalRecordInput>
    create: XOR<UserCreateWithoutApprovalRecordInput, UserUncheckedCreateWithoutApprovalRecordInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutApprovalRecordInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutApprovalRecordInput, UserUncheckedUpdateWithoutApprovalRecordInput>
  }

  export type UserUpdateWithoutApprovalRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutApprovalRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateWithoutAuditLogInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutAuditLogInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutAuditLogInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutAuditLogInput, UserUncheckedCreateWithoutAuditLogInput>
  }

  export type UserUpsertWithoutAuditLogInput = {
    update: XOR<UserUpdateWithoutAuditLogInput, UserUncheckedUpdateWithoutAuditLogInput>
    create: XOR<UserCreateWithoutAuditLogInput, UserUncheckedCreateWithoutAuditLogInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutAuditLogInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutAuditLogInput, UserUncheckedUpdateWithoutAuditLogInput>
  }

  export type UserUpdateWithoutAuditLogInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutAuditLogInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateWithoutBuildTaskInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutBuildTaskInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutBuildTaskInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutBuildTaskInput, UserUncheckedCreateWithoutBuildTaskInput>
  }

  export type MRRecordCreateWithoutBuildTaskInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    User: UserCreateNestedOneWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutBuildTaskInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutBuildTaskInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutBuildTaskInput, MRRecordUncheckedCreateWithoutBuildTaskInput>
  }

  export type UserUpsertWithoutBuildTaskInput = {
    update: XOR<UserUpdateWithoutBuildTaskInput, UserUncheckedUpdateWithoutBuildTaskInput>
    create: XOR<UserCreateWithoutBuildTaskInput, UserUncheckedCreateWithoutBuildTaskInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutBuildTaskInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutBuildTaskInput, UserUncheckedUpdateWithoutBuildTaskInput>
  }

  export type UserUpdateWithoutBuildTaskInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutBuildTaskInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type MRRecordUpsertWithoutBuildTaskInput = {
    update: XOR<MRRecordUpdateWithoutBuildTaskInput, MRRecordUncheckedUpdateWithoutBuildTaskInput>
    create: XOR<MRRecordCreateWithoutBuildTaskInput, MRRecordUncheckedCreateWithoutBuildTaskInput>
    where?: MRRecordWhereInput
  }

  export type MRRecordUpdateToOneWithWhereWithoutBuildTaskInput = {
    where?: MRRecordWhereInput
    data: XOR<MRRecordUpdateWithoutBuildTaskInput, MRRecordUncheckedUpdateWithoutBuildTaskInput>
  }

  export type MRRecordUpdateWithoutBuildTaskInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutBuildTaskInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type ReviewRecordCreateWithoutReviewBranchInput = {
    id?: bigint | number
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutReviewRecordInput
    User?: UserCreateNestedOneWithoutReviewRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordUncheckedCreateWithoutReviewBranchInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordCreateOrConnectWithoutReviewBranchInput = {
    where: ReviewRecordWhereUniqueInput
    create: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput>
  }

  export type ReviewRecordCreateManyReviewBranchInputEnvelope = {
    data: ReviewRecordCreateManyReviewBranchInput | ReviewRecordCreateManyReviewBranchInput[]
    skipDuplicates?: boolean
  }

  export type UserCreateWithoutManagedBranchesInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutManagedBranchesInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutManagedBranchesInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutManagedBranchesInput, UserUncheckedCreateWithoutManagedBranchesInput>
  }

  export type ReviewRecordUpsertWithWhereUniqueWithoutReviewBranchInput = {
    where: ReviewRecordWhereUniqueInput
    update: XOR<ReviewRecordUpdateWithoutReviewBranchInput, ReviewRecordUncheckedUpdateWithoutReviewBranchInput>
    create: XOR<ReviewRecordCreateWithoutReviewBranchInput, ReviewRecordUncheckedCreateWithoutReviewBranchInput>
  }

  export type ReviewRecordUpdateWithWhereUniqueWithoutReviewBranchInput = {
    where: ReviewRecordWhereUniqueInput
    data: XOR<ReviewRecordUpdateWithoutReviewBranchInput, ReviewRecordUncheckedUpdateWithoutReviewBranchInput>
  }

  export type ReviewRecordUpdateManyWithWhereWithoutReviewBranchInput = {
    where: ReviewRecordScalarWhereInput
    data: XOR<ReviewRecordUpdateManyMutationInput, ReviewRecordUncheckedUpdateManyWithoutReviewBranchInput>
  }

  export type ReviewRecordScalarWhereInput = {
    AND?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
    OR?: ReviewRecordScalarWhereInput[]
    NOT?: ReviewRecordScalarWhereInput | ReviewRecordScalarWhereInput[]
    id?: BigIntFilter<"ReviewRecord"> | bigint | number
    mrRecordId?: BigIntFilter<"ReviewRecord"> | bigint | number
    branchId?: BigIntNullableFilter<"ReviewRecord"> | bigint | number | null
    reviewerId?: StringNullableFilter<"ReviewRecord"> | string | null
    status?: EnumReviewStatusFilter<"ReviewRecord"> | $Enums.ReviewStatus
    reviewTime?: DateTimeNullableFilter<"ReviewRecord"> | Date | string | null
    content?: StringNullableFilter<"ReviewRecord"> | string | null
    createdAt?: DateTimeFilter<"ReviewRecord"> | Date | string
  }

  export type UserUpsertWithoutManagedBranchesInput = {
    update: XOR<UserUpdateWithoutManagedBranchesInput, UserUncheckedUpdateWithoutManagedBranchesInput>
    create: XOR<UserCreateWithoutManagedBranchesInput, UserUncheckedCreateWithoutManagedBranchesInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutManagedBranchesInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutManagedBranchesInput, UserUncheckedUpdateWithoutManagedBranchesInput>
  }

  export type UserUpdateWithoutManagedBranchesInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutManagedBranchesInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type BuildTaskCreateWithoutMRRecordInput = {
    id?: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdAt?: Date | string
    User: UserCreateNestedOneWithoutBuildTaskInput
  }

  export type BuildTaskUncheckedCreateWithoutMRRecordInput = {
    id?: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type BuildTaskCreateOrConnectWithoutMRRecordInput = {
    where: BuildTaskWhereUniqueInput
    create: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput>
  }

  export type BuildTaskCreateManyMRRecordInputEnvelope = {
    data: BuildTaskCreateManyMRRecordInput | BuildTaskCreateManyMRRecordInput[]
    skipDuplicates?: boolean
  }

  export type UserCreateWithoutMRRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutMRRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutMRRecordInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutMRRecordInput, UserUncheckedCreateWithoutMRRecordInput>
  }

  export type ProjectCreateWithoutMRRecordInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    members?: UserCreateNestedManyWithoutProjectsInput
    owner?: UserCreateNestedOneWithoutOwnedProjectsInput
  }

  export type ProjectUncheckedCreateWithoutMRRecordInput = {
    id?: bigint | number
    name: string
    description?: string | null
    ownerId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    members?: UserUncheckedCreateNestedManyWithoutProjectsInput
  }

  export type ProjectCreateOrConnectWithoutMRRecordInput = {
    where: ProjectWhereUniqueInput
    create: XOR<ProjectCreateWithoutMRRecordInput, ProjectUncheckedCreateWithoutMRRecordInput>
  }

  export type ReviewRecordCreateWithoutMRRecordInput = {
    id?: bigint | number
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    ReviewBranch?: ReviewBranchCreateNestedOneWithoutReviewRecordInput
    User?: UserCreateNestedOneWithoutReviewRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordUncheckedCreateWithoutMRRecordInput = {
    id?: bigint | number
    branchId?: bigint | number | null
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordCreateOrConnectWithoutMRRecordInput = {
    where: ReviewRecordWhereUniqueInput
    create: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput>
  }

  export type ReviewRecordCreateManyMRRecordInputEnvelope = {
    data: ReviewRecordCreateManyMRRecordInput | ReviewRecordCreateManyMRRecordInput[]
    skipDuplicates?: boolean
  }

  export type TestResultCreateWithoutMRRecordInput = {
    id?: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdAt?: Date | string
    User: UserCreateNestedOneWithoutTestResultInput
  }

  export type TestResultUncheckedCreateWithoutMRRecordInput = {
    id?: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type TestResultCreateOrConnectWithoutMRRecordInput = {
    where: TestResultWhereUniqueInput
    create: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput>
  }

  export type TestResultCreateManyMRRecordInputEnvelope = {
    data: TestResultCreateManyMRRecordInput | TestResultCreateManyMRRecordInput[]
    skipDuplicates?: boolean
  }

  export type ApprovalRecordCreateWithoutMRRecordInput = {
    id?: bigint | number
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
    ReviewRecord?: ReviewRecordCreateNestedOneWithoutApprovalRecordInput
    User: UserCreateNestedOneWithoutApprovalRecordInput
  }

  export type ApprovalRecordUncheckedCreateWithoutMRRecordInput = {
    id?: bigint | number
    reviewRecordId?: bigint | number | null
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordCreateOrConnectWithoutMRRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    create: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput>
  }

  export type ApprovalRecordCreateManyMRRecordInputEnvelope = {
    data: ApprovalRecordCreateManyMRRecordInput | ApprovalRecordCreateManyMRRecordInput[]
    skipDuplicates?: boolean
  }

  export type BuildTaskUpsertWithWhereUniqueWithoutMRRecordInput = {
    where: BuildTaskWhereUniqueInput
    update: XOR<BuildTaskUpdateWithoutMRRecordInput, BuildTaskUncheckedUpdateWithoutMRRecordInput>
    create: XOR<BuildTaskCreateWithoutMRRecordInput, BuildTaskUncheckedCreateWithoutMRRecordInput>
  }

  export type BuildTaskUpdateWithWhereUniqueWithoutMRRecordInput = {
    where: BuildTaskWhereUniqueInput
    data: XOR<BuildTaskUpdateWithoutMRRecordInput, BuildTaskUncheckedUpdateWithoutMRRecordInput>
  }

  export type BuildTaskUpdateManyWithWhereWithoutMRRecordInput = {
    where: BuildTaskScalarWhereInput
    data: XOR<BuildTaskUpdateManyMutationInput, BuildTaskUncheckedUpdateManyWithoutMRRecordInput>
  }

  export type BuildTaskScalarWhereInput = {
    AND?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
    OR?: BuildTaskScalarWhereInput[]
    NOT?: BuildTaskScalarWhereInput | BuildTaskScalarWhereInput[]
    id?: BigIntFilter<"BuildTask"> | bigint | number
    mrRecordId?: BigIntFilter<"BuildTask"> | bigint | number
    buildType?: EnumBranchTypeFilter<"BuildTask"> | $Enums.BranchType
    status?: EnumBuildStatusFilter<"BuildTask"> | $Enums.BuildStatus
    buildUrl?: StringNullableFilter<"BuildTask"> | string | null
    createdBy?: StringFilter<"BuildTask"> | string
    createdAt?: DateTimeFilter<"BuildTask"> | Date | string
  }

  export type UserUpsertWithoutMRRecordInput = {
    update: XOR<UserUpdateWithoutMRRecordInput, UserUncheckedUpdateWithoutMRRecordInput>
    create: XOR<UserCreateWithoutMRRecordInput, UserUncheckedCreateWithoutMRRecordInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutMRRecordInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutMRRecordInput, UserUncheckedUpdateWithoutMRRecordInput>
  }

  export type UserUpdateWithoutMRRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutMRRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type ProjectUpsertWithoutMRRecordInput = {
    update: XOR<ProjectUpdateWithoutMRRecordInput, ProjectUncheckedUpdateWithoutMRRecordInput>
    create: XOR<ProjectCreateWithoutMRRecordInput, ProjectUncheckedCreateWithoutMRRecordInput>
    where?: ProjectWhereInput
  }

  export type ProjectUpdateToOneWithWhereWithoutMRRecordInput = {
    where?: ProjectWhereInput
    data: XOR<ProjectUpdateWithoutMRRecordInput, ProjectUncheckedUpdateWithoutMRRecordInput>
  }

  export type ProjectUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    members?: UserUpdateManyWithoutProjectsNestedInput
    owner?: UserUpdateOneWithoutOwnedProjectsNestedInput
  }

  export type ProjectUncheckedUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    ownerId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    members?: UserUncheckedUpdateManyWithoutProjectsNestedInput
  }

  export type ReviewRecordUpsertWithWhereUniqueWithoutMRRecordInput = {
    where: ReviewRecordWhereUniqueInput
    update: XOR<ReviewRecordUpdateWithoutMRRecordInput, ReviewRecordUncheckedUpdateWithoutMRRecordInput>
    create: XOR<ReviewRecordCreateWithoutMRRecordInput, ReviewRecordUncheckedCreateWithoutMRRecordInput>
  }

  export type ReviewRecordUpdateWithWhereUniqueWithoutMRRecordInput = {
    where: ReviewRecordWhereUniqueInput
    data: XOR<ReviewRecordUpdateWithoutMRRecordInput, ReviewRecordUncheckedUpdateWithoutMRRecordInput>
  }

  export type ReviewRecordUpdateManyWithWhereWithoutMRRecordInput = {
    where: ReviewRecordScalarWhereInput
    data: XOR<ReviewRecordUpdateManyMutationInput, ReviewRecordUncheckedUpdateManyWithoutMRRecordInput>
  }

  export type TestResultUpsertWithWhereUniqueWithoutMRRecordInput = {
    where: TestResultWhereUniqueInput
    update: XOR<TestResultUpdateWithoutMRRecordInput, TestResultUncheckedUpdateWithoutMRRecordInput>
    create: XOR<TestResultCreateWithoutMRRecordInput, TestResultUncheckedCreateWithoutMRRecordInput>
  }

  export type TestResultUpdateWithWhereUniqueWithoutMRRecordInput = {
    where: TestResultWhereUniqueInput
    data: XOR<TestResultUpdateWithoutMRRecordInput, TestResultUncheckedUpdateWithoutMRRecordInput>
  }

  export type TestResultUpdateManyWithWhereWithoutMRRecordInput = {
    where: TestResultScalarWhereInput
    data: XOR<TestResultUpdateManyMutationInput, TestResultUncheckedUpdateManyWithoutMRRecordInput>
  }

  export type TestResultScalarWhereInput = {
    AND?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
    OR?: TestResultScalarWhereInput[]
    NOT?: TestResultScalarWhereInput | TestResultScalarWhereInput[]
    id?: BigIntFilter<"TestResult"> | bigint | number
    mrRecordId?: BigIntFilter<"TestResult"> | bigint | number
    testType?: EnumBranchTypeFilter<"TestResult"> | $Enums.BranchType
    status?: EnumTestStatusFilter<"TestResult"> | $Enums.TestStatus
    testUrl?: StringNullableFilter<"TestResult"> | string | null
    summary?: StringNullableFilter<"TestResult"> | string | null
    createdBy?: StringFilter<"TestResult"> | string
    createdAt?: DateTimeFilter<"TestResult"> | Date | string
  }

  export type ApprovalRecordUpsertWithWhereUniqueWithoutMRRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    update: XOR<ApprovalRecordUpdateWithoutMRRecordInput, ApprovalRecordUncheckedUpdateWithoutMRRecordInput>
    create: XOR<ApprovalRecordCreateWithoutMRRecordInput, ApprovalRecordUncheckedCreateWithoutMRRecordInput>
  }

  export type ApprovalRecordUpdateWithWhereUniqueWithoutMRRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    data: XOR<ApprovalRecordUpdateWithoutMRRecordInput, ApprovalRecordUncheckedUpdateWithoutMRRecordInput>
  }

  export type ApprovalRecordUpdateManyWithWhereWithoutMRRecordInput = {
    where: ApprovalRecordScalarWhereInput
    data: XOR<ApprovalRecordUpdateManyMutationInput, ApprovalRecordUncheckedUpdateManyWithoutMRRecordInput>
  }

  export type ApprovalRecordScalarWhereInput = {
    AND?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
    OR?: ApprovalRecordScalarWhereInput[]
    NOT?: ApprovalRecordScalarWhereInput | ApprovalRecordScalarWhereInput[]
    id?: BigIntFilter<"ApprovalRecord"> | bigint | number
    mrRecordId?: BigIntFilter<"ApprovalRecord"> | bigint | number
    reviewRecordId?: BigIntNullableFilter<"ApprovalRecord"> | bigint | number | null
    approverId?: StringFilter<"ApprovalRecord"> | string
    status?: EnumApprovalStatusFilter<"ApprovalRecord"> | $Enums.ApprovalStatus
    comments?: StringNullableFilter<"ApprovalRecord"> | string | null
    createdAt?: DateTimeFilter<"ApprovalRecord"> | Date | string
  }

  export type MRRecordCreateWithoutProjectInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    User: UserCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutProjectInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutProjectInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput>
  }

  export type MRRecordCreateManyProjectInputEnvelope = {
    data: MRRecordCreateManyProjectInput | MRRecordCreateManyProjectInput[]
    skipDuplicates?: boolean
  }

  export type UserCreateWithoutProjectsInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutProjectsInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutProjectsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput>
  }

  export type UserCreateWithoutOwnedProjectsInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutOwnedProjectsInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutOwnedProjectsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutOwnedProjectsInput, UserUncheckedCreateWithoutOwnedProjectsInput>
  }

  export type MRRecordUpsertWithWhereUniqueWithoutProjectInput = {
    where: MRRecordWhereUniqueInput
    update: XOR<MRRecordUpdateWithoutProjectInput, MRRecordUncheckedUpdateWithoutProjectInput>
    create: XOR<MRRecordCreateWithoutProjectInput, MRRecordUncheckedCreateWithoutProjectInput>
  }

  export type MRRecordUpdateWithWhereUniqueWithoutProjectInput = {
    where: MRRecordWhereUniqueInput
    data: XOR<MRRecordUpdateWithoutProjectInput, MRRecordUncheckedUpdateWithoutProjectInput>
  }

  export type MRRecordUpdateManyWithWhereWithoutProjectInput = {
    where: MRRecordScalarWhereInput
    data: XOR<MRRecordUpdateManyMutationInput, MRRecordUncheckedUpdateManyWithoutProjectInput>
  }

  export type MRRecordScalarWhereInput = {
    AND?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
    OR?: MRRecordScalarWhereInput[]
    NOT?: MRRecordScalarWhereInput | MRRecordScalarWhereInput[]
    id?: BigIntFilter<"MRRecord"> | bigint | number
    ar_or_dts_Numbers?: StringNullableListFilter<"MRRecord">
    projectId?: BigIntFilter<"MRRecord"> | bigint | number
    description?: StringFilter<"MRRecord"> | string
    mrUrl?: StringFilter<"MRRecord"> | string
    mrType?: EnumBranchTypeNullableListFilter<"MRRecord">
    selfTestResult?: StringFilter<"MRRecord"> | string
    problemType?: EnumProblemTypeFilter<"MRRecord"> | $Enums.ProblemType
    impactFactors?: EnumImpactFactorNullableListFilter<"MRRecord">
    createdBy?: StringFilter<"MRRecord"> | string
    createdAt?: DateTimeFilter<"MRRecord"> | Date | string
    plannedReviewDate?: DateTimeNullableFilter<"MRRecord"> | Date | string | null
    reviewStatus?: EnumReviewStatusFilter<"MRRecord"> | $Enums.ReviewStatus
    reviewType?: StringFilter<"MRRecord"> | string
  }

  export type UserUpsertWithWhereUniqueWithoutProjectsInput = {
    where: UserWhereUniqueInput
    update: XOR<UserUpdateWithoutProjectsInput, UserUncheckedUpdateWithoutProjectsInput>
    create: XOR<UserCreateWithoutProjectsInput, UserUncheckedCreateWithoutProjectsInput>
  }

  export type UserUpdateWithWhereUniqueWithoutProjectsInput = {
    where: UserWhereUniqueInput
    data: XOR<UserUpdateWithoutProjectsInput, UserUncheckedUpdateWithoutProjectsInput>
  }

  export type UserUpdateManyWithWhereWithoutProjectsInput = {
    where: UserScalarWhereInput
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyWithoutProjectsInput>
  }

  export type UserScalarWhereInput = {
    AND?: UserScalarWhereInput | UserScalarWhereInput[]
    OR?: UserScalarWhereInput[]
    NOT?: UserScalarWhereInput | UserScalarWhereInput[]
    id?: StringFilter<"User"> | string
    username?: StringFilter<"User"> | string
    password?: StringFilter<"User"> | string
    email?: StringNullableFilter<"User"> | string | null
    role?: EnumRoleFilter<"User"> | $Enums.Role
    createdAt?: DateTimeFilter<"User"> | Date | string
  }

  export type UserUpsertWithoutOwnedProjectsInput = {
    update: XOR<UserUpdateWithoutOwnedProjectsInput, UserUncheckedUpdateWithoutOwnedProjectsInput>
    create: XOR<UserCreateWithoutOwnedProjectsInput, UserUncheckedCreateWithoutOwnedProjectsInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutOwnedProjectsInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutOwnedProjectsInput, UserUncheckedUpdateWithoutOwnedProjectsInput>
  }

  export type UserUpdateWithoutOwnedProjectsInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutOwnedProjectsInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type MRRecordCreateWithoutReviewRecordInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    User: UserCreateNestedOneWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutReviewRecordInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutReviewRecordInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutReviewRecordInput, MRRecordUncheckedCreateWithoutReviewRecordInput>
  }

  export type ReviewBranchCreateWithoutReviewRecordInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
    User?: UserCreateNestedOneWithoutManagedBranchesInput
  }

  export type ReviewBranchUncheckedCreateWithoutReviewRecordInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    pmOwnerId?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
  }

  export type ReviewBranchCreateOrConnectWithoutReviewRecordInput = {
    where: ReviewBranchWhereUniqueInput
    create: XOR<ReviewBranchCreateWithoutReviewRecordInput, ReviewBranchUncheckedCreateWithoutReviewRecordInput>
  }

  export type UserCreateWithoutReviewRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    TestResult?: TestResultCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutReviewRecordInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutReviewRecordInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutReviewRecordInput, UserUncheckedCreateWithoutReviewRecordInput>
  }

  export type ApprovalRecordCreateWithoutReviewRecordInput = {
    id?: bigint | number
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutApprovalRecordInput
    User: UserCreateNestedOneWithoutApprovalRecordInput
  }

  export type ApprovalRecordUncheckedCreateWithoutReviewRecordInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordCreateOrConnectWithoutReviewRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    create: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput>
  }

  export type ApprovalRecordCreateManyReviewRecordInputEnvelope = {
    data: ApprovalRecordCreateManyReviewRecordInput | ApprovalRecordCreateManyReviewRecordInput[]
    skipDuplicates?: boolean
  }

  export type MRRecordUpsertWithoutReviewRecordInput = {
    update: XOR<MRRecordUpdateWithoutReviewRecordInput, MRRecordUncheckedUpdateWithoutReviewRecordInput>
    create: XOR<MRRecordCreateWithoutReviewRecordInput, MRRecordUncheckedCreateWithoutReviewRecordInput>
    where?: MRRecordWhereInput
  }

  export type MRRecordUpdateToOneWithWhereWithoutReviewRecordInput = {
    where?: MRRecordWhereInput
    data: XOR<MRRecordUpdateWithoutReviewRecordInput, MRRecordUncheckedUpdateWithoutReviewRecordInput>
  }

  export type MRRecordUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type ReviewBranchUpsertWithoutReviewRecordInput = {
    update: XOR<ReviewBranchUpdateWithoutReviewRecordInput, ReviewBranchUncheckedUpdateWithoutReviewRecordInput>
    create: XOR<ReviewBranchCreateWithoutReviewRecordInput, ReviewBranchUncheckedCreateWithoutReviewRecordInput>
    where?: ReviewBranchWhereInput
  }

  export type ReviewBranchUpdateToOneWithWhereWithoutReviewRecordInput = {
    where?: ReviewBranchWhereInput
    data: XOR<ReviewBranchUpdateWithoutReviewRecordInput, ReviewBranchUncheckedUpdateWithoutReviewRecordInput>
  }

  export type ReviewBranchUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneWithoutManagedBranchesNestedInput
  }

  export type ReviewBranchUncheckedUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    pmOwnerId?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUpsertWithoutReviewRecordInput = {
    update: XOR<UserUpdateWithoutReviewRecordInput, UserUncheckedUpdateWithoutReviewRecordInput>
    create: XOR<UserCreateWithoutReviewRecordInput, UserUncheckedCreateWithoutReviewRecordInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutReviewRecordInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutReviewRecordInput, UserUncheckedUpdateWithoutReviewRecordInput>
  }

  export type UserUpdateWithoutReviewRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutReviewRecordInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type ApprovalRecordUpsertWithWhereUniqueWithoutReviewRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    update: XOR<ApprovalRecordUpdateWithoutReviewRecordInput, ApprovalRecordUncheckedUpdateWithoutReviewRecordInput>
    create: XOR<ApprovalRecordCreateWithoutReviewRecordInput, ApprovalRecordUncheckedCreateWithoutReviewRecordInput>
  }

  export type ApprovalRecordUpdateWithWhereUniqueWithoutReviewRecordInput = {
    where: ApprovalRecordWhereUniqueInput
    data: XOR<ApprovalRecordUpdateWithoutReviewRecordInput, ApprovalRecordUncheckedUpdateWithoutReviewRecordInput>
  }

  export type ApprovalRecordUpdateManyWithWhereWithoutReviewRecordInput = {
    where: ApprovalRecordScalarWhereInput
    data: XOR<ApprovalRecordUpdateManyMutationInput, ApprovalRecordUncheckedUpdateManyWithoutReviewRecordInput>
  }

  export type UserCreateWithoutTestResultInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordCreateNestedManyWithoutUserInput
    Projects?: ProjectCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutTestResultInput = {
    id: string
    username: string
    password: string
    email?: string | null
    role: $Enums.Role
    createdAt?: Date | string
    AuditLog?: AuditLogUncheckedCreateNestedManyWithoutUserInput
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutUserInput
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutUserInput
    Projects?: ProjectUncheckedCreateNestedManyWithoutMembersInput
    ownedProjects?: ProjectUncheckedCreateNestedManyWithoutOwnerInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutUserInput
    managedBranches?: ReviewBranchUncheckedCreateNestedManyWithoutUserInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutTestResultInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutTestResultInput, UserUncheckedCreateWithoutTestResultInput>
  }

  export type MRRecordCreateWithoutTestResultInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    User: UserCreateNestedOneWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutTestResultInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutTestResultInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutTestResultInput, MRRecordUncheckedCreateWithoutTestResultInput>
  }

  export type UserUpsertWithoutTestResultInput = {
    update: XOR<UserUpdateWithoutTestResultInput, UserUncheckedUpdateWithoutTestResultInput>
    create: XOR<UserCreateWithoutTestResultInput, UserUncheckedCreateWithoutTestResultInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutTestResultInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutTestResultInput, UserUncheckedUpdateWithoutTestResultInput>
  }

  export type UserUpdateWithoutTestResultInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    Projects?: ProjectUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutTestResultInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    Projects?: ProjectUncheckedUpdateManyWithoutMembersNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type MRRecordUpsertWithoutTestResultInput = {
    update: XOR<MRRecordUpdateWithoutTestResultInput, MRRecordUncheckedUpdateWithoutTestResultInput>
    create: XOR<MRRecordCreateWithoutTestResultInput, MRRecordUncheckedCreateWithoutTestResultInput>
    where?: MRRecordWhereInput
  }

  export type MRRecordUpdateToOneWithWhereWithoutTestResultInput = {
    where?: MRRecordWhereInput
    data: XOR<MRRecordUpdateWithoutTestResultInput, MRRecordUncheckedUpdateWithoutTestResultInput>
  }

  export type MRRecordUpdateWithoutTestResultInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutTestResultInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type AuditLogCreateWithoutUserInput = {
    id?: bigint | number
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
  }

  export type AuditLogUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
  }

  export type AuditLogCreateOrConnectWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    create: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput>
  }

  export type AuditLogCreateManyUserInputEnvelope = {
    data: AuditLogCreateManyUserInput | AuditLogCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type BuildTaskCreateWithoutUserInput = {
    id?: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutBuildTaskInput
  }

  export type BuildTaskUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdAt?: Date | string
  }

  export type BuildTaskCreateOrConnectWithoutUserInput = {
    where: BuildTaskWhereUniqueInput
    create: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput>
  }

  export type BuildTaskCreateManyUserInputEnvelope = {
    data: BuildTaskCreateManyUserInput | BuildTaskCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type MRRecordCreateWithoutUserInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskCreateNestedManyWithoutMRRecordInput
    Project: ProjectCreateNestedOneWithoutMRRecordInput
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
    BuildTask?: BuildTaskUncheckedCreateNestedManyWithoutMRRecordInput
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutMRRecordInput
    TestResult?: TestResultUncheckedCreateNestedManyWithoutMRRecordInput
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutMRRecordInput
  }

  export type MRRecordCreateOrConnectWithoutUserInput = {
    where: MRRecordWhereUniqueInput
    create: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput>
  }

  export type MRRecordCreateManyUserInputEnvelope = {
    data: MRRecordCreateManyUserInput | MRRecordCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type ProjectCreateWithoutMembersInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordCreateNestedManyWithoutProjectInput
    owner?: UserCreateNestedOneWithoutOwnedProjectsInput
  }

  export type ProjectUncheckedCreateWithoutMembersInput = {
    id?: bigint | number
    name: string
    description?: string | null
    ownerId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutProjectInput
  }

  export type ProjectCreateOrConnectWithoutMembersInput = {
    where: ProjectWhereUniqueInput
    create: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput>
  }

  export type ProjectCreateWithoutOwnerInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordCreateNestedManyWithoutProjectInput
    members?: UserCreateNestedManyWithoutProjectsInput
  }

  export type ProjectUncheckedCreateWithoutOwnerInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    MRRecord?: MRRecordUncheckedCreateNestedManyWithoutProjectInput
    members?: UserUncheckedCreateNestedManyWithoutProjectsInput
  }

  export type ProjectCreateOrConnectWithoutOwnerInput = {
    where: ProjectWhereUniqueInput
    create: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput>
  }

  export type ProjectCreateManyOwnerInputEnvelope = {
    data: ProjectCreateManyOwnerInput | ProjectCreateManyOwnerInput[]
    skipDuplicates?: boolean
  }

  export type ReviewRecordCreateWithoutUserInput = {
    id?: bigint | number
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutReviewRecordInput
    ReviewBranch?: ReviewBranchCreateNestedOneWithoutReviewRecordInput
    ApprovalRecord?: ApprovalRecordCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    branchId?: bigint | number | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
    ApprovalRecord?: ApprovalRecordUncheckedCreateNestedManyWithoutReviewRecordInput
  }

  export type ReviewRecordCreateOrConnectWithoutUserInput = {
    where: ReviewRecordWhereUniqueInput
    create: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput>
  }

  export type ReviewRecordCreateManyUserInputEnvelope = {
    data: ReviewRecordCreateManyUserInput | ReviewRecordCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type TestResultCreateWithoutUserInput = {
    id?: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutTestResultInput
  }

  export type TestResultUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdAt?: Date | string
  }

  export type TestResultCreateOrConnectWithoutUserInput = {
    where: TestResultWhereUniqueInput
    create: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput>
  }

  export type TestResultCreateManyUserInputEnvelope = {
    data: TestResultCreateManyUserInput | TestResultCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type ReviewBranchCreateWithoutUserInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
    ReviewRecord?: ReviewRecordCreateNestedManyWithoutReviewBranchInput
  }

  export type ReviewBranchUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
    ReviewRecord?: ReviewRecordUncheckedCreateNestedManyWithoutReviewBranchInput
  }

  export type ReviewBranchCreateOrConnectWithoutUserInput = {
    where: ReviewBranchWhereUniqueInput
    create: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput>
  }

  export type ReviewBranchCreateManyUserInputEnvelope = {
    data: ReviewBranchCreateManyUserInput | ReviewBranchCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type ApprovalRecordCreateWithoutUserInput = {
    id?: bigint | number
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
    MRRecord: MRRecordCreateNestedOneWithoutApprovalRecordInput
    ReviewRecord?: ReviewRecordCreateNestedOneWithoutApprovalRecordInput
  }

  export type ApprovalRecordUncheckedCreateWithoutUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewRecordId?: bigint | number | null
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordCreateOrConnectWithoutUserInput = {
    where: ApprovalRecordWhereUniqueInput
    create: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput>
  }

  export type ApprovalRecordCreateManyUserInputEnvelope = {
    data: ApprovalRecordCreateManyUserInput | ApprovalRecordCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type AuditLogUpsertWithWhereUniqueWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    update: XOR<AuditLogUpdateWithoutUserInput, AuditLogUncheckedUpdateWithoutUserInput>
    create: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput>
  }

  export type AuditLogUpdateWithWhereUniqueWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    data: XOR<AuditLogUpdateWithoutUserInput, AuditLogUncheckedUpdateWithoutUserInput>
  }

  export type AuditLogUpdateManyWithWhereWithoutUserInput = {
    where: AuditLogScalarWhereInput
    data: XOR<AuditLogUpdateManyMutationInput, AuditLogUncheckedUpdateManyWithoutUserInput>
  }

  export type AuditLogScalarWhereInput = {
    AND?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
    OR?: AuditLogScalarWhereInput[]
    NOT?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
    id?: BigIntFilter<"AuditLog"> | bigint | number
    userId?: StringFilter<"AuditLog"> | string
    action?: StringFilter<"AuditLog"> | string
    details?: StringNullableFilter<"AuditLog"> | string | null
    ipAddress?: StringNullableFilter<"AuditLog"> | string | null
    userAgent?: StringNullableFilter<"AuditLog"> | string | null
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
  }

  export type BuildTaskUpsertWithWhereUniqueWithoutUserInput = {
    where: BuildTaskWhereUniqueInput
    update: XOR<BuildTaskUpdateWithoutUserInput, BuildTaskUncheckedUpdateWithoutUserInput>
    create: XOR<BuildTaskCreateWithoutUserInput, BuildTaskUncheckedCreateWithoutUserInput>
  }

  export type BuildTaskUpdateWithWhereUniqueWithoutUserInput = {
    where: BuildTaskWhereUniqueInput
    data: XOR<BuildTaskUpdateWithoutUserInput, BuildTaskUncheckedUpdateWithoutUserInput>
  }

  export type BuildTaskUpdateManyWithWhereWithoutUserInput = {
    where: BuildTaskScalarWhereInput
    data: XOR<BuildTaskUpdateManyMutationInput, BuildTaskUncheckedUpdateManyWithoutUserInput>
  }

  export type MRRecordUpsertWithWhereUniqueWithoutUserInput = {
    where: MRRecordWhereUniqueInput
    update: XOR<MRRecordUpdateWithoutUserInput, MRRecordUncheckedUpdateWithoutUserInput>
    create: XOR<MRRecordCreateWithoutUserInput, MRRecordUncheckedCreateWithoutUserInput>
  }

  export type MRRecordUpdateWithWhereUniqueWithoutUserInput = {
    where: MRRecordWhereUniqueInput
    data: XOR<MRRecordUpdateWithoutUserInput, MRRecordUncheckedUpdateWithoutUserInput>
  }

  export type MRRecordUpdateManyWithWhereWithoutUserInput = {
    where: MRRecordScalarWhereInput
    data: XOR<MRRecordUpdateManyMutationInput, MRRecordUncheckedUpdateManyWithoutUserInput>
  }

  export type ProjectUpsertWithWhereUniqueWithoutMembersInput = {
    where: ProjectWhereUniqueInput
    update: XOR<ProjectUpdateWithoutMembersInput, ProjectUncheckedUpdateWithoutMembersInput>
    create: XOR<ProjectCreateWithoutMembersInput, ProjectUncheckedCreateWithoutMembersInput>
  }

  export type ProjectUpdateWithWhereUniqueWithoutMembersInput = {
    where: ProjectWhereUniqueInput
    data: XOR<ProjectUpdateWithoutMembersInput, ProjectUncheckedUpdateWithoutMembersInput>
  }

  export type ProjectUpdateManyWithWhereWithoutMembersInput = {
    where: ProjectScalarWhereInput
    data: XOR<ProjectUpdateManyMutationInput, ProjectUncheckedUpdateManyWithoutMembersInput>
  }

  export type ProjectScalarWhereInput = {
    AND?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
    OR?: ProjectScalarWhereInput[]
    NOT?: ProjectScalarWhereInput | ProjectScalarWhereInput[]
    id?: BigIntFilter<"Project"> | bigint | number
    name?: StringFilter<"Project"> | string
    description?: StringNullableFilter<"Project"> | string | null
    ownerId?: StringNullableFilter<"Project"> | string | null
    createdAt?: DateTimeFilter<"Project"> | Date | string
    updatedAt?: DateTimeFilter<"Project"> | Date | string
  }

  export type ProjectUpsertWithWhereUniqueWithoutOwnerInput = {
    where: ProjectWhereUniqueInput
    update: XOR<ProjectUpdateWithoutOwnerInput, ProjectUncheckedUpdateWithoutOwnerInput>
    create: XOR<ProjectCreateWithoutOwnerInput, ProjectUncheckedCreateWithoutOwnerInput>
  }

  export type ProjectUpdateWithWhereUniqueWithoutOwnerInput = {
    where: ProjectWhereUniqueInput
    data: XOR<ProjectUpdateWithoutOwnerInput, ProjectUncheckedUpdateWithoutOwnerInput>
  }

  export type ProjectUpdateManyWithWhereWithoutOwnerInput = {
    where: ProjectScalarWhereInput
    data: XOR<ProjectUpdateManyMutationInput, ProjectUncheckedUpdateManyWithoutOwnerInput>
  }

  export type ReviewRecordUpsertWithWhereUniqueWithoutUserInput = {
    where: ReviewRecordWhereUniqueInput
    update: XOR<ReviewRecordUpdateWithoutUserInput, ReviewRecordUncheckedUpdateWithoutUserInput>
    create: XOR<ReviewRecordCreateWithoutUserInput, ReviewRecordUncheckedCreateWithoutUserInput>
  }

  export type ReviewRecordUpdateWithWhereUniqueWithoutUserInput = {
    where: ReviewRecordWhereUniqueInput
    data: XOR<ReviewRecordUpdateWithoutUserInput, ReviewRecordUncheckedUpdateWithoutUserInput>
  }

  export type ReviewRecordUpdateManyWithWhereWithoutUserInput = {
    where: ReviewRecordScalarWhereInput
    data: XOR<ReviewRecordUpdateManyMutationInput, ReviewRecordUncheckedUpdateManyWithoutUserInput>
  }

  export type TestResultUpsertWithWhereUniqueWithoutUserInput = {
    where: TestResultWhereUniqueInput
    update: XOR<TestResultUpdateWithoutUserInput, TestResultUncheckedUpdateWithoutUserInput>
    create: XOR<TestResultCreateWithoutUserInput, TestResultUncheckedCreateWithoutUserInput>
  }

  export type TestResultUpdateWithWhereUniqueWithoutUserInput = {
    where: TestResultWhereUniqueInput
    data: XOR<TestResultUpdateWithoutUserInput, TestResultUncheckedUpdateWithoutUserInput>
  }

  export type TestResultUpdateManyWithWhereWithoutUserInput = {
    where: TestResultScalarWhereInput
    data: XOR<TestResultUpdateManyMutationInput, TestResultUncheckedUpdateManyWithoutUserInput>
  }

  export type ReviewBranchUpsertWithWhereUniqueWithoutUserInput = {
    where: ReviewBranchWhereUniqueInput
    update: XOR<ReviewBranchUpdateWithoutUserInput, ReviewBranchUncheckedUpdateWithoutUserInput>
    create: XOR<ReviewBranchCreateWithoutUserInput, ReviewBranchUncheckedCreateWithoutUserInput>
  }

  export type ReviewBranchUpdateWithWhereUniqueWithoutUserInput = {
    where: ReviewBranchWhereUniqueInput
    data: XOR<ReviewBranchUpdateWithoutUserInput, ReviewBranchUncheckedUpdateWithoutUserInput>
  }

  export type ReviewBranchUpdateManyWithWhereWithoutUserInput = {
    where: ReviewBranchScalarWhereInput
    data: XOR<ReviewBranchUpdateManyMutationInput, ReviewBranchUncheckedUpdateManyWithoutUserInput>
  }

  export type ReviewBranchScalarWhereInput = {
    AND?: ReviewBranchScalarWhereInput | ReviewBranchScalarWhereInput[]
    OR?: ReviewBranchScalarWhereInput[]
    NOT?: ReviewBranchScalarWhereInput | ReviewBranchScalarWhereInput[]
    id?: BigIntFilter<"ReviewBranch"> | bigint | number
    name?: StringFilter<"ReviewBranch"> | string
    type?: EnumBranchTypeFilter<"ReviewBranch"> | $Enums.BranchType
    status?: EnumBranchStatusFilter<"ReviewBranch"> | $Enums.BranchStatus
    description?: StringNullableFilter<"ReviewBranch"> | string | null
    pmOwnerId?: StringNullableFilter<"ReviewBranch"> | string | null
    wikiUrl?: StringNullableFilter<"ReviewBranch"> | string | null
    createdAt?: DateTimeFilter<"ReviewBranch"> | Date | string
  }

  export type ApprovalRecordUpsertWithWhereUniqueWithoutUserInput = {
    where: ApprovalRecordWhereUniqueInput
    update: XOR<ApprovalRecordUpdateWithoutUserInput, ApprovalRecordUncheckedUpdateWithoutUserInput>
    create: XOR<ApprovalRecordCreateWithoutUserInput, ApprovalRecordUncheckedCreateWithoutUserInput>
  }

  export type ApprovalRecordUpdateWithWhereUniqueWithoutUserInput = {
    where: ApprovalRecordWhereUniqueInput
    data: XOR<ApprovalRecordUpdateWithoutUserInput, ApprovalRecordUncheckedUpdateWithoutUserInput>
  }

  export type ApprovalRecordUpdateManyWithWhereWithoutUserInput = {
    where: ApprovalRecordScalarWhereInput
    data: XOR<ApprovalRecordUpdateManyMutationInput, ApprovalRecordUncheckedUpdateManyWithoutUserInput>
  }

  export type ReviewRecordCreateManyReviewBranchInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
  }

  export type ReviewRecordUpdateWithoutReviewBranchInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutReviewRecordNestedInput
    User?: UserUpdateOneWithoutReviewRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateWithoutReviewBranchInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateManyWithoutReviewBranchInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskCreateManyMRRecordInput = {
    id?: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type ReviewRecordCreateManyMRRecordInput = {
    id?: bigint | number
    branchId?: bigint | number | null
    reviewerId?: string | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
  }

  export type TestResultCreateManyMRRecordInput = {
    id?: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdBy: string
    createdAt?: Date | string
  }

  export type ApprovalRecordCreateManyMRRecordInput = {
    id?: bigint | number
    reviewRecordId?: bigint | number | null
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type BuildTaskUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneRequiredWithoutBuildTaskNestedInput
  }

  export type BuildTaskUncheckedUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskUncheckedUpdateManyWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewRecordUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewBranch?: ReviewBranchUpdateOneWithoutReviewRecordNestedInput
    User?: UserUpdateOneWithoutReviewRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateManyWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    reviewerId?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    User?: UserUpdateOneRequiredWithoutTestResultNestedInput
  }

  export type TestResultUncheckedUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultUncheckedUpdateManyWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewRecord?: ReviewRecordUpdateOneWithoutApprovalRecordNestedInput
    User?: UserUpdateOneRequiredWithoutApprovalRecordNestedInput
  }

  export type ApprovalRecordUncheckedUpdateWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutMRRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MRRecordCreateManyProjectInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy: string
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
  }

  export type MRRecordUpdateWithoutProjectInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    User?: UserUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutProjectInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateManyWithoutProjectInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdBy?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
  }

  export type UserUpdateWithoutProjectsInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUpdateManyWithoutUserNestedInput
    ownedProjects?: ProjectUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutProjectsInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    AuditLog?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutUserNestedInput
    MRRecord?: MRRecordUncheckedUpdateManyWithoutUserNestedInput
    ownedProjects?: ProjectUncheckedUpdateManyWithoutOwnerNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutUserNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutUserNestedInput
    managedBranches?: ReviewBranchUncheckedUpdateManyWithoutUserNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateManyWithoutProjectsInput = {
    id?: StringFieldUpdateOperationsInput | string
    username?: StringFieldUpdateOperationsInput | string
    password?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordCreateManyReviewRecordInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    approverId: string
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutApprovalRecordNestedInput
    User?: UserUpdateOneRequiredWithoutApprovalRecordNestedInput
  }

  export type ApprovalRecordUncheckedUpdateWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutReviewRecordInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    approverId?: StringFieldUpdateOperationsInput | string
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogCreateManyUserInput = {
    id?: bigint | number
    action: string
    details?: string | null
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
  }

  export type BuildTaskCreateManyUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    buildType: $Enums.BranchType
    status?: $Enums.BuildStatus
    buildUrl?: string | null
    createdAt?: Date | string
  }

  export type MRRecordCreateManyUserInput = {
    id?: bigint | number
    ar_or_dts_Numbers?: MRRecordCreatear_or_dts_NumbersInput | string[]
    projectId: bigint | number
    description: string
    mrUrl: string
    mrType?: MRRecordCreatemrTypeInput | $Enums.BranchType[]
    selfTestResult: string
    problemType: $Enums.ProblemType
    impactFactors?: MRRecordCreateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: Date | string
    plannedReviewDate?: Date | string | null
    reviewStatus?: $Enums.ReviewStatus
    reviewType: string
  }

  export type ProjectCreateManyOwnerInput = {
    id?: bigint | number
    name: string
    description?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ReviewRecordCreateManyUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    branchId?: bigint | number | null
    status?: $Enums.ReviewStatus
    reviewTime?: Date | string | null
    content?: string | null
    createdAt?: Date | string
  }

  export type TestResultCreateManyUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    testType: $Enums.BranchType
    status?: $Enums.TestStatus
    testUrl?: string | null
    summary?: string | null
    createdAt?: Date | string
  }

  export type ReviewBranchCreateManyUserInput = {
    id?: bigint | number
    name: string
    type: $Enums.BranchType
    status?: $Enums.BranchStatus
    description?: string | null
    wikiUrl?: string | null
    createdAt?: Date | string
  }

  export type ApprovalRecordCreateManyUserInput = {
    id?: bigint | number
    mrRecordId: bigint | number
    reviewRecordId?: bigint | number | null
    status?: $Enums.ApprovalStatus
    comments?: string | null
    createdAt?: Date | string
  }

  export type AuditLogUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    action?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutBuildTaskNestedInput
  }

  export type BuildTaskUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BuildTaskUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    buildType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBuildStatusFieldUpdateOperationsInput | $Enums.BuildStatus
    buildUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MRRecordUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUpdateManyWithoutMRRecordNestedInput
    Project?: ProjectUpdateOneRequiredWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
    BuildTask?: BuildTaskUncheckedUpdateManyWithoutMRRecordNestedInput
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutMRRecordNestedInput
    TestResult?: TestResultUncheckedUpdateManyWithoutMRRecordNestedInput
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutMRRecordNestedInput
  }

  export type MRRecordUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    ar_or_dts_Numbers?: MRRecordUpdatear_or_dts_NumbersInput | string[]
    projectId?: BigIntFieldUpdateOperationsInput | bigint | number
    description?: StringFieldUpdateOperationsInput | string
    mrUrl?: StringFieldUpdateOperationsInput | string
    mrType?: MRRecordUpdatemrTypeInput | $Enums.BranchType[]
    selfTestResult?: StringFieldUpdateOperationsInput | string
    problemType?: EnumProblemTypeFieldUpdateOperationsInput | $Enums.ProblemType
    impactFactors?: MRRecordUpdateimpactFactorsInput | $Enums.ImpactFactor[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    plannedReviewDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    reviewStatus?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewType?: StringFieldUpdateOperationsInput | string
  }

  export type ProjectUpdateWithoutMembersInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateManyWithoutProjectNestedInput
    owner?: UserUpdateOneWithoutOwnedProjectsNestedInput
  }

  export type ProjectUncheckedUpdateWithoutMembersInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    ownerId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUncheckedUpdateManyWithoutProjectNestedInput
  }

  export type ProjectUncheckedUpdateManyWithoutMembersInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    ownerId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ProjectUpdateWithoutOwnerInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateManyWithoutProjectNestedInput
    members?: UserUpdateManyWithoutProjectsNestedInput
  }

  export type ProjectUncheckedUpdateWithoutOwnerInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUncheckedUpdateManyWithoutProjectNestedInput
    members?: UserUncheckedUpdateManyWithoutProjectsNestedInput
  }

  export type ProjectUncheckedUpdateManyWithoutOwnerInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewRecordUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutReviewRecordNestedInput
    ReviewBranch?: ReviewBranchUpdateOneWithoutReviewRecordNestedInput
    ApprovalRecord?: ApprovalRecordUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ApprovalRecord?: ApprovalRecordUncheckedUpdateManyWithoutReviewRecordNestedInput
  }

  export type ReviewRecordUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    branchId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    status?: EnumReviewStatusFieldUpdateOperationsInput | $Enums.ReviewStatus
    reviewTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    content?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutTestResultNestedInput
  }

  export type TestResultUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TestResultUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    testType?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumTestStatusFieldUpdateOperationsInput | $Enums.TestStatus
    testUrl?: NullableStringFieldUpdateOperationsInput | string | null
    summary?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReviewBranchUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewRecord?: ReviewRecordUpdateManyWithoutReviewBranchNestedInput
  }

  export type ReviewBranchUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ReviewRecord?: ReviewRecordUncheckedUpdateManyWithoutReviewBranchNestedInput
  }

  export type ReviewBranchUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    name?: StringFieldUpdateOperationsInput | string
    type?: EnumBranchTypeFieldUpdateOperationsInput | $Enums.BranchType
    status?: EnumBranchStatusFieldUpdateOperationsInput | $Enums.BranchStatus
    description?: NullableStringFieldUpdateOperationsInput | string | null
    wikiUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    MRRecord?: MRRecordUpdateOneRequiredWithoutApprovalRecordNestedInput
    ReviewRecord?: ReviewRecordUpdateOneWithoutApprovalRecordNestedInput
  }

  export type ApprovalRecordUncheckedUpdateWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ApprovalRecordUncheckedUpdateManyWithoutUserInput = {
    id?: BigIntFieldUpdateOperationsInput | bigint | number
    mrRecordId?: BigIntFieldUpdateOperationsInput | bigint | number
    reviewRecordId?: NullableBigIntFieldUpdateOperationsInput | bigint | number | null
    status?: EnumApprovalStatusFieldUpdateOperationsInput | $Enums.ApprovalStatus
    comments?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Aliases for legacy arg types
   */
    /**
     * @deprecated Use ReviewBranchCountOutputTypeDefaultArgs instead
     */
    export type ReviewBranchCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ReviewBranchCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use MRRecordCountOutputTypeDefaultArgs instead
     */
    export type MRRecordCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = MRRecordCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ProjectCountOutputTypeDefaultArgs instead
     */
    export type ProjectCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ProjectCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ReviewRecordCountOutputTypeDefaultArgs instead
     */
    export type ReviewRecordCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ReviewRecordCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use UserCountOutputTypeDefaultArgs instead
     */
    export type UserCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = UserCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ApprovalRecordDefaultArgs instead
     */
    export type ApprovalRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ApprovalRecordDefaultArgs<ExtArgs>
    /**
     * @deprecated Use AuditLogDefaultArgs instead
     */
    export type AuditLogArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = AuditLogDefaultArgs<ExtArgs>
    /**
     * @deprecated Use BuildTaskDefaultArgs instead
     */
    export type BuildTaskArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = BuildTaskDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ReviewBranchDefaultArgs instead
     */
    export type ReviewBranchArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ReviewBranchDefaultArgs<ExtArgs>
    /**
     * @deprecated Use MRRecordDefaultArgs instead
     */
    export type MRRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = MRRecordDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ProjectDefaultArgs instead
     */
    export type ProjectArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ProjectDefaultArgs<ExtArgs>
    /**
     * @deprecated Use ReviewRecordDefaultArgs instead
     */
    export type ReviewRecordArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = ReviewRecordDefaultArgs<ExtArgs>
    /**
     * @deprecated Use TestResultDefaultArgs instead
     */
    export type TestResultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = TestResultDefaultArgs<ExtArgs>
    /**
     * @deprecated Use UserDefaultArgs instead
     */
    export type UserArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = UserDefaultArgs<ExtArgs>

  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}