import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Put,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ForbiddenException,
  Query,
  Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() createUserDto: any, @Request() req: any) {
    // 权限检查：只有系统管理员可以创建用户
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以创建用户');
    }
    return this.usersService.create(createUserDto);
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('keyword') keyword?: string,
    @Query('id') id?: string,
    @Query('username') username?: string,
    @Query('roles') roles?: string,
    @Query('noGroupOnly') noGroupOnly?: string,
  ) {
    return this.usersService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      keyword,
      id,
      username,
      roles: roles ? roles.split(',') : undefined,
      noGroupOnly: noGroupOnly === 'true',
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  /**
   * 获取用户简要信息（用于编辑回填）
   * 传入邮箱作为ID，返回用户基本信息及其在各组中的角色
   */
  @Get(':email/mini-profile')
  getMiniProfile(@Param('email') email: string) {
    return this.usersService.getMiniProfile(email);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id') id: string, @Body() updateUserDto: any, @Request() req: any) {
    // 权限检查：只有系统管理员可以更新用户
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以更新用户信息');
    }
    return this.usersService.update(id, updateUserDto);
  }

  @Post(':id/roles/:roleId')
  @UseGuards(JwtAuthGuard)
  assignRole(@Param('id') id: string, @Param('roleId') roleId: string, @Request() req: any) {
    // 权限检查：只有系统管理员可以分配角色
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以分配用户角色');
    }
    return this.usersService.assignRole(id, roleId);
  }

  @Post('batch-import')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB，限制最大文件大小
      },
      // 不限制文件类型，允许任意文件上传
    }),
  )
  async batchImport(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    // 权限检查：只有系统管理员可以批量导入
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以批量导入用户');
    }
    
    if (!file) {
      throw new BadRequestException('请选择要上传的文件');
    }
    return this.usersService.batchImport(file);
  }

  @Get('export')
  @UseGuards(JwtAuthGuard)
  async export(@Request() req: any) {
    // 权限检查：只有系统管理员可以导出用户
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以导出用户数据');
    }
    return this.usersService.export();
  }

  @Put('batch-update-role')
  @UseGuards(JwtAuthGuard)
  async batchUpdateRole(
    @Body() body: { userEmails: string[]; role: string },
    @Request() req: any
  ) {
    // 权限检查：只有系统管理员可以执行批量修改
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以执行批量修改角色操作');
    }
    
    if (!body.userEmails || !Array.isArray(body.userEmails) || body.userEmails.length === 0) {
      throw new BadRequestException('请提供要修改的用户邮箱列表');
    }
    if (!body.role) {
      throw new BadRequestException('请提供新的角色');
    }
    
    return this.usersService.batchUpdateRole(body.userEmails, body.role);
  }

  @Put(':email/reset-password')
  @UseGuards(JwtAuthGuard)
  async resetPassword(
    @Param('email') email: string,
    @Request() req: any
  ) {
    // 权限检查：只有系统管理员可以重置密码
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以重置用户密码');
    }
    
    return this.usersService.resetPassword(email);
  }

  @Delete(':id/roles/:roleId')
  removeRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    return this.usersService.removeRole(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Request() req: any) {
    // 权限检查：只有系统管理员可以删除用户
    const currentUser = req.user;
    if (currentUser.role !== 'ADMINISTRATOR') {
      throw new ForbiddenException('只有系统管理员可以删除用户');
    }

    return this.usersService.remove(id);
  }
}
