import { Controller, Get, Post, Put, Delete, Body, Param, UploadedFile, UseInterceptors, Query, ConflictException } from '@nestjs/common';
import { SyscallDetailService } from '../services/syscall-detail.service.js';
import { SyscallSupportService } from '../services/syscall-support.service.js';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('syscall-detail')
export class SyscallDetailController {
  constructor(
    private syscallDetailService: SyscallDetailService,
    private syscallSupportService: SyscallSupportService,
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

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.syscallDetailService.findById(BigInt(id));
  }

  @Get('by-name/:syscallName')
  async findBySyscallName(@Param('syscallName') syscallName: string) {
    return this.syscallDetailService.findBySyscallName(syscallName);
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

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.syscallDetailService.delete(BigInt(id));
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
}
