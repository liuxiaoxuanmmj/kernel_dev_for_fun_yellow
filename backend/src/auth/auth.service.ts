import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.prisma.user.findFirst({
      where: { username },
    });

    if (user && (await bcrypt.compare(password, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: user,
    };
  }

  async register(data: {
    username: string;
    password: string;
    email: string;
    id?: string;
    role?: string;
  }) {
    const hashedPassword = await bcrypt.hash(data.password, 12);

    return this.prisma.user.create({
      data: {
        id: data.id || Date.now().toString(), // 生成唯一ID
        username: data.username,
        email: data.email,
        password: hashedPassword,
        role: (data.role || 'DEVELOPER') as any,
      },
    });
  }

  async getCurrentUser(user: any) {
    return {
      id: user.userId,
      username: user.username,
      email: user.email,
      role: user.role,
    };
  }
}
