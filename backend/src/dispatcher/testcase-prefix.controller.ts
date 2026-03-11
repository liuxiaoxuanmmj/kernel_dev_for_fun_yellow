import { Controller, Get, Query } from '@nestjs/common';
import { TestcaseService } from './testcase.service';

@Controller('testcase-prefixes')
export class TestcasePrefixController {
  constructor(private readonly testcaseService: TestcaseService) {}

  // 获取测试用例前缀列表
  @Get()
  @Get('/')
  async getTestcasePrefixes(@Query('filter') filter?: string) {
    return this.testcaseService.getPrefixes(filter);
  }
}
