import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.user.create({
      data: {
        id: data.id,
        username: data.username,
        email: data.email,
        password: data.password,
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

    return this.prisma.user.update({
      where: { id },
      data: {
        ...data,
      },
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
