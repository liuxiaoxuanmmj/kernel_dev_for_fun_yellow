import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateXmTeamDto } from './dto/create-xmteam.dto.js';
import { UpdateXmTeamDto } from './dto/update-xmteam.dto.js';
import { QueryXmTeamDto } from './dto/query-xmteam.dto.js';
import { XMTeamImportResultDto, XMTeamImportError } from './dto/import-result.dto.js';
import * as xlsx from 'xlsx';

@Injectable()
export class XmTeamService {
  constructor(private prisma: PrismaService) {}

  async create(createXmTeamDto: CreateXmTeamDto, currentUser: any) {
    if (currentUser.role !== 'ADMINISTRATOR' && currentUser.role !== 'XM') {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以创建XM团队');
    }

    const existingTeam = await this.prisma.xMTeam.findUnique({
      where: { name: createXmTeamDto.name },
    });

    if (existingTeam) {
      throw new ConflictException('团队名称已存在');
    }

    if (createXmTeamDto.xmId) {
      const xmUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: createXmTeamDto.xmId },
            { id: createXmTeamDto.xmId },
          ],
        },
      });

      if (!xmUser) {
        throw new NotFoundException('指定的XM用户不存在');
      }

      if (xmUser.role !== 'XM') {
        throw new BadRequestException('指定的用户角色不是XM');
      }

      createXmTeamDto.xmId = xmUser.email;
    }

    const team = await this.prisma.xMTeam.create({
      data: {
        name: createXmTeamDto.name,
        xmId: createXmTeamDto.xmId,
        active: createXmTeamDto.active ?? true,
        description: createXmTeamDto.description,
      },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE_XMTEAM',
        details: `创建XM团队: ${team.name}`,
      },
    });

    return team;
  }

  async findAll(query: QueryXmTeamDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.active !== undefined) {
      where.active = query.active;
    }

    const [teams, total] = await Promise.all([
      this.prisma.xMTeam.findMany({
        where,
        include: {
          xm: {
            select: {
              id: true,
              username: true,
              displayName: true,
              email: true,
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: {
          id: 'desc',
        },
      }),
      this.prisma.xMTeam.count({ where }),
    ]);

    return {
      data: teams,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: bigint) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    return team;
  }

  async update(id: bigint, updateXmTeamDto: UpdateXmTeamDto, currentUser: any) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    if (currentUser.role === 'ADMINISTRATOR') {
      // ADMINISTRATOR can update all teams
    } else if (currentUser.role === 'XM') {
      if (team.xmId !== currentUser.userId) {
        throw new ForbiddenException('XM只能更新自己率领的团队');
      }
    } else {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以更新XM团队');
    }

    if (updateXmTeamDto.name && updateXmTeamDto.name !== team.name) {
      const existingTeam = await this.prisma.xMTeam.findUnique({
        where: { name: updateXmTeamDto.name },
      });

      if (existingTeam) {
        throw new ConflictException('团队名称已存在');
      }
    }

    if (updateXmTeamDto.xmId !== undefined && updateXmTeamDto.xmId !== null && updateXmTeamDto.xmId !== team.xmId) {
      const xmUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: updateXmTeamDto.xmId },
            { id: updateXmTeamDto.xmId },
          ],
        },
      });

      if (!xmUser) {
        throw new NotFoundException('指定的XM用户不存在');
      }

      if (xmUser.role !== 'XM') {
        throw new BadRequestException('指定的用户角色不是XM');
      }

      updateXmTeamDto.xmId = xmUser.email;
    }

    const updatedTeam = await this.prisma.xMTeam.update({
      where: { id },
      data: {
        name: updateXmTeamDto.name,
        xmId: updateXmTeamDto.xmId,
        active: updateXmTeamDto.active,
        description: updateXmTeamDto.description,
      },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'UPDATE_XMTEAM',
        details: `更新XM团队: ${updatedTeam.name}`,
      },
    });

    return updatedTeam;
  }

  async remove(id: bigint, currentUser: any) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    if (currentUser.role === 'ADMINISTRATOR') {
      // ADMINISTRATOR can delete all teams
    } else if (currentUser.role === 'XM') {
      if (team.xmId !== currentUser.userId) {
        throw new ForbiddenException('XM只能删除自己率领的团队');
      }
    } else {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以删除XM团队');
    }

    const updatedTeam = await this.prisma.xMTeam.update({
      where: { id },
      data: {
        active: false,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE_XMTEAM',
        details: `删除XM团队: ${team.name}`,
      },
    });

    return updatedTeam;
  }

  async getXmUsers() {
    const xmUsers = await this.prisma.user.findMany({
      where: {
        role: 'XM',
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        department: true,
        xmTeams: {
          select: {
            id: true,
            name: true,
            active: true,
          },
        },
      },
      orderBy: {
        username: 'asc',
      },
    });

    return xmUsers.map((user) => ({
      ...user,
      teams: user.xmTeams,
    }));
  }

  async exportExcel(query: QueryXmTeamDto): Promise<Buffer> {
    const where: any = {};
    if (query.active !== undefined) {
      where.active = query.active;
    }

    const teams = await this.prisma.xMTeam.findMany({
      where,
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
      orderBy: {
        id: 'asc',
      },
    });

    const data = [
      ['团队名称', '团队XM', '描述'],
    ];

    for (const team of teams) {
      const xmDisplay = team.xm
        ? `${team.xm.username} ${team.xm.id}`
        : '';
      data.push([
        team.name,
        xmDisplay,
        team.description || '',
      ]);
    }

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 50 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, 'XM团队');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  async downloadTemplate(): Promise<Buffer> {
    const data = [
      ['团队名称', '团队XM', '描述'],
      ['示例团队1', '张三 EMP001', '这是一个示例团队'],
      ['示例团队2', '', '团队XM可以为空'],
      ['示例团队3', '李四 EMP002', ''],
    ];

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 50 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, '导入模板');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  async importExcel(
    file: Express.Multer.File,
    currentUser: any,
  ): Promise<XMTeamImportResultDto> {
    if (currentUser.role !== 'ADMINISTRATOR' && currentUser.role !== 'XM') {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以导入XM团队');
    }

    const errors: XMTeamImportError[] = [];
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

      const allUsers = await this.prisma.user.findMany();
      const userMap = new Map(allUsers.map((u) => [u.id, u]));

      const teamNameSet = new Set<string>();

      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) {
          continue;
        }

        const rowNum = i + 1;

        try {
          const teamName = row[0]?.toString().trim() || '';
          const xmStr = row[1]?.toString().trim() || '';
          const description = row[2]?.toString().trim() || '';

          if (!teamName) {
            errors.push({ row: rowNum, reason: '团队名称不能为空' });
            failedCount++;
            continue;
          }

          if (teamNameSet.has(teamName)) {
            errors.push({ row: rowNum, teamName, reason: 'Excel文件内团队名称重复' });
            failedCount++;
            continue;
          }

          const existingTeam = await this.prisma.xMTeam.findUnique({
            where: { name: teamName },
          });
          if (existingTeam) {
            errors.push({ row: rowNum, teamName, reason: '数据库中已存在该团队名称' });
            failedCount++;
            continue;
          }

          teamNameSet.add(teamName);

          let xmId: string | null = null;
          if (xmStr) {
            const parts = xmStr.split(/\s+/);
            if (parts.length < 2) {
              errors.push({ row: rowNum, teamName, reason: `团队XM格式错误，应为"姓名 工号"格式（如：张三 A30000002）` });
              failedCount++;
              continue;
            }

            const employeeId = parts[parts.length - 1];
            const user = userMap.get(employeeId);
            if (!user) {
              errors.push({ row: rowNum, teamName, reason: `团队XM"${xmStr}"不存在（工号: ${employeeId}）` });
              failedCount++;
              continue;
            }

            xmId = user.email;
          }

          await this.prisma.xMTeam.create({
            data: {
              name: teamName,
              xmId,
              description: description || null,
              active: true,
            },
          });

          successCount++;
        } catch (error) {
          errors.push({ row: rowNum, reason: `处理失败: ${error.message}` });
          failedCount++;
        }
      }

      await this.prisma.auditLog.create({
        data: {
          userId: currentUser.userId,
          action: 'IMPORT_XMTEAM',
          details: `导入XM团队: 成功${successCount}条, 失败${failedCount}条`,
        },
      });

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
}
