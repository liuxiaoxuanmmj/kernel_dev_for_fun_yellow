import { Strategy } from 'passport-oauth2';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service.js';
import * as crypto from 'crypto';

@Injectable()
export class OAuthStrategy extends PassportStrategy(Strategy, 'oauth') {
  private readonly logger = new Logger(OAuthStrategy.name);

  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      authorizationURL:
        configService.get<string>('OAUTH_AUTHORIZATION_URL') || '',
      tokenURL: configService.get<string>('OAUTH_TOKEN_URL') || '',
      clientID: configService.get<string>('OAUTH_CLIENT_ID') || '',
      clientSecret: configService.get<string>('OAUTH_CLIENT_SECRET') || '',
      callbackURL: configService.get<string>('OAUTH_CALLBACK_URL') || '',
      scope: configService.get<string>('OAUTH_SCOPE')?.split(' ') || [
        'base.profile',
      ],
      state: true, // 启用 state 参数防止 CSRF
    });
  }

  // 生成随机 state 参数
  authorizationParams(): any {
    return {
      state: crypto.randomBytes(16).toString('hex'),
    };
  }

  /**
   * 打印用户信息的每个字段
   */
  private printUserInfo(userInfo: any): void {
    this.logger.log('=== OAuth User Info Debug ===');
    if (!userInfo) {
      this.logger.warn('userInfo is null or undefined');
      return;
    }

    this.logger.log(`userInfo type: ${typeof userInfo}`);
    this.logger.log(`userInfo keys: ${Object.keys(userInfo).join(', ')}`);

    for (const [key, value] of Object.entries(userInfo)) {
      const valueType = typeof value;
      const valuePreview =
        valueType === 'object' ? JSON.stringify(value) : String(value);
      this.logger.log(`  ${key}: ${valuePreview} (type: ${valueType})`);
    }
    this.logger.log('=== End of User Info ===');
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
  ): Promise<any> {
    try {
      this.logger.log('=== OAuth Strategy validate() Debug ===');
      this.logger.log(`Access Token provided: ${accessToken ? 'yes' : 'no'}`);
      this.logger.log(`Refresh Token provided: ${refreshToken ? 'yes' : 'no'}`);
      this.logger.log(`Profile provided: ${profile ? 'yes' : 'no'}`);

      if (accessToken) {
        this.logger.log(`Access Token length: ${accessToken.length}`);
        this.logger.log(
          `Access Token preview: ${accessToken.substring(0, 20)}...${accessToken.substring(accessToken.length - 10)}`,
        );
      }

      // 获取用户信息
      this.logger.log('Fetching user info from OAuth provider...');
      const userInfo = await this.authService.getOAuthUserInfo(accessToken);

      // 打印用户信息的每个字段
      this.printUserInfo(userInfo);

      // 查找或创建用户
      this.logger.log('Finding or creating OAuth user...');
      const user = await this.authService.findOrCreateOAuthUser(
        userInfo,
        accessToken,
        refreshToken,
      );

      this.logger.log(
        `OAuth validation successful for user: ${user?.id || 'unknown'}`,
      );
      this.logger.log('=== End of OAuth Strategy validate() ===');
      return user;
    } catch (error) {
      this.logger.error('=== OAuth validation error ===');
      this.logger.error(`Error type: ${error?.constructor?.name}`);
      this.logger.error(`Error message: ${error?.message}`);
      this.logger.error(`Error stack: ${error?.stack}`);
      throw new UnauthorizedException('OAuth authentication failed');
    }
  }
}
