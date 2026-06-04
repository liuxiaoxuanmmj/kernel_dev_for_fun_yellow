import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CidaService } from './cida.service';
import { TestType } from '../../generated/prisma/index.js';

@Injectable()
export class TestcaseService {
  private readonly logger = new Logger(TestcaseService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly cidaService: CidaService,
  ) {}

  private extractPrefix(suiteName: string): string {
    if (!suiteName) return '';
    return suiteName.split('/')[0] || '';
  }

  async create(data: any): Promise<any> {
    const suiteName = data.suiteName || data.suite_name;
    const prefix = this.extractPrefix(suiteName);
    
    const processedData = {
      name: data.name,
      suiteName,
      prefix,
      description: data.description,
      cidaId: data.cidaId,
      level: data.level,
      location: data.location,
      timeout: data.timeout,
      owner: data.owner,
      auto: data.auto,
      testType: data.testType || data.test_type,
      command: data.command,
      commandArgs: data.commandArgs || data.command_args,
    };
    return this.prisma.testCase.create({ data: processedData });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ testcases: any[]; total: number }> {
    const {
      skip = 0,
      take = 10,
      where = {},
      orderBy = { createdAt: 'desc' },
    } = params || {};

    const [testcases, total] = await Promise.all([
      this.prisma.testCase.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.testCase.count({ where }),
    ]);

    return { testcases, total };
  }

  async findOne(id: number): Promise<any | null> {
    return this.prisma.testCase.findUnique({ where: { id } });
  }

  async update(id: number, data: any): Promise<any> {
    const updateData = { ...data };
    if (data.suiteName || data.suite_name) {
      updateData.prefix = this.extractPrefix(data.suiteName || data.suite_name);
    }
    return this.prisma.testCase.update({ where: { id }, data: updateData });
  }

  async delete(id: number): Promise<any> {
    return this.prisma.testCase.delete({ where: { id } });
  }

  /**
   * 根据 prefix 推断 testType。
   * 当前 CIDA 同步为全量拉取，无法从 prefix 准确区分子类型，
   * 默认标记为 KERNEL_FUNC_MEMORY。
   * 后续改为按 testType 参数同步时，此方法可移除。
   */
  private inferTestTypeFromPrefix(prefix: string): string {
    return prefix
  }

  async getPrefixes(filter?: string): Promise<{ prefixes: { name: string; suite_count: number; case_count: number }[]; total: number }> {
    this.logger.log(`开始获取测试用例前缀列表，filter: ${filter || '无'}`);

    if (filter && !Object.values(TestType).includes(filter as TestType)) {
      throw new Error('Invalid test type');
    }

    const where = filter ? { testType: filter as TestType } : {};
    
    const prefixStats = await this.prisma.testCase.groupBy({
      by: ['prefix'],
      where,
      _count: {
        id: true,
      },
    });

    const suiteCountPromises = prefixStats.map(async (item) => {
      const suiteCount = await this.prisma.testCase.groupBy({
        by: ['suiteName'],
        where: { ...where, prefix: item.prefix },
        _count: { id: true },
      });
      return {
        name: item.prefix || '',
        suite_count: suiteCount.length,
        case_count: typeof item._count === 'object' ? item._count.id ?? 0 : 0,
      };
    });

    const prefixes = await Promise.all(suiteCountPromises);
    
    this.logger.log(`成功获取 ${prefixes.length} 个前缀`);
    
    return {
      prefixes,
      total: prefixes.length
    };
  }

  async getSuitesByPrefix(prefix: string): Promise<{ prefix: string; suites: { name: string; case_count: number }[]; total: number }> {
    this.logger.log(`获取前缀 ${prefix} 下的套件列表`);
    
    const suiteStats = await this.prisma.testCase.groupBy({
      by: ['suiteName'],
      where: { prefix },
      _count: {
        id: true,
      },
    });

    const suites = suiteStats.map((item) => ({
      name: item.suiteName,
      case_count: item._count.id,
    }));

    this.logger.log(`成功获取 ${suites.length} 个套件`);
    
    return {
      prefix,
      suites,
      total: suites.length
    };
  }

  async getCasesBySuite(suiteName: string): Promise<{ suite: string; cases: { id: number; name: string; level: string; owner: string }[]; total: number }> {
    this.logger.log(`获取套件 ${suiteName} 下的测试用例列表`);
    
    const cases = await this.prisma.testCase.findMany({
      where: { suiteName },
      select: {
        id: true,
        name: true,
        level: true,
        owner: true,
      },
    });

    const formattedCases = cases.map((c) => ({
      id: Number(c.id),
      name: c.name,
      level: c.level || '',
      owner: c.owner || '',
    }));

    this.logger.log(`成功获取 ${formattedCases.length} 个测试用例`);
    
    return {
      suite: suiteName,
      cases: formattedCases,
      total: formattedCases.length,
    };
  }

  async getCasesByScopes(scopes: { type: string; prefix?: string; suite?: string; caseId?: string }[]): Promise<{ cases: { id: number; name: string; suiteName: string; prefix: string }[]; total: number }> {
    this.logger.log(`批量获取选中范围的测试用例，共 ${scopes.length} 个范围`);
    
    const allCases: { id: number; name: string; suiteName: string; prefix: string }[] = [];
    const addedIds = new Set<number>();
    
    for (const scope of scopes) {
      let cases: { id: bigint; name: string; suiteName: string; prefix: string | null }[] = [];
      
      if (scope.type === 'prefix' && scope.prefix) {
        cases = await this.prisma.testCase.findMany({
          where: { prefix: scope.prefix },
          select: { id: true, name: true, suiteName: true, prefix: true },
        });
      } else if (scope.type === 'suite' && scope.suite) {
        cases = await this.prisma.testCase.findMany({
          where: { suiteName: scope.suite },
          select: { id: true, name: true, suiteName: true, prefix: true },
        });
      } else if (scope.type === 'case' && scope.caseId) {
        const caseData = await this.prisma.testCase.findUnique({
          where: { id: BigInt(scope.caseId) },
          select: { id: true, name: true, suiteName: true, prefix: true },
        });
        if (caseData) {
          cases = [caseData];
        }
      }
      
      for (const c of cases) {
        const id = Number(c.id);
        if (!addedIds.has(id)) {
          addedIds.add(id);
          allCases.push({
            id,
            name: c.name,
            suiteName: c.suiteName,
            prefix: c.prefix || '',
          });
        }
      }
    }
    
    this.logger.log(`批量获取完成，共 ${allCases.length} 个测试用例`);
    
    return {
      cases: allCases,
      total: allCases.length,
    };
  }

  async syncFromCIDA(): Promise<{
    success: boolean;
    message: string;
    synced_count: number;
    created_count: number;
    updated_count: number;
  }> {
    try {
      this.logger.log('开始从CIDA同步测试用例...');
      
      this.logger.log('正在从CIDA获取测试用例数据...');
      const cidaTestcasesData = await this.cidaService.getTestCaseInfo();
      this.logger.log(`成功获取到 ${cidaTestcasesData.length} 条测试用例数据`);

      const cidaTestcases: any[] = [];
      
      this.logger.log('正在处理测试用例数据...');
      cidaTestcasesData.forEach((resource) => {
        const suiteName = resource.suite.name || '';
        const prefix = this.extractPrefix(suiteName);
        
        const testcase = {
          name: resource.name || '',
          level: resource.level || '',
          auto: resource.auto || false,
          uri: resource.uri,
          suite: {
            name: suiteName,
          },
          prefix,
          location: resource.location || '',
          timeout: resource.timeout || '',
          owner: resource.owner || '',
          description: `CIDA Test Case: ${resource.name}`,
          cidaId: resource.uri || '',
          commandArgs: resource.paras || ''
        };
        
        cidaTestcases.push(testcase);
      });
      this.logger.log(`处理完成 ${cidaTestcases.length} 条测试用例`);

      let createdCount = 0;
      let updatedCount = 0;
      
      if (cidaTestcases.length > 0) {
        const caseKeys = cidaTestcases.map(tc => `${tc.name}-${tc.suite.name}`);
        
        this.logger.log('正在查询本地已存在的测试用例...');
        const batchSize = 1000;
        const existingCases: { name: string; suiteName: string }[] = [];
        
        for (let i = 0; i < cidaTestcases.length; i += batchSize) {
          const batch = cidaTestcases.slice(i, i + batchSize);
          this.logger.log(`查询第 ${Math.floor(i/batchSize) + 1} 批测试用例，共 ${batch.length} 个`);
          
          const batchResults = await this.prisma.testCase.findMany({
            where: {
              OR: batch.map(tc => ({
                name: tc.name,
                suiteName: tc.suite.name
              }))
            },
            select: {
              name: true,
              suiteName: true
            }
          });
          
          existingCases.push(...batchResults);
        }
        
        this.logger.log(`查询到 ${existingCases.length} 条已存在的测试用例`);
        
        const existingCaseMap = new Map<string, boolean>();
        existingCases.forEach(case_ => {
          existingCaseMap.set(`${case_.name}-${case_.suiteName}`, true);
        });
        
        const casesToCreate: any[] = [];
        const casesToUpdate: any[] = [];
        
        this.logger.log('正在分离需要创建和更新的测试用例...');
        cidaTestcases.forEach(testcase => {
          const key = `${testcase.name}-${testcase.suite.name}`;
          const commonData = {
            name: testcase.name,
            suiteName: testcase.suite.name,
            prefix: testcase.prefix,
            level: testcase.level,
            auto: testcase.auto,
            location: testcase.location,
            timeout: testcase.timeout,
            owner: testcase.owner,
            description: testcase.description,
            cidaId: testcase.cidaId,
            commandArgs: testcase.commandArgs,
            syncAt: new Date()
          };
          
          if (existingCaseMap.has(key)) {
            casesToUpdate.push({
              ...commonData,
              testType: this.inferTestTypeFromPrefix(testcase.prefix)
            });
          } else {
            casesToCreate.push({
              ...commonData,
              testType: this.inferTestTypeFromPrefix(testcase.prefix)
            });
          }
        });
        this.logger.log(`需要创建 ${casesToCreate.length} 条测试用例，需要更新 ${casesToUpdate.length} 条测试用例`);
        
        if (casesToCreate.length > 0) {
          this.logger.log(`正在批量创建 ${casesToCreate.length} 条测试用例...`);
          const createBatchSize = 50;
          for (let i = 0; i < casesToCreate.length; i += createBatchSize) {
            const batch = casesToCreate.slice(i, i + createBatchSize);
            this.logger.log(`创建第 ${Math.floor(i/createBatchSize) + 1} 批测试用例，共 ${batch.length} 条`);
            await Promise.all(
              batch.map(async (case_) => {
                try {
                  await this.prisma.testCase.create({ data: case_ });
                } catch (error) {
                  if (error.code === 'P2002') {
                    this.logger.warn(`跳过创建测试用例: ${case_.name} (${case_.suiteName})，已存在`);
                  } else {
                    this.logger.error(`创建测试用例 ${case_.name} (${case_.suiteName}) 失败: ${error.message}`);
                    throw error;
                  }
                }
              })
            );
          }
          createdCount = casesToCreate.length;
          this.logger.log(`成功创建 ${createdCount} 条测试用例`);
        }
        
        if (casesToUpdate.length > 0) {
          this.logger.log(`正在批量更新 ${casesToUpdate.length} 条测试用例...`);
          const updateBatchSize = 50;
          for (let i = 0; i < casesToUpdate.length; i += updateBatchSize) {
            const batch = casesToUpdate.slice(i, i + updateBatchSize);
            this.logger.log(`更新第 ${Math.floor(i/updateBatchSize) + 1} 批测试用例，共 ${batch.length} 条`);
            await Promise.all(
              batch.map(case_ => 
                this.prisma.testCase.update({
                  where: {
                    name_suiteName: {
                      name: case_.name,
                      suiteName: case_.suiteName
                    }
                  },
                  data: case_
                })
              )
            );
          }
          updatedCount = casesToUpdate.length;
          this.logger.log(`成功更新 ${updatedCount} 条测试用例`);
        }
      } else {
        this.logger.log('没有需要同步的测试用例');
      }
      
      const syncedCount = createdCount + updatedCount;
      this.logger.log(`CIDA同步完成，共同步 ${syncedCount} 条测试用例，其中新增 ${createdCount} 条，更新 ${updatedCount} 条`);
      
      return {
        success: true,
        message: `成功同步${syncedCount}条测试用例`,
        synced_count: syncedCount,
        created_count: createdCount,
        updated_count: updatedCount
      };
    } catch (error) {
      this.logger.error(`从CIDA同步测试用例失败: ${error.message}`);
      this.logger.error(`错误堆栈: ${error.stack}`);
      return {
        success: false,
        message: `Failed to sync from CIDA: ${error.message}`,
        synced_count: 0,
        created_count: 0,
        updated_count: 0
      };
    }
  }

  async getTestcasesBySuite(prefix: string, suite: string): Promise<any[]> {
    return this.prisma.testCase.findMany({
      where: {
        suiteName: suite,
      },
    });
  }

  async updateAllPrefixes(): Promise<{ updated: number }> {
    this.logger.log('开始更新所有测试用例的 prefix 字段...');
    
    const testcases = await this.prisma.testCase.findMany({
      where: { prefix: null },
      select: { id: true, suiteName: true },
    });

    this.logger.log(`找到 ${testcases.length} 条需要更新 prefix 的测试用例`);

    let updated = 0;
    const batchSize = 100;
    
    for (let i = 0; i < testcases.length; i += batchSize) {
      const batch = testcases.slice(i, i + batchSize);
      await Promise.all(
        batch.map(tc => 
          this.prisma.testCase.update({
            where: { id: tc.id },
            data: { prefix: this.extractPrefix(tc.suiteName) }
          })
        )
      );
      updated += batch.length;
      this.logger.log(`已更新 ${updated}/${testcases.length} 条记录`);
    }

    this.logger.log(`prefix 字段更新完成，共同步 ${updated} 条记录`);
    return { updated };
  }

  /**
   * 根据 name/suiteName/prefix 查询用例 ID
   * 用于 Robot 测试类型获取对应的用例 ID
   */
  async getTestcaseIdByName(name: string, suiteName: string, prefix: string): Promise<{ id: number | null }> {
    this.logger.log(`查询用例 ID: name=${name}, suiteName=${suiteName}, prefix=${prefix}`);
    
    const testcase = await this.prisma.testCase.findFirst({
      where: {
        name,
        suiteName,
        prefix,
      },
      select: { id: true },
    });

    if (testcase) {
      this.logger.log(`查询到用例 ID: ${testcase.id}`);
      return { id: Number(testcase.id) };
    } else {
      this.logger.warn(`未查询到用例: name=${name}, suiteName=${suiteName}, prefix=${prefix}`);
      return { id: null };
    }
  }

  async validateTestcaseList(testcaseNames: string[]): Promise<{ valid_cases: string[]; invalid_cases: string[] }> {
    if (!testcaseNames || testcaseNames.length === 0) {
      return { valid_cases: [], invalid_cases: [] };
    }

    const testcases = await this.prisma.testCase.findMany({
      where: {
        name: { in: testcaseNames },
      },
      select: { name: true },
    });

    const validNames = new Set(testcases.map(tc => tc.name));
    const valid_cases = testcaseNames.filter(name => validNames.has(name));
    const invalid_cases = testcaseNames.filter(name => !validNames.has(name));

    this.logger.log(`[validateTestcaseList] 总计 ${testcaseNames.length}, 有效 ${valid_cases.length}, 无效 ${invalid_cases.length}`);
    return { valid_cases, invalid_cases };
  }
}
