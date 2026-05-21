import { Controller, Get, Post, Put, Delete, Body, Param, UploadedFile, UseInterceptors, Query, ConflictException } from '@nestjs/common';
import { SyscallDetailService } from '../services/syscall-detail.service.js';
import { SyscallSupportService } from '../services/syscall-support.service.js';
import { SyscallCustomFieldService } from '../services/syscall-custom-field.service.js';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('syscall-detail')
export class SyscallDetailController {
  constructor(
    private syscallDetailService: SyscallDetailService,
    private syscallSupportService: SyscallSupportService,
    private customFieldService: SyscallCustomFieldService,
  ) {}

  @Get()
  async findAll(
    @Query('version') version?: string,
    @Query('architecture') architecture?: string,
  ) {
    return this.syscallDetailService.findAll(version, architecture);
  }

  @Get('statistics')
  async getStatistics(
    @Query('version') version?: string,
    @Query('architecture') architecture?: string,
  ) {
    return this.syscallDetailService.getStatistics(version, architecture);
  }

  @Get('custom-fields')
  async getCustomFields() {
    return this.customFieldService.findAll();
  }

  @Get('support/versions')
  async getVersions() {
    return this.syscallSupportService.findAllVersions();
  }

  @Get('support/architectures')
  async getArchitectures() {
    return this.syscallSupportService.findAllArchitectures();
  }

  @Get('support/comparison')
  async getSupportComparison(
    @Query('baseVersion') baseVersion: string,
    @Query('targetVersion') targetVersion: string,
    @Query('architecture') architecture: string,
  ) {
    return this.syscallDetailService.getSupportComparison(baseVersion, targetVersion, architecture);
  }

  @Get('by-name/:syscallName')
  async findBySyscallName(@Param('syscallName') syscallName: string) {
    return this.syscallDetailService.findBySyscallName(syscallName);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.syscallDetailService.findById(BigInt(id));
  }

  @Post()
  async create(@Body() body: {
    module: string;
    syscallId?: string;
    syscallName: string;
    parameter: string;
    parameterDesc?: string;
    parameterOption?: string;
    moduleOwner?: string;
  }) {
    try {
      return await this.syscallDetailService.create(body);
    } catch (error) {
      if (error.code === 'DUPLICATE_DATA') {
        throw new ConflictException({ message: error.message, code: 'DUPLICATE_DATA', existingId: error.existingId });
      }
      throw error;
    }
  }

  @Post('custom-fields')
  async createCustomField(@Body() body: {
    fieldName: string;
    fieldLabel: string;
    createdBy?: string;
  }) {
    return this.customFieldService.create(body);
  }

  @Post('custom-field-values')
  async upsertCustomFieldValue(@Body() body: {
    syscallDetailId: string;
    fieldId: string;
    version: string;
    architecture: string;
    value: string;
    updatedBy?: string;
  }) {
    return this.customFieldService.upsertValue({
      syscallDetailId: BigInt(body.syscallDetailId),
      fieldId: BigInt(body.fieldId),
      version: body.version,
      architecture: body.architecture,
      value: body.value,
      updatedBy: body.updatedBy,
    });
  }

  @Post('custom-field-values/batch')
  async batchUpsertCustomFieldValues(@Body() body: {
    items: Array<{
      syscallDetailId: string;
      fieldId: string;
      version: string;
      architecture: string;
      value: string;
      updatedBy?: string;
    }>;
  }) {
    const items = body.items.map(item => ({
      syscallDetailId: BigInt(item.syscallDetailId),
      fieldId: BigInt(item.fieldId),
      version: item.version,
      architecture: item.architecture,
      value: item.value,
      updatedBy: item.updatedBy,
    }));
    return this.customFieldService.batchUpsertValues(items);
  }

  @Post('batch-update')
  async batchUpdateDetail(@Body() body: {
    syscallDetailIds: string[];
    module?: string;
    moduleOwner?: string;
    updatedBy?: string;
  }) {
    const ids = body.syscallDetailIds.map(id => BigInt(id));
    return this.syscallDetailService.batchUpdateDetail(ids, {
      module: body.module,
      moduleOwner: body.moduleOwner,
      updatedBy: body.updatedBy,
    });
  }

  @Post('batch-delete')
  async batchDeleteDetail(@Body() body: {
    syscallDetailIds: string[];
  }) {
    const ids = body.syscallDetailIds.map(id => BigInt(id));
    return this.syscallDetailService.batchDeleteDetail(ids);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  async importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { version: string; architecture: string; updatedBy?: string },
  ) {
    if (!file) {
      return { error: '请上传文件' };
    }
    return this.syscallDetailService.importFromExcel(
      file.buffer,
      body.version,
      body.architecture,
      body.updatedBy,
    );
  }

  @Post('support')
  async createSupport(@Body() body: {
    syscallDetailId: string;
    version: string;
    architecture: string;
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    return this.syscallSupportService.upsert({
      syscallDetailId: BigInt(body.syscallDetailId),
      version: body.version,
      architecture: body.architecture,
      isSupported: body.isSupported,
      supportLevel: body.supportLevel,
      differenceDesc: body.differenceDesc,
      remark: body.remark,
      updatedBy: body.updatedBy,
    });
  }

  @Post('support/batch-update')
  async batchUpdateSupport(@Body() body: {
    syscallDetailIds: string[];
    version: string;
    architecture: string;
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    const results: Array<{ id: string; success: boolean; error?: string }> = [];
    for (const id of body.syscallDetailIds) {
      try {
        const existing = await this.syscallSupportService.findByDetailIdVersionAndArchitecture(
          BigInt(id),
          body.version,
          body.architecture,
        );
        if (existing) {
          const updateData: any = { updatedBy: body.updatedBy };
          if (body.isSupported !== undefined) updateData.isSupported = body.isSupported;
          if (body.supportLevel !== undefined) updateData.supportLevel = body.supportLevel;
          if (body.differenceDesc !== undefined) updateData.differenceDesc = body.differenceDesc;
          if (body.remark !== undefined) updateData.remark = body.remark;
          
          await this.syscallSupportService.update(
            BigInt(id),
            body.version,
            body.architecture,
            updateData,
          );
        } else {
          const createData: any = {
            syscallDetailId: BigInt(id),
            version: body.version,
            architecture: body.architecture,
            updatedBy: body.updatedBy,
          };
          if (body.isSupported !== undefined) createData.isSupported = body.isSupported;
          if (body.supportLevel !== undefined) createData.supportLevel = body.supportLevel;
          if (body.differenceDesc !== undefined) createData.differenceDesc = body.differenceDesc;
          if (body.remark !== undefined) createData.remark = body.remark;
          
          await this.syscallSupportService.create(createData);
        }
        results.push({ id, success: true });
      } catch (error) {
        results.push({ id, success: false, error: error.message });
      }
    }
    return { results };
  }

  @Put('support')
  async updateSupport(@Body() body: {
    syscallDetailId: string;
    version: string;
    architecture: string;
    isSupported?: boolean;
    supportLevel?: string;
    differenceDesc?: string;
    remark?: string;
    updatedBy?: string;
  }) {
    return this.syscallSupportService.update(
      BigInt(body.syscallDetailId),
      body.version,
      body.architecture,
      {
        isSupported: body.isSupported,
        supportLevel: body.supportLevel,
        differenceDesc: body.differenceDesc,
        remark: body.remark,
        updatedBy: body.updatedBy,
      },
    );
  }

  @Put('custom-fields/:id')
  async updateCustomField(@Param('id') id: string, @Body() body: {
    fieldLabel?: string;
  }) {
    return this.customFieldService.update(BigInt(id), body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: {
    module?: string;
    syscallId?: string;
    syscallName?: string;
    parameter?: string;
    parameterDesc?: string;
    parameterOption?: string;
    moduleOwner?: string;
    testCases?: string[];
    updatedBy?: string;
  }) {
    return this.syscallDetailService.update(BigInt(id), body);
  }

  @Delete('support')
  async deleteSupport(@Body() body: {
    syscallDetailId: string;
    version: string;
    architecture: string;
  }) {
    return this.syscallSupportService.delete(
      BigInt(body.syscallDetailId),
      body.version,
      body.architecture,
    );
  }

  @Delete('custom-fields/:id')
  async deleteCustomField(@Param('id') id: string) {
    return this.customFieldService.delete(BigInt(id));
  }

  @Delete('custom-field-values/:id')
  async deleteCustomFieldValue(@Param('id') id: string) {
    return this.customFieldService.deleteValue(BigInt(id));
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.syscallDetailService.delete(BigInt(id));
  }
}
