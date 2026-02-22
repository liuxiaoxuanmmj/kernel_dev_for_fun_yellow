import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { username },
    });

    if (user && await bcrypt.compare(password, user.password)) {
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

  async register(data: { username: string; password: string; email: string; name?: string; employeeId?: string; role?: string }) {
    const hashedPassword = await bcrypt.hash(data.password, 12);

    return this.prisma.user.create({
      data: {
        id: Date.now().toString(), // 生成唯一ID
        username: data.username,
        email: data.email,
        password: hashedPassword,
        name: data.name || data.username,
        employeeId: data.employeeId || Date.now().toString(),
        role: (data.role || 'DEVELOPER') as any,
        updatedAt: new Date(),
      },
    });
  }
}
