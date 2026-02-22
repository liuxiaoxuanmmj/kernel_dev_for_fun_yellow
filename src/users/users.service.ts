import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.user.create({
      data: {
        id: Date.now().toString(),
        username: data.username,
        email: data.email,
        password: data.password,
        name: data.name || data.username,
        employeeId: data.employeeId || Date.now().toString(),
        role: data.role || 'DEVELOPER',
        updatedAt: new Date(),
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
        updatedAt: new Date(),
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
        updatedAt: new Date(),
      },
    });
  }

  async removeRole(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { 
        role: 'DEVELOPER' as any,
        updatedAt: new Date(),
      },
    });
  }
}
