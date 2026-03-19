import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewScheduleDto } from './dto/create-review-schedule.dto.js';
import { UpdateReviewScheduleDto } from './dto/update-review-schedule.dto.js';
import { QueryReviewScheduleDto } from './dto/query-review-schedule.dto.js';
import { ImportResultDto, ImportError } from './dto/import-result.dto.js';
import * as xlsx from 'xlsx';
import { format } from 'date-fns';
import { Role, ParticipantType } from '../../generated/prisma/index.js';

@Injectable()
export class ReviewScheduleService {
  constructor(private prisma: PrismaService) {}

  private checkWritePermission(user: any): void {
    if (user.role !== Role.PRODUCT_PM && user.role !== Role.ADMINISTRATOR) {
      throw new ForbiddenException('只有产品经理和系统管理员可以进行此操作');
    }
  }

  async create(dto: CreateReviewScheduleDto, currentUser: any) {
    this.checkWritePermission(currentUser);

    const scheduleDate = this.parseDateUTC(dto.scheduleDate);

    const existing = await this.prisma.reviewSchedule.findFirst({
      where: { scheduleDate },
    });
    if (existing) {
      throw new BadRequestException('该日期已存在排班记录');
    }

    if (dto.branchIds && dto.branchIds.length > 0) {
      const branches = await this.prisma.reviewBranch.findMany({
        where: { id: { in: dto.branchIds.map((id) => BigInt(id)) } },
      });
      if (branches.length !== dto.branchIds.length) {
        throw new BadRequestException('部分分支不存在');
      }
    }

    const participantsData = this.buildParticipantsData(dto);
    const allEmails = participantsData.map((p) => p.userEmail);
    if (allEmails.length > 0) {
      await this.validateUsers([...new Set(allEmails)]);
    }

    const schedule = await this.prisma.reviewSchedule.create({
      data: {
        scheduleDate,
        isRoutineReview: dto.isRoutineReview || false,
        branchIds: dto.branchIds ? dto.branchIds.map((id) => BigInt(id)) : [],
        participants: {
          create: participantsData,
        },
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    return this.formatSchedule(schedule);
  }

  async findAll(query: QueryReviewScheduleDto) {
    const { page = 1, pageSize = 10, sortBy = 'scheduleDate', sortOrder = 'desc', ...filters } = query;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (filters.startDate || filters.endDate) {
      where.scheduleDate = {};
      if (filters.startDate) {
        where.scheduleDate.gte = this.parseDateUTC(filters.startDate);
      }
      if (filters.endDate) {
        where.scheduleDate.lte = this.parseDateUTC(filters.endDate);
      }
    }

    if (filters.isRoutineReview && filters.isRoutineReview.length > 0) {
      if (filters.isRoutineReview.length === 1) {
        where.isRoutineReview = filters.isRoutineReview[0];
      }
    }

    if (filters.branchId && filters.branchId.length > 0) {
      where.branchIds = { hasSome: filters.branchId.map((id) => BigInt(id)) };
    }

    if (filters.projectManager && filters.projectManager.length > 0) {
      where.participants = {
        some: {
          participantType: ParticipantType.PROJECT_MANAGER,
          userEmail: { in: filters.projectManager },
        },
      };
    }
    if (filters.platformPm && filters.platformPm.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.PLATFORM_PM,
        userEmail: { in: filters.platformPm },
      };
    }
    if (filters.se && filters.se.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.SE,
        userEmail: { in: filters.se },
      };
    }
    if (filters.securitySe && filters.securitySe.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.SECURITY_SE,
        userEmail: { in: filters.securitySe },
      };
    }
    if (filters.tes && filters.tes.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.TSE,
        userEmail: { in: filters.tes },
      };
    }

    const validSortFields = ['scheduleDate', 'createdAt', 'updatedAt'];
    const validSortOrders = ['asc', 'desc'];
    const orderBy: any = {};
    if (sortBy && validSortFields.includes(sortBy) && sortOrder && validSortOrders.includes(sortOrder)) {
      orderBy[sortBy] = sortOrder;
    } else {
      orderBy.scheduleDate = 'desc';
    }

    const [total, schedules] = await Promise.all([
      this.prisma.reviewSchedule.count({ where }),
      this.prisma.reviewSchedule.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      }),
    ]);

    return {
      data: schedules.map((s) => this.formatSchedule(s)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string) {
    const schedule = await this.prisma.reviewSchedule.findUnique({
      where: { id: BigInt(id) },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('排班记录不存在');
    }

    return this.formatSchedule(schedule);
  }

  async update(id: string, dto: UpdateReviewScheduleDto, currentUser: any) {
    this.checkWritePermission(currentUser);

    const existing = await this.prisma.reviewSchedule.findUnique({
      where: { id: BigInt(id) },
    });
    if (!existing) {
      throw new NotFoundException('排班记录不存在');
    }

    if (dto.scheduleDate) {
      const newDate = this.parseDateUTC(dto.scheduleDate);
      const duplicate = await this.prisma.reviewSchedule.findFirst({
        where: {
          scheduleDate: newDate,
          id: { not: BigInt(id) },
        },
      });
      if (duplicate) {
        throw new BadRequestException('该日期已存在其他排班记录');
      }
    }

    if (dto.branchIds !== undefined && dto.branchIds.length > 0) {
      const branches = await this.prisma.reviewBranch.findMany({
        where: { id: { in: dto.branchIds.map((bid) => BigInt(bid)) } },
      });
      if (branches.length !== dto.branchIds.length) {
        throw new BadRequestException('部分分支不存在');
      }
    }

    const participantsData = this.buildParticipantsData(dto as any);
    const allEmails = participantsData.map((p) => p.userEmail);
    if (allEmails.length > 0) {
      await this.validateUsers([...new Set(allEmails)]);
    }

    const updateData: any = {};
    if (dto.scheduleDate) {
      updateData.scheduleDate = this.parseDateUTC(dto.scheduleDate);
    }
    if (dto.isRoutineReview !== undefined) {
      updateData.isRoutineReview = dto.isRoutineReview;
    }
    if (dto.branchIds !== undefined) {
      updateData.branchIds = dto.branchIds.map((id) => BigInt(id));
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.reviewSchedule.update({
        where: { id: BigInt(id) },
        data: updateData,
      });

      if (
        dto.projectManager !== undefined ||
        dto.platformPm !== undefined ||
        dto.se !== undefined ||
        dto.securitySe !== undefined ||
        dto.tes !== undefined
      ) {
        await tx.reviewScheduleParticipant.deleteMany({
          where: { scheduleId: BigInt(id) },
        });

        if (participantsData.length > 0) {
          await tx.reviewScheduleParticipant.createMany({
            data: participantsData.map((p) => ({
              ...p,
              scheduleId: BigInt(id),
            })),
          });
        }
      }
    });

    const schedule = await this.prisma.reviewSchedule.findUnique({
      where: { id: BigInt(id) },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    return this.formatSchedule(schedule!);
  }

  async remove(id: string, currentUser: any) {
    this.checkWritePermission(currentUser);

    const existing = await this.prisma.reviewSchedule.findUnique({
      where: { id: BigInt(id) },
    });
    if (!existing) {
      throw new NotFoundException('排班记录不存在');
    }

    await this.prisma.reviewSchedule.delete({
      where: { id: BigInt(id) },
    });

    return { message: '排班删除成功' };
  }

  async batchRemove(ids: string[], currentUser: any) {
    this.checkWritePermission(currentUser);

    const result = await this.prisma.reviewSchedule.deleteMany({
      where: {
        id: { in: ids.map((id) => BigInt(id)) },
      },
    });

    return { message: `成功删除 ${result.count} 条排班记录` };
  }

  async importExcel(file: Express.Multer.File, currentUser: any): Promise<ImportResultDto> {
    this.checkWritePermission(currentUser);

    const errors: ImportError[] = [];
    let successCount = 0;
    let failedCount = 0;

    try {
      const workbook = xlsx.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      if (jsonData.length < 2) {
        throw new BadRequestException('Excel文件无数据');
      }

      const allBranches = await this.prisma.reviewBranch.findMany();
      const branchMap = new Map(allBranches.map((b) => [b.name, b]));

      const allUsers = await this.prisma.user.findMany();
      const userMap = new Map(allUsers.map((u) => [u.id, u]));

      const dateSet = new Set<string>();

      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0 || !row[0]) {
          continue;
        }

        const rowNum = i + 1;

        try {
          const hasWeekdayColumn = /^星期[一二三四五六日]$/.test(
            row[1]?.toString() || '',
          );
          const offset = hasWeekdayColumn ? 1 : 0;

          const dateStr = row[0]?.toString() || '';
          if (!dateStr) {
            errors.push({ row: rowNum, reason: '日期不能为空' });
            failedCount++;
            continue;
          }

          const dateRegex = /^\d{8}$/;
          if (!dateRegex.test(dateStr)) {
            errors.push({ row: rowNum, date: dateStr, reason: '日期格式错误，应为YYYYMMDD格式（如20260316）' });
            failedCount++;
            continue;
          }

          const year = parseInt(dateStr.substring(0, 4));
          const month = parseInt(dateStr.substring(4, 6)) - 1;
          const day = parseInt(dateStr.substring(6, 8));
          const scheduleDate = new Date(Date.UTC(year, month, day));

          if (isNaN(scheduleDate.getTime())) {
            errors.push({ row: rowNum, date: dateStr, reason: '日期无效' });
            failedCount++;
            continue;
          }

          if (dateSet.has(dateStr)) {
            errors.push({ row: rowNum, date: dateStr, reason: 'Excel文件内日期重复' });
            failedCount++;
            continue;
          }
          dateSet.add(dateStr);

          const existingSchedule = await this.prisma.reviewSchedule.findFirst({
            where: { scheduleDate },
          });
          if (existingSchedule) {
            errors.push({ row: rowNum, date: dateStr, reason: '数据库中已存在该日期的排班' });
            failedCount++;
            continue;
          }

          const isRoutineReview = row[1 + offset]?.toString() === '是';

          const branchNames = this.parseCellMultiline(row[2 + offset]?.toString());
          let hasBranchError = false;
          const branchIds: bigint[] = [];
          for (const branchName of branchNames) {
            const branch = branchMap.get(branchName);
            if (!branch) {
              errors.push({ row: rowNum, branch: branchName, reason: `分支"${branchName}"不存在` });
              hasBranchError = true;
              continue;
            }
            branchIds.push(branch.id);
          }

          if (hasBranchError) {
            failedCount++;
            continue;
          }

          const projectManager = await this.parseUserList(
            this.parseCellMultiline(row[3 + offset]?.toString()),
            userMap,
            errors,
            rowNum,
            '项目经理',
          );
          const platformPm = await this.parseUserList(
            this.parseCellMultiline(row[4 + offset]?.toString()),
            userMap,
            errors,
            rowNum,
            '基础平台',
          );
          const se = await this.parseUserList(
            this.parseCellMultiline(row[5 + offset]?.toString()),
            userMap,
            errors,
            rowNum,
            'SE',
          );
          const securitySe = await this.parseUserList(
            this.parseCellMultiline(row[6 + offset]?.toString()),
            userMap,
            errors,
            rowNum,
            '安全SE',
          );
          const tes = await this.parseUserList(
            this.parseCellMultiline(row[7 + offset]?.toString()),
            userMap,
            errors,
            rowNum,
            'TSE',
          );

          if (errors.some((e) => e.row === rowNum)) {
            failedCount++;
            continue;
          }

          const participantsData: { userEmail: string; participantType: ParticipantType }[] = [];
          projectManager.forEach((email) =>
            participantsData.push({ userEmail: email, participantType: ParticipantType.PROJECT_MANAGER }),
          );
          platformPm.forEach((email) =>
            participantsData.push({ userEmail: email, participantType: ParticipantType.PLATFORM_PM }),
          );
          se.forEach((email) =>
            participantsData.push({ userEmail: email, participantType: ParticipantType.SE }),
          );
          securitySe.forEach((email) =>
            participantsData.push({ userEmail: email, participantType: ParticipantType.SECURITY_SE }),
          );
          tes.forEach((email) =>
            participantsData.push({ userEmail: email, participantType: ParticipantType.TSE }),
          );

          await this.prisma.reviewSchedule.create({
            data: {
              scheduleDate,
              isRoutineReview,
              branchIds,
              participants: {
                create: participantsData,
              },
            },
          });

          successCount++;
        } catch (error) {
          errors.push({ row: rowNum, reason: `处理失败: ${error.message}` });
          failedCount++;
        }
      }

      return {
        success: failedCount === 0,
        message: '导入完成',
        data: {
          total: successCount + failedCount,
          successCount,
          failedCount,
          errors,
        },
      };
    } catch (error) {
      throw new BadRequestException(`导入失败: ${error.message}`);
    }
  }

  async exportExcel(query: QueryReviewScheduleDto) {
    const { page, pageSize, ...filters } = query;
    const schedules = await this.prisma.reviewSchedule.findMany({
      where: await this.buildWhereClause(filters),
      orderBy: { scheduleDate: 'asc' },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    const data = [
      ['日期', '星期', '是否例行评审', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'],
    ];

    for (const schedule of schedules) {
      const date = new Date(schedule.scheduleDate);
      const weekday = this.getWeekdayChinese(date);
      const dateStr = format(date, 'yyyyMMdd');

      const branchNames = await this.getBranchNames(schedule.branchIds);
      const participantsByType = this.groupParticipantsByType(schedule.participants);
      const projectManagerNames = this.getUserDisplayNames(participantsByType[ParticipantType.PROJECT_MANAGER] || []);
      const platformPmNames = this.getUserDisplayNames(participantsByType[ParticipantType.PLATFORM_PM] || []);
      const seNames = this.getUserDisplayNames(participantsByType[ParticipantType.SE] || []);
      const securitySeNames = this.getUserDisplayNames(participantsByType[ParticipantType.SECURITY_SE] || []);
      const tesNames = this.getUserDisplayNames(participantsByType[ParticipantType.TSE] || []);

      data.push([
        dateStr,
        weekday,
        schedule.isRoutineReview ? '是' : '否',
        this.formatCellMultiline(branchNames),
        this.formatCellMultiline(projectManagerNames),
        this.formatCellMultiline(platformPmNames),
        this.formatCellMultiline(seNames),
        this.formatCellMultiline(securitySeNames),
        this.formatCellMultiline(tesNames),
      ]);
    }

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 30 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, '评审排班');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  async downloadTemplate() {
    const data = [
      ['日期', '是否例行评审', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'],
      ['20260316', '是', 'hione_dev\nhione_main', '张三 EMP001\n李四 EMP002', '王五 EMP003', '赵六 EMP004', '钱七 EMP005', '孙八 EMP006'],
      ['20260317', '否', '', '张三 EMP001', '', '', '', ''],
    ];

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 14 },
      { wch: 30 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, '导入模板');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  private buildParticipantsData(
    dto: CreateReviewScheduleDto | UpdateReviewScheduleDto,
  ): { userEmail: string; participantType: ParticipantType }[] {
    const participants: { userEmail: string; participantType: ParticipantType }[] = [];

    if (dto.projectManager) {
      dto.projectManager.forEach((email) => {
        participants.push({ userEmail: email, participantType: ParticipantType.PROJECT_MANAGER });
      });
    }
    if (dto.platformPm) {
      dto.platformPm.forEach((email) => {
        participants.push({ userEmail: email, participantType: ParticipantType.PLATFORM_PM });
      });
    }
    if (dto.se) {
      dto.se.forEach((email) => {
        participants.push({ userEmail: email, participantType: ParticipantType.SE });
      });
    }
    if (dto.securitySe) {
      dto.securitySe.forEach((email) => {
        participants.push({ userEmail: email, participantType: ParticipantType.SECURITY_SE });
      });
    }
    if (dto.tes) {
      dto.tes.forEach((email) => {
        participants.push({ userEmail: email, participantType: ParticipantType.TSE });
      });
    }

    return participants;
  }

  private parseCellMultiline(cellValue: string | undefined): string[] {
    if (!cellValue || cellValue.trim() === '') {
      return [];
    }
    return cellValue
      .split(/\r\n|\n|\r/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  private async parseUserList(
    personStrs: string[],
    userMap: Map<string, any>,
    errors: ImportError[],
    rowNum: number,
    fieldName: string,
  ): Promise<string[]> {
    const emails: string[] = [];

    for (const personStr of personStrs) {
      const parts = personStr.trim().split(/\s+/);
      if (parts.length < 2) {
        if (personStr.trim()) {
          errors.push({
            row: rowNum,
            reason: `${fieldName}格式错误，应为"姓名 工号"格式`,
          });
        }
        continue;
      }
      const employeeId = parts[parts.length - 1];
      const user = userMap.get(employeeId);
      if (!user) {
        errors.push({
          row: rowNum,
          reason: `${fieldName}"${personStr}"不存在（工号: ${employeeId}）`,
        });
        continue;
      }
      emails.push(user.email);
    }
    return emails;
  }

  private formatCellMultiline(items: string[]): string {
    return items.join('\n');
  }

  private parseDateUTC(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  private getWeekdayChinese(date: Date): string {
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return weekdays[date.getDay()];
  }

  private async validateUsers(emails: string[]): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: { email: { in: emails } },
    });
    if (users.length !== emails.length) {
      const existingEmails = new Set(users.map((u) => u.email));
      const missingEmails = emails.filter((e) => !existingEmails.has(e));
      throw new BadRequestException(`部分用户不存在: ${missingEmails.join(', ')}`);
    }
  }

  private formatSchedule(schedule: any) {
    const branches = this.getBranchesSync(schedule.branchIds);
    const participantsByType = this.groupParticipantsByType(schedule.participants || []);

    return {
      id: schedule.id.toString(),
      scheduleDate: schedule.scheduleDate,
      isRoutineReview: schedule.isRoutineReview,
      branchIds: schedule.branchIds.map((id: bigint) => id.toString()),
      branches,
      projectManager: this.formatParticipants(participantsByType[ParticipantType.PROJECT_MANAGER] || []),
      platformPm: this.formatParticipants(participantsByType[ParticipantType.PLATFORM_PM] || []),
      se: this.formatParticipants(participantsByType[ParticipantType.SE] || []),
      securitySe: this.formatParticipants(participantsByType[ParticipantType.SECURITY_SE] || []),
      tes: this.formatParticipants(participantsByType[ParticipantType.TSE] || []),
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    };
  }

  private groupParticipantsByType(participants: any[]): Record<string, any[]> {
    const grouped: Record<string, any[]> = {};
    for (const p of participants) {
      const type = p.participantType;
      if (!grouped[type]) {
        grouped[type] = [];
      }
      grouped[type].push(p.user);
    }
    return grouped;
  }

  private formatParticipants(users: any[]): any[] {
    return users.map((user) => ({
      email: user.email,
      username: user.username,
      id: user.id,
    }));
  }

  private getBranchesSync(branchIds: bigint[]): any[] {
    if (!branchIds || branchIds.length === 0) return [];
    return branchIds.map((id) => ({
      id: id.toString(),
      name: `Branch ${id}`,
      type: 'UNKNOWN',
    }));
  }

  private async getBranches(branchIds: bigint[]): Promise<any[]> {
    if (!branchIds || branchIds.length === 0) return [];
    const branches = await this.prisma.reviewBranch.findMany({
      where: { id: { in: branchIds } },
    });
    return branches.map((b) => ({
      id: b.id.toString(),
      name: b.name,
      type: b.type,
    }));
  }

  private async getBranchNames(branchIds: bigint[]): Promise<string[]> {
    if (!branchIds || branchIds.length === 0) return [];
    const branches = await this.prisma.reviewBranch.findMany({
      where: { id: { in: branchIds } },
    });
    const branchMap = new Map(branches.map((b) => [b.id.toString(), b.name]));
    return branchIds.map((id) => branchMap.get(id.toString()) || id.toString());
  }

  private getUserDisplayNames(users: any[]): string[] {
    return users.map((user) => `${user.username} ${user.id}`);
  }

  private async buildWhereClause(filters: any): Promise<any> {
    const where: any = {};

    if (filters.startDate || filters.endDate) {
      where.scheduleDate = {};
      if (filters.startDate) {
        where.scheduleDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.scheduleDate.lte = new Date(filters.endDate);
      }
    }

    if (filters.isRoutineReview && filters.isRoutineReview.length > 0) {
      if (filters.isRoutineReview.length === 1) {
        where.isRoutineReview = filters.isRoutineReview[0];
      }
    }

    if (filters.branchId && filters.branchId.length > 0) {
      where.branchIds = { hasSome: filters.branchId.map((id: string) => BigInt(id)) };
    }

    if (filters.projectManager && filters.projectManager.length > 0) {
      where.participants = {
        some: {
          participantType: ParticipantType.PROJECT_MANAGER,
          userEmail: { in: filters.projectManager },
        },
      };
    }
    if (filters.platformPm && filters.platformPm.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.PLATFORM_PM,
        userEmail: { in: filters.platformPm },
      };
    }
    if (filters.se && filters.se.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.SE,
        userEmail: { in: filters.se },
      };
    }
    if (filters.securitySe && filters.securitySe.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.SECURITY_SE,
        userEmail: { in: filters.securitySe },
      };
    }
    if (filters.tes && filters.tes.length > 0) {
      where.participants = where.participants || {};
      where.participants.some = {
        ...(where.participants.some || {}),
        participantType: ParticipantType.TSE,
        userEmail: { in: filters.tes },
      };
    }

    return where;
  }
}
