import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  Res,
  Query,
  Put,
} from '@nestjs/common';
import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { LocalAuthGuard } from './guards/local-auth.guard.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { OAuthAuthGuard } from './guards/oauth-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Request() req) {
    return this.authService.login(req.user);
  }

  @Post('register')
  async register(
    @Body() body: { username: string; password: string; email: string },
  ) {
    return this.authService.register(body);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getCurrentUser(@Request() req) {
    return this.authService.getCurrentUser(req.user);
  }

  // OAuth 登录入口
  @Get('oauth')
  @UseGuards(OAuthAuthGuard)
  async oauthLogin() {
    // Guard 会自动重定向到 OAuth 授权页面
  }

  // OAuth 回调端点
  @Get('oauth/callback')
  @UseGuards(OAuthAuthGuard)
  async oauthCallback(@Request() req, @Res() res: Response) {
    try {
      const user = req.user;
      const { access_token } = await this.authService.login(user);

      // 重定向到前端，携带token
      const frontendUrl =
        this.configService.get<string>('FRONTEND_URL') ||
        'http://localhost:3001';
      res.redirect(`${frontendUrl}/auth/callback?token=${access_token}`);
    } catch (error) {
      console.error('OAuth callback error:', error);
      const frontendUrl =
        this.configService.get<string>('FRONTEND_URL') ||
        'http://localhost:3001';
      res.redirect(`${frontendUrl}/login?error=oauth_failed`);
    }
  }

  // 为OAuth用户设置密码
  @UseGuards(JwtAuthGuard)
  @Post('set-password')
  async setPassword(@Request() req, @Body() body: { password: string }) {
    return this.authService.setPassword(req.user.userId, body.password);
  }

  // 检查用户是否已设置密码
  @UseGuards(JwtAuthGuard)
  @Get('has-password')
  async hasPassword(@Request() req) {
    const hasPassword = await this.authService.hasPassword(req.user.userId);
    return { hasPassword };
  }

  // 修改密码
  @UseGuards(JwtAuthGuard)
  @Put('password')
  async changePassword(
    @Request() req,
    @Body() body: { oldPassword?: string; newPassword: string },
  ) {
    return this.authService.changePassword(
      req.user.userId,
      body.oldPassword,
      body.newPassword,
    );
  }

  // 获取 OAuth 退出地址
  @Get('oauth/logout')
  async getOAuthLogout() {
    return {
      logoutUrl: this.configService.get<string>('OAUTH_LOGOUT') || null,
    };
  }

  // OAuth 退出登录（统一接口：revoke token + 返回 logout URL）
  @UseGuards(JwtAuthGuard)
  @Post('oauth/revoke')
  async oauthRevoke(@Request() req) {
    // 1. 调用 revoke 接口使 token 失效并清理数据库
    await this.authService.clearOAuthTokens(req.user.userId);

    // 2. 构建完整的 logout URL
    const logoutBaseUrl = this.configService.get<string>('OAUTH_LOGOUT');
    const clientId = this.configService.get<string>('OAUTH_CLIENT_ID');
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3001';

    let logoutUrl: string | null = null;
    if (logoutBaseUrl) {
      // 构建华为 OAuth 格式的 logout URL
      // 格式: /saaslogin1/oauth2/logout?clientId=&redirect=
      const redirectUrl = `${frontendUrl}/login`;
      const logoutUrlObj = new URL(logoutBaseUrl);
      logoutUrlObj.searchParams.set('clientId', clientId || '');
      logoutUrlObj.searchParams.set('redirect', redirectUrl);
      logoutUrl = logoutUrlObj.toString();
    }

    // 3. 返回 logout URL 供前端重定向
    return {
      logoutUrl,
    };
  }
}
