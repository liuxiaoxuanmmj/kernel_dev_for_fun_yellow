import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const hashedPassword = await bcrypt.hash(data.password, 12);

    return this.prisma.user.create({
      data: {
        id: data.id,
        username: data.username,
        email: data.email,
        password: hashedPassword,
        role: data.role || 'DEVELOPER',
        updatedAt: new Date(),
      },
    });
  }

  async findAll(filters?: {
    page?: number;
    pageSize?: number;
    keyword?: string;
    id?: string;
    username?: string;
    roles?: string[];
  }) {
    const where: any = {};
    
    // 关键词搜索（工号、用户名、邮箱）
    if (filters?.keyword) {
      where.OR = [
        { id: { contains: filters.keyword, mode: 'insensitive' } },
        { username: { contains: filters.keyword, mode: 'insensitive' } },
        { email: { contains: filters.keyword, mode: 'insensitive' } },
      ];
    }
    
    // 工号模糊筛选
    if (filters?.id) {
      where.id = { contains: filters.id, mode: 'insensitive' };
    }
    
    // 用户名模糊筛选
    if (filters?.username) {
      where.username = { contains: filters.username, mode: 'insensitive' };
    }
    
    // 角色筛选
    if (filters?.roles && filters.roles.length > 0) {
      where.role = { in: filters.roles };
    }
    
    // 分页参数处理
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;
    
    // 查询总数
    const total = await this.prisma.user.count({ where });
    
    // 查询分页数据
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: pageSize,
    });
    
    return {
      data: users,
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, data: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};

    if (data.username !== undefined) {
      updateData.username = data.username;
    }
    if (data.email !== undefined) {
      updateData.email = data.email;
    }
    if (data.password !== undefined && data.password !== '') {
      updateData.password = await bcrypt.hash(data.password, 12);
    }
    if (data.role !== undefined) {
      updateData.role = data.role;
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
    });
  }

  async assignRole(userId: string, roleId: string) {
    // 简化实现,直接更新用户的role字段
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        role: roleId as any,
      },
    });
  }

  async removeRole(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        role: 'DEVELOPER' as any,
      },
    });
  }

  async batchImport(file: Express.Multer.File) {
    const xlsx = require('xlsx');
    const workbook = xlsx.read(file.buffer, { type: 'buffer', codepage: 65001, raw: false });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);
    
    const requiredFields = ['email', 'username', 'id'];
    const missingFields = requiredFields.filter(field => 
      !jsonData[0].hasOwnProperty(field)
    );
    
    if (missingFields.length > 0) {
      throw new Error(`表格关键字段缺失，请确认！缺失字段：${missingFields.join(', ')}`);
    }
    
    const processedData = jsonData.map((row: any) => {
      const processedRow: any = {};
      const userFields = ['email', 'username', 'id', 'plid', 'xmid', 'xmteams'];
      
      userFields.forEach(field => {
        if (row.hasOwnProperty(field)) {
          processedRow[field] = row[field];
        } else {
          processedRow[field] = '';
        }
      });
      
      return processedRow;
    });
    
    const results = await this.prisma.$transaction(async (prisma) => {
      const insertedUsers: any[] = [];
      const insertedTeams: any[] = [];
      const skippedIds: string[] = [];
      const skippedEmails: string[] = [];

      const PLArray: String[] = [];
      const XMArray: String[] = [];
      
      for (const row of processedData) {
        let role = 'DEVELOPER';

        if (!PLArray.includes(row.plid)) {
          PLArray.push(row.plid);
        }
        
        if (!XMArray.includes(row.xmid)) {
          XMArray.push(row.xmid);
        }
        
        if (PLArray.includes(row.id)) {
          role = 'PL';
        } else if (XMArray.includes(row.id)) {
          role = 'XM';
        }
        
        // 检查用户ID是否已存在
        const existingUserById = await prisma.user.findUnique({
          where: { id: row.id },
        });
        
        if (existingUserById) {
          // 跳过ID已存在的用户,记录跳过的ID
          skippedIds.push(row.id);
          continue;
        }
        
        // 检查用户email是否已存在
        const existingUserByEmail = await prisma.user.findUnique({
          where: { email: row.email },
        });
        
        if (existingUserByEmail) {
          // 跳过email已存在的用户,记录跳过的email
          skippedEmails.push(row.email);
          continue;
        }
        
        // 创建新用户
        const newUser = await prisma.user.create({
          data: {
            id: row.id,
            username: row.username,
            email: row.email,
            role: role as any,
          },
        });
        
        insertedUsers.push(newUser);
        
        if (row.xmteams) {
          const existingTeam = await prisma.xMTeam.findFirst({
            where: { name: row.xmteams },
          });
          
          if (!existingTeam) {
            const xmUser = processedData.find((r: any) => r.id === row.xmid);
            const newTeam = await prisma.xMTeam.create({
              data: {
                name: row.xmteams,
                xmId: xmUser ? xmUser.email : null,
              },
            });
            
            insertedTeams.push(newTeam);
          }
        }
      }
      
      return {
        success: true,
        importedCount: insertedUsers.length,
        skippedCount: skippedIds.length + skippedEmails.length,
        skippedIds: skippedIds,
        skippedEmails: skippedEmails,
      };
    });
    
    return results;
  }

  async export() {
    const users = await this.prisma.user.findMany();
    
    const data = users.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    }));
    
    const xlsx = require('xlsx');
    const worksheet = xlsx.utils.json_to_sheet(data);
    const workbook = xlsx.utils.book_new();
    workbook.SheetNames.push('Users');
    workbook.Sheets['Users'] = worksheet;
    
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    return buffer;
  }

  /**
   * 获取用户简要信息（用于编辑回填）
   * 返回用户基本信息及其在各组中的角色
   */
  async getMiniProfile(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        role: true,
        // 作为PL的组
        groupsAsPL: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为SE的组
        groupsAsSE: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为属地SE的组
        groupsAsLocalChiefSE: {
          select: {
            id: true,
            name: true,
          },
        },
        // 作为普通成员的组
        groupsAsMember: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 组装组信息
    const groups: Array<{ name: string; roleInGroup: string }> = [];

    user.groupsAsPL.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: 'PL' });
    });

    user.groupsAsSE.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: 'SE' });
    });

    user.groupsAsLocalChiefSE.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: '属地SE' });
    });

    user.groupsAsMember.forEach((g) => {
      groups.push({ name: g.name, roleInGroup: '成员' });
    });

    return {
      email: user.email,
      username: user.username,
      id: user.id,
      role: user.role,
      groups,
    };
  }
}
