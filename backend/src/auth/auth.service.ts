import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { EncryptionUtil } from '../utils/encryption.util.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private encryptionUtil: EncryptionUtil,
  ) {}

  async validateUser(identifier: string, password: string): Promise<any> {
    // 判断输入类型：email或id（工号）
    // 注意：不允许使用username登录，避免重名问题
    let whereClause: any;
    if (identifier.includes('@')) {
      // email是主键，直接查询
      whereClause = { email: identifier };
    } else {
      // 只通过id（工号）查找，不再支持username
      whereClause = { id: identifier };
    }

    const user = await this.prisma.user.findFirst({
      where: whereClause,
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
    // JWT payload使用email作为主键sub
    const payload = {
      username: user.username,
      sub: user.email,
      role: user.role,
    };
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

    const user = await this.prisma.user.create({
      data: {
        id: data.id || Date.now().toString(),
        username: data.username,
        email: data.email,
        password: hashedPassword,
        role: (data.role || 'DEVELOPER') as any,
      },
    });

    // 为新注册用户设置默认菜单权限
    await this.setDefaultMenuPermissions(user.email);

    return user;
  }

  async getCurrentUser(user: any) {
    // 从数据库获取完整的用户信息，使用email作为主键查找
    const fullUser = await this.prisma.user.findUnique({
      where: { email: user.userId },
      include: {
        groupsAsPL: {
          select: { id: true, name: true },
        },
        groupsAsSE: {
          select: { id: true, name: true },
        },
        // 查询用户作为属地SE的责任组
        groupsAsLocalChiefSE: {
          select: { id: true, name: true },
        },
        groupsAsMember: {
          select: { id: true, name: true },
        },
        xmTeams: {
          select: { id: true, name: true },
        },
      },
    });

    if (!fullUser) {
      throw new UnauthorizedException('用户不存在');
    }

    // 合并所有责任组（去重），包含PL、SE、属地SE和组员身份
    const allGroups = [
      ...fullUser.groupsAsPL.map((g) => ({ ...g, role: 'PL' })),
      ...fullUser.groupsAsSE.map((g) => ({ ...g, role: 'SE' })),
      ...fullUser.groupsAsLocalChiefSE.map((g) => ({ ...g, role: 'LOCAL_CHIEF_SE' })),
      ...fullUser.groupsAsMember.map((g) => ({ ...g, role: 'MEMBER' })),
    ];
    // 根据id去重
    const uniqueGroups = Array.from(
      new Map(allGroups.map((g) => [g.id, g])).values(),
    );

    return {
      id: fullUser.id,
      username: fullUser.username,
      email: fullUser.email,
      role: fullUser.role,
      displayName: fullUser.displayName,
      department: fullUser.department,
      groups: uniqueGroups,
      xmTeams: fullUser.xmTeams,
    };
  }

  // OAuth 相关方法
  async getOAuthUserInfo(accessToken: string): Promise<any> {
    this.logger.log('=== getOAuthUserInfo Debug ===');

    const userInfoUrl = this.configService.get<string>('OAUTH_USER_INFO_URL');
    const clientId = this.configService.get<string>('OAUTH_CLIENT_ID');
    this.logger.log(`User Info URL: ${userInfoUrl}`);

    if (!userInfoUrl) {
      this.logger.error('OAUTH_USER_INFO_URL is not configured');
      throw new Error('OAUTH_USER_INFO_URL is not configured');
    }

    // 打印 access_token 信息（脱敏处理）
    this.logger.log(`Access Token provided: ${accessToken ? 'yes' : 'no'}`);
    if (accessToken) {
      this.logger.log(`Access Token length: ${accessToken.length}`);
      this.logger.log(
        `Access Token preview: ${accessToken.substring(0, 20)}...${accessToken.substring(accessToken.length - 10)}`,
      );
    }

    try {
      this.logger.log('Sending POST request to OAuth provider...');

      // 华为 OAuth 要求使用 POST 请求，参数放在请求体中
      const requestBody = {
        client_id: clientId || '',
        access_token: accessToken,
        scope: 'base.profile',
      };

      this.logger.log(
        `Request body: ${JSON.stringify({
          client_id: requestBody.client_id,
          access_token: `${accessToken.substring(0, 20)}...`,
          scope: requestBody.scope,
        })}`,
      );

      const response = await fetch(userInfoUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      this.logger.log(
        `Response status: ${response.status} ${response.statusText}`,
      );
      this.logger.log(
        `Response headers: ${JSON.stringify(Object.fromEntries(response.headers))}`,
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Failed to get user info. Status: ${response.status}`,
        );
        this.logger.error(`Error response body: ${errorText}`);
        throw new UnauthorizedException(
          `Failed to get user info from OAuth provider: ${response.status} - ${errorText}`,
        );
      }

      const userInfo = await response.json();
      this.logger.log('Successfully retrieved user info');
      this.logger.log(`User info keys: ${Object.keys(userInfo).join(', ')}`);
      this.logger.log('=== End of getOAuthUserInfo ===');

      return userInfo;
    } catch (error) {
      this.logger.error('Error fetching OAuth user info:', error);
      this.logger.error(`Error type: ${error?.constructor?.name}`);
      this.logger.error(`Error message: ${error?.message}`);
      if (error?.stack) {
        this.logger.error(`Error stack: ${error.stack}`);
      }
      throw new UnauthorizedException(
        'Failed to get user info from OAuth provider',
      );
    }
  }

  async findOrCreateOAuthUser(
    userInfo: any,
    accessToken: string,
    refreshToken?: string,
  ): Promise<any> {
    this.logger.log('=== findOrCreateOAuthUser Debug ===');
    this.logger.log(`userInfo received: ${JSON.stringify(userInfo)}`);
    this.logger.log(`accessToken provided: ${accessToken ? 'yes' : 'no'}`);
    this.logger.log(`refreshToken provided: ${refreshToken ? 'yes' : 'no'}`);

    // 检查必要字段是否存在
    if (!userInfo.employeeNumber || !userInfo.email) {
      this.logger.error(
        'OAuth user info missing required fields: employeeNumber or email',
      );
      throw new BadRequestException('OAuth用户信息不完整，无法完成登录');
    }

    const oauthProvider = 'internal';
    // 使用email作为主键，employeeNumber映射到id字段
    const oauthId = userInfo.employeeNumber;
    // 字段映射：displayNameCn -> username, email -> email, employeeNumber -> id
    const username =
      userInfo.displayNameCn ||
      userInfo.username ||
      userInfo.preferred_username ||
      userInfo.name;
    const email = userInfo.email;

    this.logger.log(`OAuth Provider: ${oauthProvider}, OAuth ID: ${oauthId}`);
    this.logger.log(
      `Field mapping: displayNameCn=${userInfo.displayNameCn} -> username=${username}, email=${email}, employeeNumber=${userInfo.employeeNumber} -> id=${oauthId}`,
    );

    // 根据email（主键）查找用户
    this.logger.log('Searching for existing user by email (primary key)...');
    let user = await this.prisma.user.findUnique({
      where: {
        email: email,
      },
    });

    // 如果用户不存在，创建新用户
    if (!user) {
      this.logger.log('User not found, creating new user...');

      this.logger.log('Creating new OAuth user...');
      // 创建新用户（OAuth用户，无密码）
      // 使用email作为主键创建用户
      user = await this.prisma.user.create({
        data: {
          email: email, // email作为主键
          id: oauthId, // employeeNumber映射到id（可变更）
          username: username, // displayNameCn映射到username
          displayName:
            userInfo.name || userInfo.display_name || userInfo.nickname,
          oauthProvider,
          oauthId,
          accessToken: this.encryptionUtil.encrypt(accessToken),
          refreshToken: refreshToken
            ? this.encryptionUtil.encrypt(refreshToken)
            : null,
          avatar: userInfo.picture || userInfo.avatar,
          department: userInfo.department || userInfo.org,
          domainAccount: userInfo.uid || null, // 域账号：OAuth userinfo返回的uid
          role: userInfo.role || 'DEVELOPER',
          password: null, // OAuth用户初始无密码
        },
      });
      this.logger.log(
        `New OAuth user created: ${user.id}, username: ${user.username}, email: ${user.email}`,
      );

      // 为新用户设置默认菜单权限
      await this.setDefaultMenuPermissions(user.email);
    } else {
      this.logger.log(
        `Existing user found (Email: ${user.email}), updating tokens and info...`,
      );
      // 更新token和用户信息
      // 使用email（主键）作为更新条件
      user = await this.prisma.user.update({
        where: { email: user.email },
        data: {
          id: oauthId, // 可以更新id（employeeNumber）
          username: username, // 更新username为最新的displayNameCn
          // 不修改email（主键）和password
          accessToken: this.encryptionUtil.encrypt(accessToken),
          refreshToken: refreshToken
            ? this.encryptionUtil.encrypt(refreshToken)
            : null,
          displayName:
            userInfo.name || userInfo.display_name || userInfo.nickname,
          avatar: userInfo.picture || userInfo.avatar,
          department: userInfo.department || userInfo.org,
          domainAccount: userInfo.uid || user.domainAccount, // 域账号：OAuth userinfo返回的uid
          role: userInfo.role || user.role,
        },
      });
      this.logger.log(
        `User updated: ${user.id}, username: ${user.username}, email: ${user.email}`,
      );
    }

    const { password, accessToken: at, refreshToken: rt, ...result } = user;
    this.logger.log(
      `Returning user: ${result.id}, username: ${result.username}, email: ${result.email}`,
    );
    this.logger.log('=== End of findOrCreateOAuthUser ===');
    return result;
  }

  // 为OAuth用户设置密码
  async setPassword(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email: email },
    });

    if (!user) {
      throw new BadRequestException('用户不存在');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const updatedUser = await this.prisma.user.update({
      where: { email: email },
      data: {
        password: hashedPassword,
      },
    });

    const { password: pwd, accessToken, refreshToken, ...result } = updatedUser;
    return result;
  }

  // 检查用户是否已设置密码
  async hasPassword(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { email: email },
      select: { password: true },
    });

    return !!user?.password;
  }

  // 修改密码
  async changePassword(
    email: string,
    oldPassword: string | undefined,
    newPassword: string,
  ): Promise<any> {
    this.logger.log(`Changing password for user: ${email}`);

    // 获取用户信息
    const user = await this.prisma.user.findUnique({
      where: { email: email },
    });

    if (!user) {
      throw new BadRequestException('用户不存在');
    }

    // 如果用户已有密码，必须验证旧密码
    if (user.password) {
      if (!oldPassword) {
        throw new BadRequestException('请输入原密码');
      }
      const isOldPasswordValid = await bcrypt.compare(
        oldPassword,
        user.password,
      );
      if (!isOldPasswordValid) {
        throw new UnauthorizedException('原密码错误');
      }
    } else {
      // 用户没有密码（OAuth用户首次设置密码），不需要验证原密码
      this.logger.log(
        `User ${email} is setting password for the first time (OAuth user)`,
      );
    }

    // 验证新密码长度
    if (newPassword.length < 6) {
      throw new BadRequestException('新密码长度至少6位');
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // 更新密码
    const updatedUser = await this.prisma.user.update({
      where: { email: email },
      data: {
        password: hashedPassword,
      },
    });

    this.logger.log(
      `Password ${user.password ? 'changed' : 'set'} successfully for user: ${email}`,
    );

    const { password, accessToken, refreshToken, ...result } = updatedUser;
    return {
      message: user.password ? '密码修改成功' : '密码设置成功',
      user: result,
    };
  }

  // 清理用户的 OAuth token
  async clearOAuthTokens(email: string): Promise<void> {
    this.logger.log(`Clearing OAuth tokens for user: ${email}`);

    // 获取用户当前的 OAuth token
    const user = await this.prisma.user.findUnique({
      where: { email: email },
      select: {
        accessToken: true,
        refreshToken: true,
      },
    });

    if (!user) {
      this.logger.warn(`User not found: ${email}`);
      return;
    }

    // 如果用户有 access token，调用 OAuth provider 的 token 失效接口
    if (user.accessToken) {
      try {
        const revokeUrl = this.configService.get<string>('OAUTH_REVOKE_URL');
        const clientId = this.configService.get<string>('OAUTH_CLIENT_ID');
        const clientSecret = this.configService.get<string>(
          'OAUTH_CLIENT_SECRET',
        );

        if (revokeUrl) {
          // 解密 token
          const accessToken = this.encryptionUtil.decrypt(user.accessToken);

          // 调用华为 OAuth token 失效接口
          const revokeUrlWithParams = `${revokeUrl}?client_id=${clientId}&client_secret=${clientSecret}&token=${accessToken}&token_type=accessToken`;

          this.logger.log(`Revoking OAuth token at: ${revokeUrl}`);

          const response = await fetch(revokeUrlWithParams, {
            method: 'POST',
          });

          if (!response.ok) {
            this.logger.error(
              `Failed to revoke OAuth token. Status: ${response.status}`,
            );
            const errorText = await response.text();
            this.logger.error(`Error response: ${errorText}`);
          } else {
            this.logger.log('OAuth token revoked successfully');
          }
        }
      } catch (error) {
        this.logger.error('Error revoking OAuth token:', error);
        // 即使调用失败，也继续清理数据库中的 token
      }
    }

    // 清理数据库中的 token
    await this.prisma.user.update({
      where: { email: email },
      data: {
        accessToken: null,
        refreshToken: null,
        tokenExpiresAt: null,
      },
    });

    this.logger.log(`OAuth tokens cleared for user: ${email}`);
  }

  /**
   * 为新用户设置默认菜单权限
   * 只开放：仪表盘、评审管理、准出管理、测试服务及其子模块
   * @param userEmail 用户邮箱
   */
  private async setDefaultMenuPermissions(userEmail: string): Promise<void> {
    this.logger.log(`Setting default menu permissions for new user: ${userEmail}`);

    // 允许的菜单key（包含子模块）
    const allowedMenus = [
      'dashboard',
      'review-management',
      'mr',
      'mainbranch-reviews',
      'commercial-reviews',
      'version-release',
      'tests',
      'test-results',
      'devices',
    ];

    // 获取所有活跃菜单
    const allMenus = await this.prisma.menuConfig.findMany({
      where: { isActive: true },
      select: { menuKey: true },
    });

    // 计算需要禁止的菜单（不在允许列表中的）
    const deniedMenus = allMenus
      .filter(menu => !allowedMenus.includes(menu.menuKey))
      .map(menu => menu.menuKey);

    if (deniedMenus.length > 0) {
      // 批量创建UserDeniedMenu记录
      await this.prisma.userDeniedMenu.createMany({
        data: deniedMenus.map(menuKey => ({
          userEmail,
          menuKey,
        })),
        skipDuplicates: true,
      });

      this.logger.log(
        `Denied ${deniedMenus.length} menus for user ${userEmail}: ${deniedMenus.join(', ')}`,
      );
    }
  }
}
