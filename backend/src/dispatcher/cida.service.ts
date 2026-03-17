import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosResponse } from 'axios';

interface CidaData {
  uri: string;
  name: string;
  fields: string[];
  maps: Record<string, string>;
}

class CidaTestItemData implements CidaData {
  static key: string = "TestItem";
  uri: string = "";
  name: string = "";
  mode: string = "";
  fields: string[] = ["resourceGroup", "simulateComponent"];
  maps: Record<string, string> = {
    "resourceGroup": "name",
    "simulateComponent": "mode"
  };

  constructor(data: Partial<CidaTestItemData> = {}) {
    // 先设置默认值
    Object.assign(this, data);
    
    // 然后使用maps属性进行字段映射
    if (data) {
      for (const [apiField, classField] of Object.entries(this.maps)) {
        if (data[apiField] !== undefined) {
          this[classField] = data[apiField];
        }
      }
    }
  }

  normalize(): Record<string, any> {
    const normalized: Record<string, any> = {};
    for (const key of Object.keys(this.maps)) {
      if (this[key]) {
        normalized[this.maps[key]] = this[key];
      }
    }
    return normalized;
  }

  toString(): string {
    return JSON.stringify(this.normalize());
  }
}

class CidaTestCaseData implements CidaData {
  static key: string = "TestCase";
  uri: string = "";
  suite: CidaTestItemData = new CidaTestItemData();
  name: string = "";
  level: string = "";
  paras: string = "";
  depend: string = "";
  timeout: string = "";
  location: string = "";
  testside: string = "";
  version: string = "";
  plat: string = "";
  auto: boolean = false;
  execplat: string = "";
  owner: string = "";
  fields: string[] = [
      "testcaseProject", "envtype", "Number", "EX_CaseOwner", "rank", 
      "applyProduct", "EX_ExecutionLocation", "AutoType", "exeplatform", 
      "EX_CaseDependence", "EX_CaseParameters", "EX_CaseOwner", "WorkLoad", 
      "applyVersion", "mapRestrict"
    ];
  maps: Record<string, string> = {
    "testcaseProject": "testcaseProject",
    "envtype": "envtype",
    "Number": "name",
    "rank": "level",
    "applyProduct": "plat",
    "EX_ExecutionLocation": "testside",
    "AutoType": "auto",
    "exeplatform": "execplat",
    "EX_CaseDependence": "depend",
    "EX_CaseParameters": "paras",
    "EX_CaseOwner": "owner",
    "WorkLoad": "timeout",
    "applyVersion": "version",
    "mapRestrict": "location",
  };

  constructor(data: Partial<CidaTestCaseData> = {}) {
    // 先设置默认值
    Object.assign(this, data);
    
    // 确保suite属性是一个CidaTestItemData对象
    if (data.suite && typeof data.suite === 'object') {
      this.suite = new CidaTestItemData(data.suite);
    }
    
    // 然后使用maps属性进行字段映射
    if (data) {
      for (const [apiField, classField] of Object.entries(this.maps)) {
        if (data[apiField] !== undefined) {
          this[classField] = data[apiField];
        }
      }
    }
    
    this.postInit();
  }

  private postInit() {
    this.level = this.level === "6" ? "0" : this.level;
    this.auto = String(this.auto) === "1";
    this.name = this.name.split("|")[0].trim();
  }

  normalize(): Record<string, any> {
    const normalized: Record<string, any> = {};
    for (const key of Object.keys(this.maps)) {
      if (this[key]) {
        normalized[this.maps[key]] = this[key];
      }
    }
    return normalized;
  }

  toString(): string {
    return JSON.stringify(this.normalize());
  }
}

@Injectable()
export class CidaService {
  private readonly logger = new Logger(CidaService.name);
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;
  private readonly cidaUrl: string;
  private conc: number = 200;

  constructor(private readonly configService: ConfigService) {
    // 从配置中读取CIDA API配置
    this.baseUrl = this.configService.get<string>(
      'CIDA_API_BASE_URL',
      'http://localhost:8080',
    );
    const headersConfig = this.configService.get<string>(
      'CIDA_API_HEADERS',
      '',
    );
    this.cidaUrl = this.configService.get<string>(
      'CIDA_API_SCOPE_URL',
      '/v0/resources/scope',
    );

    // 解析请求头
    this.headers = {};
    headersConfig.split(',').forEach((header) => {
      const [key, value] = header.split(':');
      if (key && value) {
        this.headers[key.trim()] = value.trim();
      }
    });
  }

  private async __getUriByScope(key: string="TestCase"): Promise<string[]> {
    const body = {
      "scope": this.cidaUrl,
      "resType": key,
    };
    try {
      this.logger.log(`正在从CIDA获取 ${key} 类型的URI列表...`);
      this.logger.log(`请求URL: ${this.baseUrl}v0/resources/scope`);
      this.logger.log(`请求参数: ${JSON.stringify(body)}`);
      
      const response: AxiosResponse = await axios.post(
        `${this.baseUrl}v0/resources/scope`,
        body,
        { headers: this.headers, proxy: false }
      );
      
      this.logger.log(`获取URI列表响应状态: ${response.data.status}`);
      
      if (response.data.status !== "ok") {
        throw new Error(`Failed to get URIs by scope ${key}: ${JSON.stringify(response.data)}`);
      }
      
      const uris = response.data.result.value;
      this.logger.log(`成功获取到 ${uris.length} 个 ${key} 类型的URI`);
      return uris;
    } catch (error) {
      console.error(`获取 ${key} 类型的URI列表失败:`, error);
      console.error(`错误堆栈:`, error.stack);
      throw new Error(`Failed to get URIs by scope ${key}: ${error.message}`);
    }
  }

  private async __getCidaInfo(ulist: string[], fields: string[]): Promise<Record<string, any>[]> {
    const body = {
      paths: ulist,
      fields: fields,
    };

    try {
      this.logger.log(`正在批量获取CIDA信息，请求 ${ulist.length} 个URI`);
      this.logger.log(`请求URL: ${this.baseUrl}v1/resources/batch`);
      this.logger.log(`请求字段: ${fields.join(', ')}`);
      
      const response: AxiosResponse = await axios.post(
        `${this.baseUrl}v1/resources/batch`,
        body,
        { headers: this.headers, proxy: false }
      );
      
      this.logger.log(`批量获取CIDA信息响应状态: ${response.data.status}`);
      
      if (response.data.status !== "ok") {
        throw new Error(`Failed to get CIDA info: ${JSON.stringify(response.data)}`);
      }
      
      const result = response.data.result.value;
      this.logger.log(`成功获取到 ${result.length} 条CIDA信息`);
      return result;
    } catch (error) {
      console.error(`批量获取CIDA信息失败:`, error);
      console.error(`错误堆栈:`, error.stack);
      throw new Error(`Failed to get CIDA info: ${error.message}`);
    }
  }
  
  private linkUriSuite(reference: Record<string, CidaTestItemData>, uri: string): CidaTestItemData {
    if (uri === "/") {
      return new CidaTestItemData();
    }
    return reference[uri] || this.linkUriSuite(reference, `${uri.split("/").slice(0, -2).join("/")}/`);
  }
  
  async getTestCaseInfo(): Promise<CidaTestCaseData[]> {
    try {
      this.logger.log('开始获取CIDA测试用例信息...');
      
      const get_cida_data = async <T extends CidaTestCaseData | CidaTestItemData>(
        cls: new (...args: any[]) => T
      ): Promise<T[]> => {
        this.logger.log(`正在获取 ${(cls as any).key} 类型的数据...`);
        
        const ulist = await this.__getUriByScope((cls as any).key);
        this.logger.log(`将 ${ulist.length} 个URI分成 ${Math.ceil(ulist.length / this.conc)} 批处理，每批 ${this.conc} 个`);
        
        const batches = Array.from({ length: Math.ceil(ulist.length / this.conc) }, (_, i) => 
          ulist.slice(i * this.conc, (i + 1) * this.conc));
        
        const fetchBatch = async (batch: string[]): Promise<Record<string, any>> => {
          // 创建一个临时实例来获取 fields 属性
          const tempInstance = new cls();
          return await this.__getCidaInfo(batch, tempInstance.fields);
        };
        
        // 使用Promise.all分批并发处理，保持10个并发限制
        const batchResults: Record<string, any>[] = [];
        const concurrencyLimit = 10;
        
        this.logger.log(`使用 ${concurrencyLimit} 个并发请求处理批次`);
        
        for (let i = 0; i < batches.length; i += concurrencyLimit) {
          const batchGroup = batches.slice(i, i + concurrencyLimit);
          this.logger.log(`处理第 ${Math.floor(i/concurrencyLimit) + 1} 组批次，共 ${batchGroup.length} 个批次`);
          
          const groupResults = await Promise.all(
            batchGroup.map(fetchBatch)
          );
          batchResults.push(...groupResults);
        }
        
        const allResults = batchResults.flat();
        this.logger.log(`成功获取 ${allResults.length} 条 ${(cls as any).key} 类型的数据`);

        return allResults.map(meta => new cls(meta));
      };

      this.logger.log('正在获取测试套件数据...');
      const testsuites = (await get_cida_data(CidaTestItemData)).filter(c => c.name);
      this.logger.log(`成功获取 ${testsuites.length} 个测试套件`);
      // 字段映射完成后再打印测试套件名称
      testsuites.forEach((resource, index) => {
        // 每隔10个用例打印一次字段值
        if (index % 10 === 0) {
          this.logger.log(`测试套件 ${index + 1} 字段值:`);
          this.logger.log(`  name: "${resource.name}"`);
        }
      });
      
      this.logger.log('正在获取测试用例数据...');
      const testcases = await get_cida_data(CidaTestCaseData);
      this.logger.log(`成功获取 ${testcases.length} 个测试用例`);

      this.logger.log('正在关联测试用例与测试套件...');
      const suiteMap = Object.fromEntries(testsuites.map(s => [s.uri, s]));
      for (const testcase of testcases) {
        testcase.suite = this.linkUriSuite(suiteMap, testcase.uri);
      }
      
      const filteredTestcases = testcases.filter(tc => tc.suite && tc.suite.name);
      this.logger.log(`关联完成，过滤后剩余 ${filteredTestcases.length} 个测试用例`);
      
      return filteredTestcases;
    } catch (error) {
      console.error('获取CIDA测试用例信息失败:', error);
      console.error('错误堆栈:', error.stack);
      throw error;
    }
  }
}
