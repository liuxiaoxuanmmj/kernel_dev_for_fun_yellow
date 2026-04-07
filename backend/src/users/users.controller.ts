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
  create(@Body() createUserDto: any) {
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
  ) {
    return this.usersService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      keyword,
      id,
      username,
      roles: roles ? roles.split(',') : undefined,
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
  update(@Param('id') id: string, @Body() updateUserDto: any) {
    return this.usersService.update(id, updateUserDto);
  }

  @Post(':id/roles/:roleId')
  assignRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    return this.usersService.assignRole(id, roleId);
  }

  @Post('batch-import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB，限制最大文件大小
      },
      // 不限制文件类型，允许任意文件上传
    }),
  )
  async batchImport(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件');
    }
    return this.usersService.batchImport(file);
  }

  @Get('export')
  async export() {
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

  @Delete(':id/roles/:roleId')
  removeRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    return this.usersService.removeRole(id);
  }
}
