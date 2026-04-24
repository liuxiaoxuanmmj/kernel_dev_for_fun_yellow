import { Controller, Get } from '@nestjs/common';
import { TestTypeService } from './test-type.service';

@Controller('test-types')
export class TestTypeController {
  constructor(private readonly testTypeService: TestTypeService) {}

  @Get('hierarchy')
  async getHierarchy() {
    return this.testTypeService.getHierarchy();
  }

  @Get('categories')
  async getCategories() {
    return this.testTypeService.getCategories();
  }

  @Get('sub-categories')
  async getSubCategories() {
    return this.testTypeService.getSubCategories();
  }
}
