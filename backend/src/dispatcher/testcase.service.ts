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

  // 创建测试用例
  async create(data: any): Promise<any> {
    // 处理字段映射，确保使用正确的字段名
    const processedData = {
      name: data.name,
      suiteName: data.suiteName || data.suite_name,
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

  // 获取测试用例列表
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

  // 获取单个测试用例
  async findOne(id: number): Promise<any | null> {
    return this.prisma.testCase.findUnique({ where: { id } });
  }

  // 更新测试用例
  async update(id: number, data: any): Promise<any> {
    return this.prisma.testCase.update({ where: { id }, data: data });
  }

  // 删除测试用例
  async delete(id: number): Promise<any> {
    return this.prisma.testCase.delete({ where: { id } });
  }

  // 获取前缀列表
  async getPrefixes(filter?: string): Promise<{ prefixes: { name: string; suite_count: number; case_count: number }[]; total: number }> {
    this.logger.log(`开始获取测试用例前缀列表，filter: ${filter || '无'}`);
    
    // 验证filter是否在TestType枚举内
    if (filter && !Object.values(TestType).includes(filter as TestType)) {
      throw new Error(`Invalid test type: ${filter}. Valid types are: ${Object.values(TestType).join(', ')}`);
    }
    
    // 构建查询条件
    const sql_where = filter ? { testType: filter as TestType } : {};
    this.logger.log(`查询条件: ${JSON.stringify(sql_where)}`);
    
    // 从测试用例中提取 suiteName 字段
    this.logger.log('正在查询测试用例的 suiteName 字段...');
    const testcases = await this.prisma.testCase.findMany({
      select: { suiteName: true },
      where: sql_where,
    });
    this.logger.log(`查询到 ${testcases.length} 条测试用例记录`);

    // 提取唯一的前缀
    this.logger.log('正在提取唯一的前缀...');
    const prefixSet = new Set<string>();
    const prefixSuiteMap = new Map<string, Set<string>>();
    
    testcases.forEach((tc) => {
      if (tc.suiteName) {
        // 提取第一个斜杠之前的部分作为前缀
        const prefix = tc.suiteName.split('/')[0];
        if (prefix) {
          prefixSet.add(prefix);
          
          // 统计每个前缀下的套件数量
          if (!prefixSuiteMap.has(prefix)) {
            prefixSuiteMap.set(prefix, new Set<string>());
          }
          prefixSuiteMap.get(prefix)?.add(tc.suiteName);
        }
      }
    });
    
    // 构建前缀列表，包含套件数量和用例数量
    const prefixes = Array.from(prefixSet).map(prefix => {
      const suiteCount = prefixSuiteMap.get(prefix)?.size || 0;
      const caseCount = testcases.filter(tc => tc.suiteName?.startsWith(`${prefix}/`)).length;
      
      return {
        name: prefix,
        suite_count: suiteCount,
        case_count: caseCount
      };
    });
    
    this.logger.log(`成功提取 ${prefixes.length} 个唯一前缀: ${prefixes.map(p => p.name).join(', ')}`);
    
    return {
      prefixes,
      total: prefixes.length
    };
  }

  // 获取指定前缀下的套件列表
  async getSuitesByPrefix(prefix: string): Promise<{ prefix: string; suites: { name: string; case_count: number; cases: { id: number; name: string; level: string; owner: string }[] }[]; total: number }> {
    // 从所有测试用例中提取套件名称和详细信息
    const testcases = await this.prisma.testCase.findMany({
      select: {
        id: true,
        name: true,
        suiteName: true,
        level: true,
        owner: true
      },
    });

    // 提取指定前缀下的唯一套件名称
    const suiteMap = new Map<string, { id: number; name: string; level: string; owner: string }[]>();
    
    testcases.forEach((tc) => {
      if (tc.suiteName) {
        // 检查 suiteName 的前缀部分是否与传入的 prefix 匹配
        const suitePrefix = tc.suiteName.split('/')[0];
        if (suitePrefix === prefix) {
          if (!suiteMap.has(tc.suiteName)) {
            suiteMap.set(tc.suiteName, []);
          }
          suiteMap.get(tc.suiteName)?.push({
            id: Number(tc.id),
            name: tc.name,
            level: tc.level || '',
            owner: tc.owner || ''
          });
        }
      }
    });
    
    // 构建套件列表
    const suites = Array.from(suiteMap.entries()).map(([suiteName, cases]) => ({
      name: suiteName,
      case_count: cases.length,
      cases
    }));
    
    return {
      prefix,
      suites,
      total: suites.length
    };
  }

  // 从CIDA同步用例
  async syncFromCIDA(): Promise<{
    success: boolean;
    message: string;
    synced_count: number;
    created_count: number;
    updated_count: number;
  }> {
    try {
      this.logger.log('开始从CIDA同步测试用例...');
      
      // 从CIDA获取测试用例数据（包含套件关联）
      this.logger.log('正在从CIDA获取测试用例数据...');
      const cidaTestcasesData = await this.cidaService.getTestCaseInfo();
      this.logger.log(`成功获取到 ${cidaTestcasesData.length} 条测试用例数据`);

      // 字段映射和关联逻辑
      const cidaTestcases: any[] = [];
      
      // 处理用例
      this.logger.log('正在处理测试用例数据...');
      cidaTestcasesData.forEach((resource) => {
        // 字段映射
        const testcase = {
          name: resource.name || '',
          level: resource.level || '',
          auto: resource.auto || false,
          uri: resource.uri,
          suite: {
            name: resource.suite.name || ''
          },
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

      // 第四步：同步到本地数据库
      let createdCount = 0;
      let updatedCount = 0;
      
      if (cidaTestcases.length > 0) {
        // 构建用例名称和套件名称的组合键列表
        const caseKeys = cidaTestcases.map(tc => `${tc.name}-${tc.suite.name}`);
        
        // 查询本地已存在的用例（分批查询，每批1000个）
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
        
        // 构建已存在用例的键映射
        const existingCaseMap = new Map<string, boolean>();
        existingCases.forEach(case_ => {
          existingCaseMap.set(`${case_.name}-${case_.suiteName}`, true);
        });
        
        // 分离需要创建和更新的用例
        const casesToCreate: any[] = [];
        const casesToUpdate: any[] = [];
        
        this.logger.log('正在分离需要创建和更新的测试用例...');
        cidaTestcases.forEach(testcase => {
          const key = `${testcase.name}-${testcase.suite.name}`;
          if (existingCaseMap.has(key)) {
            // 已存在，需要更新
            casesToUpdate.push({
              name: testcase.name,
              suiteName: testcase.suite.name,
              level: testcase.level,
              auto: testcase.auto,
              location: testcase.location,
              timeout: testcase.timeout,
              owner: testcase.owner,
              description: testcase.description,
              cidaId: testcase.cidaId,
              commandArgs: testcase.commandArgs,
              syncAt: new Date()
            });
          } else {
            // 不存在，需要创建
            casesToCreate.push({
              name: testcase.name,
              suiteName: testcase.suite.name,
              level: testcase.level,
              auto: testcase.auto,
              location: testcase.location,
              timeout: testcase.timeout,
              owner: testcase.owner,
              description: testcase.description,
              cidaId: testcase.cidaId,
              commandArgs: testcase.commandArgs,
              syncAt: new Date(),
              testType: 'CIDA' // 默认测试类型
            });
          }
        });
        this.logger.log(`需要创建 ${casesToCreate.length} 条测试用例，需要更新 ${casesToUpdate.length} 条测试用例`);
        
        // 批量创建
        if (casesToCreate.length > 0) {
          this.logger.log(`正在批量创建 ${casesToCreate.length} 条测试用例...`);
          // 分批创建，每批50条
          const createBatchSize = 50;
          for (let i = 0; i < casesToCreate.length; i += createBatchSize) {
            const batch = casesToCreate.slice(i, i + createBatchSize);
            this.logger.log(`创建第 ${Math.floor(i/createBatchSize) + 1} 批测试用例，共 ${batch.length} 条`);
            await Promise.all(
              batch.map(async (case_) => {
                try {
                  await this.prisma.testCase.create({ data: case_ });
                } catch (error) {
                  // 检查是否是唯一性约束错误
                  if (error.code === 'P2002') {
                    console.warn(`跳过创建测试用例: ${case_.name} (${case_.suiteName})，已存在`);
                  } else {
                    console.error(`创建测试用例 ${case_.name} (${case_.suiteName}) 失败:`, error);
                    throw error; // 非唯一性错误仍然抛出
                  }
                }
              })
            );
          }
          createdCount = casesToCreate.length;
          this.logger.log(`成功创建 ${createdCount} 条测试用例`);
        }
        
        // 批量更新
        if (casesToUpdate.length > 0) {
          this.logger.log(`正在批量更新 ${casesToUpdate.length} 条测试用例...`);
          // 分批更新，每批50条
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
                      suiteName: case_.suite.name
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
      console.error('从CIDA同步测试用例失败:', error);
      console.error('错误堆栈:', error.stack);
      return {
        success: false,
        message: `Failed to sync from CIDA: ${error.message}`,
        synced_count: 0,
        created_count: 0,
        updated_count: 0
      };
    }
  }

  // 根据套件获取测试用例
  async getTestcasesBySuite(prefix: string, suite: string): Promise<any[]> {
    return this.prisma.testCase.findMany({
      where: {
        suiteName: suite,
      },
    });
  }
}
