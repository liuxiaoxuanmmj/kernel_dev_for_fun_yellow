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

  async findAll() {
    return this.prisma.user.findMany();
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

  async remove(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.delete({
      where: { id },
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
}
