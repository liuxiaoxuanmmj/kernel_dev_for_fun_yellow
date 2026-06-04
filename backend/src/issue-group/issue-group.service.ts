import { Injectable, Logger, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateIssueGroupDto } from './dto/create-issue-group.dto';
import { UpdateIssueGroupDto } from './dto/update-issue-group.dto';
import { GenerateMockDto } from './dto/generate-mock.dto';
import { OperationRecord } from './entities/issue-group.entity';

@Injectable()
export class IssueGroupService {
  private readonly logger = new Logger(IssueGroupService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateIssueGroupDto, user: any) {
    const existingIssueGroup = await this.prisma.issueGroup.findUnique({
      where: { issueNumber: dto.issueNumber },
    });

    if (existingIssueGroup) {
      throw new ConflictException('该问题单已存在评审记录');
    }

    const existingIssue = await this.prisma.issue.findUnique({
      where: { issueNumber: dto.issueNumber },
    });

    if (!existingIssue) {
      throw new NotFoundException('问题单号不存在');
    }

    const existingVersion = await this.prisma.version.findFirst({
      where: { version: dto.problemVersion },
    });

    if (!existingVersion) {
      throw new NotFoundException('问题版本不存在');
    }

    // 确定familyId：检查parentNo是否存在对应的IssueGroup
    let familyId = dto.issueNumber; // 默认使用自己的issueNumber
    
    if (existingIssue.parentNo) {
      // 查找parentNo对应的IssueGroup
      const parentIssueGroup = await this.prisma.issueGroup.findUnique({
        where: { issueNumber: existingIssue.parentNo },
      });
      
      if (parentIssueGroup) {
        // parentNo存在对应的IssueGroup，使用其familyId
        familyId = parentIssueGroup.familyId ?? familyId;
      }
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const issueGroup = await tx.issueGroup.create({
        data: {
          familyId: familyId,
          issueNumber: dto.issueNumber,
          problemVersion: dto.problemVersion,
          reviewConclusion: dto.reviewConclusion || null,
          reviewTime: dto.reviewTime ? new Date(dto.reviewTime) : null,
          isWarning: dto.isWarning ?? null,
          legacyIssue: dto.legacyIssue || null,
        },
      });

      return issueGroup;
    });

    this.logger.log(`Created IssueGroup record: ${result.id} by user: ${user.email}`);
    return result;
  }

  async updateField(id: bigint, dto: UpdateIssueGroupDto, user: any) {
    const nonEditableFields = ['issueNumber', 'problemVersion', 'id', 'createdAt', 'updatedAt'];
    if (nonEditableFields.includes(dto.field)) {
      throw new BadRequestException(`字段${dto.field}不允许编辑`);
    }

    const oldRecord = await this.prisma.issueGroup.findUnique({
      where: { id },
      select: {
        [dto.field]: true,
        operationRecords: true,
      },
    });

    if (!oldRecord) {
      throw new NotFoundException('评审记录不存在');
    }

    const oldValue = (oldRecord as any)[dto.field];
    const operationRecord: OperationRecord = {
      userId: user.email,
      userName: user.displayName || user.username,
      operationTime: new Date().toISOString(),
      fieldName: dto.field,
      oldValue,
      newValue: dto.value,
    };

    const existingRecords = Array.isArray(oldRecord.operationRecords) 
      ? (oldRecord.operationRecords as unknown as OperationRecord[]) 
      : [];
    const updatedRecords = [...existingRecords, operationRecord] as any;

    const result = await this.prisma.issueGroup.update({
      where: { id },
      data: {
        [dto.field]: dto.value,
        operationRecords: updatedRecords,
      },
    });

    this.logger.log(`Updated IssueGroup.${dto.field}: ${id} by user: ${user.email}`);
    return result;
  }

  async findByFamily(issueGroupId: string) {
    const issueGroup = await this.prisma.issueGroup.findUnique({
      where: { id: BigInt(issueGroupId) },
      select: { familyId: true },
    });

    if (!issueGroup || !issueGroup.familyId) {
      return { data: [], total: 0 };
    }

    const records = await this.prisma.issueGroup.findMany({
      where: { familyId: issueGroup.familyId },
      orderBy: { problemVersion: 'asc' },
      select: {
        id: true,
        familyId: true,
        issueNumber: true,
        problemVersion: true,
        reviewConclusion: true,
        reviewTime: true,
        isWarning: true,
        legacyIssue: true,
        operationRecords: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return { data: records, total: records.length };
  }

  async delete(id: bigint) {
    const existing = await this.prisma.issueGroup.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('评审记录不存在');
    }

    await this.prisma.issue.updateMany({
      where: { family: existing.id },
      data: { family: null },
    });

    await this.prisma.issueGroup.delete({
      where: { id },
    });

    this.logger.log(`Deleted IssueGroup record: ${id}`);
  }

  async generateMock(dto: GenerateMockDto) {
    const { issueCount = 10, groupCount = 20 } = dto;

    const versions = await this.prisma.version.findMany({
      where: { isActive: true },
    });

    if (versions.length === 0) {
      throw new BadRequestException('版本数据不足，请先创建版本数据');
    }

    const issues = await this.prisma.issue.findMany({
      where: { family: null },
      take: issueCount,
      select: {
        id: true,
        issueNumber: true,
        parentNo: true,
      },
    });

    if (issues.length === 0) {
      throw new BadRequestException('问题单数据不足');
    }

    const versionStrings = versions.map((v) => v.version);
    
    const createdRecords: any[] = [];
    const issueNumberToFamilyId = new Map<string, string>(); // issueNumber -> familyId映射
    
    for (let i = 0; i < Math.min(groupCount, issues.length); i++) {
      const issue = issues[i];
      const problemVersion =
        versionStrings[Math.floor(Math.random() * versionStrings.length)];

      const reviewConclusion =
        Math.random() > 0.3
          ? ['通过', '不通过', '待定'][Math.floor(Math.random() * 3)]
          : null;
      const reviewTime = Math.random() > 0.3 ? new Date() : null;
      const isWarning = Math.random() > 0.5 ? Math.random() > 0.5 : null;
      const legacyIssue = Math.random() > 0.5 ? '遗留问题描述' : null;

      // 确定familyId：检查parentNo是否存在对应的familyId
      let familyId: string;
      if (issue.parentNo && issueNumberToFamilyId.has(issue.parentNo)) {
        // parentNo存在，使用其对应的familyId
        familyId = issueNumberToFamilyId.get(issue.parentNo)!;
      } else {
        // parentNo不存在或为空，创建新的familyId
        familyId = issue.issueNumber;
      }
      
      const record = await this.prisma.issueGroup.create({
        data: {
          familyId: familyId,
          issueNumber: issue.issueNumber,
          problemVersion,
          reviewConclusion,
          reviewTime,
          isWarning,
          legacyIssue,
        },
      });
      createdRecords.push(record);
      issueNumberToFamilyId.set(issue.issueNumber, familyId);
    }

    const updatePromises: Promise<any>[] = [];
    for (const record of createdRecords) {
      const affectedVersionsCount = Math.floor(Math.random() * 6);
      const affectedVersions =
        affectedVersionsCount > 0
          ? versionStrings.slice(0, affectedVersionsCount)
          : [];

      updatePromises.push(
        this.prisma.issue.update({
          where: { issueNumber: record.issueNumber },
          data: {
            affectedVersions,
            family: record.id,
          },
        }),
      );
    }

    await Promise.all(updatePromises);

    this.logger.log(
      `Generated mock data: ${createdRecords.length} IssueGroup records, ${updatePromises.length} Issue updates`,
    );

    return {
      message: 'Mock数据生成完成',
      stats: {
        issueUpdated: updatePromises.length,
        groupCreated: createdRecords.length,
        affectedVersionsGenerated: updatePromises.filter(
          (p: any) => p.affectedVersions,
        ).length,
      },
    };
  }
}
