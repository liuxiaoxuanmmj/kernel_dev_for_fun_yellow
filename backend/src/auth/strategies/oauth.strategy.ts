import { Strategy } from 'passport-oauth2';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service.js';
import * as crypto from 'crypto';

@Injectable()
export class OAuthStrategy extends PassportStrategy(Strategy, 'oauth') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      authorizationURL: configService.get<string>('OAUTH_AUTHORIZATION_URL') || '',
      tokenURL: configService.get<string>('OAUTH_TOKEN_URL') || '',
      clientID: configService.get<string>('OAUTH_CLIENT_ID') || '',
      clientSecret: configService.get<string>('OAUTH_CLIENT_SECRET') || '',
      callbackURL: configService.get<string>('OAUTH_CALLBACK_URL') || '',
      scope: configService.get<string>('OAUTH_SCOPE')?.split(' ') || ['openid', 'profile', 'email'],
      state: true, // 启用 state 参数防止 CSRF
    });
  }

  // 生成随机 state 参数
  authorizationParams(): any {
    return {
      state: crypto.randomBytes(16).toString('hex'),
    };
  }

  async validate(accessToken: string, refreshToken: string, profile: any): Promise<any> {
    try {
      // 获取用户信息
      const userInfo = await this.authService.getOAuthUserInfo(accessToken);
      
      // 查找或创建用户
      const user = await this.authService.findOrCreateOAuthUser(
        userInfo,
        accessToken,
        refreshToken,
      );
      
      return user;
    } catch (error) {
      console.error('OAuth validation error:', error);
      throw new UnauthorizedException('OAuth authentication failed');
    }
  }
}
