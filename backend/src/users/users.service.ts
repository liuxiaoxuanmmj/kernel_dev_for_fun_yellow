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
      },
    });
  }

  async findAll(keyword?: string) {
    const where: any = {};
    
    if (keyword) {
      where.OR = [
        { id: { contains: keyword, mode: 'insensitive' } },
        { username: { contains: keyword, mode: 'insensitive' } },
        { email: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    
    return this.prisma.user.findMany({
      where,
      take: keyword ? 20 : undefined, // 搜索时限制返回数量
      select: {
        email: true,
        id: true,
        username: true,
      },
    });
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
    const workbook = xlsx.read(file.buffer);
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
        
        const existingUser = await prisma.user.findUnique({
          where: { id: row.id },
        });
        
        if (existingUser) {
          await prisma.user.update({
            where: { id: row.id },
            data: {
              role: role as any,
              username: row.username,
              email: row.email,
            },
          });
          
          insertedUsers.push(existingUser);
        } else {
          const newUser = await prisma.user.create({
            data: {
              id: row.id,
              username: row.username,
              email: row.email,
              role: role as any,
            },
          });
          
          insertedUsers.push(newUser);
        }
        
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
                active: true,
              },
            });
            
            insertedTeams.push(newTeam);
          }
        }
      }
      
      return { success: true, count: processedData.length };
    });
    
    return { success: true, count: processedData.length };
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
}
