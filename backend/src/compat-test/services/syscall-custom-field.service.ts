import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class SyscallCustomFieldService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.syscallCustomField.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async findById(id: bigint) {
    const field = await this.prisma.syscallCustomField.findUnique({
      where: { id },
    });
    if (!field) {
      throw new NotFoundException(`Custom field with id ${id} not found`);
    }
    return field;
  }

  async findByFieldName(fieldName: string) {
    return this.prisma.syscallCustomField.findUnique({
      where: { fieldName },
    });
  }

  async create(data: {
    fieldName: string;
    fieldLabel: string;
    createdBy?: string;
  }) {
    const existing = await this.prisma.syscallCustomField.findUnique({
      where: { fieldName: data.fieldName },
    });
    if (existing) {
      throw new ConflictException(`Field name "${data.fieldName}" already exists`);
    }

    return this.prisma.syscallCustomField.create({
      data: {
        fieldName: data.fieldName,
        fieldLabel: data.fieldLabel,
        createdBy: data.createdBy,
      },
    });
  }

  async update(
    id: bigint,
    data: {
      fieldLabel?: string;
    },
  ) {
    await this.findById(id);

    return this.prisma.syscallCustomField.update({
      where: { id },
      data,
    });
  }

  async delete(id: bigint) {
    await this.findById(id);

    return this.prisma.syscallCustomField.delete({
      where: { id },
    });
  }

  async upsertValue(data: {
    syscallDetailId: bigint;
    fieldId: bigint;
    version: string;
    architecture: string;
    value: string;
    updatedBy?: string;
  }) {
    return this.prisma.syscallCustomFieldValue.upsert({
      where: {
        syscallDetailId_fieldId_version_architecture: {
          syscallDetailId: data.syscallDetailId,
          fieldId: data.fieldId,
          version: data.version,
          architecture: data.architecture,
        },
      },
      create: {
        syscallDetailId: data.syscallDetailId,
        fieldId: data.fieldId,
        version: data.version,
        architecture: data.architecture,
        value: data.value,
        updatedBy: data.updatedBy,
      },
      update: {
        value: data.value,
        updatedBy: data.updatedBy,
      },
    });
  }

  async batchUpsertValues(
    items: Array<{
      syscallDetailId: bigint;
      fieldId: bigint;
      version: string;
      architecture: string;
      value: string;
      updatedBy?: string;
    }>,
  ) {
    const operations = items.map((item) =>
      this.prisma.syscallCustomFieldValue.upsert({
        where: {
          syscallDetailId_fieldId_version_architecture: {
            syscallDetailId: item.syscallDetailId,
            fieldId: item.fieldId,
            version: item.version,
            architecture: item.architecture,
          },
        },
        create: {
          syscallDetailId: item.syscallDetailId,
          fieldId: item.fieldId,
          version: item.version,
          architecture: item.architecture,
          value: item.value,
          updatedBy: item.updatedBy,
        },
        update: {
          value: item.value,
          updatedBy: item.updatedBy,
        },
      }),
    );

    return this.prisma.$transaction(operations);
  }

  async deleteValue(id: bigint) {
    const value = await this.prisma.syscallCustomFieldValue.findUnique({
      where: { id },
    });
    if (!value) {
      throw new NotFoundException(`Custom field value with id ${id} not found`);
    }

    return this.prisma.syscallCustomFieldValue.delete({
      where: { id },
    });
  }

  async getValuesByDetailIds(detailIds: bigint[]) {
    return this.prisma.syscallCustomFieldValue.findMany({
      where: {
        syscallDetailId: { in: detailIds },
      },
      include: {
        field: true,
      },
    });
  }
}
