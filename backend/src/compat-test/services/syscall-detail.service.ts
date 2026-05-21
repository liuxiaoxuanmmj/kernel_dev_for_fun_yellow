import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class SyscallDetailService {
  constructor(private prisma: PrismaService) {}

  async findAll(version?: string, architecture?: string) {
    const includeSupport = version && architecture;

    return this.prisma.syscallDetail.findMany({
      include: {
        ...(includeSupport ? {
          syscallSupport: {
            where: {
              version,
              architecture,
            },
          },
        } : { syscallSupport: true }),
        customFieldValues: {
          where: includeSupport ? {
            version,
            architecture,
          } : undefined,
          include: {
            field: true,
          },
        },
      },
      orderBy: [
        { module: 'asc' },
        { syscallName: 'asc' },
        { parameter: 'asc' },
      ],
    });
  }

  async findById(id: bigint) {
    return this.prisma.syscallDetail.findUnique({
      where: { id },
      include: {
        syscallSupport: true,
      },
    });
  }

  async findBySyscallName(syscallName: string) {
    return this.prisma.syscallDetail.findMany({
      where: { syscallName },
      orderBy: [{ parameter: 'asc' }],
    });
  }

  async checkDuplicate(syscallName: string, parameter: string, parameterOption?: string) {
    return this.prisma.syscallDetail.findFirst({
      where: {
        syscallName,
        parameter,
        ...(parameterOption ? { parameterOption } : { parameterOption: null }),
      },
    });
  }

  async create(data: {
    module: string;
    syscallId?: string;
    syscallName: string;
    parameter: string;
    parameterDesc?: string;
    parameterOption?: string;
    moduleOwner?: string;
    testCases?: string[];
  }) {
    const existing = await this.checkDuplicate(data.syscallName, data.parameter, data.parameterOption);
    if (existing) {
      const error: any = new Error('重复数据');
      error.statusCode = 409;
      error.code = 'DUPLICATE_DATA';
      error.existingId = existing.id.toString();
      throw error;
    }

    return this.prisma.syscallDetail.create({
      data: {
        module: data.module,
        syscallId: data.syscallId,
        syscallName: data.syscallName,
        parameter: data.parameter,
        parameterDesc: data.parameterDesc,
        parameterOption: data.parameterOption,
        moduleOwner: data.moduleOwner,
        testCases: data.testCases || [],
      },
    });
  }

  async update(id: bigint, data: {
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
    const updateData: any = {};
    
    if (data.module !== undefined) updateData.module = data.module;
    if (data.syscallId !== undefined) updateData.syscallId = data.syscallId;
    if (data.syscallName !== undefined) updateData.syscallName = data.syscallName;
    if (data.parameter !== undefined) updateData.parameter = data.parameter;
    if (data.parameterDesc !== undefined) updateData.parameterDesc = data.parameterDesc;
    if (data.parameterOption !== undefined) updateData.parameterOption = data.parameterOption;
    if (data.moduleOwner !== undefined) updateData.moduleOwner = data.moduleOwner;
    if (data.testCases !== undefined) updateData.testCases = data.testCases;
    if (data.updatedBy !== undefined) updateData.updatedBy = data.updatedBy;

    return this.prisma.syscallDetail.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(id: bigint) {
    return this.prisma.syscallDetail.delete({
      where: { id },
    });
  }

  async batchUpdateDetail(ids: bigint[], data: {
    module?: string;
    moduleOwner?: string;
    testCases?: string[];
    updatedBy?: string;
  }) {
    const updateData: any = {};
    if (data.module !== undefined) updateData.module = data.module;
    if (data.moduleOwner !== undefined) updateData.moduleOwner = data.moduleOwner;
    if (data.testCases !== undefined) updateData.testCases = data.testCases;
    if (data.updatedBy !== undefined) updateData.updatedBy = data.updatedBy;

    const result = await this.prisma.syscallDetail.updateMany({
      where: {
        id: {
          in: ids,
        },
      },
      data: updateData,
    });
    return { updatedCount: result.count };
  }

  async batchDeleteDetail(ids: bigint[]) {
    await this.prisma.syscallSupport.deleteMany({
      where: {
        syscallDetailId: {
          in: ids,
        },
      },
    });

    const result = await this.prisma.syscallDetail.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });
    return { deletedCount: result.count };
  }

  async getStatistics(version?: string, architecture?: string) {
    const whereClause = version && architecture
      ? {
          syscallSupport: {
            some: {
              version,
              architecture,
            },
          },
        }
      : {};

    const totalCount = await this.prisma.syscallDetail.count();

    const supportCountInVersion = await this.prisma.syscallSupport.count({
      where: {
        ...(version && architecture ? { version, architecture } : {}),
      },
    });

    const notSupportedCount = totalCount - supportCountInVersion;

    const consistentCount = await this.prisma.syscallSupport.count({
      where: {
        ...(version && architecture ? { version, architecture } : {}),
        supportLevel: 'CONSISTENT',
      },
    });

    const differentCount = await this.prisma.syscallSupport.count({
      where: {
        ...(version && architecture ? { version, architecture } : {}),
        supportLevel: 'DIFFERENT',
      },
    });

    const unsupportedCount = await this.prisma.syscallSupport.count({
      where: {
        ...(version && architecture ? { version, architecture } : {}),
        supportLevel: 'UNSUPPORTED',
      },
    });

    const moduleStatistics = await this.prisma.syscallDetail.groupBy({
      by: ['module'],
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
    });

    const formattedModuleStats = moduleStatistics.map((item) => ({
      name: item.module || '未分类',
      value: item._count.id,
    }));

    return {
      totalCount,
      consistentCount,
      differentCount,
      unsupportedCount,
      notSupportedCount,
      moduleStatistics: formattedModuleStats,
    };
  }

  async getSupportComparison(baseVersion: string, targetVersion: string, architecture: string) {
    const baseSupport = await this.prisma.syscallSupport.findMany({
      where: { version: baseVersion, architecture },
      select: { syscallDetailId: true, supportLevel: true },
    });

    const targetSupport = await this.prisma.syscallSupport.findMany({
      where: { version: targetVersion, architecture },
      select: { syscallDetailId: true, supportLevel: true },
    });

    const baseMap = new Map(baseSupport.map(s => [s.syscallDetailId.toString(), s.supportLevel]));
    const targetMap = new Map(targetSupport.map(s => [s.syscallDetailId.toString(), s.supportLevel]));

    const allDetailIds = new Set([...baseMap.keys(), ...targetMap.keys()]);

    const comparisonResult = {
      totalCount: allDetailIds.size,
      baseVersion,
      targetVersion,
      architecture,
      baseStats: {
        consistent: 0,
        different: 0,
        unsupported: 0,
      },
      targetStats: {
        consistent: 0,
        different: 0,
        unsupported: 0,
      },
      diff: {
        improved: 0,
        regressed: 0,
        same: 0,
      },
      details: [] as Array<{
        syscallDetailId: string;
        baseLevel: string;
        targetLevel: string;
        change: 'improved' | 'regressed' | 'same';
      }>,
    };

    for (const id of allDetailIds) {
      const baseLevel = baseMap.get(id) || 'UNSUPPORTED';
      const targetLevel = targetMap.get(id) || 'UNSUPPORTED';

      comparisonResult.baseStats[baseLevel.toLowerCase() as keyof typeof comparisonResult.baseStats]++;
      comparisonResult.targetStats[targetLevel.toLowerCase() as keyof typeof comparisonResult.targetStats]++;

      let change: 'improved' | 'regressed' | 'same' = 'same';
      const levelOrder = { UNSUPPORTED: 0, DIFFERENT: 1, CONSISTENT: 2 };
      
      if (levelOrder[targetLevel as keyof typeof levelOrder] > levelOrder[baseLevel as keyof typeof levelOrder]) {
        change = 'improved';
        comparisonResult.diff.improved++;
      } else if (levelOrder[targetLevel as keyof typeof levelOrder] < levelOrder[baseLevel as keyof typeof levelOrder]) {
        change = 'regressed';
        comparisonResult.diff.regressed++;
      } else {
        comparisonResult.diff.same++;
      }

      comparisonResult.details.push({
        syscallDetailId: id,
        baseLevel,
        targetLevel,
        change,
      });
    }

    return comparisonResult;
  }

  async importFromExcel(fileBuffer: Buffer, version: string, architecture: string, updatedBy: string = 'admin') {
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][];

    if (jsonData.length < 2) {
      return { imported: 0, skipped: 0, updated: 0 };
    }

    const headerRow = jsonData[0] as string[];
    const colIndexMap: Record<string, number> = {};
    
    headerRow.forEach((header, index) => {
      if (header && typeof header === 'string') {
        colIndexMap[header.trim()] = index;
      }
    });

    const customFields = await this.prisma.syscallCustomField.findMany({
      orderBy: { id: 'asc' },
    });

    const customFieldMap = new Map<string, bigint>();
    customFields.forEach(f => {
      customFieldMap.set(f.fieldName, f.id);
      customFieldMap.set(f.fieldLabel, f.id);
    });

    const getCellValue = (row: any[], possibleHeaders: string[]): any => {
      for (const header of possibleHeaders) {
        const index = colIndexMap[header];
        if (index !== undefined && row[index] !== undefined) {
          return row[index];
        }
      }
      return undefined;
    };

    let imported = 0;
    let skipped = 0;
    let updated = 0;
    const skippedRows: Array<{ rowNumber: number; reason: string; data: Record<string, any> }> = [];

    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      const rowNumber = i + 1;
      
      const module = getCellValue(row, ['模块', 'module'])?.toString().trim();
      const syscallName = getCellValue(row, ['系统调用', 'syscall', 'syscallName'])?.toString().trim();
      const parameter = getCellValue(row, ['参数', 'parameter'])?.toString().trim();

      if (!module || !syscallName || !parameter) {
        const reasonParts: string[] = [];
        if (!module) reasonParts.push('模块为空');
        if (!syscallName) reasonParts.push('系统调用为空');
        if (!parameter) reasonParts.push('参数为空');
        
        skippedRows.push({
          rowNumber,
          reason: reasonParts.join('；'),
          data: {
            module: module || '',
            syscallName: syscallName || '',
            parameter: parameter || '',
            syscallId: getCellValue(row, ['系统调用号', 'syscallId', 'syscall_id'])?.toString().trim() || '',
            moduleOwner: getCellValue(row, ['模块Owner', 'moduleOwner', '负责人'])?.toString().trim() || '',
          },
        });
        skipped++;
        continue;
      }

      const syscallId = getCellValue(row, ['系统调用号', 'syscallId', 'syscall_id'])?.toString().trim() || undefined;
      const parameterDesc = getCellValue(row, ['参数说明', 'parameterDesc'])?.toString().trim() || undefined;
      const parameterOption = getCellValue(row, ['参数选项', 'parameterOption'])?.toString().trim() || undefined;
      const moduleOwner = getCellValue(row, ['模块Owner', 'moduleOwner', '负责人'])?.toString().trim() || undefined;
      
      const testCasesStr = getCellValue(row, ['测试用例', 'testCases'])?.toString().trim() || '';
      let testCases: string[] = [];
      if (testCasesStr) {
        testCases = testCasesStr.split('\n').map(line => line.trim()).filter(line => line.length > 0);
      }

      const isSupportedText = getCellValue(row, ['是否支持', 'isSupported'])?.toString().trim();
      let isSupported: boolean | undefined = undefined;
      if (isSupportedText === '是' || isSupportedText === 'yes' || isSupportedText === 'true' || isSupportedText === '1') {
        isSupported = true;
      } else if (isSupportedText === '否' || isSupportedText === 'no' || isSupportedText === 'false' || isSupportedText === '0') {
        isSupported = false;
      }

      const supportLevelText = getCellValue(row, ['支持程度', 'supportLevel'])?.toString().trim();
      let supportLevel: string | undefined = undefined;
      if (supportLevelText && (supportLevelText === '与linux一致' || supportLevelText.includes('一致'))) {
        supportLevel = 'CONSISTENT';
      } else if (supportLevelText && (supportLevelText === '与linux有差异' || supportLevelText.includes('差异'))) {
        supportLevel = 'DIFFERENT';
      } else if (supportLevelText && (supportLevelText === '不支持')) {
        supportLevel = 'UNSUPPORTED';
      }

      const differenceDesc = getCellValue(row, ['差异描述', 'differenceDesc'])?.toString().trim() || undefined;
      const remark = getCellValue(row, ['备注', 'remark'])?.toString().trim() || undefined;

      const customFieldValues: Array<{ fieldId: bigint; value: string }> = [];
      for (const field of customFields) {
        const cellValue = getCellValue(row, [field.fieldLabel, field.fieldName])?.toString().trim();
        if (cellValue) {
          customFieldValues.push({ fieldId: field.id, value: cellValue });
        }
      }

      try {
        const existingDetail = await this.checkDuplicate(syscallName, parameter, parameterOption);

        if (existingDetail) {
          if (customFieldValues.length > 0) {
            for (const cfv of customFieldValues) {
              await this.prisma.syscallCustomFieldValue.upsert({
                where: {
                  syscallDetailId_fieldId_version_architecture: {
                    syscallDetailId: existingDetail.id,
                    fieldId: cfv.fieldId,
                    version,
                    architecture,
                  },
                },
                create: {
                  syscallDetailId: existingDetail.id,
                  fieldId: cfv.fieldId,
                  version,
                  architecture,
                  value: cfv.value,
                  updatedBy,
                },
                update: {
                  value: cfv.value,
                  updatedBy,
                },
              });
            }
          }
          skippedRows.push({
            rowNumber,
            reason: '重复数据：系统调用、参数、参数选项三者一致（扩展字段值已更新）',
            data: {
              module,
              syscallName,
              parameter,
              parameterOption: parameterOption || '',
              syscallId: syscallId || '',
              moduleOwner: moduleOwner || '',
            },
          });
          skipped++;
          continue;
        }

        const newDetail = await this.prisma.syscallDetail.create({
          data: {
            module,
            syscallId,
            syscallName,
            parameter,
            parameterDesc,
            parameterOption,
            moduleOwner,
            testCases: testCases.length > 0 ? testCases : undefined,
          },
        });

        const hasSupportData = isSupported !== undefined || supportLevel !== undefined || differenceDesc !== undefined || remark !== undefined;

        if (hasSupportData) {
          await this.prisma.syscallSupport.create({
            data: {
              syscallDetailId: newDetail.id,
              version,
              architecture,
              isSupported,
              supportLevel: supportLevel as any,
              differenceDesc,
              remark,
              updatedBy,
            },
          });
        }

        if (customFieldValues.length > 0) {
          await this.prisma.syscallCustomFieldValue.createMany({
            data: customFieldValues.map(cfv => ({
              syscallDetailId: newDetail.id,
              fieldId: cfv.fieldId,
              version,
              architecture,
              value: cfv.value,
              updatedBy,
            })),
          });
        }

        imported++;
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('重复数据')) {
          throw error;
        }
        skippedRows.push({
          rowNumber,
          reason: `导入失败: ${error instanceof Error ? error.message : '未知错误'}`,
          data: {
            module,
            syscallName,
            parameter,
            syscallId: syscallId || '',
            moduleOwner: moduleOwner || '',
          },
        });
        skipped++;
      }
    }

    return { imported, skipped, updated, skippedRows };
  }
}
