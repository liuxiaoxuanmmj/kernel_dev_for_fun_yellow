import { Injectable, UnauthorizedException } from '@nestjs/common';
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

    if (user && user.password && (await bcrypt.compare(password, user.password))) {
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
    const oauthProvider = 'internal'; // 内网OAuth提供商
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
        // 如果用户名已存在，关联OAuth信息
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
          },
        });
      } else {
        // 创建新用户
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
            password: null, // OAuth用户没有密码
          },
        });
      }
    } else {
      // 更新token
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          accessToken: this.encryptionUtil.encrypt(accessToken),
          refreshToken: refreshToken ? this.encryptionUtil.encrypt(refreshToken) : null,
          displayName: userInfo.name || userInfo.display_name || userInfo.nickname,
          email: userInfo.email,
          avatar: userInfo.picture || userInfo.avatar,
          department: userInfo.department || userInfo.org,
        },
      });
    }
    
    const { password, accessToken: at, refreshToken: rt, ...result } = user;
    return result;
  }
}
