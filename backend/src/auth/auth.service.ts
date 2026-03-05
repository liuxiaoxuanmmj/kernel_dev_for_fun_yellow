import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { EncryptionUtil } from '../utils/encryption.util.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private encryptionUtil: EncryptionUtil,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.prisma.user.findFirst({
      where: { username },
    });

    // 检查用户是否存在且有密码
    if (!user) {
      return null;
    }

    // 如果用户没有密码（纯OAuth用户），提示用户使用OAuth登录
    if (!user.password) {
      throw new UnauthorizedException('该账号未设置密码，请使用企业账号登录');
    }

    // 验证密码
    if (await bcrypt.compare(password, user.password)) {
      const { password, accessToken, refreshToken, ...result } = user;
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
        id: data.id || Date.now().toString(),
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

  // OAuth 相关方法
  async getOAuthUserInfo(accessToken: string): Promise<any> {
    const userInfoUrl = this.configService.get<string>('OAUTH_USER_INFO_URL');
    
    if (!userInfoUrl) {
      throw new Error('OAUTH_USER_INFO_URL is not configured');
    }

    try {
      const response = await fetch(userInfoUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      
      if (!response.ok) {
        throw new UnauthorizedException('Failed to get user info from OAuth provider');
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching OAuth user info:', error);
      throw new UnauthorizedException('Failed to get user info from OAuth provider');
    }
  }

  async findOrCreateOAuthUser(
    userInfo: any,
    accessToken: string,
    refreshToken?: string,
  ): Promise<any> {
    const oauthProvider = 'internal';
    const oauthId = userInfo.sub || userInfo.id || userInfo.username;
    
    // 根据OAuth ID查找用户
    let user = await this.prisma.user.findFirst({
      where: {
        oauthProvider,
        oauthId,
      },
    });
    
    // 如果用户不存在，创建新用户
    if (!user) {
      // 检查用户名是否已存在
      const existingUser = await this.prisma.user.findFirst({
        where: {
          username: userInfo.username || userInfo.preferred_username || userInfo.name,
        },
      });

      if (existingUser) {
        // 如果用户名已存在，关联OAuth信息（保留原有密码）
        user = await this.prisma.user.update({
          where: { id: existingUser.id },
          data: {
            oauthProvider,
            oauthId,
            accessToken: this.encryptionUtil.encrypt(accessToken),
            refreshToken: refreshToken ? this.encryptionUtil.encrypt(refreshToken) : null,
            displayName: userInfo.name || userInfo.display_name || userInfo.nickname,
            email: userInfo.email,
            avatar: userInfo.picture || userInfo.avatar,
            department: userInfo.department || userInfo.org,
            // 不修改password，保留原有密码
          },
        });
      } else {
        // 创建新用户（OAuth用户，无密码）
        user = await this.prisma.user.create({
          data: {
            id: oauthId,
            username: userInfo.username || userInfo.preferred_username || userInfo.name,
            email: userInfo.email,
            displayName: userInfo.name || userInfo.display_name || userInfo.nickname,
            oauthProvider,
            oauthId,
            accessToken: this.encryptionUtil.encrypt(accessToken),
            refreshToken: refreshToken ? this.encryptionUtil.encrypt(refreshToken) : null,
            avatar: userInfo.picture || userInfo.avatar,
            department: userInfo.department || userInfo.org,
            role: 'DEVELOPER',
            password: null, // OAuth用户初始无密码
          },
        });
      }
    } else {
      // 更新token和用户信息
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          accessToken: this.encryptionUtil.encrypt(accessToken),
          refreshToken: refreshToken ? this.encryptionUtil.encrypt(refreshToken) : null,
          displayName: userInfo.name || userInfo.display_name || userInfo.nickname,
          email: userInfo.email,
          avatar: userInfo.picture || userInfo.avatar,
          department: userInfo.department || userInfo.org,
          // 不修改password，保留原有密码
        },
      });
    }
    
    const { password, accessToken: at, refreshToken: rt, ...result } = user;
    return result;
  }

  // 为OAuth用户设置密码
  async setPassword(userId: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new BadRequestException('用户不存在');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
      },
    });

    const { password: pwd, accessToken, refreshToken, ...result } = updatedUser;
    return result;
  }

  // 检查用户是否已设置密码
  async hasPassword(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    return !!user?.password;
  }
}
